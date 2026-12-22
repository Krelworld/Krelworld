"""ElevenLabs sound effects for this episode (cached). Only ever published mixed into the film."""
import sys; from pathlib import Path
EP=Path(__file__).resolve().parent; sys.path.insert(0,str(EP.parent.parent))
from epn import eleven
from concurrent.futures import ThreadPoolExecutor
A=EP/'audio/sfx'
LIST=[
('court','Quiet large wooden courtroom ambience, faint clock, one distant cough, no voices',10,True),
('gavel','Two firm wooden gavel strikes in a large courtroom',1.2,False),
('typing','Old mechanical typewriter typing fast then a carriage bell',2.5,False),
('arcade','Busy retro video game arcade ambience, many electronic bleeps, no voices',8,True),
('stamp','One heavy rubber stamp thump on a wooden desk with paper',0.6,False),
('snow','Gentle winter wind over snowy rooftops at night, very quiet',10,True),
('bells','A few soft sleigh bells shaken once',1.2,False),
('punch','Cartoon boxing glove squeak and punch, short',0.6,False),
('paris','Quiet old office at night, faint faraway accordion street and ticking clock, no voices',8,True),
]
if __name__=='__main__':
    with ThreadPoolExecutor(2) as t: list(t.map(lambda x:eleven.sfx(A,x[0],x[1],x[2],.55,x[3],ep=EP),LIST))
    print('ElevenLabs used',eleven.used())
