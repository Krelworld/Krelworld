"""The silly voices. The phone's lines are imagined, and the film says so. The others are quoted from the records, performed.
None of these voices is, or is meant to sound like, the person quoted. Each take lives in its chapter's folder."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from concurrent.futures import ThreadPoolExecutor
from epn import eleven, voice
KW, PIP, AXELL, JOE, KING, OPERA, PAPER, CHIEF, OLD, AUNT = 'TkqzJD8QNyqZ1XpaArZq', 'jcm0A25XPeyOWvAQUhFK', '2mltbVQP21Fq8XgIfRQJ', '0lp4RIz96WD1RUtvEu3Q', 'yHZiaeCPxCoDLpLaxfav', 'hKe4P7fnKfXsAMpy3bvD', 'TKpCosjBhFyhPuAqj7vL', 'z1BeuDf0Zuz95yNORKlH', 'pqHfZKP75CvOlQylNhV4', '3HCsOhirtjbPmdcSOPBt'
CAST = {                                                                              # name: (voice, seed, line)
    'c2/poet': (OLD, 7, '[delighted, wrinkling his nose] Wonder NICE... and STRANGE!'),
    'c3/phone': (AXELL, 7, '[relentlessly cheerful assistant, beaming] Good MORROW! How may I HELP you today?'),
    'c3/head': (KW, 7, '[booming, hollow, bored bronze statue] ... No.'),
    'c4/phone': (AXELL, 7, '[relentlessly cheerful assistant, stalling] What a GREAT question!'),
    'c6/court': (KING, 7, '[booming, withering judge] A STRAW... beneath his FOOT... would be of JUST as much avail!'),
    'c8/phone': (AXELL, 7, '[relentlessly cheerful assistant, completely certain] I would be HAPPY to help! [pause] It was WILLIAM.'),
    'c9/court': (OLD, 11, '[grave old judge, building alarm] MURDERS... might easily ENSUE! And good and lawful men... be undeservedly AGGRIEVED!'),
    'c9/phone': (AXELL, 11, '[small, quiet, honest voice, a little surprised at itself] I... don\'t know.'),
}
def one(k):
    v, seed, line = CAST[k]; c, n = k.split('/'); w = eleven.speak(EP / c / 'audio/takes', f'take_{n}', line, v, seed=seed, settings={'stability': 0.0}, ep=EP)
    p = voice.paragraphs(EP / c, n)[0]; return f"{k:11s} {len(p[0]) / 48000:.2f}s  {' '.join(x[0] for x in voice.heard(w))}"
if __name__ == '__main__':
    with ThreadPoolExecutor(3) as t: [print(x) for x in t.map(one, sys.argv[1:] or CAST)]
