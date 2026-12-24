from common import *
S = Script(EP / 'c9', TAKE, gaps=[.5, .6, .7, .6, .6, .6, .9], lead=.35, tail=14.2, maxgap=.2); T = S.at; V = Talk(S); CAPS = S.captions(46); A = lambda i, w=None, k=0: T(i, w, k) - .16
MAY, GIVE, WITHIN, THEN, LONG, LOSE, THING, TW5, SEPT, SONGS, FEB, SO, DEG, PIT, FLAT, HB, BOY, MOTHER, BILLION, LEAVES, ALLOWED, LOOKING, APART, END = A(0, 'in'), A(0, 'and'), A(0, 'within'), A(1), A(1, "she's"), A(1, 'so'), A(1, 'which'), A(2), A(2, 'in'), A(2, 'there'), A(2, "you'll"), A(3), A(3, 'two'), A(3, 'an'), A(3, 'a'), A(3, 'and'), A(4), A(4, 'and', 1), A(5), A(5, 'and'), A(6), A(6, "nobody's"), A(7), T(7, end=True) + 1.2
CUTS = [0, MAY, GIVE, WITHIN, THEN, LOSE, THING, TW5, SONGS, FEB, SO, DEG, PIT, FLAT, HB, BOY, MOTHER, BILLION, LEAVES, ALLOWED, LOOKING, APART, END]
def wave(d, t, x0, x1, y, amp, col, w=3, f=.05): pts = [(x, y - amp * math.sin(x * f + t * 4) * math.sin((x - x0) / (x1 - x0) * math.pi)) for x in range(x0, x1, 4)]; d.line(pts, fill=col, width=w)
def tiles(t, n):
    """Five hundred messages to record, and n of them done."""
    im = void(t, '#8fd0ff', .8); d = ImageDraw.Draw(im)
    for i in range(500): c, r = i % 25, i // 25; x, y = 148 + c * 14, 92 + r * 9.6; d.rectangle((x, y, x + 10, y + 7), fill=MINT if i < n else '#2a3560', outline='#05060f')
    return im
def disc(t, x=320, y=178, r=92):
    im = void(t, '#ffd98a'); d = ImageDraw.Draw(im); d.ellipse((x - r, y - r, x + r, y + r), fill='#0c0d18', outline='#05060f', width=2); [d.arc((x - q, y - q, x + q, y + q), 30 + t * 140 + q * 3, 100 + t * 140 + q * 3, fill='#3a3f5e') for q in range(38, r - 4, 7)]; d.ellipse((x - 30, y - 30, x + 30, y + 30), fill=PINK, outline='#05060f'); a = t * 2.3; d.line((x, y, x + 24 * math.cos(a), y + 24 * math.sin(a)), fill='#fff0f6', width=2); d.ellipse((x - 4, y - 4, x + 4, y + 4), fill='#05060f'); return im
