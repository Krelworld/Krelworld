#!/usr/bin/env python3
"""Record what Grozz says over the tannoy (pranks.ts TANNOY_LINES), in his voice: "Brinkley", a cockney library voice
(the voice his 'Ave it! shout was recorded in), and the stadium announcer's answer to a panic in the tannoy voice
("Daniel - Steady Broadcaster"). Writes assets/audio/gt_*.mp3 and tannoy_calm.mp3. The PA sound and the chime are added
when played (view/audio.ts), not baked in. The key comes from the environment's proxy (any value will do here).
  python3 tools/grozz_tannoy.py          record what is missing
  python3 tools/grozz_tannoy.py --all    record them all again
"""
import json, os, re, subprocess, sys

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
AUDIO = os.path.join(ROOT, "assets", "audio")
GROZZ, ANNOUNCER = "fd3xykIzMlxTNRrqlsdo", "onwK4e9ZLuTAKqWW03F9"
CALM = "Ladies and gentlemen, please remain calm. There is no emergency. Please return to your seats. Thank you."

def lines():
    src = open(os.path.join(ROOT, "src", "stadium", "pranks.ts")).read()
    return re.findall(r'\{ text: "((?:[^"\\]|\\.)*)", short: "[^"]*", does: "[^"]*", kind: "(\w+)", clip: "(gt_\w+)" \}', src)

def record(name, voice, text, settings):
    path = os.path.join(AUDIO, name + ".mp3")
    body = json.dumps({"text": text, "voice_settings": settings})
    for attempt in range(4):
        r = subprocess.run(["curl", "-s", "-o", path, "-w", "%{http_code}", "-X", "POST",
                            f"https://api.elevenlabs.io/v1/text-to-speech/{voice}?output_format=mp3_22050_32",
                            "-H", "xi-api-key: dummy", "-H", "Content-Type: application/json", "-d", body], capture_output=True, text=True)
        if r.stdout.strip() == "200" and os.path.getsize(path) > 800:
            print("recorded", name, repr(text)); return True
        subprocess.run(["sleep", str(2 + attempt * 3)])
    print("FAILED", name, r.stdout.strip()); return False

def main():
    every = "--all" in sys.argv
    ls = lines()
    assert len(ls) >= 10, f"found only {len(ls)} lines in pranks.ts"
    for text, kind, clip in ls:
        if every or not os.path.exists(os.path.join(AUDIO, clip + ".mp3")):
            # Shouted for the panics and the chant, deadpan-ish for the rest.
            loud = kind in ("panic", "chant")
            record(clip, GROZZ, text.replace("\\'", "'"), {"stability": 0.3 if loud else 0.5, "similarity_boost": 0.8, "style": 0.6 if loud else 0.3})
    if every or not os.path.exists(os.path.join(AUDIO, "tannoy_calm.mp3")):
        record("tannoy_calm", ANNOUNCER, CALM, {"stability": 0.6, "similarity_boost": 0.8})

main()
