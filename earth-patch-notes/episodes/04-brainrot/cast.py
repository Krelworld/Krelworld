"""The silly voices. Every historical line is a real quotation (see sources.md); only the delivery is ridiculous.
No voice here is cloned from, or meant to sound like, a real person."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from concurrent.futures import ThreadPoolExecutor
from epn import eleven, voice
CAST = {                                                                              # name: (voice, seed, line)
    'hype': ('2mltbVQP21Fq8XgIfRQJ', 7, '[excited, shouting] Your brain is COOKED!'),
    'king': ('yHZiaeCPxCoDLpLaxfav', 7, '[furious, booming] They will be TIRESOME company!'),
    'poet': ('jcm0A25XPeyOWvAQUhFK', 7, '[sobbing dramatically] Sickly and STUPID German tragedies!'),
    'paper': ('TKpCosjBhFyhPuAqj7vL', 7, '[outraged, shouting] SINFUL waste!'),
    'chief': ('z1BeuDf0Zuz95yNORKlH', 7, '[solemn, then shouting] A VAST wasteland!'),
    'loo': ('hKe4P7fnKfXsAMpy3bvD', 7, '[sings operatically] Brain rot! Brain rot! Braaaain rot!'),
    'hermit': ('pqHfZKP75CvOlQylNhV4', 7, '[whispering, blissful] As refreshing, in its way, as the rustle of leaves.'),
}
def one(n):
    v, seed, line = CAST[n]; w = eleven.speak(EP / 'audio/takes', f'take_{n}', line, v, seed=seed, settings={'stability': 0.0}, ep=EP); p = voice.paragraphs(EP, n)[0]
    return f"{n:7s} {len(p[0]) / 48000:.2f}s  {' '.join(x[0] for x in voice.heard(w))}"
if __name__ == '__main__':
    with ThreadPoolExecutor(3) as t: [print(x) for x in t.map(one, sys.argv[1:] or CAST)]
