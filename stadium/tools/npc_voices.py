#!/usr/bin/env python3
"""The anonymous English NPCs' recorded lines, recast (owner, 4 Dec: "change the NPC players voices so that they're all
some variant of gruff/cockney or regional northern English. Some are sounding too middle class").

What it records, under the clip names the game already plays (nothing in src/ changes):
  v_<line>, v_<line>_f   the crowd's lines in assets/audio/voices.json (a woman says the `_f` take)
  v_die_a..d (+ _f)      the death screams (stadium.ts picks the letter by the victim's id)
  stw_<line>_a / _b      the stewards' pool in assets/audio/stwlines.json (stadium.ts picks a or b by the steward's id,
                         so steward A is always one voice and steward B the other)
  stw_* singles          the stewards' fixed lines in audio.ts CLIPS (detector, face match, cover-up, knife...)
  armed_police, stw_copy the police (the armed shout and the radio's answer)
  gh_*                   the man through the hole in the pub cubicle (src/view/hole.ts)
Not here: Grozz, Shezleigh, Kev, Scronson, the tannoy, the commentators, the evening, the opening, the captains.

The game picks a clip by what is said (and man or woman), not by who says it, so a voice is fixed per KIND of line:
everyone hurt sounds like one man, everyone gobbing off like another. One NPC can still change voice between two
kinds of line (hit, then dying); only the stewards (a/b) and the death screams follow the speaker.

Every take is read back by speech-to-text and made again (up to four tries) if the words are wrong. Each file keeps
the sample rate, bit rate and loudness of the clip it replaced (measured the first time, kept in npc_voices.rec.json),
so it sits in the mix where the old one did. A line whose voice, direction or words change here is made again; the
rest are left alone.  Library voices only (added to the account), plus two of the account's own designed voices.
  python3 tools/npc_voices.py            (make what has changed)
  python3 tools/npc_voices.py --dry      (list what would be made, and the characters it would cost)
"""
import concurrent.futures as cf, difflib, json, os, re, shutil, subprocess, sys, tempfile, threading, urllib.request, uuid
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
AUDIO = os.path.join(ROOT, "assets", "audio")
REC = os.path.join(AUDIO, "npc_voices.rec.json")

# The cast (4 Dec). Library voices unless marked.
JIM = "sQGQZsvZ9uPuxtTy1uNh"      # "Jim - Cockney London": old, rough East End. Steward A and the stewards' fixed lines.
JAY = "c8MZcZcr0JnMAwkwnTIu"      # "Jay - Proper Mancunian": rough, middle-aged Manc. Steward B.
DAVE = "0m71kiyu84bdUcKDzG0L"     # "Dave": gritty North London / Essex. Men gobbing off and squaring up.
PETER = "xg0VZEBjTXUQKKWLnC3h"    # "Peter - Geordie Accent". Men watching a fight, witnesses.
MATT = "m3ERpbBFjTAqD5PJozID"     # "Matthew Paul - Scouse, Liverpool". Men who have been hit.
NORTH = "7rQX8r6PVq3gfJ8rZzyE"    # "John North - Northern Englishman": slightly gruff. Pub talk, the naked man, lech replies.
HARRY = "kOVqQImaJYcrUxZmjqgl"    # "Harry": young East London / Essex. The men leering at Grozz in the dress.
BOB = "DfE5EkknFF950NR6OMui"      # "Bob": middle-aged Cockney cheeky chappy. The man through the hole.
OFFICER = "PweKxOCw421kbKdSaA5S"  # "KW OFFICER 1" (the account's own designed voice): flat northern firearms officer. Police.
LIZZIE = "EQx6HGDYjkDpcli6vorJ"   # "Lizzie - Cockney Character": women gobbing off, squaring up, telling Grozz where to go.
MANC_F = "AGzIaZS67G9SQwS3IsYg"   # "KW pub_f_manc" (the account's own designed voice): loud, gobby Manc woman. Women hurt, the naked man.
KIRSTY = "3HCsOhirtjbPmdcSOPBt"   # "Kirsty - Sassy Yorkshire Lass": women watching, witnesses, pub talk.

