"""Animate a picture from a text action with PixelLab (animate-with-text-v3) and save the frames as one strip.
Usage: python3 tools/pl_anim.py <first.png> <out-strip.png> "<action>" [frames=16] [last.png]
The key is injected by the proxy (dummy bearer here). Frames are saved left to right, the first frame included."""
import base64, io, json, sys, time, urllib.error, urllib.request
from PIL import Image
API = "https://api.pixellab.ai/v2"; H = {"Authorization": "Bearer x", "Content-Type": "application/json"}
def call(method, path, body=None):
    req = urllib.request.Request(API + path, data=json.dumps(body).encode() if body else None, headers=H, method=method)
    try:
        with urllib.request.urlopen(req, timeout=180) as r: return r.status, json.loads(r.read() or b"{}")
    except urllib.error.HTTPError as e: return e.code, {"error": e.read().decode()[:600]}
def b64img(path):
    w, h = Image.open(path).size
    return {"type": "base64", "base64": base64.b64encode(open(path, "rb").read()).decode(), "format": "png"}, w, h
first, out, action = sys.argv[1], sys.argv[2], sys.argv[3]
n = int(sys.argv[4]) if len(sys.argv) > 4 else 16
f0, w, h = b64img(first)
body = {"first_frame": f0, "action": action, "frame_count": n, "no_background": True}
if len(sys.argv) > 5: body["last_frame"] = b64img(sys.argv[5])[0]
code, r = call("POST", "/animate-with-text-v3", body)
print("submit", code, json.dumps(r)[:300], flush=True)
job = r.get("background_job_id")
if not job: sys.exit(1)
for _ in range(100):
    time.sleep(5)
    code, r = call("GET", f"/background-jobs/{job}")
    if r.get("status") in ("completed", "failed"): break
imgs = (r.get("last_response") or {}).get("images") or []
if not imgs: print("failed", json.dumps(r)[:600]); sys.exit(1)
fr = []
for i in imgs:
    d = (i.get("base64") or (i.get("image") or {}).get("base64")) if isinstance(i, dict) else i
    if "," in d[:80]: d = d.split(",", 1)[1]
    fr.append(Image.open(io.BytesIO(base64.b64decode(d))).convert("RGBA"))
strip = Image.new("RGBA", (w * len(fr), h))
for k, im in enumerate(fr): strip.alpha_composite(im.resize((w, h), Image.NEAREST) if im.size != (w, h) else im, (k * w, 0))
strip.save(out); print("done", out, len(fr), "frames", flush=True)
