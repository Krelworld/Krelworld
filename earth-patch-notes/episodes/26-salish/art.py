"""Every PixelLab request for this film. Cached: rerunning costs nothing unless a prompt changes.
House rule: no real person is drawn or named in a prompt. No brand, no logo, no lookalike characters. The host is a pig with a camera round its neck."""
import sys; from pathlib import Path
EP=Path(__file__).resolve().parent; sys.path.insert(0,str(EP.parent.parent))
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
from epn import pixel
P='Late-1990s strategy game pixel art, rich hand-placed detail, midnight blue shadows, warm amber light, no text, no lettering, no UI. '
G='generate-image-v2'
def S(w,h):return dict(width=w,height=h)
def wide(name,desc,ref='04-brainrot/assets/raw/novels_00.png'):return (name,G,dict(description=P+'Wide landscape frame. '+desc,image_size=S(640,360),no_background=False),{'style_image':Image.open(EP.parent/ref).convert('RGB')})
def spr(name,w,h,desc,style=None):return (name,G,dict(description=P+desc,image_size=S(w,h),no_background=True),{'style_image':Path(style) if '/' in str(style) else EP/'assets/raw'/style} if style else {})
PIG='a round glossy pink ceramic piggy bank with a coin slot on its back, big expressive cartoon eyes and short legs, with a small black photo camera hanging on a strap around its neck'
OLD=EP.parent/'11-famous-kids/assets/raw/pig_a_00.png'
JOBS=[
spr('host_a',256,128,'Four separate poses of the same character in a row with wide empty gaps, whole bodies: '+PIG+'. First: standing upright and attentive, looking straight ahead. Second: cheering happily with both front trotters up in the air. Third: standing side on and pointing to the right with one front trotter, like a presenter. Fourth: shocked, eyes wide, mouth open.',OLD),
spr('host_b',256,128,'Four separate poses of the same character in a row with wide empty gaps, whole bodies: '+PIG+'. First: leaping through the air in a graceful split jump like a dancer, all four legs stretched out. Second: holding the camera up to one eye and taking a photograph, a small white flash. Third: sitting down flat on its bottom, tired but content. Fourth: looking very shy, peeking out sideways with blushing cheeks.','host_a_00.png'),
spr('things',256,128,'Four separate objects in a row with wide empty gaps, each complete: a white pump bottle of moisturiser with a plain blank label; a folded grey sweatshirt; a plain gold trophy cup on a small base; a wrapped foil blind bag packet with a big question mark on it.'),
spr('food',256,128,'Four separate objects in a row with wide empty gaps, each complete: a folded cheese quesadilla on a paper tray; a small paper bag of tortilla chips; a small carton of chocolate milk with a straw; a small round cuddly plush toy bear with a keyring loop.'),
wide('darkroom','A photographers darkroom lit only by a deep red safelight: a wooden bench with three developing trays of liquid, a tall photographic enlarger, bottles of chemicals on shelves, black and white prints pegged up to dry on a string across the room, a big sink, an old film camera on a tripod in the corner. Nobody there.'),
wide('library','Inside a small friendly town public library in daylight: tall wooden bookshelves in rows, a reading table with green lamps, a spiral of colourful childrens books on a low shelf, a wooden ladder on rails, a big arched window with sun coming in, a camera on a tripod standing between the shelves. Nobody there.'),
wide('gym','Inside a gymnastics training hall: a balance beam in the middle, uneven bars, a vaulting table, a bucket of white chalk with chalk dust on the blue crash mats, a wall of ribbons and medals, high windows with afternoon light. Nobody there.'),
wide('aisle','Inside a huge brightly lit big box department store at night after closing: a long wide aisle with shelves of pillows, duvets, sleeping bags, fairy lights and toys on both sides, a red shopping trolley half full of pillows left in the middle of the aisle, shiny floor, a wall clock. Nobody there.'),
wide('cabin','Inside a cosy log cabin living room at Christmas at night: a big decorated Christmas tree with a pile of wrapped presents, a stone fireplace with stockings and a fire burning, a long wooden table laid out with board games and playing cards, eight empty chairs around it, snow falling outside the windows. Nobody there.'),
wide('booth','Inside a film sound recording studio voice booth: a big studio microphone with a round pop shield on a stand in the middle, headphones hanging on a music stand with a script, grey foam soundproofing on the walls, a window into a control room full of glowing mixing desk lights, a red recording lamp lit above the door. Nobody there.'),
wide('street','A busy city street corner in bright daylight seen from the pavement: a zebra crossing, a row of old brick buildings with fire escapes, a newspaper stand, a fire hydrant, a street lamp, a yellow cab parked at the kerb, pigeons, a pair of pink ballet shoes left on the pavement. No people anywhere.'),
]
if __name__=='__main__':
    only=sys.argv[1:]
    todo=[j for j in JOBS if not only or j[0] in only]
    go=lambda j:pixel.make(EP,*j[:3],{k:Image.open(v).convert('RGBA') if isinstance(v,Path) else v for k,v in j[3].items()})
    with ThreadPoolExecutor(5) as t:list(t.map(go,[j for j in todo if j[0]!='host_b']))
    [go(j) for j in todo if j[0]=='host_b']
    print('PixelLab balance $%.2f'%pixel.balance())
