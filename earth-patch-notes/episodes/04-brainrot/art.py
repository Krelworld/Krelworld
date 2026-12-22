"""Every PixelLab request for this episode. Cached: rerunning costs nothing unless a prompt changes."""
import sys; from pathlib import Path
EP=Path(__file__).resolve().parent; sys.path.insert(0,str(EP.parent.parent))
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
from epn import pixel
RAW=EP/'assets/raw'; REF=EP.parent
P='Late-1990s strategy game pixel art, rich hand-placed detail, midnight blue shadows, warm amber light, no text, no lettering, no UI. '
G='generate-image-v2'
def S(w,h):return dict(width=w,height=h)
def full(name,desc,ref='01-sweden/assets/raw/kitchen_00.png'):return (name,G,dict(description=P+desc,image_size=S(360,640),no_background=False),{'style_image':Image.open(REF/ref).convert('RGB')})
def spr(name,w,h,desc):return (name,G,dict(description=P+desc,image_size=S(w,h),no_background=True),{})
JOBS=[
full('plato','Vertical frame. Ancient Egypt, a painted palace hall with lotus columns at dusk. A stern Egyptian king on a throne on the right holds up one hand in refusal. In front of him on the left an eager scribe proudly offers an open papyrus scroll covered in simple marks. Warm oil lamps, long shadows. Both figures in the middle of the frame, large empty dark ceiling above.'),
full('novels','Vertical frame. A candlelit English drawing room around 1800, straight-on view. Three people in Regency clothes sit on a sofa side by side, each slumped and utterly absorbed in a small novel held close to the face, eyes wide. The fire has gone out, tea is going cold, a cat is ignored on the rug, piles of books everywhere. Dark tall wall with a blank mirror above.'),
full('train','Vertical frame. Inside a crowded 1924 American commuter railway carriage at evening, straight-on view. A row of passengers in hats and coats on a bench seat all hunch over folded newspapers with pencils, frowning in identical concentration, faces visible. Empty black and white square puzzle grids on the papers. Dark window with city lights behind, warm ceiling lamps.'),
full('tv','Vertical frame. A dark 1961 American living room at night, seen from beside the television. A family of four sits in a row on a sofa facing the viewer, faces lit pale blue, mouths slightly open, holding dinner trays, completely blank expressions. Patterned wallpaper, lamp off, big dark wall above.'),
full('toilet','Vertical frame. A small tiled bathroom at night, straight-on symmetrical view. One ordinary white toilet with the lid closed stands dead centre in the lower half, an eerie pink and green glow leaking out from under the lid and lighting the tiles. Bath mat, toilet roll. Large dark tiled wall above. No people.'),
full('pond','Vertical frame. Dawn at a still New England pond in 1846, wide view. A tiny plain wooden cabin with one lit window stands among pines on the left bank, mist on the glassy water reflecting an amber sky. A bearded man in a brown coat and hat sits on the doorstep, small, writing in a notebook. A footpath leads away to the right towards a distant white village church spire.','01-sweden/assets/raw/waterfront_00.png'),
spr('runner',256,128,'Sprite sheet of the same small character, two separate poses side by side with a wide empty gap: a bearded 1840s American man with a neck beard, brown frock coat and straw hat, seen from behind, running away from the viewer. Left pose: left leg forward. Right pose: right leg forward, coat tails flying.'),
]
def edits():
    im=Image.open(RAW/'toilet_00.png').convert('RGB').crop((0,128,360,640))
    return [('toilet_open','edit-images-v2',dict(method='edit_with_text',description='The toilet lid is now open and upright. A white marble bust of a bearded ancient Greek philosopher rises out of the toilet bowl, head and neck only, mouth wide open singing dramatically like an opera singer, eyes closed, lit from below by strong pink and green light. Keep the room, tiles, pipes, mat, bin and camera identical.',image_size=S(360,512)),{'edit_images':im})]
if __name__=='__main__':
    only=sys.argv[1:]
    with ThreadPoolExecutor(4) as t: list(t.map(lambda j:pixel.make(EP,*j),[j for j in JOBS+edits() if not only or j[0] in only]))
    print('PixelLab balance $%.2f'%pixel.balance())
