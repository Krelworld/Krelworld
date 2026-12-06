#!/usr/bin/env python3
"""Stage 3 (WP10c): record the same few exchanges with each candidate pair of commentator voices, for the owner's ear.

  python3 tools/commentary_samples.py --dry    what it would cost
  python3 tools/commentary_samples.py          record (skips takes already made)

Each utterance is recorded on its own (as the game plays them), then each exchange is joined into one file per pair
with a short breath between the voices: docs/stage3-samples/<pair>_<exchange>.mp3. Library voices only, used by id
(not added to the account: its voice slots are full). The key comes from the environment's proxy (any value will do).
"""
import json, os, re, subprocess, sys

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "docs", "stage3-samples")
PAIRS = {
    "pair1": {"A": "AKvWoJqSJof60xDVs07I",   # "Terry - British male radio host"
              "B": "fGIZlgPQ75MMlvQ6WxgY"},  # "Gerald - Exciting Older Character"
    "pair2": {"A": "nrD2uNU2IUYtedZegcGx",   # "Mark Munroe - British Radio Presenter"
              "B": "0lp4RIz96WD1RUtvEu3Q"},  # "Grandfather Joe - Gentle, warm & wise"
    "pair3": {"A": "9rR45HW0vcBmpCbkc4m9",   # "Nathaniel - Live Football Commentator"
              "B": "ItluBpGWT7OvTHpsgTJY"},  # "Peter Alec"
}
SETTINGS = {"A": {"stability": 0.35, "similarity_boost": 0.8, "style": 0.45},
            "B": {"stability": 0.45, "similarity_boost": 0.8, "style": 0.3}}
# The same three in every pair: a goal, an atrocity, a story beat (the coming-out, the crowd booing). All three are in
# assets/audio/commentary.next.json word for word.
EXCHANGES = {
    "goal": "A: England score! Oh, that is delicious! That is a goal you could serve with a jus! | B: Their first lead in a knockout tie since a wet Tuesday in Turin, Gavin. I've got it on a card.",
    "behead": "A: He's taken his head off! The whole head! Ken, tell me you saw that! | B: First head off at a World Cup since... no. No, I've nothing. I've looked under heads.",
    "comeout": "A: And they've kissed. In the centre circle. And listen to that. The whole ground is booing! | B: Loudest they've been all day, Gavin. Same lot sang all the way through the minute's silence.",
}


def utts(s):
    return [(m[1], m[2]) for m in (re.match(r"^\s*([AB]):\s*(.+?)\s*$", p) for p in s.split("|"))]


def record(voice, who, text, path):
    if os.path.exists(path) and os.path.getsize(path) > 800:
        return
    body = {"text": text, "voice_settings": SETTINGS[who]}
    r = subprocess.run(["curl", "-s", "-o", path, "-w", "%{http_code}", "-X", "POST",
                        f"https://api.elevenlabs.io/v1/text-to-speech/{voice}?output_format=mp3_44100_128",
                        "-H", "xi-api-key: dummy", "-H", "Content-Type: application/json", "-d", json.dumps(body)],
                       capture_output=True, text=True)
    if r.stdout.strip() != "200":
        err = open(path, "rb").read()[:300]
        os.remove(path)
        sys.exit(f"failed {path}: {r.stdout} {err!r}")


def main():
    total = sum(len(t) for s in EXCHANGES.values() for _, t in utts(s)) * len(PAIRS)
    print(f"{len(PAIRS)} pairs x {len(EXCHANGES)} exchanges: {total} characters")
    if "--dry" in sys.argv:
        return
    tmp = os.path.join(OUT, "takes")
    os.makedirs(tmp, exist_ok=True)
    for pair, voices in PAIRS.items():
        for name, s in EXCHANGES.items():
            parts = []
            for i, (who, text) in enumerate(utts(s)):
                p = os.path.join(tmp, f"{pair}_{name}_{i}{who}.mp3")
                record(voices[who], who, text, p)
                parts.append(p)
            # One file per exchange: the lead, 0.35 s of nothing (the booth's breath), the reply.
            out = os.path.join(OUT, f"{pair}_{name}.mp3")
            inputs = sum((["-i", p] for p in parts), [])
            n = len(parts)
            filt = "anullsrc=r=44100:cl=mono,atrim=0:0.35[g];"
            filt += "".join(f"[{i}:a]aformat=sample_rates=44100:channel_layouts=mono[a{i}];" for i in range(n))
            filt += "[a0][g]" + "".join(f"[a{i}]" for i in range(1, n)) + f"concat=n={n + 1}:v=0:a=1[o]"
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *inputs, "-filter_complex", filt, "-map", "[o]",
                            "-b:a", "96k", out], check=True)
            print("  ", os.path.relpath(out))


main()
