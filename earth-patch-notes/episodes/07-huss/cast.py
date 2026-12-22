"""The silly voices. 'reader' is Dictionary.com's own sentence, performed. The rest are our characters, not the original video's voices."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from concurrent.futures import ThreadPoolExecutor
from epn import eleven, voice
AUNT = __import__('re').search(r"'auntie': \('(\w+)'", (EP.parent / '05-drum/cast.py').read_text())[1]
CAST = {                                                                              # name: (voice, seed, line)
    'boy': ('2mltbVQP21Fq8XgIfRQJ', 7, '[breathing hard, rhythmic, determined grunts] Huss! Huss! Huss!'),
    'mayor': ('TkqzJD8QNyqZ1XpaArZq', 7, '[booming, overjoyed, party] Happy BIRTHDAY, little fish!'),
    'reader': ('jcm0A25XPeyOWvAQUhFK', 7, '[very precise, reading aloud, out of breath] Thought to mimic the heavy breathing associated with physical exertion.'),
    'gran': (AUNT, 23, '[sweet old lady, out of breath, exercising hard] HUSS! HUSS! HUSS! [delighted] Ooh, lovely.'),
}
def one(n):
    v, seed, line = CAST[n]; w = eleven.speak(EP / 'audio/takes', f'take_{n}', line, v, seed=seed, settings={'stability': 0.0}, ep=EP); p = voice.paragraphs(EP, n)[0]
    return f"{n:7s} {len(p[0]) / 48000:.2f}s  {' '.join(x[0] for x in voice.heard(w))}"
if __name__ == '__main__':
    with ThreadPoolExecutor(3) as t: [print(x) for x in t.map(one, sys.argv[1:] or CAST)]
