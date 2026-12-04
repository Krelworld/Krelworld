#!/usr/bin/env python3
"""What Grozz says to himself in a frock (owner, 4 Dec: "Grozz' girl voice should just be his normal voice. And every
now and then he says something like 'mmm this is actually turning me on' or 'mmm, they all think I'm actually a
woman...fucking horny as fuck'"). His own voice ("KD GROZZ"), under his breath; added to assets/audio/pcvoices.json as
the pool "drag". Only what is missing is made; each take is read back by speech-to-text and printed beside the line.
  python3 tools/grozz_drag.py
"""
import json, os, re, subprocess, urllib.request, uuid
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
AUDIO = os.path.join(ROOT, "assets", "audio"); BANK = os.path.join(AUDIO, "pcvoices.json")
GROZZ = "nXDhKLupEAaHUCxelCNx"
H = "low, under his breath, aroused and pleased with himself, gravelly thick Cockney"
LINES = [
    ("Mmm. This is actually turning me on.", H),
    ("Mmm. They all think I'm actually a woman. Fucking horny as fuck.", H),
    ("Ooh, there's a draught round me knackers. I fuckin' love it.", H + ", delighted"),
    ("That one's lookin' at me. Go on, son. I would.", H + ", leering"),
    ("Shezleigh never looked this good. Not once.", H + ", smug"),
    ("Semi in a frock. What's 'appened to me?", "low, under his breath, baffled, gravelly thick Cockney"),
]
slug = lambda t: "pc_drag_" + re.sub(r"_+", "_", re.sub(r"[^a-z0-9]", "_", t.lower())).strip("_")[:24]
TRIM = "silenceremove=start_periods=1:start_threshold=-45dB,loudnorm=I=-15:TP=-1.5"
def tts(text):
    body = json.dumps({"inputs": [{"text": text, "voice_id": GROZZ}], "model_id": "eleven_v3", "settings": {"stability": 0.5}}).encode()
    req = urllib.request.Request("https://api.elevenlabs.io/v1/text-to-dialogue?output_format=mp3_44100_128", data=body, headers={"xi-api-key": "dummy", "Content-Type": "application/json"}, method="POST")
    return urllib.request.urlopen(req, timeout=180).read()
def heard(path):
    b = uuid.uuid4().hex
    data = (f"--{b}\r\nContent-Disposition: form-data; name=\"model_id\"\r\n\r\nscribe_v1\r\n--{b}\r\nContent-Disposition: form-data; name=\"file\"; filename=\"a.mp3\"\r\nContent-Type: audio/mpeg\r\n\r\n").encode() + open(path, "rb").read() + f"\r\n--{b}--\r\n".encode()
    req = urllib.request.Request("https://api.elevenlabs.io/v1/speech-to-text", data=data, headers={"xi-api-key": "dummy", "Content-Type": f"multipart/form-data; boundary={b}"}, method="POST")
    return json.load(urllib.request.urlopen(req, timeout=180)).get("text", "")
bank = json.load(open(BANK)); pool = bank.setdefault("drag", []); chars = 0
for text, how in LINES:
    clip = slug(text)
    if not any(p[1] == clip for p in pool): pool.append([text, clip])
    path = os.path.join(AUDIO, clip + ".mp3")
    if os.path.exists(path): continue
    raw = path + ".raw.mp3"; said = f"[{how}] {text}"
    open(raw, "wb").write(tts(said)); chars += len(said)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", raw, "-af", TRIM, "-ar", "44100", "-ac", "1", "-b:a", "64k", path], check=True); os.remove(raw)
    print(f"{clip}\n  asked: {text}\n  heard: {heard(path)}", flush=True)
json.dump(bank, open(BANK, "w"), indent=1, ensure_ascii=False)
print("characters sent:", chars)
