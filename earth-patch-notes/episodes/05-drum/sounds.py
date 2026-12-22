"""ElevenLabs sound effects for this episode (cached). Only ever published mixed into the film."""
import sys; from pathlib import Path
EP=Path(__file__).resolve().parent; sys.path.insert(0,str(EP.parent.parent))
from epn import eleven
from concurrent.futures import ThreadPoolExecutor
A=EP/'audio/sfx'
LIST=[
('night','Tropical village before dawn, crickets and frogs, a faraway rooster once, no voices, no music',10,True),
('tung','One single strike on a hollow wooden log slit drum with a wooden beater, deep resonant tok, dry, close',0.8,False),
('rapid','Very fast continuous urgent beating on a hollow wooden slit drum, alarm signal, no voices',3,False),
('parade','Small group rhythmically banging metal pans, plastic water jugs and a wooden log drum in a street, cheerful steady beat, no voices',6,False),
('creak','Slow spooky wooden door creak',2,False),
('fire','Crackling house fire, close, no voices',5,True),
('keys','Quick laptop typing then one enter key press',1.5,False),
('ding','One soft modern computer notification ding, short',0.6,False),
('lamp','One household light switch click, close, dry',0.5,False),
]
if __name__=='__main__':
    with ThreadPoolExecutor(2) as t: list(t.map(lambda x:eleven.sfx(A,x[0],x[1],x[2],.55,x[3],ep=EP),LIST))
    print('ElevenLabs used',eleven.used())
