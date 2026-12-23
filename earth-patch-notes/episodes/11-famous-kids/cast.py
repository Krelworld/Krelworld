"""The silly voices. Apart from Santa's request (reported speech) and the dubbing test, every line is a real quotation, performed.
None of these voices is, or is meant to sound like, the person quoted. Each take lives in its chapter's folder."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from concurrent.futures import ThreadPoolExecutor
from epn import eleven, voice
KW, PIP, AXELL, JOE, KING, OPERA, PAPER, CHIEF, OLD, AUNT = 'TkqzJD8QNyqZ1XpaArZq', 'jcm0A25XPeyOWvAQUhFK', '2mltbVQP21Fq8XgIfRQJ', '0lp4RIz96WD1RUtvEu3Q', 'yHZiaeCPxCoDLpLaxfav', 'hKe4P7fnKfXsAMpy3bvD', 'TKpCosjBhFyhPuAqj7vL', 'z1BeuDf0Zuz95yNORKlH', 'pqHfZKP75CvOlQylNhV4', '3HCsOhirtjbPmdcSOPBt'
CAST = {                                                                              # name: (voice, seed, line)
    'c2/barr': (PIP, 7, '[scholarly, astonished, thrilled] A favourite CAT came in! Upon which, he IMMEDIATELY left his harpsichord!'),
    'c3/jordan': (AUNT, 7, '[grand weary actress, huge sigh] Oh, for the days... of King HEROD!'),
    'c3/north': (KING, 7, '[awestruck, booming] He, and BUONAPARTE... divide the WORLD!'),
    'c4/crum': (KW, 7, '[proud showman, booming, slightly shifty] She is TEN years of age, sir! Not a DAY!'),
    'c4/flu': (JOE, 7, '[old man, chuckling, very proud] I had the FLU, in New York... and it pushed the PRESIDENT off the front pages!'),
    'c4/step': (PAPER, 7, '[outraged, shouting] EVERY dollar a kid earns, before he is twenty-one, belongs to his PARENTS!'),
    'c5/greene': (CHIEF, 7, '[dry, sour, world-weary] The owners of a child star are like LEASEHOLDERS. Their property diminishes in value... EVERY year.'),
    'c5/priest': (OPERA, 7, '[Italian accent, solemn, long suspicious pause] Hmmm. [grandly] Obviously... she is NOT!'),
    'c5/santa': (OLD, 7, '[starstruck, breathless, shy] Could I... have your AUTOGRAPH?'),
    'c6/sales': (AXELL, 7, '[slick, excited advert voice] YouTube is TODAY\'S LEADER... in reaching children, age SIX to ELEVEN!'),
    'c7/es': (OPERA, 7, '[dramatic telenovela, sobbing] ¡Esta película trata sobre niños FAMOSOS!'),
    'c7/de': (KW, 7, '[stern, booming German] Dieser Film handelt von BERÜHMTEN Kindern!'),
    'c7/id': (AUNT, 7, '[very cheerful, sing-song Indonesian] Film ini tentang anak-anak TERKENAL!'),
    'c8/mall': (AUNT, 11, '[relentlessly cheerful shop announcer, slightly out of breath] Today\'s event saw an INCREDIBLE turnout!'),
    'c9/sum': (PIP, 7, '[muttering, counting on his fingers] Eight years... and FIVE months.'),
}
def one(k):
    v, seed, line = CAST[k]; c, n = k.split('/'); w = eleven.speak(EP / c / 'audio/takes', f'take_{n}', line, v, seed=seed, settings={'stability': 0.0}, ep=EP)
    p = voice.paragraphs(EP / c, n)[0]; return f"{k:11s} {len(p[0]) / 48000:.2f}s  {' '.join(x[0] for x in voice.heard(w))}"
if __name__ == '__main__':
    with ThreadPoolExecutor(3) as t: [print(x) for x in t.map(one, sys.argv[1:] or CAST)]
