"""Every PixelLab request for this film. Cached: rerunning costs nothing unless a prompt changes.
House rule: no real person, brand or logo in a prompt. The faller is the channel's pig, in a hard hat."""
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
PIG='a round glossy pink ceramic piggy bank with a coin slot on its back, big expressive cartoon eyes and short legs, wearing a yellow construction hard hat and round safety goggles'
OLD=EP.parent/'11-famous-kids/assets/raw/pig_a_00.png'
JOBS=[
spr('diver_a',256,128,'Four separate poses of the same character in a row with wide empty gaps, whole bodies: '+PIG+'. First: standing at attention, looking straight ahead, determined. Second: falling through the air face down like a skydiver, all four legs spread wide, cheeks flapping. Third: shocked, eyes wide, mouth open. Fourth: seen from above, hanging on desperately by its two front trotters, back legs dangling.',OLD),
spr('kit',256,128,'Four separate objects in a row with wide empty gaps, each complete: a big steel drill bit with three toothed cones; a rusty round metal cap bolted to a concrete slab, about the size of a dinner plate; a glass thermometer with red liquid at the very top; a small spinning globe of the Earth on a stand.'),
wide('icehole','A vast flat polar ice sheet at blue twilight under a starry sky: in the middle of the ice a huge perfectly round dark shaft going straight down, ringed with a low steel collar and small orange warning lamps, a little scaffold tower with a ladder beside it, one red flag on a pole, snow drifts and a few supply crates. Nobody there.'),
wide('ruin','Inside a ruined abandoned concrete drilling station in the far north: broken roof with snow drifting in, rusted machinery and pipes, peeling walls, rubble on the floor, and in the middle of the concrete floor one small rusty round metal cap welded shut with bolts, lit by a shaft of cold daylight. Nobody there.'),
wide('shaft','Looking straight down a perfectly round vertical tunnel bored through rock, seen from the top: rings of lamps getting smaller and smaller into the distance, layers of rock strata on the walls turning from grey to dark red to glowing orange far below, a vanishing point of white-hot light at the very centre. Dramatic depth. Nobody there.'),
]
if __name__=='__main__':
    only=sys.argv[1:]
    todo=[j for j in JOBS if not only or j[0] in only]
    go=lambda j:pixel.make(EP,*j[:3],{k:Image.open(v).convert('RGBA') if isinstance(v,Path) else v for k,v in j[3].items()})
    with ThreadPoolExecutor(5) as t:list(t.map(go,todo))
    print('PixelLab balance $%.2f'%pixel.balance())
