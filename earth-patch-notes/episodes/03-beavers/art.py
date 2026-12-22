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
def full(name,desc,ref='01-sweden/assets/raw/waterfront_00.png'):return (name,G,dict(description=P+desc,image_size=S(360,640),no_background=False),{'style_image':Image.open(REF/ref).convert('RGB')})
def spr(name,w,h,desc):return (name,G,dict(description=P+desc,image_size=S(w,h),no_background=True),{})
JOBS=[
full('valley','Vertical frame. View from high in the air over the Idaho wilderness, late summer morning, 1948. The top 60 percent is deep clear blue sky with a few small soft clouds, empty. Below, layered forested mountain ridges in blue haze, and at the bottom a grassy valley with a winding silver stream and conifers seen from above. No buildings, no roads, no aircraft.'),
full('orchard','Vertical frame, side-on view. A small Idaho apple orchard in warm evening light, 1948. In the lower third a straight irrigation ditch full of water, blocked by a messy pile of sticks so that the water has flooded the grass. Several apple trees have been gnawed through and toppled, pale pointed stumps with chips. A white wooden farmhouse with a lit porch in the distance, mountains behind, large amber sky. No people, no animals.'),
full('mule','Vertical frame, side-on view on a narrow rocky mountain trail with conifers and blue peaks, 1948. One brown pack mule stands large in the middle of the frame, facing right, stiff legged, ears flat back, eyes wide and rolling with alarm, looking back over its shoulder at two pale slatted wooden crates strapped to its pack saddle. No people. Big amber evening sky above.'),
full('airfield','Vertical frame, side-on eye level view of a quiet grass flying field in Idaho, 1948, bright morning. Flat short grass fills the bottom third, empty. Behind it at the left edge, a small wooden hangar and a windsock. Low forested hills on the horizon. The top 60 percent is open pale blue sky, empty. No people, no aircraft, no animals.'),
full('meadow','Vertical frame, side-on eye level view of a remote mountain meadow at golden hour. A shallow clear stream curves across the lower middle, long grass and wildflowers in the foreground, dark conifers on both sides, blue mountains behind, glowing amber sky on top. Completely empty: no animals, no people, no buildings.'),
spr('beavers',256,256,'Sprite sheet of the same cartoon-realistic old brown beaver with a grey muzzle and big orange front teeth, four separate poses in a two by two grid with wide empty gaps. Top left: walking on all fours, side view facing right, flat scaly tail behind. Top right: sitting upright facing the viewer, paws on belly, deadpan unimpressed face. Bottom left: standing upright on hind legs, side view facing right, looking up. Bottom right: head and shoulders only, facing the viewer, half-closed weary eyes.'),
spr('box',256,128,'Two separate objects side by side with a wide empty gap. Left: a closed pale raw pine wooden box, wide and low like a suitcase, planks peppered with round air holes, tied with tan rope, front view. Right: the same box lying open flat like an open suitcase, hinged in the middle into two shallow wooden trays, empty, front view from slightly above.'),
spr('chute',160,160,'One round white rayon parachute canopy, open and full of air, scalloped lower edge, cream and pale gold panels with soft shading, seen from the side and slightly below, thin white cords converging to one point at the bottom centre. Nothing hanging from it.'),
spr('plane',200,96,'One 1920s single-engine high-wing cabin monoplane, dark navy blue body, one long wing on top of the cabin with diagonal struts, round radial engine at the nose, two fixed wheels, rounded tail, open cabin door in the side, exact side view facing right, in flight.'),
]
def edits():
    im=Image.open(RAW/'meadow_00.png').convert('RGB').crop((0,100,360,612))
    return [('meadow_dam','edit-images-v2',dict(method='edit_with_text',description='A year later: a long neat beaver dam of sticks and mud now crosses the stream in the lower middle, holding back a wide calm pond that reflects the amber sky, with one large dome shaped beaver lodge of sticks standing in the water. Keep the mountains, trees, sky, flowers, light and camera identical. No animals.',image_size=S(360,512)),{'edit_images':im})]
if __name__=='__main__':
    only=sys.argv[1:]
    with ThreadPoolExecutor(5) as t: list(t.map(lambda j:pixel.make(EP,*j),[j for j in JOBS+edits() if not only or j[0] in only]))
    print('PixelLab balance $%.2f'%pixel.balance())
