"""The silly voices. The phone's lines are imagined, and the film says so. The others are quoted from Chaucer and the City's records, performed.
None of these voices is, or is meant to sound like, the person quoted. Each take lives in its chapter's folder."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from concurrent.futures import ThreadPoolExecutor
from epn import eleven, voice
KW, AXELL, JOE, KING, OLD = 'TkqzJD8QNyqZ1XpaArZq', '2mltbVQP21Fq8XgIfRQJ', '0lp4RIz96WD1RUtvEu3Q', 'yHZiaeCPxCoDLpLaxfav', 'pqHfZKP75CvOlQylNhV4'
CAST = {                                                                              # name: (voice, seed, line)
    'c1/phone': (AXELL, 7, '[relentlessly cheerful assistant, beaming] Step ONE! Predict... an ECLIPSE!'),
    'c2/yeoman': (OLD, 7, '[wheezing, sooty, thoroughly fed up old man] It will us make BEGGARS... at the LAST!'),
    'c3/warde': (JOE, 7, '[roaring like a man with no tongue, theatrical, terrible acting] THIS... is the TONGUE... of John WAAARDE!'),
    'c6/phone': (AXELL, 7, '[relentlessly cheerful assistant, delighted with itself] FUN fact! He had a CAT!'),
    'c9/phone': (AXELL, 11, '[small, quiet, honest voice, a little embarrassed] I\'ve... looked again. There was no CAT.'),
}
def one(k):
    v, seed, line = CAST[k]; c, n = k.split('/'); w = eleven.speak(EP / c / 'audio/takes', f'take_{n}', line, v, seed=seed, settings={'stability': 0.0}, ep=EP)
    p = voice.paragraphs(EP / c, n)[0]; return f"{k:11s} {len(p[0]) / 48000:.2f}s  {' '.join(x[0] for x in voice.heard(w))}"
if __name__ == '__main__':
    with ThreadPoolExecutor(3) as t: [print(x) for x in t.map(one, sys.argv[1:] or CAST)]
