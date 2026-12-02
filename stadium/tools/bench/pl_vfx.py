#!/usr/bin/env python3
"""PixelLab effects (POST /v2/vfx): one effect a call, polled and downloaded.

  pl_vfx.py <name> <out dir> <description file> [--sprite png] [--artist pro|lite] [--frames n]

Writes <out>/<name>.png (spritesheet), .json (frames, pivot, anchor), .gif and result.json.
The key is injected by the proxy."""
import base64, json, os, sys, time, urllib.request, urllib.error, argparse
API = "https://api.pixellab.ai/v2"
H = {"Authorization": "Bearer x", "Content-Type": "application/json"}
ap = argparse.ArgumentParser(); ap.add_argument("name"); ap.add_argument("out"); ap.add_argument("desc")
ap.add_argument("--sprite"); ap.add_argument("--artist", default="pro"); ap.add_argument("--frames", type=int, default=1); ap.add_argument("--pack", action="store_true", help="also the game pack (the effect's layers apart from the sprite)")
a = ap.parse_args()

def call(method, path, body=None):
    req = urllib.request.Request(API + path, data=json.dumps(body).encode() if body is not None else None, headers=H, method=method)
    try:
        with urllib.request.urlopen(req, timeout=180) as r: return json.loads(r.read().decode() or "{}")
    except urllib.error.HTTPError as e: raise SystemExit(f"{a.name}: {method} {path}: {e.code} {e.read().decode()[:600]}")

body = {"description": open(a.desc).read().strip(), "artist": a.artist, "name": a.name, "game_pack": a.pack}
if a.sprite:
    body["sprite"] = {"type": "base64", "base64": base64.b64encode(open(a.sprite, "rb").read()).decode(), "format": "png"}
    body["sprite_frames"] = a.frames
r = call("POST", "/vfx", body)
jid = r.get("background_job_id"); print(a.name, "job", jid, "quote", r.get("quoted_generations"), flush=True)
while True:
    j = call("GET", f"/background-jobs/{jid}")
    if j.get("status") in ("completed", "failed", "cancelled"): break
    time.sleep(8)
os.makedirs(a.out, exist_ok=True)
json.dump(j, open(os.path.join(a.out, f"{a.name}.result.json"), "w"), indent=1)
lr = j.get("last_response") or {}
files = lr.get("files") or {}
items = files.items() if isinstance(files, dict) else [(f.get("name") or f.get("filename"), f.get("url")) for f in files]
for fn, url in items:
    if not url: continue
    ext = os.path.splitext(fn)[1] or ".bin"
    if ext == ".zip":
        urllib.request.urlretrieve(url, os.path.join(a.out, f"{a.name}-game.zip"))
    if ext in (".png", ".json", ".gif"):
        dst = os.path.join(a.out, f"{a.name}{'-normals' if 'normals' in fn else ''}{ext}")
        urllib.request.urlretrieve(url, dst)
print(a.name, j.get("status"), "frames", lr.get("frames"), "canvas", lr.get("canvas"), "fps", lr.get("fps"), "anchor", lr.get("anchor"), (lr.get("message") or "")[:200])
