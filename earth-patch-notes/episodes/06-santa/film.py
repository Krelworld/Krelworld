"""Episode 6. An American judge explains Santa Claus, in writing.
python3 film.py stills | draft | final     Timing follows the narration take, so a re-record re-cuts the film.
The drum is an ordinary village drum. The meme character is never drawn.
"""
import sys; from pathlib import Path
EP = Path(__file__).resolve().parent; sys.path.insert(0, str(EP.parent.parent))
from epn.silly import *
R = str(EP / 'assets/raw') + '/'
TAKE = 11
S = Script(EP, TAKE, gaps=[.3, .1, .25, .3, .3, .35, .12, .3], lead=.12, tail=2.0, maxgap=.14, cast={1: [('court', .3)], 3: [('gamer', .3)], 5: [('clerk', .28)], 8: [('grandad', .3)]})
CAPS = S.captions(); T = S.at; V = Talk(S)
B = lambda n: back(R + n + '_00.png').copy()
DOODLE = cut(R + 'santas_00.png', (20, 18, 87, 106))
@lru_cache(None)
def oil(z=1.): im = cut(R + 'santas_00.png', (148, 0, 256, 128)); bg = Image.new('RGBA', im.size, (0, 0, 0, 0)); ImageDraw.Draw(bg).rectangle((8, 8, 99, 119), fill='#1d1420'); bg.alpha_composite(im); return bg if z == 1 else bg.resize((round(bg.width * z), round(bg.height * z)), Image.Resampling.BOX)
DRUM = {'tall': (46, 0, 70, 127), 'log': (110, 3, 145, 126), 'fat': (174, 55, 237, 126)}
drum = lambda k, z=1.: cut(R + 'drums_00.png', DRUM[k], z)

def witness(t, look=False):
    im = B('witness'); snow(im, t, 40, (128, 130, 236, 292), 20); src = B('witness'); d = ImageDraw.Draw(im)
    keep = Image.new('L', (W, H), 0); m = ImageDraw.Draw(keep); m.rectangle((0, 130, 360, 292), fill=255); a = np.asarray(src).astype(int); glass = (a[..., 2] > a[..., 0] + 18) & (a[..., 2] > 70); g = np.asarray(im).copy(); s = np.asarray(src); bad = ~glass; g[bad] = s[bad]; im = Image.fromarray(g); d = ImageDraw.Draw(im)
    if blink(t, 2) != 'open' or look:
        for x in (169, 182): d.rectangle((x, 320, x + 9, 324), fill='#dc7f4e'); d.line((x, 324, x + 9, 324), fill='#5a2430')
    L = Light((.98, .98, 1)); [L.pool(x, 280, 90, '#ffb45c', .22 + .06 * math.sin(t * 7 + x)) for x in (74, 285)]; L.pool(182, 340, 120, '#ffd9a0', .22); return L.apply(im)
def court(t, k=.5, x=178, y=430): im = B('court'); L = Light((.98, .96, 1)); L.pool(x, y, 170, '#ffcf8a', k, .05); return im, L
def exhibit(im, spr, x, y, dy=0):
    """Something on the evidence table, with its shadow."""
    d = ImageDraw.Draw(im); w = spr.width * .5; d.ellipse((x - w, y - 5, x + w, y + 5), fill='#2a1216'); put(im, spr, x, y - spr.height / 2 - dy)
def arcade(t, spin=0):
    im = B('arcade'); L = Light((.9 + .06 * math.sin(t * 11), .92, 1)); [L.pool(x, 330, 110, c, .32 + .12 * math.sin(t * 5 + x)) for x, c in ((20, '#38ffe0'), (70, '#ff4fe0'), (300, '#ff9a3c'), (340, '#4fffe0'))]; return L.apply(im)
def registry(t): im = B('registry'); L = Light((.97, .97, 1)); L.pool(110, 420, 150, '#ffd68a', .3 + .03 * math.sin(t * 9), .02); return L.apply(im)
def roof(t, k):
    im = B('roof'); L = Light((.96, .96, 1.02)); L.pool(212, 336, 60, '#9fe6ff', .35 + .3 * k, .08 * k); im = L.apply(im); snow(im, t, 60, (0, 0, 360, 640), 22); d = ImageDraw.Draw(im)
    if blink(t, 4) != 'open': d.rectangle((230, 313, 236, 317), fill='#a77d84')
    return im
def quote(h, y, lines, src, c=AMBER):
    hh = 24 + 19 * len(lines); plate(h, 22, y, 311, y + hh, c); [text(h, 166, y + 16 + 19 * i, s, 'm', CREAM, outline=0) for i, s in enumerate(lines)]; text(h, 166, y + hh - 9, src, 's', c, outline=0)

