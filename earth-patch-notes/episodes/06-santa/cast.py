"""The silly voices. The judge, clerk and grandad lines are the court's own written words (see sources.md), performed.
None of these voices is, or is meant to sound like, the real judge or any other real person."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from concurrent.futures import ThreadPoolExecutor
from epn import eleven, voice
CAST = {                                                                              # name: (voice, seed, line)
    'court': ('TkqzJD8QNyqZ1XpaArZq', 7, '[solemn, booming] A man in a RED suit, with a BIG white beard, who brings presents to children at Christmas time!'),
    'gamer': ('2mltbVQP21Fq8XgIfRQJ', 11, '[excited, shouting] Steal... A... BRAINROT!'),
    'clerk': ('jcm0A25XPeyOWvAQUhFK', 7, '[reading aloud, increasingly baffled] Short and squat, with boxing gloves, and NO visible arms or legs!'),
    'grandad': ('0lp4RIz96WD1RUtvEu3Q', 7, '[wistful, gentle] Those born before the culture of Internet memes.'),
}
def one(n):
    v, seed, line = CAST[n]; w = eleven.speak(EP / 'audio/takes', f'take_{n}', line, v, seed=seed, settings={'stability': 0.0}, ep=EP); p = voice.paragraphs(EP, n)[0]
    return f"{n:7s} {len(p[0]) / 48000:.2f}s  {' '.join(x[0] for x in voice.heard(w))}"
if __name__ == '__main__':
    with ThreadPoolExecutor(3) as t: [print(x) for x in t.map(one, sys.argv[1:] or CAST)]
