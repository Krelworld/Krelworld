#!/usr/bin/env python3
"""Record Kev giving each of the story's five jobs (src/stadium/jobs.ts JOB_LINE), as v_job_<id>.mp3 (44.1 kHz mono,
like the coach scene's lines). Kev is "Eastend Steve" (ASSET_AND_AUDIO_GUIDE.md), with a direction in square brackets.
Only what is missing is made; each take is read back by speech-to-text and printed beside what was asked for.
  python3 tools/job_lines.py
"""
import json, os, subprocess, urllib.request, uuid
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
AUDIO = os.path.join(ROOT, "assets", "audio")
KEV = "1TE7ou3jyxHsyRehUuMB"
K = "matter of fact, East End Cockney, clearly spoken, giving an order"
LINES = {
 "tea": (KEV, K, "Get the bag in England's tea."),
 "in": (KEV, K, "Get into the ground."),
 "bomb": (KEV, K + ", pleased with himself", "Put a bomb on the pitch."),
 "ref": (KEV, K + ", as if it were obvious", "Get rid of the referee."),
 "arm": (KEV, K + ", fond", "Give England something to hit with."),
}
def tts(text, voice):
    body = json.dumps({"inputs": [{"text": text, "voice_id": voice}], "model_id": "eleven_v3", "settings": {"stability": 0.5}}).encode()
    req = urllib.request.Request("https://api.elevenlabs.io/v1/text-to-dialogue?output_format=mp3_44100_128", data=body, headers={"xi-api-key": "dummy", "Content-Type": "application/json"}, method="POST")
    return urllib.request.urlopen(req, timeout=180).read()
def heard(path):
    b = uuid.uuid4().hex
    data = (f"--{b}\r\nContent-Disposition: form-data; name=\"model_id\"\r\n\r\nscribe_v1\r\n--{b}\r\nContent-Disposition: form-data; name=\"file\"; filename=\"a.mp3\"\r\nContent-Type: audio/mpeg\r\n\r\n").encode() + open(path, "rb").read() + f"\r\n--{b}--\r\n".encode()
    req = urllib.request.Request("https://api.elevenlabs.io/v1/speech-to-text", data=data, headers={"xi-api-key": "dummy", "Content-Type": f"multipart/form-data; boundary={b}"}, method="POST")
    return json.load(urllib.request.urlopen(req, timeout=180)).get("text", "")
chars = 0
for k, (voice, how, text) in LINES.items():
    out = os.path.join(AUDIO, f"v_job_{k}.mp3")
    if os.path.exists(out): continue
    said = f"[{how}] {text}"; raw = out + ".raw.mp3"
    open(raw, "wb").write(tts(said, voice)); chars += len(said)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", raw, "-af", "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,loudnorm=I=-19:TP=-1.5", "-ar", "44100", "-ac", "1", "-b:a", "96k", out], check=True)
    os.remove(raw)
    print(f"{k}\n  asked: {text}\n  heard: {heard(out)}", flush=True)
print("characters sent:", chars)