COURT, GAMER, CLERK, GRAN = (T(n) for n in ('court', 'gamer', 'clerk', 'grandad'))
CASE = T(1) - .15; FIRM = T(2) - .12; STEAL = GAMER - .12; TITLE = T(3) - .12; MARK = T(4) - .12; GAMES = T(4, 'and') - .1; LONG = T(4, 'in', 1) - .1; ELSE = T(4, 'in', 2) - .1; TWO = T(5) - .12; OUT = T(6) - .12; PARIS = T(6, 'in', 1) - .1; COPY = T(6, 'the', 1) - .1; ROOF = T(7) - .15
CUTS = [0, COURT - .1, CASE, FIRM, STEAL, TITLE, MARK, GAMES, LONG, ELSE, TWO, OUT, PARIS, COPY, ROOF]
def scene(t):
    h = hud(); cap_y = 474; cam = (1., 180, 320); hot = PINK if any(V.on(t, n) for n in S.cast) else AMBER; plain = True
    if t < COURT - .1: im = witness(t); q = t / COURT; cam = (mix(1.35, 1.6, q), 182, mix(352, 358, q)); tag(h, 60, 'SANTA CLAUS', 'WITNESS')
    elif t < CASE:                                                                    # the definition
        im = witness(t); z = ease(t, COURT - .1, COURT + .1); cam = (1.72 + .035 * (t - COURT), 184 + (1.2 * math.sin(t * 40) if V.on(t, 'court') and t - T('court', 'red') < .3 and t > T('court', 'red') else 0), 370)
        checklist(h, 54, 'THE COURT DESCRIBES SANTA', [('RED SUIT', T('court', 'red')), ('BIG WHITE BEARD', T('court', 'big')), ('PRESENTS', T('court', 'presents'))], t); cap_y = 470
        if t < T('court', 'presents'): note(h, 146, 'REAL WORDS. SILLY VOICE.')
    elif t < FIRM:                                                                    # exhibit A
        q = t - CASE; im, L = court(t); dy = 160 * (1 - ease(t, CASE, CASE + .35)) ** 2; exhibit(im, drum('log', 1), 172, 470, dy); im = L.apply(im); cam = (mix(1.45, 1.75, q / 6), 176, mix(420, 424, q / 6)); tag(h, 60, 'A DRUM', 'EXHIBIT A')
        if t > T(1, 'legs') - .1: note(h, 114, 'LEGS NOT PICTURED')
        if t > T(1, 'viral') - .05: rain(h, t, 5, (20, 140, 306, 420))
    elif t < STEAL:                                                                   # someone else would like a word
        q = t - FIRM; im = registry(t); put(im, drum('log', .8), 240, 400); cam = (mix(1.5, 1.7, q / 6), 190, 418); tag(h, 60, 'TRADEMARK', 'FRENCH COMPANY'); a = T(2, 'trademark') - .05; stamp(h, 166, 146, 'OURS', AMBER, t, a, -6); stamp(h, 166, 194, 'NO PERMISSION', CORAL, t, T(2, 'without') - .05, 4)
    elif t < TITLE:                                                                   # the game
        im = arcade(t); u = ease(t, T('gamer', 'brainrot') + .15, T('gamer', 'brainrot') + .8); put(im, drum('log', 1.2), mix(180, 470, u), 440 - 30 * math.sin(u * 3.1)); x = mix(320, 196, ease(t, STEAL + .1, T('gamer', 'brainrot') + .1)); x = mix(x, 486, u); y = 420; d = ImageDraw.Draw(im); s = 2.2
        d.polygon([(x + a * s, y + b * s) for a, b in ((0, 0), (0, 20), (5, 15), (9, 23), (13, 21), (9, 13), (15, 13))], fill='#ffffff', outline=INK); cam = (1.2 + .02 * math.sin(t * 13), 180 + 3 * math.sin(t * 47), 390); plain = False; chunky(h, CAPS, t, 200); rain(h, t, 8)
    elif t < MARK:                                                                    # the court has a sense of humour
        q = t - TITLE; im, L = court(t, .55, 205, 370); im = L.apply(im); cam = (mix(1.6, 1.95, q / 4.4), 205, mix(372, 380, q / 4.4)); a = T(3, 'dispute') - .1
        if t > a: quote(h, 60, ['"... whether the Steal a', 'Brainrot game has lived up', 'to its title by stealing', "'brainrots.'\""], 'COURT ORDER, PAGE 1')
    elif t < GAMES:                                                                   # what a trademark is for
        q = t - MARK; im = arcade(t * .5); put(im, drum('log', 1.2), 176, 408); cam = (mix(1.25, 1.4, q / 4), 178, 410); tag(h, 60, 'WHO MADE THIS?', 'A TRADEMARK ANSWERS'); a = T(4, 'made')
        if t > a: [text(h, 166 + 74 * s, 250 + 5 * math.sin(t * 6 + s), '?', 'big', (LIME, PINK)[s > 0]) for s in (-1, 1)]
    elif t < TWO:                                                                     # game after game after game
        im = arcade(t); k = 'log'; zoom = 1.3; plain = True
        if t < LONG:
            q = (t - GAMES) / (LONG - GAMES); i = int(clamp(q) * 6.99); k = ('log', 'fat', 'tall', 'log', 'fat', 'tall', 'log')[i]; tag(h, 60, f'GAME {i + 1}', 'LICENSED TO', (AMBER, LIME, PINK, SKY)[i % 4]); a = GAMES + i * (LONG - GAMES) / 7; bump = 1 + .25 * (1 - ease(t, a, a + .12))
        elif t < ELSE: k = 'tall'; bump = .86; tag(h, 60, 'ONE GAME', None, SKY); stamp(h, 166, 126, 'LONG, SLENDER', SKY, t, T(4, 'long') - .05, 3); zoom = 1.3 + .1 * (t - LONG)
        else:
            k = 'fat'; bump = 1.25 + (.06 * abs(math.sin(t * 19)) if V.on(t, 'clerk') else 0); tag(h, 60, 'ANOTHER GAME', None, CORAL); z = ease(t, CLERK - .1, CLERK + .1); zoom = mix(1.3, 1.75, z)
            stamp(h, 166, 122, 'SHORT AND SQUAT', AMBER, t, T('clerk', 'short') - .05, -4); stamp(h, 166, 168, 'BOXING GLOVES', CORAL, t, T('clerk', 'boxing') - .05, 3); stamp(h, 166, 214, 'NO VISIBLE ARMS', PINK, t, T('clerk', 'no') - .05, -3)
        s = drum(k, 1.5 * bump); put(im, s, 178, 490 - s.height / 2); cam = (zoom, 178, 424)
    elif t < OUT:                                                                     # two Santas
        if t < T(5, 'cartoon') - .15: im = witness(t); cam = (1.5, 182, 366); caption(h, CAPS, t, cap_y, hot); return im, cam, h
        q = t - TWO; im, L = court(t, .6, 176, 420); a, b = T(5, 'cartoon') - .15, T(5, 'realistic') - .15; do = DOODLE; up = T(5, 'both') - .05
        if t > a: exhibit(im, do, 116, 466, 200 * (1 - ease(t, a, a + .3)) ** 2)
        if t > b: exhibit(im, oil(), 222, 474, 260 * (1 - ease(t, b, b + .3)) ** 2)
        im = L.apply(im); cam = (mix(1.4, 1.55, q / 9), 176, 402)
        if up < t < T(5, "that") - .1: tag(h, 60, 'SANTA', None, MINT, 82); tag(h, 60, 'ALSO SANTA', None, MINT, 236)
        if t > T(5, 'that') - .1: tag(h, 60, 'COMPANY A?', 'MADE BY', SKY, 81); tag(h, 60, 'COMPANY B?', 'MADE BY', PINK, 236)
    elif t < PARIS: im, L = court(t, .5); q = ease(t, T(6, 'thrown') - .05, T(6, 'thrown') + .5); s = drum('log', 1).rotate(-300 * q, resample=0, expand=True); exhibit(im, s, 172 + 260 * q, 470, 120 * math.sin(q * 3.1)) if q < 1 else None; im = L.apply(im); cam = (1.5, 176, 420); tag(h, 60, 'UNITED STATES'); stamp(h, 166, 130, 'CLAIMS DISMISSED', CORAL, t, T(6, 'thrown') - .05, -4)
    elif t < COPY: im = registry(t); put(im, drum('log', .8), 240, 400); cam = (1.6, 190, 418); tag(h, 60, 'FRANCE'); stamp(h, 166, 130, 'STILL REGISTERED', MINT, t, T(6, 'registered') - .1, 4)
    elif t < ROOF: im, L = court(t, .4 - .12 * (t - COPY) / 2, 176, 430); exhibit(im, drum('log', 1), 172, 470); im = L.apply(im); cam = (1.45 + .05 * (t - COPY), 176, 418); tag(h, 60, 'STILL ARGUING', 'COPYRIGHT', AMBER)
    else:                                                                             # Santa catches up
        q = t - ROOF; en = T('grandad', end=True); im = roof(t, ease(t, en + .3, en + .5)); z = ease(t, ROOF, GRAN + 1); cam = (mix(1.0, 2.15, z), mix(180, 222, z), mix(320, 352, z)); cap_y = 484
        if t > en + .45:
            for k in range(4):
                u = (t - en - .45 - k * .22) / 1.5
                if 0 < u < 1: i = icon(('skull', 'fire', 'cry', 'heart')[k], 2); h.alpha_composite(i, (round(118 + 16 * k + 5 * math.sin(u * 9 + k)), round(mix(268, 130, u))))
    if plain: caption(h, CAPS, t, cap_y, hot)
    return im, cam, h
def frame(t):
    im, cam, h = scene(t); return finish(shoot(im, *cam), h)
if __name__ == '__main__':
    mode = sys.argv[1]
    if mode == 'stills': stills(frame, [float(x) for x in sys.argv[3:]] or [round(a + f * (b - a), 2) for a, b in zip(CUTS, CUTS[1:] + [S.duration]) for f in ((.2, .85) if b - a > 1.6 else (.6,))], sys.argv[2])
    elif mode == 'cuts': print(S.duration, [round(c, 2) for c in CUTS], [(n, round(T(n), 2), round(T(n, end=True), 2)) for n in S.cast])
    else:
        from mix import mixdown; wav = mixdown(); render(frame, S.duration, wav, EP / 'exports' / ('draft.mp4' if mode == 'draft' else 'santa-final.mp4'), mode == 'draft'); S.srt(EP / 'exports/santa.srt')
