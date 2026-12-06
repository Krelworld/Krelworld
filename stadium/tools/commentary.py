#!/usr/bin/env python3
"""Record the match commentary (WP6; recast for Stage 3, WP10c).

Reads assets/audio/commentary.json (the line bank: "A: ... | B: ..."), and for every utterance that has no
recording in its speaker's current voice asks ElevenLabs for one. A recording is named from the speaker and the
words (the same sum as clipId() in src/football/booth.ts), so editing a line makes a new recording and leaves the
rest alone. assets/audio/commentary.rec.json says which voice made each recording and what speech-to-text heard
in it, so changing VOICES re-records everything that voice says, and a stopped run picks up where it left off.
Every take is read back by speech-to-text; a take whose words come back wrong is made again (up to three takes,
the closest kept). Then writes assets/audio/commentary.dur.json: how long each one lasts.

  python3 tools/commentary.py --dry      what would be recorded, and how many characters it costs
  python3 tools/commentary.py            record what is missing
  python3 tools/commentary.py --prune    also delete recordings no line uses any more
  python3 tools/commentary.py --budget N stop sending text after N characters (takes made again included)
  python3 tools/commentary.py --redo     make again, once more, the recordings whose words never read back right

The key comes from the environment's proxy (any value will do here). Stock or library voices only, used by id
(not added to the account). The speech-to-text model is named by the environment variable KD_STT_MODEL.
"""
import difflib, json, os, re, shutil, subprocess, sys, tempfile, threading, urllib.request, uuid
import concurrent.futures as cf

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "assets", "audio")
# A: Gavin Plinth, the lead. B: Ken Sheepshanks, the co-commentator (docs/stage3-commentators.md). The owner chose
# pair 1 of the samples (docs/stage3-samples/README.md); the settings are the samples'.
VOICES = {"A": "AKvWoJqSJof60xDVs07I",   # "Terry - British male radio host" (library)
          "B": "fGIZlgPQ75MMlvQ6WxgY"}   # "Gerald - Exciting Older Character" (library)
SETTINGS = {"A": {"stability": 0.35, "similarity_boost": 0.8, "style": 0.45},
            "B": {"stability": 0.45, "similarity_boost": 0.8, "style": 0.3}}
FORMAT, KBPS = "mp3_22050_32", 32
REC = os.path.join(ROOT, "commentary.rec.json")
GOOD = 0.85   # how close the read-back must be (a misheard surname passes; a dropped clause does not)
TAKES = 3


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


def tts(who, text, path):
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
    print(f"  FAILED ({r.stdout.strip()}): {text!r} {err!r}", flush=True)
    return False


def heard(path):
    b = uuid.uuid4().hex
    field = lambda k, v: f"--{b}\r\nContent-Disposition: form-data; name=\"{k}\"\r\n\r\n{v}\r\n"
    data = (field("model_id", os.environ["KD_STT_MODEL"]) + field("language_code", "en")
            + f"--{b}\r\nContent-Disposition: form-data; name=\"file\"; filename=\"a.mp3\"\r\nContent-Type: audio/mpeg\r\n\r\n"
            ).encode() + open(path, "rb").read() + f"\r\n--{b}--\r\n".encode()
    err = None
    for attempt in range(4):
        try:
            req = urllib.request.Request("https://api.elevenlabs.io/v1/speech-to-text", data=data, method="POST",
                                         headers={"xi-api-key": "dummy", "Content-Type": f"multipart/form-data; boundary={b}"})
            return json.load(urllib.request.urlopen(req, timeout=180)).get("text", "")
        except Exception as e:
            err = e
            subprocess.run(["sleep", str(2 + attempt * 3)])
    print(f"  speech-to-text failed: {err}", flush=True)
    return ""


ONES = ("zero one two three four five six seven eight nine ten eleven twelve thirteen fourteen fifteen sixteen "
        "seventeen eighteen nineteen").split()
TENS = "_ _ twenty thirty forty fifty sixty seventy eighty ninety".split()


