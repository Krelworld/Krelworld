"""The silly voices. Every line is a real quotation (one is trimmed, and the two captions and the script directions are read aloud), performed.
None of these voices is, or is meant to sound like, the person quoted. Each take lives in its chapter's folder."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from concurrent.futures import ThreadPoolExecutor
from epn import eleven, voice
KW, PIP, AXELL, JOE, KING, OPERA, PAPER, CHIEF, OLD, AUNT = 'TkqzJD8QNyqZ1XpaArZq', 'jcm0A25XPeyOWvAQUhFK', '2mltbVQP21Fq8XgIfRQJ', '0lp4RIz96WD1RUtvEu3Q', 'yHZiaeCPxCoDLpLaxfav', 'hKe4P7fnKfXsAMpy3bvD', 'TKpCosjBhFyhPuAqj7vL', 'z1BeuDf0Zuz95yNORKlH', 'pqHfZKP75CvOlQylNhV4', '3HCsOhirtjbPmdcSOPBt'
CAST = {                                                                              # name: (voice, seed, line)
    'c1/author': (AUNT, 7, '[icily polite, grand] I have NOT written, and will not BE writing, a novel called Nightshade Market. [pause, very crisp] Thank you.'),
    'c2/prof': (PIP, 7, '[thrilled eccentric professor, selling hard] The most IGNORANT person, at a REASONABLE charge... might write books in philosophy, poetry, POLITICS, laws, mathematics... and THEOLOGY!'),
    'c3/racter': (KW, 7, '[flat robot voice, slowly becoming yearning] You sing of LETTUCE, and meat. I can FANTASIZE about them... but I cannot BOLT them.'),
    'c5/carver': (KING, 7, '[booming, bursting with pride] Made it... with my OWN HANDS!'),
    'c5/cake': (OPERA, 11, '[tearful, hopeful, Italian accent] This is my FIRST... CAKE! [hopeful sniff] I will be GLAD, for your MARKS!'),
    'c5/tutor': (AXELL, 7, '[slick, excited salesman] The more UNIQUE the thing you show the audience... the more ENGAGEMENT!'),
    'c6/script': (OLD, 7, '[reading stage directions aloud, solemn] Audience applauds. [pause] Audience LAUGHS. [pause, uncertain] A few hands... REMAIN raised.'),
    'c6/pub': (JOE, 7, '[cheerful, chuckling] If you FIND the hot springs, come back and let me know... and I\'ll shout you BEERS, all night!'),
    'c6/boss': (CHIEF, 7, '[flat, defeated, long sigh] Our AI... has messed up COMPLETELY.'),
    'c7/zoo': (AUNT, 11, '[relentlessly calm public announcement, slightly strained] Our lions REMAIN... in the SAFETY, of their HABITAT!'),
    'c8/gang': (PAPER, 7, '[weary, pleading, quiet] Gang... NOBODY wants this.'),
}
def one(k):
    v, seed, line = CAST[k]; c, n = k.split('/'); w = eleven.speak(EP / c / 'audio/takes', f'take_{n}', line, v, seed=seed, settings={'stability': 0.0}, ep=EP)
    p = voice.paragraphs(EP / c, n)[0]; return f"{k:11s} {len(p[0]) / 48000:.2f}s  {' '.join(x[0] for x in voice.heard(w))}"
if __name__ == '__main__':
    with ThreadPoolExecutor(3) as t: [print(x) for x in t.map(one, sys.argv[1:] or CAST)]