def scene(t):
    h = hud(); hot = AMBER
    if t < MAY: im = studio(t, .6); cam = drift(t, 0, MAY, (1.0, 320, 180), (1.15, 360, 185)); fact(h, t, 24, T(0) - .1, 'THE FUNDRAISER')
    elif t < GIVE: im = studio(t, .7); cam = drift(t, MAY, GIVE, (1.5, 440, 200), (2.0, 450, 205)); fact(h, t, 24, 0, 'THE FUNDRAISER'); tag(h, 26, 'VIDEO MESSAGES, FOR A FEE', 'MAY 2024', AMBER, 420) if t > T(0, 'personal') - .2 else tag(h, 26, 'MAY 2024', None, AMBER, 420)
    elif t < WITHIN: im = void(t, '#ffd98a'); [shower(im, t, GIVE + .9 * j, 320, 70, 290, 14, 220, 6) for j in range(int((t - GIVE) / .9) + 1)]; cam = drift(t, GIVE, WITHIN, (1.0, 320, 185), (1.08, 320, 188)); fact(h, t, 24, 0, 'THE FUNDRAISER'); tag(h, 26, 'ALL OF IT', None, MINT, 430) if t < T(0, 'save') - .15 else tag(h, 26, "SAVE THE CHILDREN'S EMERGENCY FUND", 'ALL OF IT TO', MINT, 400)
    elif t < THEN:
        im = frost(studio(t, .7), .5); cam = (1.2, 380, 190); fact(h, t, 24, 0, 'THE FUNDRAISER'); plate(h, 180, 80, 460, 250, AMBER); text(h, 320, 96, 'IN A COUPLE OF HOURS', 's', CREAM, 'mm', 0)
        k = ease(t, T(0, 'five') - .3, T(0, 'orders')); text(h, 320, 132, f'{round(500 * k)} ORDERS', 'xl', MINT, 'mm', 2); a = T(0, 'more') - .2
        if t > a: k = ease(t, a, T(0, 'dollars')); text(h, 320, 196, '$' + count(50000 * k) + ('+' if k >= 1 else ''), 'xl', AMBER, 'mm', 2)
    elif t < LOSE: n = round(500 * ease(t, THEN + .5, LOSE + 4) ** .8); im = tiles(t, n); cam = drift(t, THEN, LOSE, (1.0, 320, 180), (1.06, 320, 182)); fact(h, t, 24, 0, 'THE FUNDRAISER'); tag(h, 26, f'{n} OF 500 RECORDED', None, MINT, 420) if t < LONG else tag(h, 26, f'{n} OF 500 RECORDED', 'EACH ONE: LONG, AND SPECIAL', MINT, 420)
    elif t < TW5:
        k = 1 - ease(t, LOSE + .3, THING); im = void(t); pig(im, 'sing' if t < THING else 'shock', 200, 300, 2.6, t); d = ImageDraw.Draw(im); wave(d, t, 290, 600, 210, 38 * k + 1, '#05060f', 7); wave(d, t, 290, 600, 210, 38 * k + 1, PINK, 3)
        cam = drift(t, LOSE, TW5, (1.0, 320, 185), (1.1, 330, 190)); fact(h, t, 24, 0, 'THE FUNDRAISER'); tag(h, 26, 'VOICE: GOING', None, CORAL, 440) if t < THING else tag(h, 26, 'VOICE', 'THE THING SHE WORKS WITH', CORAL, 440); said(h, 'AS SHE HAS SAID', 300) if 0 else None
    elif t < FEB:
        im = disc(t); cam = drift(t, TW5, FEB, (1.0, 320, 180), (1.12, 320, 180)); fact(h, t, 25, T(2) - .1, 'THE ALBUM')
        if t > SEPT: tag(h, 26, 'FIRST ALBUM', 'SEPTEMBER 2026', AMBER, 440)
        if t > SONGS: n = max(1, round(23 * ease(t, SONGS, T(2, 'songs')))); big(h, 292, f'{n} SONGS', CREAM, 'big')
    elif t < SO: im = lounge(t, 1.3, dawn=.7); stand(im, NAP, 196, 262, 1.7, 1, 1 + .03 * math.sin(t * 2.2)); notes(im, t, 460, 120, 7, '#fff2b0', 90, 130); cam = drift(t, FEB, SO, (1.1, 320, 185), (1.3, 300, 200)); fact(h, t, 25, 0, 'THE ALBUM'); tag(h, 26, 'BY FEBRUARY', 'ALL 23', AMBER, 440)
    elif t < DEG: im = void(t); pig(im, 'sit', 320, 300, 2.6, t); cam = (1.0, 320, 185)
    elif t < PIT: im = void(t, '#ffd98a'); item(im, DIPLOMA, 240, 300, 2.2, -8); item(im, DIPLOMA, 400, 300, 2.2, 8); cam = drift(t, DEG, PIT, (1.0, 320, 185), (1.08, 320, 190)); tag(h, 26, "TWO MASTER'S DEGREES", None, AMBER)
    elif t < FLAT: im = lit(B('orchpit'), (1., 1., 1.), (320, 70, 160, '#ffcf6a', .25 + flick(t))); cam = drift(t, PIT, FLAT, (1.2, 340, 200), (1.4, 380, 230)); tag(h, 26, 'AN ORCHESTRA PIT', None, AMBER)
    elif t < HB: im = studio(t); cam = drift(t, FLAT, HB, (1.5, 500, 230), (1.8, 540, 245)); tag(h, 26, 'ONE BEDROOM', None, AMBER, 300)
    elif t < BOY: im = void(t); item(im, BAND, 320, 262, 2.3, 6 * math.sin(t * 1.4)); cam = drift(t, HB, BOY, (1.0, 320, 185), (1.12, 320, 190)); tag(h, 26, 'A HEADBAND', None, PINK) if t < T(3, 'because') - .1 else tag(h, 26, 'A HEADBAND', 'NO TIME TO WASH HER HAIR', PINK)
    elif t < MOTHER: im = kitchen(t, .1); cam = drift(t, BOY, MOTHER, (1.3, 320, 215), (1.9, 322, 242))
    elif t < BILLION: im = asked(t); cam = drift(t, MOTHER, BILLION, (1.2, 380, 170), (2.0, 458, 98)); tag(h, 236, 'A QUESTION', None, AMBER) if t > T(4, 'question') - .2 else None
    elif t < LEAVES: im = frost(lounge(t), .5); cam = drift(t, BILLION, LEAVES, (1.25, 400, 150), (1.35, 410, 145)); k = ease(t, T(5, 'more') - .2, T(5, 'billion')); big(h, 120, f'{17 * k:.0f}', PINK, 'huge'); big(h, 186, 'BILLION VIEWS LATER', CREAM, 'big')
    elif t < ALLOWED: im = asked(t, int((t - LEAVES) / .5)); cam = drift(t, LEAVES, ALLOWED, (1.9, 455, 100), (2.1, 458, 97)); tag(h, 236, 'THE GAP', 'STILL THERE', MINT)
    elif t < APART: im = asked(t); cam = drift(t, ALLOWED, APART, (1.0, 320, 180), (1.2, 330, 190)); tag(h, 26, 'YOU MAY ANSWER', None, MINT, 200) if t < LOOKING else tag(h, 26, 'NOBODY IS LOOKING', None, MINT, 200)
    elif t < END: im = asked(t); a = T(7, 'pig') - .25; k = ease(t, a, a + .18); k and pig(im, 'sit' if t < a + .8 else 'wave', 196, 262, 1.7 * (.5 + .5 * k), t); cam = drift(t, APART, END, (1.2, 330, 190), (1.75, 225, 225)); tag(h, 26, 'THE PIG', 'LOOKING', PINK, 440) if t > a else None
    else:                                                                             # the last page, with room for YouTube's end-screen boxes
        u = t - END; im = lit(asked(t, dawn=.9), (.5, .5, .62)); pig(im, 'wave' if u < 5 else 'sit' if u < 9 else 'nap', 320, 324, 1.3, t); cam = drift(u, 0, 13, (1.0, 320, 180), (1.05, 320, 190))
        if ease(u, .6, 1.2) > .5:
            d = ImageDraw.Draw(h)
            for x0 in (40, 372): d.rectangle((x0 - 4, 66, x0 + 232, 201), fill='#0a0c20', outline=PINK, width=3); d.rectangle((x0 + 2, 72, x0 + 226, 195), outline='#5a2a4a')
            text(h, 154, 54, 'ONE GIRL, 25 CHANNELS', 's', PINK); text(h, 486, 54, 'A HISTORY OF BRAINROT', 's', PINK); text(h, 320, 24, 'THE PIG WILL SEE YOU NEXT TIME.', 'm', CREAM); text(h, 320, 342, 'SOURCES IN THE DESCRIPTION.', 's', '#b8c4ea')
        return im, cam, h
    caption(h, CAPS, t, CAPY, hot); return im, cam, h
