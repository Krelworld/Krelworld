#!/usr/bin/env python3
"""Small Meshy REST client for the WP4 asset benchmark.

The key is injected by the environment's proxy: the Authorization header carries a dummy.
Every task created is appended to bench/ledger.jsonl (kind, id, what it was for, credits charged)
so the spend can be read back without the dashboard. Generated assets live for three days on
Meshy's side: `fetch` downloads them at once.

  meshy.py balance
  meshy.py create <endpoint> <json-file> <label>     # prints the task id
  meshy.py wait <endpoint> <id> [outdir]             # polls, then downloads glb/fbx/images
"""
import json, os, sys, time, urllib.request, urllib.error

API = "https://api.meshy.ai/openapi/"
HDR = {"Authorization": "Bearer msy_dummy", "Content-Type": "application/json"}
HERE = os.path.dirname(os.path.abspath(__file__))
LEDGER = os.environ.get("MESHY_LEDGER", os.path.join(HERE, "ledger.jsonl"))
# Endpoint -> API version path.
VER = {"image-to-3d": "v1", "multi-image-to-3d": "v1", "text-to-3d": "v2", "image-to-image": "v1",
       "text-to-image": "v1", "rigging": "v1", "animations": "v1", "rigging/check": "v1", "retexture": "v1", "remesh": "v1"}


def req(method, path, body=None):
    data = json.dumps(body).encode() if body is not None else None
    r = urllib.request.Request(API + path, data=data, headers=HDR, method=method)
    try:
        with urllib.request.urlopen(r, timeout=120) as f:
            return json.loads(f.read().decode() or "{}")
    except urllib.error.HTTPError as e:
        raise SystemExit(f"{method} {path}: {e.code} {e.read().decode()[:500]}")


def balance():
    return req("GET", "v1/balance")


def create(ep, body, label):
    before = balance()["balance"]
    tid = req("POST", f"{VER[ep]}/{ep}", body)["result"]
    after = balance()["balance"]
    with open(LEDGER, "a") as f:
        f.write(json.dumps({"t": time.strftime("%Y-%m-%d %H:%M:%S"), "ep": ep, "id": tid, "label": label,
                            "charged": before - after, "balance": after}) + "\n")
    return tid


def get(ep, tid):
    return req("GET", f"{VER[ep]}/{ep}/{tid}")


def wait(ep, tid, out=None, every=10):
    while True:
        t = get(ep, tid)
        st = t.get("status")
        if st in ("SUCCEEDED", "FAILED", "CANCELED"):
            break
        print(f"  {ep} {tid[:8]} {st} {t.get('progress')}%", file=sys.stderr, flush=True)
        time.sleep(every)
    if out:
        os.makedirs(out, exist_ok=True)
        json.dump(t, open(os.path.join(out, "task.json"), "w"), indent=1)
        urls = {}
        for k, v in (t.get("model_urls") or {}).items():
            if v and k in ("glb", "fbx"): urls[f"model.{k}"] = v
        res = t.get("result") or {}
        for k, v in res.items() if isinstance(res, dict) else []:
            if isinstance(v, str) and v.startswith("http"): urls[k + os.path.splitext(v.split("?")[0])[1]] = v
            if isinstance(v, dict):
                for k2, v2 in v.items():
                    if isinstance(v2, str) and v2.startswith("http"): urls[f"{k}_{k2}" + os.path.splitext(v2.split("?")[0])[1]] = v2
        for i, u in enumerate(t.get("image_urls") or []): urls[f"image{i}.png"] = u
        if t.get("thumbnail_url"): urls["thumb.png"] = t["thumbnail_url"]
        for name, u in urls.items():
            urllib.request.urlretrieve(u, os.path.join(out, name))
    return t


if __name__ == "__main__":
    a = sys.argv[1:]
    if a[0] == "balance": print(balance())
    elif a[0] == "create": print(create(a[1], json.load(open(a[2])), a[3]))
    elif a[0] == "wait":
        t = wait(a[1], a[2], a[3] if len(a) > 3 else None)
        print(t["status"], t.get("task_error") or "", t.get("consumed_credits", ""))
