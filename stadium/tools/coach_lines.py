#!/usr/bin/env python3
"""Record lines added to the coach scene of the opening film (src/view/opening.ts, keys c_<k>), as op_c_<k>.mp3
(44.1 kHz mono, 96 kbps, like the scene's first set). Kev is "Eastend Steve", Grozz is "KD GROZZ" (the voices the
scene was made with: ASSET_AND_AUDIO_GUIDE.md), the newer model with a direction in square brackets. Only what is
missing is made; each take is read back by speech-to-text and printed beside what was asked for.
  python3 tools/coach_lines.py
"""
import json, os, subprocess, urllib.request, uuid
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
AUDIO = os.path.join(ROOT, "assets", "audio")
KEV, GROZZ = "1TE7ou3jyxHsyRehUuMB", "nXDhKLupEAaHUCxelCNx"
# (A long direction gets read out: "football coach, a few cans in" was spoken on three takes. Keep it to a few words.)
K = "chatty, matter of fact, thick East End Cockney"
G = "gravelly thick Cockney, slow on the uptake"
LINES = {
 # Faces, and getting at the match itself (owner, 3 Dec).
 "k14": (KEV, K, "Mind you, a uniform only gets you so far. Stewards, coppers, referees: they all know each other's faces."),
 "k15": (KEV, K + ", telling a fond story", "Mate of mine, Terry. Cut the face off a dead linesman, put it on, ran the line all afternoon. Nobody said a word. Got a commendation."),
 "g9": (GROZZ, G + ", amazed", "What, you just cut the face off and wear it?"),
 "k16": (KEV, K + ", as if it were obvious", "He's got to be dead first, obviously. And you want a proper blade. The army surplus shop by the ground sells knives."),
 "g10": (GROZZ, G + ", counting it off on his fingers, pleased with himself", "Kill 'em. Cut the face off. Wear it. Got it."),
 # The ideas, short (owner, 4 Dec: "foreground ... the hydration machine, and things you could put in it ... the ball
 # machine, bribing people, impersonating the ref by killing him, planting things on players, finding drugs/weapons").
 "k20": (KEV, K + ", leaning in", "Listen. You wanna win it? See them pipes in the pub yard where we get off? Hydration plant. One pipe to our dressing room, one to theirs. What goes in, they drink."),
 "g11": (GROZZ, G + ", baffled", "Like what?"),
 "k21": (KEV, K + ", relishing it", "Bit of Charlie off Spliff Ricky, ours run through walls. Or the waste tank round the side of the pub. Pour that down theirs."),
 "k22": (KEV, K, "Next to it, the ball machine. Experimental match balls, fired straight on the pitch. Some of 'em go off."),
 "k23": (KEV, K + ", knowing", "Everyone's got a price. Players, keepers. And the ref takes calls. More you bung him, the further he goes."),
 "k24": (KEV, K + ", as if it were obvious", "Or do the ref yourself. Kill him, cut his face off, wear it. Then you're the ref."),
 "k25": (KEV, K + ", conspiratorial", "Slip something in one of theirs' pockets and ring the Old Bill. Nicked before half-time."),
 "k26": (KEV, K + ", fond", "Army surplus does knives. Get our lads on the gear, put a blade in one's hand, and stand well back."),
 # The start is £50 (owner, 3 Dec): the two lines about his money, made again.
 "g5": (GROZZ, G + ", glum", "I've only got fifty quid."),
 "k9": (KEV, K, "Fifty quid? Ticket office wants sixty. There's a fella called Del does 'em for forty-five, and then you're skint. Or keep your money and get creative. Every daft thing you pull off today, the lads'll have a whip-round. Someone's always filming."),
 "k17": (KEV, K + ", conspiratorial", "Or get at the match itself. What goes in their drinks. What ball they're kicking. Who's got the whistle. Could be you in the black, son. Could be you in the shirt."),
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
    out = os.path.join(AUDIO, f"op_c_{k}.mp3")
    if os.path.exists(out): continue
    said = f"[{how}] {text}"; raw = out + ".raw.mp3"
    open(raw, "wb").write(tts(said, voice)); chars += len(said)
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", raw, "-af", "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,loudnorm=I=-19:TP=-1.5", "-ar", "44100", "-ac", "1", "-b:a", "96k", out], check=True)
    os.remove(raw)
    print(f"{k}\n  asked: {text}\n  heard: {heard(out)}", flush=True)
print("characters sent:", chars)