# Kinds of line: (man's voice, woman's voice, accent word, default direction). Keep directions to a few words: a long
# one gets read out.
KINDS = {
    "hurt":   (MATT, MANC_F, "Scouse", "in pain, shouting"),
    "watch":  (PETER, KIRSTY, "Geordie", "shouting, excited"),
    "banter": (NORTH, KIRSTY, "Northern", "chatty, a bit drunk"),
    "fight":  (DAVE, LIZZIE, "Cockney", "aggressive, shouting"),
    "lech":   (NORTH, LIZZIE, "Northern", "disgusted, furious"),
    "naked":  (NORTH, MANC_F, "Northern", "shocked, shouting"),
    "leer":   (HARRY, MANC_F, "Cockney", "leery, drunk"),
    "gob":    (DAVE, LIZZIE, "Cockney", "sneering, shouting"),
}
# The woman's accent word where it differs from the man's.
F_ACCENT = {MANC_F: "Mancunian", KIRSTY: "Yorkshire", LIZZIE: "Cockney"}
# voices.json lines by kind, with a direction where the default is wrong.
LINES = {
    "hurt": {"My nose! My fucking nose!": "", "Ow! You mad bastard!": "", "What the fuck was that for?": "in pain, furious",
             "Jesus Christ!": "shocked", "Ugh... my teeth...": "groaning, in pain", "You're dead, mate. Dead!": "furious, in pain",
             "Aaargh!": "screams in pain", "My head! My fucking head!": "", "Help! Somebody help!": "panicking, shouting"},
    "watch": {"This is going on TikTok.": "laughing", "Get it, get it!": "", "Are you filming this?": "excited",
              "FIGHT! FIGHT!": "", "Go on, son!": "", "Leave it, he's not worth it!": "urgent, shouting", "Ooooh!": "wincing",
              "He's sparko!": "laughing", "Fucking hell!": "shocked", "Jesus! Leave it!": "urgent, shouting",
              "I'm not getting involved.": "nervous, muttering", "Oi! Somebody stop him!": "", "Oi! Did you see that?": "shocked",
              "Right. I'm telling the stewards.": "indignant", "STEWARD! Where's a steward?": "", "Didn't see nothing, mate.": "shifty, muttering"},
    "banter": {"Two-nil England. Easy.": "", "Whose round is it?": "", "My missus thinks I'm at work.": "", "Ten pints and a kebab, that's the plan.": "",
               "I've got a good feeling about today.": "", "Did you see the price of a pint in there?": "outraged", "Penalties. It's always bloody penalties.": "gloomy",
               "It's coming home!": "singing out, drunk", "Their keeper's a clown.": "", "I'm not even drunk yet.": "", "Ref's a wrong'un, I can tell.": "",
               "We go again, lads.": "rousing"},
    "fight": {"Fuckin' 'ave that!": "", "You cunt!": "", "Come on then, you fat cunt!": "", "Have some of that!": "", "You what?!": "", "Come on then!": ""},
    "lech": {"Piss off, you fat creep!": "", "In your dreams, baldy.": "sneering", "Touch me and I'll have your bollocks off.": "menacing",
             "Ew. Get away from me.": "disgusted", "Oi! My fella's gonna batter you!": "", "Did you just slap me?": "outraged"},
    "naked": {"He's got his willy out!": "", "He's a pervert!": "", "Put it away, you dirty bastard!": "", "Is that it?!": "mocking, laughing",
              "Mate! MATE! Your knob's out!": "", "Legend! Absolute legend!": "delighted, cheering", "Eurgh! Put it away!": "disgusted",
              "Is that a chipolata?": "mocking", "Pervert! PERVERT!": ""},
    "leer": {"Alright, darlin'? Big girl, aren't ya?": "", "Phwoar. I like 'em with a bit of meat on 'em.": "", "Smile, love. Might never happen.": "",
             "Give us a twirl, sweetheart.": "", "Here, gorgeous, let me buy you a drink.": "", "Cor, you've got shoulders on you, love. I like that.": "",
             "Come here, you. Don't be shy.": "", "Ooh, what's under that dress then?": "", "Go on, just a little squeeze.": "",
             "Frigid cow!": "sulky, sneering", "Fair enough, love. He had that coming.": "laughing", "Good on ya, love! Dirty pervert had it coming!": "cheering"},
}
# The crowd's lip (stadium/chatter.ts GOBS, first made by tools/crowd_gobs.py): read from the source so a new one is cast too.
_src = open(os.path.join(ROOT, "src", "stadium", "chatter.ts")).read()
LINES["gob"] = {t: "" for t in re.findall(r'^  "(.*)",$', _src.split("export const GOBS = [", 1)[1].split("];", 1)[0], re.M)}
# The death screams: (text, man, woman). Noises, so the read-back only has to hear no wrong words.
DIE = {
    "a": ("[screams] AAAAAAARGH! [screams]", DAVE, LIZZIE),
    "b": ("[screaming, terrified] No! No, please, no! [screams]", PETER, MANC_F),
    "c": ("[choking, gurgling on blood, fading] Mum... Mummy...", MATT, KIRSTY),
    "d": ("[blood-curdling shriek of pain] Aaaaaaaaah!", NORTH, LIZZIE),
}
STW_A, STW_B = (JIM, "Cockney"), (JAY, "Mancunian")
STW_HOW = {"Stop wriggling!": "straining, shouting", "Pack it in!": "straining, shouting", "Oi! You!": "shouting", "Oi! Stop right there!": "shouting",
           "Hoy! Come here!": "shouting", "Got you, you little sod.": "straining", "You're nicked, sunshine.": "pleased with himself"}
