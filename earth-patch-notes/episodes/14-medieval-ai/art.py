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
PH='a cute small cartoon smartphone character: a rounded dark slab phone whose glowing turquoise screen is a big cheerful smiling face with two large eyes, tiny legs and tiny arms'
YOU='a young traveller with short messy hair, a bright yellow raincoat, blue jeans, white trainers and a small red backpack'
L='London in the year 1390, narrow timber-framed houses, medieval clothes. '
JOBS=[
spr('phone_a',256,128,'Four separate poses of the same character in a row with wide empty gaps, whole bodies: '+PH+'. First: beaming proudly, arms wide open. Second: talking excitedly, one arm raised, mouth open. Third: walking to the right, smug. Fourth: thinking hard, one hand on chin, sweating slightly.'),
spr('phone_b',256,128,'Four separate poses of the same character in a row with wide empty gaps, whole bodies: '+PH+'. First: wearing a tiny golden crown, delighted. Second: caught out, embarrassed, looking sideways, sweat drops. Third: small, quiet and honest, eyes looking up, arms folded in front. Fourth: asleep, eyes closed.','phone_a_00.png'),
spr('you',256,128,'Four separate poses of the same character in a row with wide empty gaps, whole bodies: '+YOU+'. First: standing, waving hello nervously. Second: holding a small glowing turquoise phone up high in one hand. Third: walking to the right, worried. Fourth: shrugging with both palms up.'),
spr('things',256,128,'Seven separate medieval objects in a row with wide empty gaps: a loaf of bread; a wedge of yellow cheese; a folded letter with a red wax seal; a wooden drinking bowl with a silver rim; a polished silver dish; a round glass flask half full of yellow liquid; a brass trumpet.'),
wide('street',L+'A busy muddy market street in daylight seen from the front: shop shutters, hanging signs with no writing, barrels, geese, a cart, townsfolk in hoods. In the middle an empty clear patch of ground where one person could stand, and everybody around it has stopped to stare at that empty patch.'),
wide('london',L+'Wide view at dusk across the river Thames: a long stone bridge covered in houses, a great cathedral with a very tall spire on the hill, small boats, chimney smoke, purple sky.'),
wide('door',L+'Night. An open inn doorway glowing with warm light, a suspicious innkeeper in an apron stands on the right holding up a lantern, looking to the left at an empty patch of dark cobbled street. Stars, cold blue shadows.'),
wide('writer',L+'A round cheerful poet with a small grey beard and a dark hood sits at a slanted writing desk with a quill, books and candles, tall window at night showing rooftops.'),
wide('crowd',L+'Evening street. A half circle of a dozen amazed townsfolk, hands on cheeks, mouths open, seen from the front, faces lit from below in the middle by a bright turquoise glow coming from an empty spot at the bottom centre of the picture.'),
wide('head','A vaulted dark stone chamber in the year 1000. On a pedestal in the centre a huge hollow bronze head of a bearded statue with glowing amber eyes and an open mouth. On the left, seen from behind, a pope in a white and gold robe and a tall white hat leans towards it anxiously. Star charts, candles.'),
wide('forge','A medieval scholars workshop at night. On the right a big unfinished head made of shining brass plates on a workbench, bursting apart, springs and smoke, sparks flying. On the left a tired old scholar in a dark robe has fallen asleep on a stool with his chin on his chest. Hourglass, books, furnace glow.'),
wide('queue',L+'Evening. A long orderly queue of hopeful townsfolk winding down a narrow street from the left background to a small wooden table in the right foreground: a baker, a nun, a knight, an old woman with a goose, a boy with one shoe. Lanterns. The table is empty.'),
wide('clay','A dark medieval room. A shifty man in a brown hood stands behind a wooden table with his hands raised dramatically over many small round white clay balls laid out in neat rows, candles, blue smoke. He faces the viewer.'),
wide('cobbler',L+'Inside a small cobblers shop: a smug cobbler in a leather apron sits on the right with a shoe in one hand, leaning forward to listen; on the left a worried woman in a blue dress and white headscarf whispers to him behind her hand. Shoes hanging everywhere, warm window light.'),
wide('grief','A medieval house interior at night, one candle. A pale terrified woman in a green dress and white headscarf sits on a wooden bed holding her face, looking at a water bucket on the floor in front of her. Moonlight through a small window, rain outside.'),
wide('sick','A medieval bedroom. A pale woman lies in a big wooden bed under blankets on the right, eyes half closed, with a small roll of shining gold cloth on a string around her neck. On the left a confident man in a cheap brown gown points proudly at it. Candlelight.'),
wide('court','A grand medieval guildhall chamber seen from the front: a stern mayor in a red fur robe with a gold chain sits in the centre behind a long table, with six old aldermen in dark green robes on both sides, all leaning forward frowning at one tiny scrap of blank parchment on the table. Tall windows.'),
wide('parade',L+'A comic procession in daylight, seen from the side: a miserable man in a brown gown sits on a white horse without a saddle, a big round glass flask of yellow liquid hanging on his chest and another on his back, two musicians with long brass trumpets walk in front, a piper behind, laughing crowd and people at upstairs windows.'),
wide('hall','A magnificent medieval throne room at night: a young king with fair hair and a crown sits on a gold throne in the centre, on the left a bishop and two monks, on the right three clerks with quills and ink stains and a duke in blue, all leaning in and pointing greedily at one small empty wooden stool in the middle of the red carpet in the foreground.'),
wide('duke','A rich medieval dining room in a dukes house: a tall dark wood cupboard with shelves of shining silver plates, and in the very middle of the middle shelf an obvious gap where two dishes are missing. Tapestries, candles, a long table. Nobody there.'),
wide('expert','A rich medieval council chamber: on the left four worried councillors in furs around a table; on the right a mysterious confident man in a dark star-patterned hooded cloak stands with one arm stretched out, pointing out of the picture to the left with total certainty. Candles, dramatic shadows.'),
wide('cell','A dark medieval stone prison cell, one small barred window with a beam of moonlight. An honest tired man in a servants blue tunic sits on straw with chains on his wrists, looking up at the window. Quiet, sad, dignified.'),
wide('pillory',L+'A wide muddy market place on a hill in daylight: on a raised wooden platform in the centre stands a wooden pillory, a man in a dark star-patterned hooded cloak has his head and hands through the holes, looking embarrassed. A crowd below with cabbages, a town crier reads from a scroll.'),
wide('gate',L+'Dawn, seen from outside the city walls: a huge stone city gate with two towers, open; a long empty muddy road leads from it towards the viewer through misty fields. Golden light behind the rooftops and the tall cathedral spire. No people.'),
wide('thumb','Bold simple dramatic composition for a poster, very bright and high contrast, large subjects. On the right, huge, close up: '+PH+', beaming with total confidence, glowing brightly. On the left a crowd of astonished medieval townsfolk with open mouths, their faces lit turquoise. Dark night street behind, the top quarter is plain dark and empty.'),
]
if __name__=='__main__':
    only=sys.argv[1:]
    todo=[j for j in JOBS if not only or j[0] in only]
    go=lambda j:pixel.make(EP,*j[:3],{k:Image.open(v).convert('RGBA') if isinstance(v,Path) else v for k,v in j[3].items()})
    first=[j for j in todo if j[0]!='phone_b']
    with ThreadPoolExecutor(5) as t:list(t.map(go,first))
    [go(j) for j in todo if j[0]=='phone_b']
    print('PixelLab balance $%.2f'%pixel.balance())
