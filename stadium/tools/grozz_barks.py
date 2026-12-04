#!/usr/bin/env python3
"""Record more of what Grozz shouts in a fight (owner, 2 Dec: "vile ones taking vindictive glee in what he's doing"),
and add them to assets/audio/pcvoices.json. His own voice ("KD GROZZ", the voice of the opening and of his other
barks), the newer model with a direction in brackets; each line once (the strained falsetto takes for a dress
were dropped on 4 Dec: his own voice in a dress too). Only what is missing is made.
  python3 tools/grozz_barks.py
"""
import json, os, re, subprocess, urllib.request
ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
AUDIO = os.path.join(ROOT, "assets", "audio"); BANK = os.path.join(AUDIO, "pcvoices.json")
GROZZ = "nXDhKLupEAaHUCxelCNx"
D = "bellowing, gleeful, vindictive, gravelly thick Cockney"
SPK = "gleeful, sneering, gravelly thick Cockney, under his breath"
LINES = {
 "strike": [("'Ave a bit of that, you soppy cunt!", D), ("Go on, cry about it!", D + ", mocking"), ("That's your nose gone, sweetheart!", D), ("I've 'ad dinners 'arder than you!", D + ", laughing"),
            ("Tell your mum I said 'ello!", D), ("Oh, I'm enjoyin' this!", "delighted, breathless, gravelly thick Cockney"), ("Bleed, you cunt! Bleed!", D), ("That's for lookin' at me!", D),
            ("Come 'ere, I ain't finished!", D), ("You'll be eatin' through a straw, son!", D + ", laughing"), ("I could do this all fuckin' day!", D + ", laughing"), ("Who's a pretty boy now, eh?", D + ", mocking")],
 "ko": [("Lights out, princess.", "smug, gravelly thick Cockney, pleased with himself"), ("Look at 'im. Pathetic.", "sneering, gravelly thick Cockney"), ("'E's dribblin'! Look, 'e's dribblin'!", "laughing, delighted, gravelly thick Cockney"),
        ("Stay there. Think about what you've done.", "smug, gravelly thick Cockney"), ("Another one! Who's countin'? I am!", D + ", laughing"), ("Dream about me, you cunt.", "low, smug, gravelly thick Cockney")],
 "snap": [("Ooh, 'ear that? That's a good one!", "delighted, gravelly thick Cockney"), ("That ain't meant to bend that way! It does now!", D + ", laughing"), ("Snap! Like a fuckin' breadstick!", D + ", laughing"),
          ("You won't be wankin' with that!", D + ", laughing"), ("'Op it, you cunt! Go on, 'op!", D + ", mocking"), ("Scream louder, I can't 'ear ya!", D), ("That's your football career done, son!", D + ", laughing"),
          ("Listen to that crunch. Beautiful.", "savouring it, low, gravelly thick Cockney"), ("One more for luck!", D), ("I love that noise. I fuckin' love it.", "savouring it, breathless, gravelly thick Cockney")],
 "rip": [("Come 'ere, 'andsome! Off it comes!", D + ", straining"), ("'Ead's off! 'Is fuckin' 'ead's off!", "bellowing, amazed and delighted, gravelly thick Cockney"), ("Look at me when I'm talkin' to ya! Ha!", D + ", laughing"),
         ("Ooh, it's still blinkin'!", "delighted, fascinated, gravelly thick Cockney"), ("I'm keepin' that. That's goin' on the mantelpiece.", "pleased, matter of fact, gravelly thick Cockney"),
         ("Twist and pull! Like a bottle of pop!", D + ", straining then triumphant"), ("Where's your 'ead at, mate? Oh! 'Ere it is!", D + ", mocking, laughing"), ("Got your nose! And the rest!", D + ", laughing")],
 "throwhead": [("'Eads up!", D), ("Catch, you cunt!", D), ("'Ere, 'e wants a word with ya!", D + ", laughing"), ("On me 'ead, son! Ha ha ha!", D + ", laughing"), ("Say 'ello to your mate!", D), ("'Eader! Go on, 'ead it!", D + ", laughing")],
 "stomp": [("Like poppin' a spot!", D + ", laughing"), ("Mind the shoes, you cunt!", D), ("That's goin' in the scrapbook!", D + ", laughing")],
 "knife": [("In she goes! Ha!", D), ("'Old that for me, would ya?", D + ", laughing"), ("That's your dinner comin' out, that is!", D + ", laughing"), ("Smile for me! No, wider!", D + ", mocking"),
           ("Ear to ear, you cunt! Ear to fuckin' ear!", D), ("Ooh, look at it go! Like a fuckin' fountain!", "delighted, fascinated, gravelly thick Cockney"), ("Right in the thinkin' bit!", D + ", laughing"),
           ("Keep that in there, it suits ya!", D + ", laughing"), ("Shh, shh, shh. Nearly done.", "low, soothing, pleased with himself, gravelly thick Cockney"), ("Carvin' the Sunday roast!", D + ", laughing"),
           ("Sharp, innit? I done it meself!", "proud, gleeful, gravelly thick Cockney"), ("'Ave a shave, son!", D)],
 "lob": [("Catch this, you cunt!", D), ("'Ave a brick!", D), ("Cop that!", D), ("'Ere's your pint back!", D + ", laughing"), ("Fore!", D), ("Right in the fuckin' teeth!", D + ", laughing"), ("One 'undred and eighty!", "bellowing like a darts caller, gleeful, gravelly thick Cockney"), ("Duck! ...Too late!", D + ", laughing")],
 # Spiking a pipe at the hydration plant (owner, 3 Dec: "a little phrase when he spikes the pump"). By pipe and what goes in.
 "spike_away_filth": [("Enjoy your piss and shit, you fucking foreign cunts.", SPK), ("There you go, lads. Proper English hospitality.", SPK + ", mock-polite"), ("Get that down you, you continental shitbags.", SPK)],
 "spike_away_coke": [("Bit of Bolivian for the Bolivians. Or whoever you are.", SPK), ("Have a bit of that, you greasy bastards.", SPK), ("Go on. Go fucking mental, you foreign wankers.", SPK + ", laughing")],
 "spike_away_tonic": [("Drink up, you foreign ponces.", SPK), ("Cheers, you cunts.", SPK + ", raising an imaginary glass")],
 "spike_away_syrup": [("Night night, you foreign cunts.", SPK + ", sing-song"), ("Sweet dreams, you slags.", SPK)],
 "spike_away_lytes": [("Have a sip of that, you dozy twats.", SPK), ("Electrolytes. Whatever the fuck they are.", "puzzled, then shrugging, gravelly thick Cockney")],
 "spike_home_filth": [("Shit. That's ours. Builds character, that.", "dismayed, then shrugging, gravelly thick Cockney"), ("It's only a bit of shit, lads. Toughen you up.", "reassuring himself, gravelly thick Cockney")],
 "spike_home_coke": [("Proper English breakfast for the lads.", "proud, gravelly thick Cockney"), ("Bit of marching powder. For the boys.", "proud, conspiratorial, gravelly thick Cockney"), ("Go on, lads. Fucking kill 'em.", "low, fierce, gravelly thick Cockney")],
 "spike_home_other": [("Get that down you, lads.", "proud, gravelly thick Cockney"), ("Was that ours? That was ours.", "dawning dismay, gravelly thick Cockney"), ("Brain food, lads.", "proud, gravelly thick Cockney"), ("That's for England, that.", "proud, gravelly thick Cockney")],
 # Drinking a pint from the vat (owner, 4 Dec: "you should be like 'mmm, lovely piss and shit' before projectile vomiting").
 "sewage": [("Mmm. Lovely piss and shit.", "savouring it, smacking his lips, delighted, gravelly thick Cockney"), ("Ooh, that's got body, that 'as. Piss and shit.", "savouring it like a fine wine, gravelly thick Cockney"), ("Mmm. Nutty.", "smacking his lips, thoughtful, gravelly thick Cockney")],
 "gloat": [("Is that all of ya? I've barely started!", D), ("Form a queue, you cunts! One at a time!", D), ("Best day of me fuckin' life!", "bellowing, overjoyed, gravelly thick Cockney"),
           ("This is better than Christmas!", "bellowing, overjoyed, gravelly thick Cockney"), ("England! England! England! ...Who's next?", "chanting, then low and menacing, gravelly thick Cockney")],
}
slug = lambda t: "pc_" + re.sub(r"_+", "_", re.sub(r"[^a-z0-9]", "_", t.lower())).strip("_")[:30]
def tts(text):
    body = json.dumps({"inputs": [{"text": text, "voice_id": GROZZ}], "model_id": "eleven_v3", "settings": {"stability": 0.5}}).encode()
    req = urllib.request.Request("https://api.elevenlabs.io/v1/text-to-dialogue?output_format=mp3_44100_128", data=body, headers={"xi-api-key": "dummy", "Content-Type": "application/json"}, method="POST")
    return urllib.request.urlopen(req, timeout=180).read()
