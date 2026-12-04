#!/usr/bin/env python3
"""Record what the gobby ones shout at Grozz (stadium/chatter.ts GOBS) and the death screams of the people he kills,
each in a man's voice and a woman's (the `_f` take), and add the shouts to assets/audio/voices.json.
Owner, 3 Dec: "make certain NPCs get gobby with Grozz, call him a fat cunt, and to scream etc when you kill them".
Library and stock voices only. Only what is missing is made.
  python3 tools/crowd_gobs.py
"""
import json, os, re, subprocess, urllib.request
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
AUDIO = os.path.join(ROOT, "assets", "audio"); BANK = os.path.join(AUDIO, "voices.json")
STEVE, CLYDE, HARRY, LUCY, LIZZIE = "1TE7ou3jyxHsyRehUuMB", "wyWA56cQNU2KqUW4eCsI", "kOVqQImaJYcrUxZmjqgl", "lcMyyd2HUfFzxdCaC4Ta", "EQx6HGDYjkDpcli6vorJ"
# (Recast 4 Dec by tools/npc_voices.py, which now owns these clips: a new shout made here is in the same voices as the
# rest, "Dave" for a man and "Lizzie" for a woman. The screams below are made, and recast, by npc_voices.py.)
DAVE = "0m71kiyu84bdUcKDzG0L"
MEN, WOMEN = [DAVE], [LIZZIE]
# The lines, as in chatter.ts (the test checks they match).
src = open(os.path.join(ROOT, "src", "stadium", "chatter.ts")).read()
GOBS = re.findall(r'^  "(.*)",$', src.split("export const GOBS = [", 1)[1].split("];", 1)[0], re.M)
# (Short tags: a long direction was sometimes read out as part of the line. Every take is checked by ear-to-text
# afterwards, and a bad one deleted and made again.)
GOB_DIR = "[sneering] [shouting] "
GOB_DIR_F = "[sneering] [shouting] "
DIE = {
    "v_die_a": "[screams] AAAAAAARGH! [screams]",
    "v_die_b": "[screaming, terrified] No! No, please, no! [screams]",
    "v_die_c": "[choking, gurgling on blood, fading] Mum... Mummy...",
    "v_die_d": "[blood-curdling shriek of pain] Aaaaaaaaah!",
}
def slug(t): return "v_" + re.sub(r"[^a-z0-9]+", "_", t.lower()).strip("_")[:32].rstrip("_")
def tts(text, voice):
    body = json.dumps({"inputs": [{"text": text, "voice_id": voice}], "model_id": "eleven_v3", "settings": {"stability": 0.5}}).encode()
    req = urllib.request.Request("https://api.elevenlabs.io/v1/text-to-dialogue?output_format=mp3_44100_64", data=body, headers={"xi-api-key": "dummy", "Content-Type": "application/json"}, method="POST")
    return urllib.request.urlopen(req, timeout=180).read()
def make(name, text, voice):
    out = os.path.join(AUDIO, name + ".mp3")
    if os.path.exists(out): return
    raw = out + ".raw.mp3"; open(raw, "wb").write(tts(text, voice))
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", raw, "-af", "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,loudnorm=I=-16:TP=-1.5", "-ar", "24000", "-ac", "1", "-b:a", "48k", out], check=True)
    os.remove(raw); print("ok", name, flush=True)
bank = json.load(open(BANK))
for i, t in enumerate(GOBS):
    n = slug(t)
    make(n, GOB_DIR + t, MEN[i % len(MEN)]); make(n + "_f", GOB_DIR_F + t, WOMEN[i % len(WOMEN)])
    bank[t] = n
for i, (n, t) in enumerate(DIE.items()):
    make(n, t, MEN[i % len(MEN)]); make(n + "_f", t, WOMEN[i % len(WOMEN)])
json.dump(bank, open(BANK, "w"), indent=0, ensure_ascii=False); open(BANK, "a").write("\n")
print(len(GOBS), "shouts,", len(DIE), "screams")