# The stewards' fixed lines (one clip each, whichever steward says them: steward A's voice) and the police.
SINGLES = {
    "stw_oi": (JIM, "Cockney", "stern, shouting", "Oi! You!"),
    "stw_out": (JIM, "Cockney", "stern, gruff", "Right. Out you go."),
    "stw_pal": (JIM, "Cockney", "stern, gruff", "You can't be in here, pal. Come on."),
    "stw_coming": (JIM, "Cockney", "stern, gruff", "You're coming with me."),
    "stw_wriggle": (JIM, "Cockney", "straining, shouting", "Stop wriggling!"),
    "stw_staff": (JIM, "Cockney", "stern, gruff", "Staff only, mate."),
    "stw_slot": (JIM, "Cockney", "bored, matter of fact", "Right. Penis detector, sir. Pop it in the slot, please."),
    "stw_knob": (JIM, "Cockney", "excited, shouting", "That's him! That's the fat bald fella! It's a match!"),
    "stw_odd": (JIM, "Cockney", "unimpressed, deadpan", "Bit small. Bit hairy. Go on, then."),
    "stw_bar": (JIM, "Cockney", "appalled", "Jesus Christ. Go on through, sir. Go on."),
    "stw_cover": (JIM, "Cockney", "sighing", "Okay. We'll help cover this up for you. Off you go, mate."),
    "stw_cover_dead": (JIM, "Cockney", "horrified, then resigned", "Christ. Right. We never saw nothing. We'll help cover this up for you."),
    "stw_knife": (JIM, "Cockney", "panicking, shouting", "Knife! He's got a knife!"),
    "armed_police": (OFFICER, "Northern", "shouting, commanding", "Armed police! Drop the weapon! Get on the ground!"),
    "stw_copy": (OFFICER, "Northern", "flat, over the radio", "Copy that. On our way."),
    "gh_offer": (BOB, "Cockney", "flirtatious, camp, purring", "Ooh, hello there. Want some fun?"),
    "gh_no": (BOB, "Cockney", "sniffy", "Suit yourself, sweetheart."),
    "gh_yes": (BOB, "Cockney", "delighted", "Ooh, lovely. Here it comes..."),
    "gh_rude": (BOB, "Cockney", "offended, camp", "Well! Rude!"),
    "gh_chop": (BOB, "Cockney", "screaming in agony", "AAAAARGH! You absolute ANIMAL!"),
    "gh_after": (BOB, "Cockney", "shell-shocked, whimpering", "...it's gone... it's actually gone..."),
    "gh_knock": (BOB, "Cockney", "nervous, calling through a wall", "Is somebody there?"),
}
GOOD = 0.85  # how close the read-back must be (a regional "me nose" for "my nose" passes)
NOISE = {"Aaargh!", "Ooooh!", "v_die_a", "v_die_d"}  # vocal noises: the read-back is printed, not judged

def jobs():
    """Every (clip, voice, text sent, words to hear, noise?) this script owns."""
    bank = json.load(open(os.path.join(AUDIO, "voices.json")))
    stw = json.load(open(os.path.join(AUDIO, "stwlines.json")))
    kind_of = {t: k for k, ls in LINES.items() for t in ls}
    out = []
    for t, clip in bank.items():
        k = kind_of.get(t)
        if not k: print("not cast (left alone):", repr(t)); continue
        m, f, acc, how = KINDS[k]; how = LINES[k][t] or how
        for name, voice, a in ((clip, m, acc), (clip + "_f", f, F_ACCENT[f])):
            if os.path.exists(os.path.join(AUDIO, name + ".mp3")) or name in RECS:
                out.append((name, voice, f"[{how}, {a}] {t}", t, t in NOISE))
    for k, (t, m, f) in DIE.items():
        for name, voice in ((f"v_die_{k}", m), (f"v_die_{k}_f", f)):
            out.append((name, voice, t, re.sub(r"\[[^\]]*\]", "", t), name[:7] in NOISE))
    for t, clip in stw.items():
        for side, (voice, acc) in (("a", STW_A), ("b", STW_B)):
            out.append((f"{clip}_{side}", voice, f"[{STW_HOW.get(t, 'stern, gruff')}, {acc}] {t}", t, False))
    for name, (voice, acc, how, t) in SINGLES.items():
        out.append((name, voice, f"[{how}, {acc}] {t}", t, False))
    return out

def tts(text, voice):
    body = json.dumps({"inputs": [{"text": text, "voice_id": voice}], "model_id": "eleven_v3", "settings": {"stability": 0.5}}).encode()
    req = urllib.request.Request("https://api.elevenlabs.io/v1/text-to-dialogue?output_format=mp3_44100_128", data=body, headers={"xi-api-key": "dummy", "Content-Type": "application/json"}, method="POST")
    return urllib.request.urlopen(req, timeout=180).read()