def make(path, said, af):
    raw = path + ".raw.mp3"; open(raw, "wb").write(tts(said))
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", raw, "-af", af, "-ar", "44100", "-ac", "1", "-b:a", "64k", path], check=True); os.remove(raw)
bank = json.load(open(BANK)); chars = 0
TRIM = "silenceremove=start_periods=1:start_threshold=-45dB,loudnorm=I=-15:TP=-1.5"
for kind, lines in LINES.items():
    pool = bank.setdefault(kind, [])
    for text, how in lines:
        clip = slug(text)
        if not any(p[1] == clip for p in pool): pool.append([text, clip])
        # (No lady's take any more: owner, 4 Dec, his own voice in a dress too. tools/grozz_drag.py has what he says in one.)
        for suffix, said, af in (("", f"[{how}] {text}", TRIM),):
            path = os.path.join(AUDIO, clip + suffix + ".mp3")
            if os.path.exists(path): continue
            for attempt in range(3):
                try: make(path, said, af); chars += len(said); print("ok", clip + suffix, flush=True); break
                except Exception as e: print("  retry", clip + suffix, str(e)[:120])
json.dump(bank, open(BANK, "w"), indent=1, ensure_ascii=False)
print("characters sent:", chars, "| pools:", {k: len(v) for k, v in bank.items()})