def spoken(n):
    """A number as it is said ("15" is "fifteen", "1966" is "nineteen sixty six"): the lines are written in words and
    speech-to-text writes digits."""
    if n < 20:
        return ONES[n]
    if n < 100:
        return TENS[n // 10] + ("" if n % 10 == 0 else " " + ONES[n % 10])
    if 1100 <= n < 2000 or (2010 <= n < 2100):
        return spoken(n // 100) + " " + ("hundred" if n % 100 == 0 else ("oh " if n % 100 < 10 else "") + spoken(n % 100))
    if n < 1000:
        return ONES[n // 100] + " hundred" + ("" if n % 100 == 0 else " " + spoken(n % 100))
    if n < 1000000:
        return spoken(n // 1000) + " thousand" + ("" if n % 1000 == 0 else " " + spoken(n % 1000))
    return str(n)


def words(t):
    t = re.sub(r"\[[^\]]*\]|\([^)]*\)", " ", t.lower()).replace("'", "").replace("’", "")
    t = re.sub(r"(\d),(\d{3})", r"\1\2", t)
    t = re.sub(r"(\d+)(st|nd|rd|th)\b", r"\1", t)
    t = re.sub(r"\d+", lambda m: " " + spoken(int(m[0])) + " ", t)
    t = re.sub(r"[^a-z ]+", " ", t)
    # "One-nil" read back as "1-0"; "a hundred and fifty" as "150".
    return " ".join({"nil": "zero", "a": "", "and": ""}.get(w, w) for w in t.split())


def score(want, got):
    # Without the spaces: "kick-off" read back as "kickoff" is the same words.
    return difflib.SequenceMatcher(None, words(want).replace(" ", ""), words(got).replace(" ", "")).ratio()


lock = threading.Lock()
sent = 0


def make(cid, who, text, recs, budget):
    """Record one utterance, read it back, make it again if the words are wrong; keep the closest take."""
    global sent
    best, take = None, 0
    with tempfile.TemporaryDirectory() as tmp:
        for take in range(TAKES):
            with lock:
                if sent + len(text) > budget:
                    break
                sent += len(text)
            p = os.path.join(tmp, f"t{take}.mp3")
            if not tts(who, text, p):
                continue
            got = heard(p)
            s = score(text, got)
            if not best or s > best[0]:
                best = (s, take + 1, p, got)
            if s >= GOOD:
                break
        if not best:
            return False
        s, n, p, got = best
        shutil.copy(p, os.path.join(ROOT, cid + ".mp3"))
    with lock:
        recs[cid] = {"who": who, "voice": VOICES[who], "said": text, "heard": got, "match": round(s, 2), "takes": take + 1}
        json.dump(recs, open(REC, "w"), indent=0, sort_keys=True, ensure_ascii=False)
        flag = "" if s >= GOOD else "   <-- WORDS WRONG ON EVERY TAKE"
        if take or flag:
            print(f"{cid} {who} ({take + 1} takes, kept {n}, {s:.2f})\n  asked: {text}\n  heard: {got}{flag}", flush=True)
    return True


def main():
    args = sys.argv[1:]
    bank = json.load(open(os.path.join(ROOT, "commentary.json")))
    utts = utterances(bank)
    recs = json.load(open(REC)) if os.path.exists(REC) else {}
    for r in recs.values():   # (scored again: the comparison may have been taught something since)
        r["match"] = round(score(r["said"], r["heard"]), 2)
    budget = int(args[args.index("--budget") + 1]) if "--budget" in args else 10 ** 9
    redo = "--redo" in args
    missing = {c: u for c, u in utts.items()
               if not os.path.exists(os.path.join(ROOT, c + ".mp3")) or recs.get(c, {}).get("voice") != VOICES[u[0]]
               or (redo and recs[c]["match"] < GOOD)}
    chars = sum(len(t) for _, t in missing.values())
    print(f"{len(utts)} utterances, {len(missing)} to record, {chars} characters (before takes made again)", flush=True)
    if "--dry" not in args and missing:
        if not os.environ.get("KD_STT_MODEL"):
            sys.exit("set KD_STT_MODEL (the speech-to-text model) to read the takes back")
        with cf.ThreadPoolExecutor(4) as ex:
            ok = list(ex.map(lambda kv: make(kv[0], *kv[1], recs, budget), missing.items()))
        print(f"recorded {sum(ok)} of {len(missing)}; {sent} characters sent", flush=True)
    if "--dry" in args:
        return
    for c in list(recs):
        if c not in utts:
            del recs[c]
    json.dump(recs, open(REC, "w"), indent=0, sort_keys=True, ensure_ascii=False)
    bad = sorted(c for c in utts if c in recs and recs[c]["match"] < GOOD)
    if bad:
        print(f"{len(bad)} recordings whose words never read back right:")
        for c in bad:
            print(f"  {c} {recs[c]['who']} ({recs[c]['match']}): {recs[c]['said']}\n      heard: {recs[c]['heard']}")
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
    print(f"{len(dur)} recordings, {sum(dur.values()) / 60:.1f} minutes, "
          f"{sum(os.path.getsize(os.path.join(ROOT, c + '.mp3')) for c in dur) / 1e6:.1f} MB")


main()
