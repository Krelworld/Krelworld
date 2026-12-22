"""Every PixelLab request for this episode. Cached: rerunning costs nothing unless a prompt changes."""
import sys; from pathlib import Path
EP=Path(__file__).resolve().parent; sys.path.insert(0,str(EP.parent.parent))
from concurrent.futures import ThreadPoolExecutor
from PIL import Image
from epn import pixel
RAW=EP/'assets/raw'; REF=EP.parent/'01-sweden/assets/raw'
P='Late-1990s strategy game pixel art, rich hand-placed detail, midnight blue shadows, warm amber light, no text, no lettering, no UI. '
G='generate-image-v2'
def S(w,h):return dict(width=w,height=h)
def style(n,d=REF):return {'style_image':Image.open(d/n).convert('RGB')}
def full(name,desc,ref='kitchen_00.png'):return (name,G,dict(description=P+desc,image_size=S(360,640),no_background=False),style(ref))
def panel(name,desc):return (name,G,dict(description=P+desc,image_size=S(360,320),no_background=False),style('kitchen_00.png'))
def edit(name,src,w,h,desc):return (name,'edit-images-v2',dict(method='edit_with_text',description=desc,image_size=S(w,h)),{'edit_images':src})
first=[
full('bedroom','A bedroom in a wooden house in Apia, Samoa, 2011, at night, straight-on front view, vertical frame. An adult asleep under a light patterned cotton sheet in a wide bed in the lower half, seen from the foot of the bed. Louvred windows open onto coconut palms, a calm sea and a big moon. Bedside table with a small lamp and a glass of water. On the plain wall above the bed, a completely blank empty area. Peaceful, slightly eerie, moonlight.'),
panel('samoa_on','A small business office in Apia, Samoa, 2011, straight-on front view, bright tropical morning. A Samoan office worker in a navy floral shirt sits facing the viewer behind a wooden desk, holding a telephone handset to the ear and smiling. On the desk: a beige push-button desk telephone, papers, a computer monitor. Behind, wide louvre windows show palm trees, turquoise harbour and a white church. Plain empty wall on the upper left.'),
panel('auck_on','A small business office in Auckland, New Zealand, 2011, straight-on front view, clear cool morning light. A New Zealand office worker in a coral cardigan sits facing the viewer behind a grey desk, holding a telephone handset to the ear, looking puzzled. On the desk: a black push-button desk telephone, papers, a computer monitor. Behind, a wide window shows a harbour city skyline with yachts and a tall slim observation tower. Plain empty wall on the upper left.'),
full('phone','Extreme close view of a beige push-button office desk telephone on a wooden desk, large in the lower middle of a vertical frame, nobody in the room, chair empty and pushed in behind it, louvre windows behind with strong morning sun stripes, palm shadows, dust in the light. Quiet, slightly eerie.'),
full('church','Sunday morning in Samoa: a tall white twin-towered coastal church under a bright turquoise morning sky with soft clouds, families in white clothes walking up the path towards the open doors, seen from behind, coconut palms, lagoon at the side, vertical frame.','waterfront_00.png'),
full('yachts','Saturday on the harbour in Auckland, New Zealand: many white sailing yachts on sparkling blue-green water in the lower half, a distant city skyline with one tall slim observation tower, green volcanic island hill, bright summer sky, people relaxing on a yacht deck in the foreground, vertical frame.','waterfront_00.png'),
full('midnight','Midnight in Apia, Samoa, 2011: a white three-tier concrete town clock tower standing at the centre of a roundabout, large round blank white clock face glowing near the top of the tower, facing the viewer. Around its base a cheering crowd seen from behind, cars with headlights circling, palm trees with string lights, dark harbour behind, deep midnight blue starry sky filling the top 45 percent of the frame, empty for fireworks, vertical frame.','waterfront_00.png'),
full('harbour1892','Apia harbour, Samoa, on a July evening in 1892: two tall sailing ships at anchor on calm dark water with lantern lights, a row of wooden colonial trading stores with verandas and lit windows along the beach road, traditional open Samoan fale houses with domed thatched roofs, palms, green mountain behind, dusk sky from midnight blue to coral filling the top half, vertical frame.','waterfront_00.png'),
('calendar',G,dict(description=P+'An old brass and dark wood mechanical desk calendar, exact front view, symmetrical. A heavy wooden base with two round brass knobs at the sides and a tall frame holding one very large completely blank cream coloured flap card with a thin horizontal split across its middle, and a narrow blank cream strip above it. Nothing printed on the cards.',image_size=S(240,240),no_background=True),{}),
('plane',G,dict(description=P+'A small twin-propeller island passenger aeroplane, white with a coral stripe, exact side view facing right, in flight, wheels up',image_size=S(128,64),no_background=True),{}),
]
def second():
    im=lambda n:Image.open(RAW/n).convert('RGB')
    return [
    edit('bedroom_day',im('bedroom_00.png').crop((0,64,360,576)),360,512,'Change night to bright early morning: warm golden sunlight streaming through the louvre windows, blue sky and turquoise sea outside, lamp off. The person is now sitting up in bed, awake, looking confused, hair ruffled. Keep the room, furniture and camera identical.'),
    edit('samoa_wait',im('samoa_on_00.png'),360,320,'Change only the face of the person: he is no longer smiling, mouth closed, one eyebrow raised, puzzled and waiting, eyes glancing at the telephone. Keep pose, handset, clothing, room and everything else identical.'),
    edit('auck_happy',im('auck_on_00.png'),360,320,'Change only the face of the person: she is now smiling warmly, relaxed, in conversation. Keep pose, handset, clothing, room and everything else identical.'),
    edit('samoa_off',im('samoa_on_00.png'),360,320,'Remove the person completely. The office is empty: the chair is empty, the telephone handset rests on the telephone. Keep everything else, the room, desk, window and light, identical.'),
    edit('auck_off',im('auck_on_00.png'),360,320,'Remove the person completely. The office is empty: the chair is empty, the telephone handset rests on the telephone. Keep everything else, the room, desk, window and light, identical.'),
    ]
if __name__=='__main__':
    only=sys.argv[1:]
    for batch in (lambda:first,second):
        with ThreadPoolExecutor(6) as t:
            list(t.map(lambda j:pixel.make(EP,*j),[j for j in batch() if not only or j[0] in only]))
    print('PixelLab balance $%.2f'%pixel.balance())
