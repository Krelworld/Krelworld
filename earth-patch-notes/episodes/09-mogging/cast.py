"""The silly voices. 'dict' is Collins' own sentence, lightly cut, performed. 'caption' is the one-word caption, in an announcer's voice that imitates nobody. The loaf is ours."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from concurrent.futures import ThreadPoolExecutor
from epn import eleven, voice
CAST = {                                                                              # name: (voice, seed, line)
    'dict': ('jcm0A25XPeyOWvAQUhFK', 7, '[grand, posh, proclaiming] Someone, or something, has made you look a bit RUBBISH, by comparison!'),
    'caption': ('TkqzJD8QNyqZ1XpaArZq', 7, '[booming, enormous, triumphant] MOGGED!'),
    'loaf': ('0lp4RIz96WD1RUtvEu3Q', 7, '[tiny, heartbroken, whispering] I did my best.'),
}
def one(n):
    v, seed, line = CAST[n]; w = eleven.speak(EP / 'audio/takes', f'take_{n}', line, v, seed=seed, settings={'stability': 0.0}, ep=EP); p = voice.paragraphs(EP, n)[0]
    return f"{n:9s} {len(p[0]) / 48000:.2f}s  {' '.join(x[0] for x in voice.heard(w))}"
if __name__ == '__main__':
    with ThreadPoolExecutor(3) as t: [print(x) for x in t.map(one, sys.argv[1:] or CAST)]
