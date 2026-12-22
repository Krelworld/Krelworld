"""The silly voices. Apart from the opera singer's names and the king's last word, every line is a real quotation, performed.
None of these voices is, or is meant to sound like, the person quoted. Each take lives in its chapter's folder."""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from concurrent.futures import ThreadPoolExecutor
from epn import eleven, voice
KW, PIP, AXELL, JOE, KING, OPERA = 'TkqzJD8QNyqZ1XpaArZq', 'jcm0A25XPeyOWvAQUhFK', '2mltbVQP21Fq8XgIfRQJ', '0lp4RIz96WD1RUtvEu3Q', 'yHZiaeCPxCoDLpLaxfav', 'hKe4P7fnKfXsAMpy3bvD'
CAST = {                                                                              # name: (voice, seed, line)
    'c1/king': (KING, 7, '[furious, booming] They will be TIRESOME company!'),
    'c2/lantern': (PIP, 11, '[shouting in horror] Lanterns! We are LANTERNS!'),
    'c3/doctor': ('TKpCosjBhFyhPuAqj7vL', 7, '[outraged, incredulous] Talking? LAUGHING? And looking... JOLLY?'),
    'c3/critic': ('TKpCosjBhFyhPuAqj7vL', 11, '[outraged, shouting] A sinful WASTE! In the UTTERLY futile finding of WORDS!'),
    'c3/swan': (PIP, 7, '[on the telephone, polite, desperate] What is a word in THREE letters, meaning a female SWAN?'),
    'c4/pledge': (AXELL, 7, '[very solemn, reciting an oath, hesitating] We pledge ourselves... to TRY... not to read any more.'),
    'c5/chief': ('z1BeuDf0Zuz95yNORKlH', 7, '[solemn, then shouting] A VAST wasteland!'),
    'c5/hermit': ('pqHfZKP75CvOlQylNhV4', 7, '[wild-eyed, passionate] The BRAIN rot! Which prevails so much more WIDELY... and FATALLY!'),
    'c6/dict': (PIP, 7, '[grand, posh, slowly giving up] With NO... real... meaning. As a JOKE.'),
    'c7/opera': (OPERA, 7, '[sings, grand Italian opera announcer] Moka Piccionella! Aragosta Fisarmonica! Formaggio Pattinatore!'),
    'c7/court': (KW, 7, '[solemn, booming] A man in a RED suit, with a BIG white beard, who brings presents to children at Christmas time!'),
    'c8/sulk': (KING, 7, '[muttering to himself, sulky, defeated] Tiresome.'),
}
def one(k):
    v, seed, line = CAST[k]; c, n = k.split('/'); w = eleven.speak(EP / c / 'audio/takes', f'take_{n}', line, v, seed=seed, settings={'stability': 0.0}, ep=EP)
    p = voice.paragraphs(EP / c, n)[0]; return f"{k:11s} {len(p[0]) / 48000:.2f}s  {' '.join(x[0] for x in voice.heard(w))}"
if __name__ == '__main__':
    with ThreadPoolExecutor(3) as t: [print(x) for x in t.map(one, sys.argv[1:] or CAST)]
