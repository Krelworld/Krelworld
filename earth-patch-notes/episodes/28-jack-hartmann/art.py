"""Every PixelLab request for this film. Cached: rerunning costs nothing unless a prompt changes.
House rule: no real person is drawn or named in a prompt. No brand, no logo, no lookalike characters. The host is a pig with a stick-on moustache."""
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
PIG='a round glossy pink ceramic piggy bank with a coin slot on its back, big expressive cartoon eyes and short legs, wearing a big bushy dark brown fake moustache under its snout'
OLD=EP.parent/'11-famous-kids/assets/raw/pig_a_00.png'
JOBS=[
spr('host_a',256,128,'Four separate poses of the same character in a row with wide empty gaps, whole bodies: '+PIG+'. First: standing upright and attentive, looking straight ahead. Second: cheering happily with both front trotters up in the air. Third: standing side on and pointing to the right with one front trotter, like a presenter. Fourth: shocked, eyes wide, mouth open.',OLD),
spr('host_b',256,128,'Four separate poses of the same character in a row with wide empty gaps, whole bodies: '+PIG+'. First: doing a star jump in mid air, all four legs spread wide, very energetic. Second: strumming a small acoustic guitar and singing happily. Third: sitting down flat on its bottom, tired but content. Fourth: standing with a grumpy frown and half closed unimpressed eyes.','host_a_00.png'),
spr('things',256,128,'Four separate objects in a row with wide empty gaps, each complete: a wooden acoustic guitar; a golf club lying next to a white golf ball on a tee; a red rubber toilet plunger with a wooden handle; a big bushy dark brown fake moustache on a thin wooden stick.'),
spr('things2',256,128,'Four separate objects in a row with wide empty gaps, each complete: a shiny sparkly sequin jacket in gold and purple on a coat hanger; a black vinyl single record with a plain yellow label; a plain blank disc in a clear plastic case; a small paper cheque with a wavy line where the writing would be.'),
wide('golf','A sunny Florida university golf course in the 1960s seen from the first tee: a neat green fairway curving away between tall palm trees, a white flag on a distant green, a sand bunker, a leather golf bag full of clubs standing on the tee, a small pond with a heron, puffy clouds in a bright blue sky. Nobody there.'),
wide('bedroom','A teenage boys bedroom in the early 1960s in the evening: a single bed with a checked blanket, a cheap acoustic guitar lying on the bed, a portable record player on the floor with a stack of single records, blank rectangular posters on the wood panelled wall, a desk lamp glowing, a transistor radio on the windowsill, golf trophies on a shelf. Nobody there.'),
wide('bar','Inside a small dim neighbourhood bar at night in the 1970s: a tiny corner stage with a wooden stool, a microphone on a stand and an acoustic guitar leaning on the stool under one warm spotlight, a few empty round tables with candles, a long bar with bottles and glowing coloured lights behind it, cigarette haze. Nobody there.'),
wide('office','A county social services office in the 1970s in daylight: a grey metal desk piled with brown case folders, a rotary telephone, a typewriter, a filing cabinet with one drawer open, childrens crayon drawings pinned to a cork board, a small chair for a child beside the desk with a teddy bear on it, venetian blinds with sun coming through. Nobody there.'),
wide('studio','Inside a small video production studio for a childrens music show: a big bright green screen backdrop on the left, a video camera on a tripod and two soft box lights pointing at it, on the right a long clothes rail packed with colourful costumes and sparkly jackets, shelves crammed with props such as hats, giant foam letters and numbers, toy instruments, a guitar on a stand. Nobody there.'),
wide('conference','Inside a big education conference exhibition hall: rows of trade stand booths with tables covered in childrens books, alphabet charts, tote bags and classroom posters with blank shapes instead of words, bunting, a coffee cart, a carpeted aisle down the middle, bright overhead lights. Nobody there.'),
wide('car','View from the drivers seat of a car driving along a sunny Florida road: hands are not visible, an empty steering wheel and dashboard in the foreground with a spiral notepad and a pencil on the dashboard, through the windscreen a straight road lined with palm trees and a low yellow school building with a flagpole in the distance, blue sky. Nobody there.'),
]
if __name__=='__main__':
    only=sys.argv[1:]
    todo=[j for j in JOBS if not only or j[0] in only]
    go=lambda j:pixel.make(EP,*j[:3],{k:Image.open(v).convert('RGBA') if isinstance(v,Path) else v for k,v in j[3].items()})
    with ThreadPoolExecutor(5) as t:list(t.map(go,[j for j in todo if j[0]!='host_b']))
    [go(j) for j in todo if j[0]=='host_b']
    print('PixelLab balance $%.2f'%pixel.balance())
