"""Draws the connection graphs for the film in a clean vector style (no game art). `python3 graph.py out.png`
renders the full machine as a 1920x1080 still."""
import math, sys
from PIL import Image, ImageDraw, ImageFont
from machine import *
SS = 2; W, H = 1920*SS, 1080*SS
BG=(13,17,28); INK=(236,238,244); DIM=(120,130,150); PASS=(64,200,190); RAILC=(255,96,72); CHG=(255,196,64); MOV=(168,132,255)
COL=[(236,238,244),(96,190,110),(214,160,80),(240,110,170),(80,170,240),(150,200,90),(160,170,185),(250,130,70),(150,210,250)]
def font(sz, w='SemiBold'): return ImageFont.truetype(f'/usr/share/fonts/opentype/inter/Inter-{w}.otf', sz*SS)
CX, CY, RX, RY = 1040*SS, 500*SS, 620*SS, 315*SS
def pos(i):
    if i == 0: return (CX, CY)
    a = math.radians(-90 + (i-1)*45 + 22.5 - 45)
    return (CX + RX*math.cos(a), CY + RY*math.sin(a))
def bez(p0, p1, bend, n=60):
    mx, my = (p0[0]+p1[0])/2, (p0[1]+p1[1])/2; dx, dy = p1[0]-p0[0], p1[1]-p0[1]; L = math.hypot(dx, dy) or 1
    c = (mx - dy/L*bend*L, my + dx/L*bend*L)
    return [((1-t)**2*p0[0]+2*(1-t)*t*c[0]+t*t*p1[0], (1-t)**2*p0[1]+2*(1-t)*t*c[1]+t*t*p1[1]) for t in (k/n for k in range(n+1))]
def stroke(d, pts, col, w, dash=None):
    if not dash: d.line(pts, fill=col, width=w*SS, joint='curve'); return
    on, off = dash; acc = 0; draw = True; seg = [pts[0]]
    for a, b in zip(pts, pts[1:]):
        l = math.hypot(b[0]-a[0], b[1]-a[1]); acc += l; seg.append(b)
        if acc >= (on if draw else off)*SS:
            if draw: d.line(seg, fill=col, width=w*SS)
            draw = not draw; acc = 0; seg = [b]
    if draw and len(seg) > 1: d.line(seg, fill=col, width=w*SS)
def arrow(d, pts, col, at=0.62, s=9):
    i = int(len(pts)*at); a, b = pts[i-1], pts[i]; ang = math.atan2(b[1]-a[1], b[0]-a[0]); s *= SS
    d.polygon([(b[0]+s*math.cos(ang), b[1]+s*math.sin(ang)), (b[0]+s*math.cos(ang+2.5), b[1]+s*math.sin(ang+2.5)),
               (b[0]+s*math.cos(ang-2.5), b[1]+s*math.sin(ang-2.5))], fill=col)
def machine(layers=('hub','pass','rail','chg','mov'), title='The whole machine'):
    im = Image.new('RGB', (W, H), BG); d = ImageDraw.Draw(im)
    if 'hub' in layers:
        for i in range(1, 9): d.line([pos(0), pos(i)], fill=(34,42,60), width=2*SS)
    seen = {}
    def bend_for(a, b, base):
        k = (min(a,b), max(a,b)); seen[k] = seen.get(k, 0)+1; n = seen[k]
        return base*(1 if n % 2 else -1)*(1+(n-1)//2*0.9)
    if 'pass' in layers:
        for a, b, one, dead, _ in PASSAGES:
            pts = bez(pos(a), pos(b), bend_for(a, b, 0.10)); stroke(d, pts, PASS, 5, (10, 7) if dead else None)
            if one: arrow(d, pts, PASS)
    if 'chg' in layers:
        for a, b, lab, _ in CHANGES:
            pts = bez(pos(a), pos(b), bend_for(a, b, 0.16)); stroke(d, pts, CHG, 3, (5, 6)); arrow(d, pts, CHG)
    if 'mov' in layers:
        for a, b, lab, _ in MOVES_BACK:
            pts = bez(pos(a), pos(b), bend_for(a, b, 0.24)); stroke(d, pts, MOV, 3); arrow(d, pts, MOV, 0.7)
    if 'rail' in layers:
        st = [pos(i) for i in RAIL]
        for a, b in zip(st, st[1:]): stroke(d, bez(a, b, -0.05), RAILC, 7)
        for p in st: pass
    f = font(25); fs = font(17, 'Medium')
    for i, n in enumerate(WORLDS):
        x, y = pos(i); tw = d.textlength(n, font=f); w2 = tw/2 + 26*SS; h2 = 27*SS
        d.rounded_rectangle([x-w2, y-h2, x+w2, y+h2], radius=h2, fill=(22,28,44), outline=COL[i], width=3*SS)
        d.text((x, y-1*SS), n, font=f, fill=INK, anchor='mm')
        if i in RAIL: d.ellipse([x+w2-8*SS, y-h2-8*SS, x+w2+12*SS, y-h2+12*SS], fill=RAILC, outline=BG, width=3*SS)
        if i:
            t = f'world {i}  \u00b7  opens at {COST[i]} Jiggies'; tw2 = d.textlength(t, font=fs)/2 + 10*SS; yy = y-h2-18*SS
            d.rounded_rectangle([x-tw2, yy-13*SS, x+tw2, yy+13*SS], radius=13*SS, fill=BG)
            d.text((x, yy), t, font=fs, fill=DIM, anchor='mm')
    d.text((70*SS, 56*SS), title, font=font(46, 'Bold'), fill=INK)
    d.text((70*SS, 116*SS), 'Banjo-Tooie (2000): every link between its worlds', font=font(22, 'Medium'), fill=DIM)
    y = 905*SS
    for col, dash, lab, n in ((PASS, None, 'a passage you can walk through', len(PASSAGES)), (RAILC, None, 'the railway, six stops shown', None),
                              (CHG, (5, 6), 'something carried, or changed, from one world to another', len(CHANGES)),
                              (MOV, None, 'a move taught here, needed for a Jiggy back there', len(MOVES_BACK))):
        stroke(d, [(70*SS, y), (150*SS, y)], col, 5, dash)
        d.text((170*SS, y), lab + (f'  ({n})' if n else ''), font=font(20, 'Medium'), fill=INK, anchor='lm'); y += 36*SS
    d.text((W-70*SS, H-46*SS), 'Drawn from the IGN guide and Mark Brown\u2019s map. Draft: edge list still being checked.', font=font(16, 'Regular'), fill=DIM, anchor='rm')
    return im.resize((1920, 1080), Image.LANCZOS)
if __name__ == '__main__':
    machine().save(sys.argv[1] if len(sys.argv) > 1 else 'machine.png')
