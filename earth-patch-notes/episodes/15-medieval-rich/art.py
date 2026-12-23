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
YOU='a young traveller with short messy hair'
L='London in the year 1390, narrow timber-framed houses, medieval clothes. '
JOBS=[
spr('gown',256,128,'Four separate poses of the same character in a row with wide empty gaps, whole bodies: '+YOU+', now wearing a plain long brown medieval gown and a small brown cap, with bright white modern trainers still showing underneath. First: standing politely, hands folded. Second: reading an open letter held in both hands, smiling. Third: walking to the right, carrying a roll of blue velvet cloth on one shoulder. Fourth: one finger on closed lips, saying shush, eyes looking sideways.'),
spr('goods',256,128,'Seven separate medieval objects in a row with wide empty gaps: a whole golden roast pig on a wooden plate; a small basket of ten white eggs; a small pile of silver pennies; a thick roll of crimson velvet cloth partly unrolled; a strange pink leather tongue with a shiny silver edge; a small brown leather purse bulging with coins; an open old calendar book with a red and gold drawing of an eclipsed sun.'),
spr('pigbook',192,96,'Two separate objects with a wide empty gap between them and wide empty margins at every edge, both complete and fully visible: on the left a whole golden roast pig on a wooden plate; on the right an open old calendar book seen from the front, both pages visible, with a red and gold drawing of an eclipsed sun.'),
spr('cat',192,96,'Three separate poses of the same small black and white cat in a row with wide empty gaps: first sitting proudly, second walking to the right with tail up, third curled up asleep.'),
wide('box',L+'A market square in bright daylight under a clear blue sky: in the middle foreground a single empty wooden box, and around it a crowd of thoroughly bored townsfolk with folded arms, yawning; on the right one friar in a white cloak and brown habit holds up an open calendar book and points at it.'),
wide('guns','A stone storage chamber in a medieval guildhall: six small old brass cannons in a neat row on wooden stands, small wooden barrels, piles of round lead pellets, bows and shields on the wall, dust, cobwebs, one torch. Nobody there.'),
wide('smith',L+'Inside a blacksmiths forge: a huge sceptical blacksmith with folded arms and a leather apron stands on the right next to an anvil and glowing furnace, looking to the left at an empty patch of floor. On the wall hangs a large parchment with a drawing of a boiler with a wheel and pipes.'),
wide('alchemy','A medieval alchemists cellar full of smoke: glass flasks, a cracked pot over a furnace, scattered books. In the middle an exhausted ragged assistant with a soot-black and lead-grey face, singed hair, holding bellows, staring at the viewer in despair. Green and orange glow.'),
wide('tongues',L+'Daylight street: two sturdy shabby men stand in the middle with their mouths wide open, roaring dramatically, one holding up iron pincers and a hook, the other holding up a small pink leather tongue on a string. Around them suspicious townsfolk give them coins.'),
wide('cookshop',L+'A cookshop open to the street at dusk seen from the front: a cheerful cook behind a long counter with whole golden roast pigs, geese, pies and a basket of eggs, a row of spits over a blazing fire behind, warm light.'),
wide('reading',L+'A quiet street corner by a church door in daylight: on the left a small wooden table with a stool behind it and nobody sitting there, an inkpot on it; on the right four hopeful townsfolk wait in line, each holding a folded letter: a widow, a sailor, a fat baker, an old monk.'),
wide('copying',L+'Inside a warm inn at night: a sly thin man with a pointed beard hunched over a table secretly copying a letter by candlelight, glancing over his shoulder; behind him an unsuspecting innkeeper laughs with guests.'),
wide('genoa','A magnificent Italian harbour city in the year 1372, tall striped stone houses climbing a steep hill, many trading ships with coloured sails, bright turquoise sea, golden morning light, merchants on the quay with bales and chests.'),
wide('merchants',L+'A riverside warehouse with big open doors to the Thames: three richly dressed Italian merchants in red and dark blue robes and round caps stand around a table with scales, account books and coins, huge sacks of wool piled behind, one of them gesturing in confusion at a paper.'),
wide('aldermen',L+'Outside a church in spring daylight: a row of eight solemn old aldermen in identical long bright green cloaks with shiny green lining, all turning to glare at one embarrassed plump alderman in the middle whose thin plain green cloak has no lining.'),
wide('dinner','A medieval dining room by candlelight: nine merry old aldermen in green cloaks feast at a long table covered with roast birds, pies and wine; at the end of the table sits one gloomy plump alderman holding an empty purse upside down.'),
wide('mercer',L+'Inside a luxurious silk and velvet shop: shelves to the ceiling filled with rolls of crimson, blue, gold and green cloth; behind the counter stands a calm prosperous merchant of about forty in a dark fur-trimmed gown, smiling shrewdly at the viewer. Warm lamps.'),
wide('legend','A storybook scene in the style of an old fairy tale: a poor ragged boy with a bundle on a stick sits on a milestone on a green hill, looking down at distant London with church spires and ringing bells, golden sunrise, an empty patch of grass right beside him.'),
wide('velvet','A splendid medieval royal chamber: a fashionable fair-haired young king in a gold and white robe leans forward greedily to touch a long unrolled river of crimson velvet and cloth of gold spread over the floor; a merchant in a dark gown bows on the right; servants carry more rolls.'),
wide('sheriffs','Cutaway view of three separate small stone prison cells side by side, thick walls between them: in each cell sits one indignant rich medieval official in a fur-trimmed red robe and gold chain on a straw bed. Moonlight through tiny bars.'),
wide('whisper','A dark corner of a medieval palace corridor: a powerful sinister lord in black fur and a heavy gold chain leans down out of the shadows on the right, whispering with a hand beside his mouth towards an empty lit patch of floor on the left. Tapestries, one torch.'),
wide('stars','A medieval astrologers tower room at night: a worried scholar in a dark robe bends over a big round star chart on a table, his hand frozen in mid-air holding a quill; through the open door behind him the shadows of armed guards with spears fall on the wall. Blue moonlight, one candle.'),
wide('henry','A medieval castle hall in daylight: a stocky confident young nobleman with short reddish beard in a plain blue and white tunic stands with his hands on his hips admiring a long piece of dark blue velvet held up by a merchants assistant; dogs, hunting spears, banners without symbols.'),
wide('study',L+'Evening. A comfortable rich merchants room: a fireplace, a carved wooden chair which is empty, rolls of cloth, neat account books, a silver cup, a window over the rooftops and the cathedral spire, snow outside. Cosy golden light.'),
wide('thumb','Bold simple dramatic composition for a poster, very bright and high contrast, large subjects. A gigantic glittering pile of medieval gold coins and golden cups fills the lower half, glowing; behind it a dark medieval London street at night with astonished townsfolk on the far left and far right. The middle just above the gold is empty and dark. The top quarter is plain dark and empty.'),
]
if __name__=='__main__':
    only=sys.argv[1:]
    todo=[j for j in JOBS if not only or j[0] in only]
    go=lambda j:pixel.make(EP,*j[:3],{k:Image.open(v).convert('RGBA') if isinstance(v,Path) else v for k,v in j[3].items()})
    with ThreadPoolExecutor(5) as t:list(t.map(go,todo))
    print('PixelLab balance $%.2f'%pixel.balance())
