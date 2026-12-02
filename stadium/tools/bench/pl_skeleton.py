#!/usr/bin/env python3
"""Option D of the WP4 follow-up: PixelLab redraws a character's own sprite in the poses of a Meshy motion.

  PL_DESC="what the character is" pl_skeleton.py <manifest.json from render_sprites.py --norender> <sheet> <dirs e.g. 0,2> <ref rot sheet> <ref cell> <out dir>

For each direction: the reference is that direction's standing frame of the PixelLab sheet; PixelLab
estimates its skeleton (0.1 generations); the 3D motion's skeletons (18 joints with real depth) are fitted
onto it (scale from neck to ankles, hips matched) and sent to animate-with-skeleton-v3 (3 generations for
4 to 14 frames). Frames come back at the reference's size. The key is injected by the proxy.
"""
import base64, io, json, os, sys, time, urllib.request, urllib.error
from PIL import Image

API = "https://api.pixellab.ai/v2"
H = {"Authorization": "Bearer x", "Content-Type": "application/json"}
NAMES = ["south", "south-east", "east", "north-east", "north", "north-west", "west", "south-west"]


def call(method, path, body=None):
    req = urllib.request.Request(API + path, data=json.dumps(body).encode() if body is not None else None, headers=H, method=method)
    try:
        with urllib.request.urlopen(req, timeout=180) as r: return json.loads(r.read().decode() or "{}")
    except urllib.error.HTTPError as e: raise SystemExit(f"{method} {path}: {e.code} {e.read().decode()[:800]}")


def b64(im):
    bio = io.BytesIO(); im.save(bio, "PNG"); return {"type": "base64", "base64": base64.b64encode(bio.getvalue()).decode(), "format": "png"}


def unb64(d):
    s = d["base64"] if isinstance(d, dict) else d
    if s.startswith("data:"): s = s.split(",", 1)[1]
    return Image.open(io.BytesIO(base64.b64decode(s))).convert("RGBA")


def job(jid):
    while True:
        j = call("GET", f"/background-jobs/{jid}")
        if j.get("status") in ("completed", "failed", "cancelled"): return j
        time.sleep(8)


def mid(kps, a, b):
    d = {k["label"]: k for k in kps}; return ((d[a]["x"] + d[b]["x"]) / 2, (d[a]["y"] + d[b]["y"]) / 2)


if __name__ == "__main__":
    man, sheet, dirs, refsheet, cell, out = sys.argv[1], sys.argv[2], [int(x) for x in sys.argv[3].split(",")], sys.argv[4], int(sys.argv[5]), sys.argv[6]
    os.makedirs(out, exist_ok=True)
    m = json.load(open(man)); J = m["joints"]; n = m["sheets"][sheet]["frames"]
    ref = Image.open(refsheet).convert("RGBA")
    log = []
    for d in dirs:
        first = ref.crop((d * cell, 0, d * cell + cell, cell))
        est = call("POST", "/estimate-skeleton", {"image": b64(first)})
        if "background_job_id" in est: est = job(est["background_job_id"]).get("last_response", {})
        rk = est["keypoints"]
        # Fractions of the reference image -> its pixels.
        rk = [{**k, "x": k["x"] * cell, "y": k["y"] * cell} for k in rk]
        ours0 = J[f"rot_{d}_0"]
        r_neck, r_ank, r_hip = mid(rk, "LEFT SHOULDER", "RIGHT SHOULDER"), mid(rk, "LEFT LEG", "RIGHT LEG"), mid(rk, "LEFT HIP", "RIGHT HIP")
        o_neck, o_ank, o_hip = mid(ours0, "LEFT SHOULDER", "RIGHT SHOULDER"), mid(ours0, "LEFT LEG", "RIGHT LEG"), mid(ours0, "LEFT HIP", "RIGHT HIP")
        s = (r_ank[1] - r_neck[1]) / (o_ank[1] - o_neck[1])
        frames = []
        for i in range(n):
            fr = []
            for k in J[f"{sheet}_{d}_{i}"]:
                x = r_hip[0] + (k["x"] - o_hip[0]) * s; y = r_hip[1] + (k["y"] - o_hip[1]) * s
                fr.append({"label": k["label"], "x": min(1, max(0, x / cell)), "y": min(1, max(0, y / cell)), "depth": k["depth"]})
            frames.append(fr)
        body = {"description": os.environ.get("PL_DESC", "a character"), "action": sheet, "direction": NAMES[d], "view": "low top-down", "first_frame": b64(first),
                "first_frame_keypoints": [{"label": k["label"], "x": k["x"] / cell, "y": k["y"] / cell} for k in rk],
                "keypoints": frames, "template_id": "mannequin", "no_background": True}
        r = call("POST", "/animate-with-skeleton-v3", body)
        jid = r.get("background_job_id"); print("dir", d, "job", jid, r.get("usage"), flush=True)
        j = job(jid)
        lr = j.get("last_response") or {}
        imgs = lr.get("images") or []
        for i, im in enumerate(imgs): unb64(im).save(os.path.join(out, f"{sheet}_{d}_{i}.png"))
        log.append({"dir": d, "job": jid, "status": j.get("status"), "frames": len(imgs), "usage": lr.get("usage") or j.get("usage"), "scale": s})
        json.dump({"ref_keypoints_px": rk}, open(os.path.join(out, f"ref_{d}.json"), "w"))
    json.dump(log, open(os.path.join(out, "log.json"), "w"), indent=1)
    print(json.dumps(log))
