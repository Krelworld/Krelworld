"""Every PixelLab request for this episode. Cached: rerunning costs nothing unless a prompt changes.
House rule: no real streamer and no meme character is drawn. The keys are door keys."""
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
full('cockpit','Vertical frame. Inside a cramped retro spaceship cockpit during an emergency, seen from behind three empty seats, red alarm lights, sparks, control panels with blank screens and hundreds of small lights, one huge front window at upper middle showing the swirling orange and cream storm bands of Jupiter very close. No people.'),
full('planet','Vertical frame. Deep space. The gigantic planet Jupiter fills the lower part of the frame as a huge curved horizon, detailed cream, orange and rust cloud bands with the Great Red Spot, and above it a large empty black starry sky with two tiny distant moons. No spacecraft.'),
full('pad','Vertical frame. A tall plain white rocket standing on a Florida launch pad in warm morning light, seen from low down across flat wetland water and grass, one gantry tower beside it, big pale blue sky with a few clouds. The rocket is centred. No markings, no people.'),
full('deck','Vertical frame. Extreme close-up of the outside of a spacecraft in space: a flat empty shelf covered in crinkled shiny gold foil runs across the frame at mid height, bolts and wires below it, black starry sky and a small glowing sun above. The shelf is completely empty.'),
spr('probe',128,128,'One NASA-like deep space probe seen from slightly above: a small hexagonal body wrapped in gold foil with a white round dish antenna on top, and three very long blue solar panel arms spread out evenly in a Y shape. Whole object visible.'),
spr('figures',256,128,'Three separate small toy figurines made of plain polished silver metal, in a row with wide empty gaps, simple blocky toy bodies, standing facing front. Left: a bearded Renaissance astronomer in a robe holding a little telescope and a globe. Middle: a crowned bearded Roman god in a toga holding a lightning bolt. Right: a Roman goddess with a crown and long dress holding up a round magnifying glass. All entirely silver grey metal.'),
spr('toys',256,128,'Three separate tiny children\'s building-block toy people made of plain shiny silver metal, in a row with wide empty gaps, facing front, very blocky: cylinder heads with simple smiling dot faces, square bodies, stubby rectangular legs, claw hands. Left: with a beard, holding a little telescope. Middle: with a crown, holding a lightning bolt. Right: with long hair, holding up a round magnifying glass. All entirely silver grey metal.'),
spr('keys',256,128,'Three separate big old-fashioned brass door keys in a row with wide empty gaps, upright, each a different shape, slightly tarnished gold metal, ordinary objects, no faces, no eyes.'),
spr('crew',256,128,'Three separate full-body cartoon astronauts in a row with wide empty gaps, white space suits, round helmets with completely opaque dark mirrored visors, wearing chunky gaming headsets over the helmets, arms raised in panic, floating. No faces visible.'),
]
if __name__=='__main__':
    only=sys.argv[1:]
    with ThreadPoolExecutor(4) as t:list(t.map(lambda j:pixel.make(EP,*j),[j for j in JOBS if not only or j[0] in only]))
    print('PixelLab balance $%.2f'%pixel.balance())
