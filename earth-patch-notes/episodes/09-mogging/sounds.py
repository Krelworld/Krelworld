"""ElevenLabs sound effects for this episode (cached). Only ever published mixed into the film."""
import sys; from pathlib import Path
EP=Path(__file__).resolve().parent; sys.path.insert(0,str(EP.parent.parent))
from epn import eleven
from concurrent.futures import ThreadPoolExecutor
A=EP/'audio/sfx'
LIST=[
('gym','Quiet old weights gym ambience, distant iron plates clanking, no voices',8,True),
('plates','One very heavy barbell dropped on a rubber floor',1.0,False),
('fanfare','Short ridiculous royal trumpet fanfare, four notes',2.0,False),
('sag','Sad soft deflating dough sound, slow wheeze',1.4,False),
('boots','Slow steady boots walking on wet cobblestones, one person',6,True),
('purr','Large contented cat purring, close, deep',6,True),
('water','Calm water lapping gently, evening park, crickets far away',8,True),
]
if __name__=='__main__':
    with ThreadPoolExecutor(2) as t: list(t.map(lambda x:eleven.sfx(A,x[0],x[1],x[2],.55,x[3],ep=EP),LIST))
    print('ElevenLabs used',eleven.used())
