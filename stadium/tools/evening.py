"""Record the evening's lines (WP8: Krunch News, the coach, home) with ElevenLabs.

  npx tsx tools/evening-lines.ts > /tmp/evening.json && python3 tools/evening.py /tmp/evening.json [key ...]

Only lines with no recording yet are made (name keys to make those again). Each is `assets/audio/ev_<key>.mp3`
(24 kHz mono, 48 kbps). The newer model with a direction in square brackets, as the opening's lines were made.
Library and stock voices only. What was recorded is noted in `assets/audio/evening.rec.json` (the text of each
recording), so a changed line is recorded again.
"""
import json, os, subprocess, sys, urllib.error, urllib.request
OUT = os.path.join(os.path.dirname(__file__), "..", "assets", "audio")
# who -> (voice id, stability, ffmpeg treatment after)
KID = "asetrate=44100*1.26,aresample=44100,atempo=0.86"
VOICES = {
    "pen": ("Xb7hH8MSUJpSbSDYk0k2", 0.5, None),                 # Alice: Penelope Gristle, as in the opening
    "clive": ("fLQ4kCrWQGVDIt5kYfSi", 0.5, "highpass=f=220,lowpass=f=3600"),  # Robbie Star: Clive Bladder, down the line from the ground
    "g": ("nXDhKLupEAaHUCxelCNx", 0.5, None),                   # KD GROZZ: his own voice
    "w": ("jUPSOpRcPt8GMPsWx5fy", 0.0, "asetrate=44100*1.06,aresample=44100,atempo=0.9434,highpass=f=260,treble=g=4"),  # Ruby B: Shezleigh, with the opening's screech
    "jr": ("ZF6FPAbjXT4488VcRRnw", 0.5, KID),                   # Amelia, pitched up: Grozzy Jr
    "scr": ("Xb7hH8MSUJpSbSDYk0k2", 0.5, KID),                  # Alice, pitched up: Screnton
    "cop": ("7p1Ofvcwsv7UBPoFNcpI", 0.5, None),                 # Julian: the officer
    "radio": ("kBag1HOZlaVBH7ICPE8x", 0.5, "highpass=f=500,lowpass=f=2600,acompressor"),  # Sally Ford: his radio
}
def tts(text, voice, stability):
    body = json.dumps({"inputs": [{"text": text, "voice_id": voice}], "model_id": "eleven_v3", "settings": {"stability": stability}}).encode()
    req = urllib.request.Request("https://api.elevenlabs.io/v1/text-to-dialogue?output_format=mp3_44100_64", data=body, headers={"xi-api-key": "dummy", "Content-Type": "application/json"}, method="POST")
    with urllib.request.urlopen(req, timeout=180) as r: return r.read()
lines = json.load(open(sys.argv[1])); only = set(sys.argv[2:])
recf = os.path.join(OUT, "evening.rec.json")
rec = json.load(open(recf)) if os.path.exists(recf) else {}
chars = 0
for key, l in lines.items():
    path = os.path.join(OUT, f"ev_{key}.mp3")
    said = f"[{l['dir']}] {l['text']}" if l.get("dir") else l["text"]
    if only and key not in only: continue
    if not only and os.path.exists(path) and rec.get(key) == said: continue
    voice, stab, fx = VOICES[l["who"]]
    for attempt in range(3):
        try: raw = tts(said, voice, stab); break
        except urllib.error.HTTPError as e:
            print("  retry", key, e.code, e.read()[:200]); raw = None
    if not raw: print("FAILED", key); continue
    tmp = path + ".raw.mp3"; open(tmp, "wb").write(raw)
    af = (fx + "," if fx else "") + "silenceremove=start_periods=1:start_threshold=-45dB,loudnorm=I=-17:TP=-1.5"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", tmp, "-af", af, "-ar", "24000", "-ac", "1", "-b:a", "48k", path], check=True)
    os.remove(tmp); rec[key] = said; chars += len(said)
    json.dump(rec, open(recf, "w"), indent=0)
    print("ok", key, len(said), flush=True)
print("characters sent:", chars)
