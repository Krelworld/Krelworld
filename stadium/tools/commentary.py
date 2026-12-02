#!/usr/bin/env python3
"""Record the match commentary (WP6).

Reads assets/audio/commentary.json (the line bank: "A: ... | B: ..."), and for every utterance that has no
recording yet asks ElevenLabs for one, in the voice of whoever says it. A recording is named from the speaker
and the words (the same sum as clipId() in src/football/booth.ts), so editing a line makes a new recording and
leaves the rest alone. Then writes assets/audio/commentary.dur.json: how long each one lasts.

  python3 tools/commentary.py --dry      what would be recorded, and how many characters it costs
  python3 tools/commentary.py            record what is missing
  python3 tools/commentary.py --prune    also delete recordings no line uses any more
  python3 tools/commentary.py --recast A re-record everything one voice says (after changing VOICES)

The key comes from the environment's proxy (any value will do here). Stock or library voices only.
"""
import json, os, re, subprocess, sys, concurrent.futures as cf

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "audio")
# A: the lead, a relentlessly professional ex-pro. B: the co-commentator, who loses his grip.
VOICES = {"A": "NYC9WEgkq1u4jiqBseQ9",   # "Russell - Dramatic British TV" (library)
          "B": "Fahco4VZzobUeiPqni1S"}   # "Archer - Conversational" (library)
SETTINGS = {"A": {"stability": 0.55, "similarity_boost": 0.8, "style": 0.15},
            "B": {"stability": 0.4, "similarity_boost": 0.8, "style": 0.3}}
FORMAT, KBPS = "mp3_22050_32", 32


def clip_id(who, text):
    h = 0x811C9DC5
    for ch in f"{who}:{text}":
        h ^= ord(ch)
        h = (h * 0x01000193) & 0xFFFFFFFF
    digits, out = "0123456789abcdefghijklmnopqrstuvwxyz", ""
    while True:
        out = digits[h % 36] + out
        h //= 36
        if not h:
            return "cm_" + out


def utterances(bank):
    out = {}
    def add(s):
        for part in re.sub(r"^\s*\[\d\]\s*", "", s).split("|"):
            m = re.match(r"^\s*([AB]):\s*(.+?)\s*$", part)
            if not m:
                sys.exit(f"not 'A: ...' or 'B: ...': {part!r}")
            out[clip_id(m[1], m[2])] = (m[1], m[2])
    for lines in bank["lines"].values():
        for s in lines:
            add(s)
    for s in bank.get("tags", {}).values():
        add(s)
    return out


def record(cid, who, text):
    path = os.path.join(ROOT, cid + ".mp3")
    body = {"text": text, "voice_settings": SETTINGS[who]}
    if os.environ.get("KD_TTS_MODEL"):
        body["model_id"] = os.environ["KD_TTS_MODEL"]
    for attempt in range(4):
        r = subprocess.run(["curl", "-s", "-o", path, "-w", "%{http_code}", "-X", "POST",
                            f"https://api.elevenlabs.io/v1/text-to-speech/{VOICES[who]}?output_format={FORMAT}",
                            "-H", "xi-api-key: dummy", "-H", "Content-Type: application/json", "-d", json.dumps(body)],
                           capture_output=True, text=True)
        if r.stdout.strip() == "200" and os.path.getsize(path) > 800:
            return True
        subprocess.run(["sleep", str(2 + attempt * 3)])
    err = open(path, "rb").read()[:200] if os.path.exists(path) else b""
    if os.path.exists(path):
        os.remove(path)
    print(f"  FAILED {cid} ({r.stdout.strip()}): {err!r}")
    return False


def main():
    args = sys.argv[1:]
    bank = json.load(open(os.path.join(ROOT, "commentary.json")))
    utts = utterances(bank)
    recast = args[args.index("--recast") + 1] if "--recast" in args else None
    missing = {c: u for c, u in utts.items() if not os.path.exists(os.path.join(ROOT, c + ".mp3")) or u[0] == recast}
    chars = sum(len(t) for _, t in missing.values())
    print(f"{len(utts)} utterances, {len(missing)} to record, {chars} characters")
    if "--dry" not in args and missing:
        with cf.ThreadPoolExecutor(4) as ex:
            ok = list(ex.map(lambda kv: record(kv[0], *kv[1]), missing.items()))
        print(f"recorded {sum(ok)} of {len(missing)}")
    if "--prune" in args:
        for f in os.listdir(ROOT):
            if f.startswith("cm_") and f[:-4] not in utts:
                os.remove(os.path.join(ROOT, f)); print("  pruned", f)
    # Constant bit rate: the length is the size.
    dur = {}
    for c in sorted(utts):
        p = os.path.join(ROOT, c + ".mp3")
        if os.path.exists(p):
            dur[c] = round(os.path.getsize(p) * 8 / (KBPS * 1000), 2)
    json.dump(dur, open(os.path.join(ROOT, "commentary.dur.json"), "w"), indent=0, sort_keys=True)
    print(f"{len(dur)} recordings, {sum(dur.values()) / 60:.1f} minutes, {sum(os.path.getsize(os.path.join(ROOT, c + '.mp3')) for c in dur) / 1e6:.1f} MB")


main()
