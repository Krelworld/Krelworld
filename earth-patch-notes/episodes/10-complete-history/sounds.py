"""ElevenLabs sound effects for this episode (cached). Only ever published mixed into the film."""
import sys; from pathlib import Path
EP=Path(__file__).resolve().parent; sys.path.insert(0,str(EP.parent.parent))
from epn import eleven
from concurrent.futures import ThreadPoolExecutor
A=EP/'audio/sfx'
LIST=[
('museum','Large empty marble museum hall at night, very quiet room tone, faint distant echo, no voices',10,True),
('steps','Small quick cartoon footsteps on a polished marble floor, light echo',3.0,False),
('drips','Thick slow buttery drips landing in a puddle, close',2.5,False),
('salon','Quiet 18th century drawing room, soft fire crackle, pages turning, clock ticking, no voices',8,True),
('horsemen','Tiny comic cavalry battle heard from inside a barrel, muffled hooves, swords clashing, neighing',3.0,False),
('street','Old European town square in winter, distant horse cart on cobbles, light wind, no speech',8,True),
('bicycles','Several old bicycles riding past on a street, bicycle bells ringing, chain ticking',6,True),
('books','Heavy hardback books being pulled quickly off a wooden shelf one after another',1.6,False),
('smash','Sledgehammer smashing a pinball machine, wood, glass and bells breaking',1.6,False),
('flashbulb','Old 1940s press camera flash bulb pop',0.6,False),
('pinball','Vintage mechanical pinball machine playing, bumpers, bells and chimes',4.0,False),
('ballwin','Pinball launched, rolling, then one bright bell ringing when it lands',1.8,False),
('accordion','One proud comic accordion flourish, ending on a wheeze',2.0,False),
('piazza','Sunny Italian piazza, pigeons, distant church bell, excited children far away, no clear words',10,True),
('packets','Many foil trading card packets rustling and being torn open',4.0,True),
('page','Large old dictionary page turning, heavy paper',0.9,False),
('switch','Big industrial light switch clunk in a large hall, lights powering down',1.2,False),
('curtain','Heavy theatre curtain whooshing open',1.2,False),
('conveyor','Crowd murmur in a large wooden council chamber, low, no clear words',8,True),
]
if __name__=='__main__':
    with ThreadPoolExecutor(2) as t: list(t.map(lambda x:eleven.sfx(A,x[0],x[1],x[2],.55,x[3],ep=EP),LIST))
    print('ElevenLabs used',eleven.used())
