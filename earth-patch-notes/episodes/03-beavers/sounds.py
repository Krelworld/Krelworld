"""ElevenLabs sound effects for this episode (cached). Only ever published mixed into the film."""
import sys; from pathlib import Path
EP=Path(__file__).resolve().parent; sys.path.insert(0,str(EP.parent.parent))
from epn import eleven
from concurrent.futures import ThreadPoolExecutor
A=EP/'audio/sfx'
LIST=[
('wind','High altitude soft wind with gentle parachute fabric flutter, calm, no voices',8,True),
('plane','1920s single radial engine propeller aircraft flying steadily, exterior, warm drone, no voices',8,True),
('chute','A parachute snaps open with one crisp fabric whump, close, dry',1,False),
('land','A wooden crate lands on grass with one solid thud and springs open with a wooden clack, close, dry',1.2,False),
('close','A wooden box lid shuts with one neat clack, close, dry',0.7,False),
('evening','Orchard stream at dusk, trickling water, crickets, distant frog, no voices',8,True),
('meadow','Remote mountain meadow at golden hour, gentle stream, light breeze in pines, a few birds, no voices',8,True),
('field','Quiet grass airfield in the morning, light breeze, windsock flapping softly, skylark, no voices',8,True),
('mule','One mule snorts nervously and stamps its hooves on rock, leather harness creak, close',2.5,False),
('chatter','Beaver teeth chattering and a short indignant beaver grumble, close, dry',1.5,False),
('scuttle','A small heavy animal waddling through dry grass, close',2,False),
('drop','Fast falling cartoon-free whoosh, object falling past, air rush, short, dry',0.8,False),
]
if __name__=='__main__':
    with ThreadPoolExecutor(2) as t: list(t.map(lambda x:eleven.sfx(A,x[0],x[1],x[2],.55,x[3],ep=EP),LIST))
    print('ElevenLabs used',eleven.used())
