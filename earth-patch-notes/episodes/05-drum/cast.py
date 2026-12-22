"""The silly voices. 'ghost' and 'polite' are a translation of the 2025 video's own words (see sources.md), performed.
The neighbour and the alarm are illustrations."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from concurrent.futures import ThreadPoolExecutor
from epn import eleven, voice
CAST = {                                                                              # name: (voice, seed, line)
    'ghost': ('G9pew60qdIAmLWKp8Z4O', 3, '[fast, urgent, menacing] Called for sahur THREE times, and you do not answer? [shouting] It comes to YOUR HOUSE!'),
    'auntie': ('3HCsOhirtjbPmdcSOPBt', 7, '[shouting cheerfully down the street] Sahur! Sahur! Come on, UP you get!'),
    'alarm': ('jcm0A25XPeyOWvAQUhFK', 7, '[panicked, screaming] FIRE! FIRE!'),
    'polite': ('G9pew60qdIAmLWKp8Z4O', 11, '[suddenly friendly and polite] Do share this with any friends who find sahur difficult.'),
}
def one(n):
    v, seed, line = CAST[n]; w = eleven.speak(EP / 'audio/takes', f'take_{n}', line, v, seed=seed, settings={'stability': 0.0}, ep=EP); p = voice.paragraphs(EP, n)[0]
    return f"{n:7s} {len(p[0]) / 48000:.2f}s  {' '.join(x[0] for x in voice.heard(w))}"
if __name__ == '__main__':
    with ThreadPoolExecutor(3) as t: [print(x) for x in t.map(one, sys.argv[1:] or CAST)]
