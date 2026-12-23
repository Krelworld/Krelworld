"""Every PixelLab request for this film. Cached: rerunning costs nothing unless a prompt changes.
House rule: no living child is ever drawn, named in a prompt, or hinted at. No brand, no logo."""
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
PIG='a cute small cartoon piggy bank character: round glossy pink china pig body with a coin slot on top, two big expressive eyes, small snout, tiny legs'
JOBS=[
wide('stage','Inside a grand old empty theatre at night, seen from the stalls: a wide wooden stage with tall red velvet curtains drawn open, one warm spotlight on the empty centre of the stage, gilded boxes on both sides, rows of dark empty seats at the bottom. No people.'),
spr('pig_a',256,128,'Four separate poses of the same character in a row with wide empty gaps, whole bodies: '+PIG+'. First: standing and looking up hopefully. Second: walking to the right. Third: shocked, eyes wide. Fourth: standing proudly with a small brass padlock hanging on its belly.'),
spr('pig_b',256,128,'Four separate poses of the same character in a row with wide empty gaps, whole bodies: '+PIG+'. First: lying upside down on its back, empty, sad, legs in the air. Second: jumping for joy with gold coins flying around it. Third: wearing big studio headphones. Fourth: asleep, eyes closed, curled up.','pig_a_00.png'),
spr('cat',256,128,'Three separate poses of the same tabby cat in a row with wide empty gaps, whole bodies: sitting upright facing front looking smug; walking to the right with tail up; rolling on its back playfully.'),
spr('things',256,128,'Five separate objects in a row with wide empty gaps: a small tin pail of peanut butter with a plain blank label; a tin whistle; a simple old cloth doll wearing a big flat cap; an old brass padlock; a tall plain white moisturiser pump bottle with a blank label.'),
wide('booths','A modern dubbing studio at night: a long row of five glass recording booths side by side, in each one an adult voice actor with headphones acts wildly into a microphone, huge exaggerated expressions, each booth lit in a different colour. A mixing desk in the foreground.'),
wide('georgian','A candlelit London drawing room in 1765. On the right a small boy in a powdered wig and red embroidered coat sits playing a harpsichord. On the left a thin suspicious gentleman in a grey wig and dark coat leans forward holding a notebook and quill, narrowing his eyes. Wide empty wooden floor between them, a half open door at the back.'),
wide('catscene','The same candlelit London drawing room in 1765. The harpsichord stands abandoned with its stool knocked over. In the centre on the floor a small boy in a powdered wig and red coat lies on his stomach, delighted, face to face with a tabby cat. On the left a thin gentleman in a grey wig watches, astonished, writing in a notebook.'),
wide('register','An old church records room in 1769, towering shelves of huge leather birth registers, one enormous register open on a reading desk under a candle, ladders, dust in the light, a tall narrow window. No people.'),
wide('locked','A bare stone palace room in Salzburg at night, a heavy locked wooden door with a big iron lock, one small desk with one candle and an enormous mountain of music paper covered in notes piling to the ceiling, a small boy in a powdered wig and red coat just visible writing behind the pile.'),
wide('crush','A London street outside a grand theatre in winter 1804 at dusk, an enormous jostling crowd in top hats and bonnets filling the whole square, eight soldiers in red coats and tall hats in a line struggling to hold them back from the doors, lamps glowing, a carriage stuck in the middle.'),
wide('pit','Inside a packed Georgian theatre in 1804. On the stage in the centre a small thirteen year old boy in black velvet as Hamlet holds up a skull in a spotlight. In the pit below, gentlemen in cravats are fainting, and ladies leaning from the boxes fan them with large fans.'),
wide('wings','The dark side wing of a Georgian theatre stage in 1804: a tall jealous leading actor in a Roman toga and laurel wreath hides behind a velvet curtain on the left, hand to his mouth, coughing very loudly on purpose, eyes sliding sideways towards the bright empty stage on the right.'),
wide('manager','A shabby Victorian theatre dressing room in 1838, a stout beaming theatre manager in a top hat and checked trousers gestures proudly with both hands towards a small empty wooden podium in a pool of light on the right. Playbills with no lettering, costumes, candles, a birthday cake with ten candles on a barrel.'),
wide('shop','A 1920s American general store interior, warm lamps, long wooden shelves packed to the ceiling with hundreds of identical small tin pails, whistles, cloth dolls in big flat caps and tins, a wooden counter in front with a brass cash register. No people, all labels blank.'),
wide('circus','A small 1923 circus tent entrance in sunny California, a queue of families holding out shoes, bundles of clothes and tins of milk to a clown at a ticket booth, a huge heap of shoes and tins beside it, a camel and a lion in a cage looking on.'),
wide('vault','Inside a grand 1930s bank vault, an enormous round steel door standing open on the right, walls of small brass deposit boxes, a small stone pedestal in the centre under a warm light, marble floor. No people.'),
wide('soundstage','A 1930s Hollywood sound stage: a brightly lit painted storybook street set with a giant lollipop and candy trees, big black film cameras and lights in the foreground, an empty small canvas director chair in the middle under the light. No people.'),
wide('priest','A 1930s Hollywood dressing room corridor. A small round elderly priest in a black cassock and round spectacles leans forward, peering through a big magnifying glass towards the viewer with great suspicion, a notebook under his arm. Behind him a white door with a plain gold star.'),
wide('santa','A 1930s department store Christmas grotto, cotton wool snow, a decorated tree, wrapped presents. A department store Santa in a red suit sits on a golden throne leaning forward, starstruck and blushing, holding out an open blank autograph book and a pen towards the viewer.'),
wide('unbox','A present-day family living room at night with nobody in it, turned into a tiny film studio: a phone on a tripod, a glowing ring light, a soft rug, and an enormous mountain of colourful unopened toy boxes and toys filling the room to the ceiling. No people, all boxes blank.'),
wide('pitch','A sleek modern corporate meeting room at night high above a city, a grinning salesman in a shiny suit stands on the left presenting with wide open arms beside a huge glowing blank screen on the right, five executives seen from behind at a long table with toys on it.'),
wide('concert','Inside a big modern concert hall, seen from the back over a sold-out crowd in dark silhouette with raised hands and little glowing lights, facing a huge bright empty stage with pink and blue beams of light, confetti in the air. The stage is empty.'),
wide('mall','A gigantic modern multi-storey shopping mall atrium packed on every floor with thousands and thousands of tiny people, crowds on all balconies and escalators, all facing one single enormous plain white moisturiser pump bottle standing on a small stage in the centre under spotlights. No lettering.'),
wide('thumb','Bold simple dramatic composition for a poster, very bright and high contrast, large subjects. On the left, huge, close up: '+PIG+', completely shocked, mouth open, being rained on by hundreds of gold coins. On the right a towering stack of many glowing old and new television screens of different sizes, each showing a different plain bright colour with a white play triangle. Dark background, the top quarter is plain dark and empty.'),
]
if __name__=='__main__':
    only=sys.argv[1:]
    todo=[j for j in JOBS if not only or j[0] in only]
    go=lambda j:pixel.make(EP,*j[:3],{k:Image.open(v).convert('RGBA') if isinstance(v,Path) else v for k,v in j[3].items()})
    first=[j for j in todo if j[0]!='pig_b']
    with ThreadPoolExecutor(5) as t:list(t.map(go,first))
    [go(j) for j in todo if j[0]=='pig_b']
    print('PixelLab balance $%.2f'%pixel.balance())
