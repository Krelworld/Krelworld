"""Every PixelLab request for this episode. Cached: rerunning costs nothing unless a prompt changes.
House rule: the drum is an ordinary village drum. The meme character itself is never drawn."""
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
full('bedroom','Vertical frame. A small simple bedroom in a Javanese village house at night, woven mat walls, one person asleep under a patterned blanket in a low bed at lower middle, only a tuft of hair visible, moonlight from a shuttered window, wooden door slightly open at the right with darkness beyond, a large plain empty wall above the bed. Quiet, slightly spooky.'),
full('lane','Vertical frame. A narrow lane in an Indonesian kampung before dawn, small tiled-roof houses close on both sides with dark unlit windows, palm trees and electric wires against a deep blue starry sky, a crescent moon, empty pale road down the middle in the lower half, one weak street lamp. Nobody there.'),
full('meal','Vertical frame. A low family table before dawn in an Indonesian home seen from slightly above at mid height, steaming rice, fried eggs, dates, a teapot and glasses of tea, warm hanging lamp above, dark window with deep blue night sky and stars behind. No people.'),
full('post','Vertical frame. A small open wooden night watch post in a Javanese village at dusk, tiled roof, at mid height a hollow wooden log slit drum with one long vertical slot hangs from the beam on a rope, a wooden beater beside it. Rice terraces, palm trees and a few village houses behind, big violet and orange evening sky. No people, no faces.'),
full('desk','Vertical frame. A small dark bedroom desk at night, an open laptop at mid height seen straight on with a large completely blank glowing pale screen, a glass of tea, tangled cables, a small window behind with palm trees and stars. Nobody there.'),
spr('crew',256,128,'Three separate cheerful Indonesian villagers walking in a row, side view facing right, wide empty gaps between them. Left: a woman in a headscarf banging a metal pan with a spoon. Middle: a teenage boy in a sarong and cap drumming on a big empty blue plastic water jug. Right: an older man in a sarong and black cap striking a hollow wooden log slit drum held in his arm with a stick.'),
]
if __name__=='__main__':
    only=sys.argv[1:]
    with ThreadPoolExecutor(4) as t:list(t.map(lambda j:pixel.make(EP,*j),[j for j in JOBS if not only or j[0] in only]))
    print('PixelLab balance $%.2f'%pixel.balance())
