"""Every PixelLab request for this film. Cached: rerunning costs nothing unless a prompt changes.
House rule: no real person is drawn or named in a prompt. No brand, no logo, no lookalike characters. The host is a pig."""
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
PIG='a round glossy pink ceramic piggy bank with a coin slot on its back, big expressive cartoon eyes and short legs, wearing a bright pink fabric headband across the top of its head'
OLD=EP.parent/'11-famous-kids/assets/raw/pig_a_00.png'
JOBS=[
spr('host_a',256,128,'Four separate poses of the same character in a row with wide empty gaps, whole bodies: '+PIG+'. First: sitting upright and attentive, looking straight ahead. Second: standing and waving one front trotter, smiling. Third: standing side on and pointing to the right with one front trotter, like a presenter. Fourth: shocked, eyes wide, mouth open.',OLD),
spr('host_b',256,128,'Four separate poses of the same character in a row with wide empty gaps, whole bodies: '+PIG+'. First: singing with its mouth wide open and eyes closed, small music notes beside it. Second: wearing small round reading glasses and a black square graduation cap, looking clever. Third: asleep, eyes closed, curled up. Fourth: jumping for joy with its trotters in the air.','host_a_00.png'),
spr('things',256,128,'Four separate objects in a row with wide empty gaps, each complete: a silver flute; a bright pink fabric headband; a rolled paper diploma tied with a red ribbon; a small plain golden trophy cup.'),
spr('sock',192,96,'Two separate poses of the same object with a wide empty gap between them, both complete: a grey woollen sock worn on a hand as a sock puppet with two mismatched button eyes. First: mouth closed. Second: mouth wide open, as if talking.'),
spr('dolls',256,128,'Four separate soft toys in a row with wide empty gaps, each complete, standing upright: four cheap rag dolls with wool hair and stitched smiles in plain blue dungarees. The first is neat and well made. The second has one eye much bigger than the other. The third has green hair and its head on crooked. The fourth has three eyes and one long arm.'),
wide('lounge','A modern family living room very early in the morning, seen from behind a soft sofa: bright plastic toys, building blocks and a baby bouncer scattered over the rug, a large flat television on the far wall whose screen is a plain glowing soft pink rectangle, a forgotten mug on a side table, grey dawn in the window. Nobody there.'),
wide('maine','A small snowy New England mill town at dusk in the 1980s: a long red brick mill with a tall chimney beside a frozen river, a white wooden church steeple, little clapboard houses with lit windows, pine trees, an old car parked under a streetlamp. Nobody there.'),
wide('annie','Inside a small town community theatre: a little wooden stage with a hand painted backdrop of a 1930s city at night and a row of small iron beds, footlights glowing, a spotlight on the empty middle of the stage, a few rows of folding chairs in front, a rail of tiny costumes at the side. Nobody there.'),
wide('flat','A tiny cramped apartment in a big city at night: an electric keyboard on a stand with sheet music, an acoustic guitar leaning on the wall, a mattress on the floor, a bare bulb, piles of notebooks, a window with a fire escape and the glittering skyline beyond. Nobody there.'),
wide('diner','A late night city diner booth seen from the front: red leather seats, a table with two tall milkshakes, two coffee cups and a plate of fries, neon glow in the rainy window behind, chrome napkin holder. Both seats are empty. Nobody there.'),
wide('orchpit','Inside the orchestra pit of a big musical theatre during a show, seen from the back of the pit: rows of music stands with small lamps, a grand piano keyboard, an empty conductors podium with a baton on it, and high above the pit edge the underside of a glittering golden desert palace stage set with a small flying carpet silhouette. Nobody there.'),
wide('classroom','A cheerful primary school music room in daylight: xylophones, tambourines, small drums and maracas on low shelves, a circle of tiny coloured chairs on a round rug, an upright piano, paper stars and coloured shapes pinned to the wall, sun through tall windows. Nobody there.'),
wide('kitchen','A small quiet apartment kitchen in soft early morning light: a wooden table with a childs wooden highchair pulled up to it, an empty bowl and a small spoon on the tray, two cold mugs, a window with pale blue light, a fridge covered in plain coloured magnets. Nobody there. Still and gentle.'),
wide('studio','A one bedroom city apartment turned into a tiny film studio: a bright green cloth backdrop hung on a frame right in front of a double bed, two softbox lights on stands, a camera on a tripod, a small electric keyboard, a basket of soft toys and a toy farm on the floor, a laundry rack pushed into the corner, cables everywhere. Nobody there.'),
wide('church','A plain friendly church hall in a big city on a winter evening: an old upright piano with open sheet music against the wall, a circle of folding chairs, a trestle table with a coffee urn and paper cups, a noticeboard with blank coloured papers, tall arched windows with street light outside, coats on hooks. Nobody there.'),
wide('rail','A bedroom corner with a long clothes rail seen from the front: ten identical bright pink t-shirts and ten identical pairs of blue denim dungarees hanging in a neat row, and above them a shelf with a long neat line of identical bright pink headbands. A full length mirror, warm lamp. Nobody there.'),
]
if __name__=='__main__':
    only=sys.argv[1:]
    todo=[j for j in JOBS if not only or j[0] in only]
    go=lambda j:pixel.make(EP,*j[:3],{k:Image.open(v).convert('RGBA') if isinstance(v,Path) else v for k,v in j[3].items()})
    with ThreadPoolExecutor(5) as t:list(t.map(go,[j for j in todo if j[0]!='host_b']))
    [go(j) for j in todo if j[0]=='host_b']
    print('PixelLab balance $%.2f'%pixel.balance())
