"""ElevenLabs sound effects for this episode (cached). Only ever published mixed into the film."""
import sys; from pathlib import Path
EP=Path(__file__).resolve().parent; sys.path.insert(0,str(EP.parent.parent))
from epn import eleven
from concurrent.futures import ThreadPoolExecutor
A=EP/'audio/sfx'
LIST=[
('bounce','One single basketball bounce on concrete, dry, close',0.5,False),
('party','Distant outdoor town party at night, muffled dance music thump and cheerful crowd, no clear words',10,True),
('hooter','Party blower and small crowd cheer, short',1.5,False),
('glub','Three small fish tank bubbles, glub glub glub',1.0,False),
('swish','Basketball swish through a net, then a huge arena crowd roars',3.0,False),
('crickets','Lonely quiet night, crickets, one streamer rustling in the wind',8,True),
('squeal','Trainers squeaking on a basketball court, two short squeaks',0.8,False),
]
if __name__=='__main__':
    with ThreadPoolExecutor(2) as t: list(t.map(lambda x:eleven.sfx(A,x[0],x[1],x[2],.55,x[3],ep=EP),LIST))
    print('ElevenLabs used',eleven.used())
