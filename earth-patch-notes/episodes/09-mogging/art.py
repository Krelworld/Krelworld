"""Every PixelLab request for this episode. Cached: rerunning costs nothing unless a prompt changes.
House rule: no real person is drawn."""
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
full('gym','Vertical frame. An old brick bodybuilding gym at night, warm hanging lamps, iron weights on racks along both walls, a big empty mirror at the back, bare rubber floor filling the lower half. Completely empty, no people.'),
full('pool','Vertical frame. A very long narrow rectangular reflecting pool in a park at dusk, lying flat and stretching straight away from the viewer from the bottom edge to the distance, mirror-still water, trees on both sides, and at the far end on the horizon a row of tall lit city skyscrapers under a big starry sky. No people, no monuments.'),
full('kitchen','Vertical frame. A cosy kitchen at night, a wide wooden table running across the frame at mid height with a completely bare empty top dusted with flour, a glowing oven behind, hanging copper pans, a window with a dark blue sky. No bread, no people.'),
full('lane','Vertical frame. A misty cobbled village street in England around 1850 at dawn, gas lamps, brick cottages with smoking chimneys receding on both sides, an empty road across the lower half. No people, no animals.'),
full('sofa','Vertical frame. A small living room at night lit by one warm lamp. At mid height one enormous smug fluffy ginger cat lies in the exact centre of a green sofa like royalty, chest out, half-closed eyes looking down at the viewer, taking up the whole sofa. Rug and bare floor below, dark wall and blank picture frames above.'),
spr('pair',256,128,'Two separate small full-body cartoon men standing with a wide empty gap between them, facing front, each drawn completely from the top of the hair to the soles of the shoes, with generous empty space above the heads and below the feet. Left: a cheerful bodybuilder in a red vest, black trousers and white boots, hugely wide shoulders, tiny head with a big grin, hands on hips. Right: a thin ordinary man with glasses, grey tracksuit and white trainers, much shorter, arms hanging, unimpressed, looking up sideways.'),
spr('bread',256,128,'Two separate loaves of bread with a wide empty gap. Left: a magnificent huge golden round sourdough loaf with a beautiful leaf pattern scored in its crust, glowing. Right: a small sad flat grey collapsed misshapen loaf. No faces.'),
spr('walker',128,128,'One full-body cartoon Victorian man from 1850 in a brown coat, waistcoat and flat cap, side view facing right, walking slowly mid-step with a stick, whole body visible head to boots.'),
]
if __name__=='__main__':
    only=sys.argv[1:]
    with ThreadPoolExecutor(4) as t:list(t.map(lambda j:pixel.make(EP,*j),[j for j in JOBS if not only or j[0] in only]))
    print('PixelLab balance $%.2f'%pixel.balance())
