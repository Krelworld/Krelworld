"""Every PixelLab request for this film. Cached: rerunning costs nothing unless a prompt changes.
House rule: no real person is drawn or named in a prompt. No brand, no logo, no lookalike characters."""
import sys; from pathlib import Path
EP=Path(__file__).resolve().parent; sys.path.insert(0,str(EP.parent.parent))
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
from epn import pixel
P='Late-1990s strategy game pixel art, rich hand-placed detail, midnight blue shadows, warm amber light, no text, no lettering, no UI. '
G='generate-image-v2'
def S(w,h):return dict(width=w,height=h)
def wide(name,desc,ref='04-brainrot/assets/raw/novels_00.png'):return (name,G,dict(description=P+'Wide landscape frame. '+desc,image_size=S(640,360),no_background=False),{'style_image':Image.open(EP.parent/ref).convert('RGB')})
def spr(name,w,h,desc,style=None):return (name,G,dict(description=P+desc,image_size=S(w,h),no_background=True),{'style_image':EP/'assets/raw'/style} if style else {})
BKT='a cute small cartoon wooden bucket character: a round old oak pail with two iron hoops, a rope handle, two big expressive eyes on the front, tiny legs'
JOBS=[
spr('bucket_a',256,128,'Four separate poses of the same character in a row with wide empty gaps, whole bodies: '+BKT+'. First: empty, looking up hopefully. Second: half full of glossy green slime, looking uneasy. Third: walking to the right, full to the brim with glossy green slime. Fourth: overflowing, green slime pouring down its sides, horrified.'),
spr('bucket_b',256,128,'Four separate poses of the same character in a row with wide empty gaps, whole bodies: '+BKT+'. First: asleep, eyes closed. Second: wearing small round reading glasses and reading an open book. Third: wearing big headphones, bored. Fourth: clean, empty and happy, jumping.','bucket_a_00.png'),
spr('things',256,128,'Six separate objects in a row with wide empty gaps: a polished wooden toilet seat; a fat old leather book; a metal street litter bin; a plastic cup half full of lemonade; a full pint glass of beer with a foamy head; a small framed picture of a jaguar face.'),
wide('breakfast','A sunny 1990s style kitchen breakfast table seen from the front: a large open newspaper lying flat with blank grey blocks instead of words, a mug of coffee, toast, a boiled egg, sunglasses and a beach hat. Warm morning window light. No people.'),
wide('academy','A huge eccentric inventors hall in 1726, wood beams, candles and strange machinery. One inventor in a powdered wig rests his head on a marble pillow, another proudly holds up a completely bald pink sheep, others stir bubbling flasks. A tall astonished traveller in a blue coat stands on the left.'),
wide('engine','An enormous square wooden machine fills a stone hall in 1726: a frame twenty feet wide holding hundreds of small wooden blocks strung on wires, each with a tiny blank paper square. Rows of students in white shirts all around the edges turn iron handles. A proud thin professor in a long wig and black gown stands in front.'),
wide('prof','Close view of a wildly enthusiastic thin old professor in a long grey wig and black gown in 1726, arms flung wide open, mad gleaming eyes, on the left; behind him on the right the giant wooden frame of hundreds of small wooden word blocks with iron handles, candlelight.'),
wide('readers','A candlelit stone hall in 1726 seen from the front: four long rows of students in white shirts and waistcoats sit close together, each leaning forward carefully reading a sheet of paper with total concentration, a candle for each. Behind them the giant dark wooden frame machine. Quiet, warm, dignified.'),
wide('retro','A dark 1984 study at night, one bulky old home computer with a glowing green blank screen sitting at a dining table as if it were a guest, with a napkin, knife and fork, and a plate of lettuce and roast lamb in front of it. One candle. No people.'),
wide('books','A colossal automated warehouse at night, conveyor belts carrying thousands of identical plain books past a big humming printing machine, shelves of identical books stretching to the horizon, one single spotlight on a book on a small velvet cushion in the middle. No people, all covers blank.'),
wide('farm','A huge open plan office in 2009 at night, endless identical rows of exhausted people typing at small computers under strip lights, stretching to the horizon like a factory farm, a conveyor belt of blank paper pages running through the middle, straw on the floor.'),
wide('rooster','A quiet suburban hillside street at golden dusk with absurd full-size houses: in the centre a big family house shaped exactly like a giant rooster with windows, a door and a red comb roof; on the left a tall house shaped like a giraffe; on the right a house shaped like a giant red mushroom. Mowed lawns, letterboxes. No people.'),
wide('kitchen','A ridiculously perfect glossy dream kitchen, white cupboards, copper pans, flowers, sun rays, in the centre a large cooker seen straight on with a row of many big round knobs of different sizes, some melted and some in the wrong place. Slightly wrong cabinet handles. No people.'),
wide('carver','A proud big bearded man in a leather apron stands on the left with arms wide open beside a colossal impossibly detailed wooden carving of an eagle riding a motorcycle, wood shavings, a barn workshop, sun rays.'),
wide('cake','A tearful hopeful round old man in a chef hat stands in a small kitchen behind an impossible gigantic seven-layer cake much bigger than he is, leaning dangerously, with strawberries and far too many candles. Warm light.'),
wide('dream','A glowing magical fantasy sweet land: a river of chocolate, giant lollipop trees, candy cane arches, rainbow, sparkling lights, purple and pink sky, a mushroom made of cake. Over the top gorgeous advertising picture. No people.'),
wide('warehouse','The inside of a big bare grey industrial warehouse in daylight, almost empty: one small sad bouncy castle in the corner, one plastic candy cane leaning on a wall, one folding table with a few paper cups, a small puzzled group of parents and children in raincoats standing in the middle of the empty concrete floor.'),
wide('actor','A bewildered tired actor in a cheap ill-fitting yellow tailcoat and bow tie stands in a bare warehouse in front of a wrinkled backdrop, staring at a very thick stack of paper pages in his hands, more pages falling on the floor.'),
wide('springs','A cold grey river in a misty Tasmanian eucalyptus forest. On the near bank stand several hopeful tourists in swimming costumes, bathrobes and flip flops holding towels and rubber rings, looking at the freezing water, one holding a big map upside down.'),
wide('pub','A small old wooden country pub with a veranda at dusk in a misty Tasmanian valley, warm windows, a long outdoor wooden bar in front with a perfect row of twelve full untouched glasses of beer, an empty road leading away into the forest. No people.'),
wide('lions','A grassy zoo lion habitat at night seen from the front: four lions lounging completely relaxed on a big flat rock, one asleep on its back, one yawning, a stout fence behind them, moonlight, warm lamp on the path. No people.'),
wide('street','A quiet American small town street at night, wet asphalt, street lamps, brick shops with blank signs, a large male lion standing calmly next to a metal garbage can in the middle of the picture under a lamp. No people.'),
wide('jaguar','A zoo path in daylight during a training drill: in the centre a serious middle-aged zookeeper in khaki shorts creeps on tiptoe like a big cat, holding up a large framed picture of a jaguar face in front of his chest. Behind bushes on the left, colleagues with nets crouch very seriously; on the right a policeman with a radio takes notes.'),
wide('bots','A gigantic dark server hall filled with thousands of identical tiny square robots sitting in rows, every one wearing headphones and staring ahead blankly, small green lights, seen from the front, stretching to the horizon, an empty concert stage with one microphone in front of them.'),
wide('thumb','Bold simple dramatic composition for a poster, very bright and high contrast, large subjects. On the left a giant old wooden machine from 1726 with iron handles and hundreds of small wooden blocks, pouring a thick glowing bright green river of slime out of a big spout. On the right, huge, close up: '+BKT+', completely horrified, overflowing with the green slime. Dark background, the top quarter is plain dark and empty.'),
]
if __name__=='__main__':
    only=sys.argv[1:]
    todo=[j for j in JOBS if not only or j[0] in only]
    go=lambda j:pixel.make(EP,*j[:3],{k:Image.open(v).convert('RGBA') if isinstance(v,Path) else v for k,v in j[3].items()})
    first=[j for j in todo if j[0]!='bucket_b']
    with ThreadPoolExecutor(5) as t:list(t.map(go,first))
    [go(j) for j in todo if j[0]=='bucket_b']
    print('PixelLab balance $%.2f'%pixel.balance())
