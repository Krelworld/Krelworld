"""Every PixelLab request for this film. Cached: rerunning costs nothing unless a prompt changes.
House rule: no real person is drawn or named in a prompt. No brand, no logo, no lookalike characters. The host is a pig in a sweatband."""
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
PIG='a round glossy pink ceramic piggy bank with a coin slot on its back, big expressive cartoon eyes and short legs, wearing a bright yellow towelling sports sweatband around its head'
OLD=EP.parent/'11-famous-kids/assets/raw/pig_a_00.png'
JOBS=[
spr('host_a',256,128,'Four separate poses of the same character in a row with wide empty gaps, whole bodies: '+PIG+'. First: standing upright and attentive, looking straight ahead. Second: dancing happily with both front trotters up in the air. Third: standing side on and pointing to the right with one front trotter, like a presenter. Fourth: shocked, eyes wide, mouth open.',OLD),
spr('host_b',256,128,'Four separate poses of the same character in a row with wide empty gaps, whole bodies: '+PIG+'. First: doing a star jump with all four legs spread wide, grinning. Second: exhausted and out of breath, slumped, tongue out, drops of sweat. Third: sitting down flat on its bottom, tired but content. Fourth: wearing small round reading glasses, looking clever and thoughtful.','host_a_00.png'),
spr('things',256,128,'Four separate objects in a row with wide empty gaps, each complete: a small plain white business card; a chunky black video camera on a short tripod; a paint roller with teal paint on it; a pair of wooden drumsticks crossed.'),
spr('tin',192,96,'Two separate poses of the same object with a wide empty gap between them, both complete: a dented metal tin of teal paint with a wire handle and two round friendly cartoon eyes on its side. First: lid firmly on. Second: lid lifted up like an open mouth, as if grunting.'),
wide('store','Inside a big home improvement warehouse shop at the paint counter: a long counter with a paint mixing machine and a tin of paint under it, a tall wall of small coloured paint sample cards behind, shelves stacked with paint tins, brushes and rollers on hooks, a wide concrete aisle. Nobody there.'),
wide('garage','A suburban home garage at night used as a band room and tiny film studio: a drum kit in the middle, two guitar amplifiers, a microphone stand, a bright green cloth pinned across the back wall, a camera on a tripod, a work light on a stand, a lawnmower and paint tins pushed into the corner, the garage door half open on a dark street. Nobody there.'),
wide('accent','A plain living room being decorated in daylight: one whole wall freshly painted a bold teal while the other walls are plain cream, a stepladder, a paint tray and roller on a dust sheet on the floor, masking tape along the skirting board, a sofa covered with a sheet. Nobody there.'),
wide('barn','An old wooden horse barn converted into a workshop, deep in tall green woods at golden hour: big sliding barn doors slightly open with warm light inside, a gravel drive, a dirt road disappearing into the trees, wild grass, long shadows. Nobody there.'),
wide('barnin','Inside a converted wooden horse barn used as a music and film studio: a drum kit, a vibraphone, a pair of big copper kettle drums, synthesizer keyboards on stands, a tall bookshelf with books and a small doll on it, a rail of bright costumes, a large green screen wall with studio lights, wooden beams overhead. Nobody there.'),
wide('theatre','A grand old theatre seen from the back of the stalls just before a childrens show: rows of red seats, a big stage lit with bright teal, orange and pink lights, giant coloured balloons and streamers on the stage, a glitter ball, confetti in the air. The seats are empty. Nobody there.'),
wide('peril','A bright cartoon adventure island as a child would imagine it: a small volcano with a river of glowing orange lava, stepping stones across the lava, palm trees, a rope bridge, and a row of pink flamingos standing guard on the beach looking stern, turquoise sea. Playful, not frightening. Nobody there.'),
wide('hospital','A quiet playroom in a childrens hospital on a winter night at Christmas: a small Christmas tree with warm fairy lights, paper snowflakes stuck on a big dark window with snow falling outside, a few small empty chairs in a half circle, a shelf of picture books and soft toys, one soft lamp. Nobody there. Still, gentle and kind.'),
wide('house','The back of a two storey suburban family house at night seen from the garden: a big pitched tiled roof with a chimney, warm lit windows, a back door, a lawn with a picnic table, paper lanterns and bunting strung up for a childrens birthday party, a few balloons tied to the fence, starry sky. Nobody there.'),
wide('creek','A small quiet creek in tall woods at dusk: a little newly built wooden footbridge over the water and a simple wooden bench beside it, ferns, mossy stones, very tall trees, soft golden light through the leaves, and one small bird of prey gliding high in the pale sky. Nobody there. Peaceful.'),
]
if __name__=='__main__':
    only=sys.argv[1:]
    todo=[j for j in JOBS if not only or j[0] in only]
    go=lambda j:pixel.make(EP,*j[:3],{k:Image.open(v).convert('RGBA') if isinstance(v,Path) else v for k,v in j[3].items()})
    with ThreadPoolExecutor(5) as t:list(t.map(go,[j for j in todo if j[0]!='host_b']))
    [go(j) for j in todo if j[0]=='host_b']
    print('PixelLab balance $%.2f'%pixel.balance())
