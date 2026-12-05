#!/usr/bin/env python3
"""Record what a captain says over the special drink (stadium/scheme_special.ts: TOAST before it goes down, afterLine
the instant after), so what the drinks do is heard as well as read (owner, 4 Dec: "the effects of it should be
voiced"). England's captain is "Northern Terry" (library); the other side's is a stock voice with the accent asked
for in a short direction (the account has no library voice with one, and its voice slots are full): Portugal "Liam",
Brazil "Will", Argentina "Chris". Clips v_sd_<side>_<key>.mp3 (24 kHz mono). Only what is missing is made; each take
is read back by speech-to-text and printed beside what was asked for.
  python3 tools/drink_lines.py
"""
import json, os, re, subprocess, urllib.request, uuid
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
AUDIO = os.path.join(ROOT, "assets", "audio")
SIDES = {
    "eng": ("wo6udizrrtpIxWGp2qJk", "thick northern English accent"),
    "por": ("TX3LPaxmHKxFdv7VOQHJ", "thick Portuguese accent"),
    "bra": ("bIHbv24MWmeRgasZH58o", "thick Brazilian accent"),
    "arg": ("iP95p4xoKVk53GoZ742B", "thick Argentinian Spanish accent"),
}
# The lines as they stand in scheme_special.ts (test/special.test.ts checks every clip the game can ask for exists).
src = open(os.path.join(ROOT, "src", "stadium", "scheme_special.ts")).read()
TOAST = re.findall(r'"([^"]+)"', src.split("const TOAST = [", 1)[1].split("];", 1)[0])
TOAST_AWAY = re.findall(r'"([^"]+)"', src.split("const TOAST_AWAY = [", 1)[1].split("];", 1)[0])
def after(key, eng):
    m = re.search(r"VOICED_AFTER[^{]*\{(.*?)\n\};", src, re.S).group(1)
    row = re.search(rf"^\s*{key}: \[\"(.*?)\", \"(.*?)\"\]", m, re.M)
    return row.group(1 if eng else 2)
KEYS = {"coke3": "manic, dangerous", "coke1": "manic, wide-eyed", "ronson": "disgusted, retching", "pint": "disgusted", "tonic": "roaring, fired up", "syrup": "drowsy, drifting off", "lytes": "confused, lost", "loved": "tender, tearful, overflowing with love"}
def tts(text, voice):
    body = json.dumps({"inputs": [{"text": text, "voice_id": voice}], "model_id": "eleven_v3", "settings": {"stability": 0.5}}).encode()
    req = urllib.request.Request("https://api.elevenlabs.io/v1/text-to-dialogue?output_format=mp3_44100_64", data=body, headers={"xi-api-key": "dummy", "Content-Type": "application/json"}, method="POST")
    return urllib.request.urlopen(req, timeout=180).read()
def heard(path):
    b = uuid.uuid4().hex
    data = (f"--{b}\r\nContent-Disposition: form-data; name=\"model_id\"\r\n\r\nscribe_v1\r\n--{b}\r\nContent-Disposition: form-data; name=\"file\"; filename=\"a.mp3\"\r\nContent-Type: audio/mpeg\r\n\r\n").encode() + open(path, "rb").read() + f"\r\n--{b}--\r\n".encode()
    req = urllib.request.Request("https://api.elevenlabs.io/v1/speech-to-text", data=data, headers={"xi-api-key": "dummy", "Content-Type": f"multipart/form-data; boundary={b}"}, method="POST")
    return json.load(urllib.request.urlopen(req, timeout=180)).get("text", "")
chars = 0
def make(name, how, text, voice):
    global chars
    out = os.path.join(AUDIO, name + ".mp3")
    if os.path.exists(out): return
    said = f"[{how}] {text}"; raw = out + ".raw.mp3"
    open(raw, "wb").write(tts(said, voice)); chars += len(said)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", raw, "-af", "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,loudnorm=I=-16:TP=-1.5", "-ar", "24000", "-ac", "1", "-b:a", "48k", out], check=True)
    os.remove(raw)
    print(f"{name}\n  asked: {text}\n  heard: {heard(out)}", flush=True)
for side, (voice, accent) in SIDES.items():
    for i, t in enumerate(TOAST if side == "eng" else TOAST_AWAY): make(f"v_sd_{side}_t{i + 1}", f"{accent}, a captain to his team", t, voice)
    for k, mood in KEYS.items(): make(f"v_sd_{side}_{k}", f"{accent}, {mood}", after(k, side == "eng"), voice)
print("characters sent:", chars)