def heard(path):
    b = uuid.uuid4().hex
    data = (f"--{b}\r\nContent-Disposition: form-data; name=\"model_id\"\r\n\r\nscribe_v1\r\n--{b}\r\nContent-Disposition: form-data; name=\"file\"; filename=\"a.mp3\"\r\nContent-Type: audio/mpeg\r\n\r\n").encode() + open(path, "rb").read() + f"\r\n--{b}--\r\n".encode()
    req = urllib.request.Request("https://api.elevenlabs.io/v1/speech-to-text", data=data, headers={"xi-api-key": "dummy", "Content-Type": f"multipart/form-data; boundary={b}"}, method="POST")
    return json.load(urllib.request.urlopen(req, timeout=180)).get("text", "")
def words(t):
    t = re.sub(r"\[[^\]]*\]|\([^)]*\)", " ", t.lower()).replace("'", "").replace("’", "")
    t = re.sub(r"\b(fuckin|fucking)\b", "fucking", t)
    return " ".join(re.sub(r"[^a-z0-9 ]+", " ", t).split())
def score(want, got): return difflib.SequenceMatcher(None, words(want), words(got)).ratio()
def probe(path):
    """(sample rate, kbit/s, mean dB) of a clip."""
    sr, br = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "a:0", "-show_entries", "stream=sample_rate,bit_rate", "-of", "csv=p=0", path], capture_output=True, text=True, check=True).stdout.strip().split(",")[:2]
    return int(sr), max(32, round(int(br) / 1000 / 16) * 16), mean_db(path)
def mean_db(path):
    e = subprocess.run(["ffmpeg", "-nostats", "-i", path, "-af", "volumedetect", "-f", "null", "-"], capture_output=True, text=True).stderr
    return float(re.search(r"mean_volume: (-?[0-9.]+) dB", e).group(1))
TRIM = "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse"
def finish(raw, out, fmt, tmp):
    """Trim the silence, bring it to the old clip's level (peaks held under -1 dB), and encode as the old one was."""
    sr, kb, db = fmt
    trimmed = os.path.join(tmp, "t.wav")
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", raw, "-af", TRIM, "-ac", "1", trimmed], check=True)
    gain = db - mean_db(trimmed)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", trimmed, "-af", f"volume={gain:.2f}dB,alimiter=limit=0.89:level=false", "-ar", str(sr), "-ac", "1", "-b:a", f"{kb}k", out], check=True)

lock = threading.Lock(); chars = 0; bad = []
def make(job, dry):
    global chars
    name, voice, said, want, noise = job
    out = os.path.join(AUDIO, name + ".mp3")
    old = RECS.get(name, {})
    if old.get("voice") == voice and old.get("said") == said and os.path.exists(out): return
    if dry:
        with lock: chars += len(said); print("would make", name, "|", said)
        return
    fmt = old.get("fmt") or (list(probe(out)) if os.path.exists(out) else [24000, 48, -17.0])
    with tempfile.TemporaryDirectory() as tmp:
        best = None
        for attempt in range(4):
            raw = os.path.join(tmp, "raw.mp3"); open(raw, "wb").write(tts(said, voice))
            with lock: chars += len(said)
            take = os.path.join(tmp, f"take{attempt}.mp3"); finish(raw, take, fmt, tmp)
            got = heard(take); s = 1.0 if noise and all(re.fullmatch(r"[aeiouhgrw]+", w) for w in words(got).split()) else score(want, got)
            if not best or s > best[0]: best = (s, take, got)
            if s >= GOOD: break
        s, take, got = best
        shutil.copy(take, out)
    with lock:
        RECS[name] = {"voice": voice, "said": said, "fmt": fmt, "heard": got, "match": round(s, 2), "takes": attempt + 1}
        json.dump(RECS, open(REC, "w"), indent=1, ensure_ascii=False)
        flag = "" if s >= GOOD else "   <-- WORDS WRONG ON EVERY TAKE"
        if flag: bad.append(name)
        print(f"{name} ({attempt + 1} take{'s' if attempt else ''}, {s:.2f})\n  asked: {want}\n  heard: {got}{flag}", flush=True)

RECS = json.load(open(REC)) if os.path.exists(REC) else {}
if __name__ == "__main__":
    dry = "--dry" in sys.argv
    todo = jobs()
    with cf.ThreadPoolExecutor(4) as ex:
        for f in [ex.submit(make, j, dry) for j in todo]: f.result()
    print(len(todo), "clips owned;", "characters sent:", chars, ("; words wrong: " + ", ".join(bad)) if bad else "")
