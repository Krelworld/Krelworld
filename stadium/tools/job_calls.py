#!/usr/bin/env python3
"""Record Kev ringing Grozz with each of the story's five jobs (src/stadium/jobs.ts JOB_BRIEF), as
v_jb_<job>_<n>.mp3 (44.1 kHz mono, like the coach scene's lines). Kev is "Eastend Steve" down the phone (a narrow
band), Grozz is "KD GROZZ" in the open (ASSET_AND_AUDIO_GUIDE.md). A direction goes in square brackets; keep it to
a few words or it is read out. Only what is missing is made; each take is read back by speech-to-text and printed
beside what was asked for.
  python3 tools/job_calls.py
"""
import json, os, subprocess, urllib.request, uuid
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
AUDIO = os.path.join(ROOT, "assets", "audio")
KEV, GROZZ = "1TE7ou3jyxHsyRehUuMB", "nXDhKLupEAaHUCxelCNx"
K = "chatty, matter of fact, thick East End Cockney"
G = "gravelly thick Cockney, slow on the uptake"
PHONE = "highpass=f=260,lowpass=f=3400,"
CALLS = {
 "tea": [("k", K, "Grozz. That bag I gave you. England's drinks come out of the machine in the yard. Pipe marked HOME."),
         ("g", G + ", working it out", "You want me to drug England."),
         ("k", K + ", patient", "I want England angry. Three Portuguese are minding it. Batter them, pour it in."),
         ("g", G + ", cheerful", "Was gonna batter them anyway.")],
 "in": [("k", K + ", pleased", "Lovely. Now get in the ground. Ticket's forty-five quid off Dodgy Del."),
        ("g", G + ", outraged", "Forty-five quid? For football?"),
        ("k", K, "Flash Nuno's counting sixty out in the open, him and two mates. Help yourself."),
        ("g", G + ", content", "Sorted, then.")],
 "bomb": [("k", K + ", brisk", "One nil. Not enough. Portugal's firm brought a ball that isn't a ball. Fat Zé's holding it."),
          ("g", G + ", baffled", "What is it, then?"),
          ("k", K + ", patient", "It's a bomb, Grozz. Take it off him and drop it down the ball hatch. It comes out on the pitch."),
          ("g", G + ", pleased", "Like a vending machine.")],
 "ref": [("k", K + ", low", "Half-time. That referee's seen all of it and he's writing it down. He's at the bar with his linesmen."),
         ("g", G + ", helpful", "Want me to have a word?"),
         ("k", K + ", flat", "I want him unconscious. The fourth official's a mate of mine. He'll see nothing."),
         ("g", G + ", warm", "Lovely bloke.")],
 "arm": [("k", K + ", brisk", "Last one. England need something to hit with. A lad called Martelo's brought a claw hammer to the football."),
         ("g", G + ", disapproving", "That's not allowed."),
         ("k", K + ", fond", "Take it off him. Pass it over the rail to our lad on the throw-in. He'll know what it's for."),
         ("g", G + ", fond", "Ah, bless him.")],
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
for job, lines in CALLS.items():
    for n, (who, how, text) in enumerate(lines, 1):
        out = os.path.join(AUDIO, f"v_jb_{job}_{n}.mp3")
        if os.path.exists(out): continue
        said = f"[{how}] {text}"; raw = out + ".raw.mp3"
        open(raw, "wb").write(tts(said, KEV if who == "k" else GROZZ)); chars += len(said)
        fx = (PHONE if who == "k" else "") + "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,loudnorm=I=-19:TP=-1.5"
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", raw, "-af", fx, "-ar", "44100", "-ac", "1", "-b:a", "96k", out], check=True)
        os.remove(raw)
        d = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", out], capture_output=True, text=True).stdout.strip()
        print(f"{job} {n} {who} {d}s\n  asked: {text}\n  heard: {heard(out)}", flush=True)
print("characters sent:", chars)
