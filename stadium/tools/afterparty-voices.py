"""Record the shouts for the victory film's extra scene (the lads, the two women, the milk): `audio/ev_ap_*.mp3`.
Library and stock voices only; crowd shouts are several voices laid over each other.  python3 tools/afterparty-voices.py"""
import json, os, subprocess, urllib.request
OUT = os.path.join(os.path.dirname(__file__), "..", "assets", "audio")
G, STEVE, CLYDE, HARRY, LUCY, LIZZIE = "nXDhKLupEAaHUCxelCNx", "1TE7ou3jyxHsyRehUuMB", "wyWA56cQNU2KqUW4eCsI", "kOVqQImaJYcrUxZmjqgl", "lcMyyd2HUfFzxdCaC4Ta", "EQx6HGDYjkDpcli6vorJ"
LAD = "[drunk football fan bellowing in a crowd, thick cockney, delighted] "
JOBS = {
    "ev_ap_tits_g": [(G, "[bellowing at the top of his voice, gravelly, thick Cockney, delighted] Get your fucking tits out!")],
    "ev_ap_tits_lads": [(STEVE, LAD + "Get your fucking tits out!"), (CLYDE, LAD + "Get your fucking tits out!"), (HARRY, LAD + "Get your tits out!")],
    "ev_ap_goon": [(LUCY, "[drunk, laughing, shouting over a crowd, Essex accent] Wahey! Go on then!"), (LIZZIE, "[drunk, cackling, shouting over a crowd, cockney] Have a look at these, boys!")],
    "ev_ap_milk_g": [(G, "[bellowing, gravelly, thick Cockney, struck by a brilliant idea] 'Ow about some breast milk!")],
    "ev_ap_milk_lads": [(STEVE, LAD + "Yeah! Breast milk!"), (CLYDE, LAD + "Yeah! Breast milk!"), (HARRY, LAD + "Breast milk! Breast milk!")],
}
SCRONSON = "oCXdm5WkYoKVEdlbPLev"   # Paul - Deep & Warm - Yorkshire (library): Scronson Flabbergast
JOBS2 = {   # 4 Dec: the players' scene (shirts off, chests barred) and Lenny.
    "ev_ap_tops": [(STEVE, "[footballer, drunk on joy, bellowing to his teammates, London accent] Tops off, lads! Tops off for England!")],
    "ev_ap_nay": [(SCRONSON, "[gruff old Yorkshire football manager, thick broad Yorkshire, scandalised, wagging a finger] Nay, lads, nay. Cover thi chests. There's bairns watchin'.")],
    "ev_ap_covered": [(STEVE, "[footballer, puzzled, sincere, London accent] They are covered, gaffer.")],
    "ev_ap_carryon": [(SCRONSON, "[gruff old Yorkshire football manager, thick broad Yorkshire, peering, satisfied] Aye. So they are. Carry on, then.")],
    "ev_ap_lenny": [(CLYDE, "[a man inside a mascot costume, muffled, relentlessly cheerful children's-TV voice] Well done, everybody! Lenny loves you all!")],
}
import sys
if len(sys.argv) > 1: JOBS = {k: v for k, v in {**JOBS, **JOBS2}.items() if k in sys.argv[1:]}
def tts(text, voice):
    body = json.dumps({"inputs": [{"text": text, "voice_id": voice}], "model_id": "eleven_v3", "settings": {"stability": 0.5}}).encode()
    req = urllib.request.Request("https://api.elevenlabs.io/v1/text-to-dialogue?output_format=mp3_44100_64", data=body, headers={"xi-api-key": "dummy", "Content-Type": "application/json"}, method="POST")
    return urllib.request.urlopen(req, timeout=180).read()
for name, takes in JOBS.items():
    parts = []
    for i, (v, t) in enumerate(takes):
        p = os.path.join(OUT, f"{name}.{i}.raw.mp3"); open(p, "wb").write(tts(t, v)); parts.append(p)
    ins = sum((["-i", p] for p in parts), [])
    trim = "silenceremove=start_periods=1:start_threshold=-45dB"
    if len(parts) == 1: fc = f"[0:a]{trim},loudnorm=I=-16:TP=-1.5[o]"
    else: fc = "".join(f"[{i}:a]{trim},adelay={i * 70}|{i * 70}[a{i}];" for i in range(len(parts))) + "".join(f"[a{i}]" for i in range(len(parts))) + f"amix=inputs={len(parts)}:normalize=0,loudnorm=I=-16:TP=-1.5[o]"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", *ins, "-filter_complex", fc, "-map", "[o]", "-ar", "24000", "-ac", "1", "-b:a", "48k", os.path.join(OUT, name + ".mp3")], check=True)
    for p in parts: os.remove(p)
    print("ok", name, flush=True)
if len(sys.argv) > 1: sys.exit(0)
body = json.dumps({"text": "liquid squirting and spraying in jets onto people, splashing, wet, comic", "duration_seconds": 3.0, "prompt_influence": 0.5}).encode()
req = urllib.request.Request("https://api.elevenlabs.io/v1/sound-generation", data=body, headers={"xi-api-key": "dummy", "Content-Type": "application/json"}, method="POST")
raw = os.path.join(OUT, "evs_squirt.raw.mp3"); open(raw, "wb").write(urllib.request.urlopen(req, timeout=180).read())
subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", raw, "-af", "loudnorm=I=-18:TP=-1.5", "-ar", "24000", "-ac", "1", "-b:a", "48k", os.path.join(OUT, "evs_squirt.mp3")], check=True); os.remove(raw); print("ok evs_squirt")
