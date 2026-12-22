"""ElevenLabs client: narration with character timings, sound effects, music, transcript check."""
import base64, json, subprocess, sys, uuid, urllib.request
from pathlib import Path
from . import net
API = 'https://api.elevenlabs.io/v1'
ROOT = Path(__file__).resolve().parent.parent

def used():
    return net.request('GET', f'{API}/user/subscription')['character_count']

def guard():
    u = used(); cap = json.loads((ROOT / 'budget.json').read_text())['elevenlabs_chars_ceiling']
    if u >= cap: raise SystemExit(f'ElevenLabs budget reached: {u} >= {cap}')
    return u

def speak(folder, name, text, voice, model='eleven_v3', settings=None, seed=1967, ep=None):
    """Writes name.wav (48k mono) and name.json with character alignment. Cached."""
    folder = Path(folder); folder.mkdir(parents=True, exist_ok=True)
    body = {'text': text, 'model_id': model, 'seed': seed, 'voice_settings': settings or {'stability': 0.5}}
    sig = {'voice': voice, **body}; meta = folder / f'{name}.json'
    if meta.exists() and json.loads(meta.read_text())['key'] == net.key(sig): return folder / f'{name}.wav'
    a = guard()
    r = net.request('POST', f'{API}/text-to-speech/{voice}/with-timestamps?output_format=mp3_44100_128', body)
    mp3 = folder / f'{name}.mp3'; mp3.write_bytes(base64.b64decode(r['audio_base64']))
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', str(mp3), '-ar', '48000', '-ac', '1', str(folder / f'{name}.wav')], check=True)
    mp3.unlink(); (folder / f'{name}.words.json').unlink(missing_ok=True)                  # timings belong to the old recording
    meta.write_text(json.dumps({'key': net.key(sig), **sig, 'alignment': r['alignment']}))
    net.ledger(ep or folder, {'service': 'elevenlabs', 'what': f'voice {name}', 'chars': used() - a})
    return folder / f'{name}.wav'

def sfx(folder, name, prompt, seconds=None, influence=0.5, loop=False, ep=None):
    folder = Path(folder); folder.mkdir(parents=True, exist_ok=True)
    body = {'text': prompt, 'prompt_influence': influence, 'model_id': 'eleven_text_to_sound_v2', 'loop': loop}
    if seconds: body['duration_seconds'] = seconds
    meta = folder / f'{name}.json'
    if meta.exists() and json.loads(meta.read_text())['key'] == net.key(body): return
    a = guard()
    b, _ = net.request('POST', f'{API}/sound-generation?output_format=mp3_44100_128', body, raw=True)
    _wav(b, folder / f'{name}.wav')
    meta.write_text(json.dumps({'key': net.key(body), **body}))
    net.ledger(ep or folder, {'service': 'elevenlabs', 'what': f'sfx {name}', 'chars': used() - a})

def music(folder, name, body, ep=None):
    folder = Path(folder); folder.mkdir(parents=True, exist_ok=True)
    meta = folder / f'{name}.json'
    if meta.exists() and json.loads(meta.read_text())['key'] == net.key(body): return
    a = guard()
    b, _ = net.request('POST', f'{API}/music?output_format=mp3_44100_128', body, raw=True)
    _wav(b, folder / f'{name}.wav')
    meta.write_text(json.dumps({'key': net.key(body), 'body': body}))
    net.ledger(ep or folder, {'service': 'elevenlabs', 'what': f'music {name}', 'chars': used() - a})

def _wav(b, path):
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', '-', '-ar', '48000', '-ac', '2', str(path)], input=b, check=True)

def transcribe(wav):
    """Scribe: used to check that the recording says what the script says, and to cross-check timings."""
    r = subprocess.run(['curl', '-sS', '-X', 'POST', f'{API}/speech-to-text', '-F', 'model_id=scribe_v1', '-F', 'language_code=en', '-F', f'file=@{wav}'], capture_output=True, text=True)
    return json.loads(r.stdout)
