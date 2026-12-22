"""Every PixelLab request for this episode. Cached: rerunning costs nothing unless a prompt changes.
House rule: the drum is an ordinary wooden drum. The meme character itself is never drawn."""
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
full('witness','Vertical frame. Inside a grand wood-panelled American courtroom at dusk, seen from the front. In the centre at mid height, Santa Claus in full red suit and huge white beard sits upright in the wooden witness stand, hands folded, deadpan and slightly tired. A brass microphone in front of him, tall windows with falling snow behind him. Dark polished wood below, empty dark ceiling above.'),
full('court','Vertical frame. The same kind of wood-panelled courtroom at dusk, empty of people. In the centre foreground a long wooden evidence table with a completely bare top at mid height, lit by one warm lamp from above. Behind it the empty judge bench with a tall chair and a wooden gavel, snow falling in tall windows. Dark empty ceiling above.'),
full('arcade','Vertical frame. A dark arcade at night, a long row of glowing game cabinets receding in perspective on both sides of a central aisle, every screen a plain bright empty colour, teal, magenta, amber, reflections on the polished floor, nobody there.'),
full('registry','Vertical frame. A small old French trademark office at night, wooden desk at mid height with a green lamp, a big rubber stamp, stacked ledgers and brass drawers, tall window behind showing Paris rooftops with the Eiffel Tower small in the distance under stars. Nobody there.'),
full('roof','Vertical frame. Snowy rooftops of a small town on Christmas night under a huge starry blue sky. On the ridge of a roof at mid height Santa Claus sits beside a brick chimney, a sack of presents next to him, hunched over a glowing smartphone that lights his face pale blue. Warm lit windows far below.'),
spr('santas',256,128,'Two separate framed pictures side by side with a wide empty gap. Left: a very simple flat two-dimensional cartoon drawing of Santa Claus on plain white paper, three colours, like a child would draw, thin black frame. Right: a detailed realistic oil painting portrait of Santa Claus with a big white beard, dark background, ornate gold frame.'),
spr('drums',256,128,'Three separate objects in a row with wide empty gaps, no faces, no eyes. Left: a very tall thin hollow bamboo-shaped wooden log drum with one long vertical slot, standing upright. Middle: an ordinary Indonesian kentongan, a hollow wooden log drum with one long vertical slot and a carved knob on top, standing upright. Right: a very short fat wooden log drum with one slot, dark orange brown, with a pair of red boxing gloves hung on its sides.'),
]
if __name__=='__main__':
    only=sys.argv[1:]
    with ThreadPoolExecutor(4) as t:list(t.map(lambda j:pixel.make(EP,*j),[j for j in JOBS if not only or j[0] in only]))
    print('PixelLab balance $%.2f'%pixel.balance())
