#!/usr/bin/env python3
"""Record what Grozz says when he rings the referee with money (view/stadium.ts REF_ASK, by how much: v_ph_gref1..4).
His own voice ("KD GROZZ"), the newer model with a direction in brackets. Only what is missing is made.
  python3 tools/ref_lines.py
"""
import json, os, re, subprocess, urllib.request
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
AUDIO = os.path.join(ROOT, "assets", "audio")
GROZZ = "nXDhKLupEAaHUCxelCNx"
src = open(os.path.join(ROOT, "src", "view", "stadium.ts")).read()
ASK = re.findall(r'"([^"]+)"', src.split("static readonly REF_ASK = [", 1)[1].split("];", 1)[0])
HOW = ["low, conspiratorial, on the phone, gravelly thick Cockney", "low, conspiratorial, on the phone, gravelly thick Cockney",
       "low and nasty, on the phone, gravelly thick Cockney", "low, gleeful, vicious, on the phone, gravelly thick Cockney"]
def tts(text):
    body = json.dumps({"inputs": [{"text": text, "voice_id": GROZZ}], "model_id": "eleven_v3", "settings": {"stability": 0.5}}).encode()
    req = urllib.request.Request("https://api.elevenlabs.io/v1/text-to-dialogue?output_format=mp3_44100_128", data=body, headers={"xi-api-key": "dummy", "Content-Type": "application/json"}, method="POST")
    return urllib.request.urlopen(req, timeout=180).read()
chars = 0
for i, (text, how) in enumerate(zip(ASK, HOW)):
    path = os.path.join(AUDIO, f"v_ph_gref{i + 1}.mp3")
    if os.path.exists(path): continue
    said = f"[{how}] {text}"; raw = path + ".raw.mp3"
    open(raw, "wb").write(tts(said)); chars += len(said)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", raw, "-af", "silenceremove=start_periods=1:start_threshold=-45dB,loudnorm=I=-15:TP=-1.5", "-ar", "44100", "-ac", "1", "-b:a", "64k", path], check=True)
    os.remove(raw); print("ok", os.path.basename(path), flush=True)
print("characters sent:", chars)
