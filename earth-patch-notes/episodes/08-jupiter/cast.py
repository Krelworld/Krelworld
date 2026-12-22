"""The silly voices. Both lines are ours: no real streamer is quoted, imitated or named."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from concurrent.futures import ThreadPoolExecutor
from epn import eleven, voice
CAST = {                                                                              # name: (voice, seed, line)
    'captain': ('2mltbVQP21Fq8XgIfRQJ', 7, '[panicking, shouting over alarms] Mayday! MAYDAY! This is JUPITER! The KEYS! They are EVERYWHERE!'),
    'caller': ('jcm0A25XPeyOWvAQUhFK', 7, '[outraged, breathless, on the telephone] Hello? POLICE? He took my BRAINROT!'),
}
def one(n):
    v, seed, line = CAST[n]; w = eleven.speak(EP / 'audio/takes', f'take_{n}', line, v, seed=seed, settings={'stability': 0.0}, ep=EP); p = voice.paragraphs(EP, n)[0]
    return f"{n:9s} {len(p[0]) / 48000:.2f}s  {' '.join(x[0] for x in voice.heard(w))}"
if __name__ == '__main__':
    with ThreadPoolExecutor(3) as t: [print(x) for x in t.map(one, sys.argv[1:] or CAST)]
