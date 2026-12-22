"""Every PixelLab request for this episode. Cached: rerunning costs nothing unless a prompt changes.
House rule: our own boy, our own town. Nothing copies the original animation or its blocky 3D look."""
import sys; from pathlib import Path
EP=Path(__file__).resolve().parent; sys.path.insert(0,str(EP.parent.parent))
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
from epn import pixel
REF=EP.parent
P='Late-1990s strategy game pixel art, rich hand-placed detail, midnight blue shadows, warm amber light, no text, no lettering, no UI. '
G='generate-image-v2'
def S(w,h):return dict(width=w,height=h)
def full(name,desc,ref='04-brainrot/assets/raw/novels_00.png'):return (name,G,dict(description=P+desc,image_size=S(360,640),no_background=False),{'style_image':Image.open(REF/ref).convert('RGB')})
def spr(name,w,h,desc):return (name,G,dict(description=P+desc,image_size=S(w,h),no_background=True),{})
JOBS=[
full('home','Vertical frame. Night in a small town. In the foreground at the bottom, a bare flat concrete driveway beside one quiet dark little house on the left, with a basketball hoop on a pole at the right edge. The driveway is completely empty, no people, no ball. Beyond a low hedge, at mid height, the whole town is having an enormous party: houses glowing pink, teal and amber, strings of coloured lights, balloons, fireworks in the starry sky.'),
full('party','Vertical frame. A cheerful town square party at night, no people anywhere. In the centre foreground at mid height, a long table with a round glass fishbowl containing one small orange goldfish wearing a tiny pointed party hat, a big birthday cake with lit candles, pizza boxes and streamers. Behind it strings of coloured bulbs, balloons, a small town hall, dark starry sky above. Bare table edge and paving below.'),
full('arena','Vertical frame. A huge professional basketball arena seen from the court floor, dramatic spotlights, one hoop in the distance at upper middle, polished wooden court filling the lower half, completely empty court, no players, the stands a dark crowd of tiny silhouettes with camera flashes.'),
spr('boy',128,128,'One full-body cartoon character, a teenage boy with messy brown hair, orange sweatband, plain purple t-shirt, grey shorts, white trainers, three-quarter view facing right, knees bent, very serious determined expression, cheeks puffed, right arm stretched forward at waist height with flat palm facing down, as if dribbling, but no ball. Whole body visible head to shoes.'),
spr('town',256,128,'Three separate full-body cartoon characters in a row with wide empty gaps, all facing right, knees bent, each with one arm stretched forward at waist height palm facing down as if dribbling a ball, but no balls. Left: a cheerful young man in a green hoodie. Middle: a portly town mayor with a top hat, black suit and gold chain of office. Right: a tiny grey-haired grandmother in round glasses, pink cardigan and slippers. Whole bodies visible head to shoes.'),
]
if __name__=='__main__':
    only=sys.argv[1:]
    with ThreadPoolExecutor(4) as t:list(t.map(lambda j:pixel.make(EP,*j),[j for j in JOBS if not only or j[0] in only]))
    print('PixelLab balance $%.2f'%pixel.balance())
