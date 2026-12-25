"""The serious part. No pig, no jokes, no sound effects: the question, the professor, the father's answer in his own published words."""
from common import *
S = Script(EP / 'c8', TAKE, gaps=[.8, .8, .8], lead=.7, tail=1.4, maxgap=.3); T = S.at; CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
RISE, SURVEY, PROF, SHEWAS, SOYOU, BUT = A(0, 'her'), A(0, 'one'), A(1), A(1, 'she'), A(1, 'so'), A(1, 'but')
ANSWER, SUN, HESAYS, FIFT, OTHER, ALSO, MAYBE, THERES = A(2), A(2, 'the'), A(2, 'he', 1), A(2, 'fifteen'), A(2, 'the', 5), A(3), A(3, 'maybe'), A(3, "there's")
CUTS = [0, RISE, SURVEY, PROF, SHEWAS, SOYOU, BUT, ANSWER, SUN, HESAYS, FIFT, OTHER, ALSO, MAYBE, THERES]
BLUE = '#8fa0d8'
def quiet(t): return void(t, BLUE, .75)
def scene(t):
    h = hud(); hot = CREAM
    if t < RISE: im = lounge(t, .5, '#2a3350'); cam = drift(t, 0, RISE, (1.0, 320, 180), (1.15, 340, 172)); lab(h, 'A SERIOUS QUESTION', None, CREAM, 320) if t > T(0, 'serious') - .1 else None
    elif t < SURVEY: im = quiet(t); cam = drift(t, RISE, SURVEY, (1.0, 320, 180), (1.05, 320, 180)); said(h, 'TIME MAGAZINE, IN OUR WORDS', 560, CREAM); lines(h, 100, [(T(0, 'admiration') - .1, 'ADMIRATION FROM FANS,'), (T(0, 'and', 1) - .1, 'AND CRITICISM'), (T(0, 'from', 1) - .1, 'FROM PEOPLE WHO QUESTION'), (T(0, 'whether') - .1, 'WHETHER CHILDREN SHOULD'), (T(0, 'be') - .1, 'BE DOING THIS AT ALL.')], t, CREAM, 'l', 36)
    elif t < PROF: im = quiet(t); cam = drift(t, SURVEY, PROF, (1.0, 320, 180), (1.05, 320, 180)); number(h, t, T(0, 'thirty') - .3, T(0, 'percent') + .2, 30, 'PERCENT OF AMERICANS AGED 13 TO 24', CREAM, None, 110); t > T(0, 'already') - .1 and note(h, 206, 'CALL THEMSELVES CONTENT CREATORS'); t > T(0, 'already') - .1 and note(h, 232, 'EDISON RESEARCH, AS REPORTED BY TIME', '#b8c4ea')
    elif t < SHEWAS: im = library(t, .75); cam = drift(t, PROF, SHEWAS, (1.0, 320, 180), (1.15, 330, 175)); lab(h, 'A PROFESSOR', 'WHO HAS STUDIED CHILD INFLUENCERS', CREAM, 320)
    elif t < SOYOU: im = library(t, .75); cam = drift(t, SHEWAS, SOYOU, (1.15, 330, 175), (1.3, 340, 170)); lab(h, 'SPEAKING GENERALLY', None, CREAM, 320) if t < T(1, 'and') - .1 else lab(h, 'SPEAKING GENERALLY', 'HER OWN CHILDREN WATCH THE CHANNEL', CREAM, 320)
    elif t < BUT: im = quiet(t); cam = drift(t, SOYOU, BUT, (1.0, 320, 180), (1.04, 320, 180)); said(h, 'HER WORDS, TO TIME', 560, CREAM); lines(h, 120, [(T(1, 'so') - .1, 'SO YOU THEORETICALLY'), (T(1, 'may') - .1, 'MAY BE ASKED,'), (T(1, 'are') - .1, "'ARE YOU OK WITH THIS?'")], t, CREAM, 'xl', 44)
    elif t < ANSWER: im = quiet(t); cam = drift(t, BUT, ANSWER, (1.0, 320, 180), (1.04, 320, 180)); said(h, 'HER WORDS, TO TIME', 560, CREAM); lines(h, 100, [(T(1, 'but') - .1, 'BUT HOW COMFORTABLE'), (T(1, 'do') - .1, 'DO YOU FEEL SAYING NO'), (T(1, 'to', 1) - .1, 'TO YOUR FATHER,'), (T(1, 'whose') - .1, 'WHOSE IDEA THIS IS?')], t, CREAM, 'xl', 44)
    elif t < SUN: im = lounge(t, .5, '#2a3350'); cam = drift(t, ANSWER, SUN, (1.15, 340, 172), (1.25, 350, 168)); lab(h, "HER FATHER'S ANSWER", 'AS HE GAVE IT TO TIME', CREAM, 320)
    elif t < HESAYS: im = rules(t, [(SUN + .25, 'THE SUNDAYS'), (T(2, 'the', 1) + .05, 'ONE VIDEO A WEEK'), (T(2, 'and') + .05, 'THE MONEY')], 'HIS ANSWER'); cam = drift(t, SUN, HESAYS, (1.0, 320, 180), (1.1, 320, 172))
    elif t < FIFT: im = lit(B('vault'), (.8, .8, .9), (320, 60, 150, '#ffe2a8', .3 + .02 * math.sin(t * 2))); cam = drift(t, HESAYS, FIFT, (1.0, 320, 180), (1.25, 330, 190)); said(h, 'ACCORDING TO HER FATHER', 560, CREAM); lab(h, 'MOST OF THE PROFITS', 'HER SHARE:', CREAM, 320) if t < T(2, 'and', 1) - .1 else lab(h, 'TWO TRUSTS', 'HER SHARE GOES INTO', CREAM, 320)
    elif t < ALSO: im = frost(lit(B('vault'), (.8, .8, .9), (320, 60, 150, '#ffe2a8', .3)), .5); cam = drift(t, FIFT, ALSO, (1.25, 330, 190), (1.32, 332, 192)); said(h, 'ACCORDING TO HER FATHER', 560, CREAM); bars(h, t, [(FIFT + .2, 'AT 18', '15%', .18), (OTHER + .2, 'AT 25', '85%', 1.)], 216, 262, 80, 48, 150, CREAM)
    elif t < MAYBE: im = lounge(t, .5, '#2a3350'); cam = drift(t, ALSO, MAYBE, (1.25, 350, 168), (1.3, 355, 166)); lab(h, 'HE ALSO SAID THIS', None, CREAM, 320)
    elif t < THERES: im = quiet(t); cam = drift(t, MAYBE, THERES, (1.0, 320, 180), (1.04, 320, 180)); said(h, 'HIS WORDS, TO TIME', 560, CREAM); lines(h, 120, [(T(3, 'maybe') - .1, "MAYBE THEY'RE HAPPY,"), (T(3, 'but') - .1, "BUT THAT DOESN'T MEAN"), (T(3, "it's") - .1, "IT'S ALL GOOD.")], t, CREAM, 'xl', 44)
    else: im = quiet(t); cam = drift(t, THERES, S.duration, (1.0, 320, 180), (1.05, 320, 180)); said(h, 'HIS WORDS, TO TIME', 560, CREAM); lines(h, 100, [(T(3, "there's") - .1, "THERE'S STILL A YOUNG PERSON"), (T(3, 'developing') - .1, 'DEVELOPING INTO AN ADULT,'), (T(3, 'and') - .1, 'AND NOW THE WORLD'), (T(3, 'is') - .1, 'IS WATCHING THEM DEVELOP.')], t, CREAM, 'l', 38)
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
