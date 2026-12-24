"""The silly voice. It is imagined, and it is nobody real: it is a tin of paint, standing in for a character we cannot show.
Nobody in this film is impersonated. The take lives in its chapter's folder."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from concurrent.futures import ThreadPoolExecutor
from epn import eleven, voice
KW, AXELL, JOE, KING, OLD = 'TkqzJD8QNyqZ1XpaArZq', '2mltbVQP21Fq8XgIfRQJ', '0lp4RIz96WD1RUtvEu3Q', 'yHZiaeCPxCoDLpLaxfav', 'pqHfZKP75CvOlQylNhV4'
CAST = {                                                                              # name: (voice, seed, line)
    'c4/tin': (OLD, 7, '[low, friendly, wordless grunt, muffled as if from inside a metal tin] Hrrrmm. [a second, pleased grunt] Mm-hmm!'),
}
def one(k):
    v, seed, line = CAST[k]; c, n = k.split('/'); w = eleven.speak(EP / c / 'audio/takes', f'take_{n}', line, v, seed=seed, settings={'stability': 0.0}, ep=EP)
    p = voice.paragraphs(EP / c, n)[0]; return f"{k:11s} {len(p[0]) / 48000:.2f}s  {' '.join(x[0] for x in voice.heard(w))}"
if __name__ == '__main__':
    with ThreadPoolExecutor(3) as t: [print(x) for x in t.map(one, sys.argv[1:] or CAST)]
