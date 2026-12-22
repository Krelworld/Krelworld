"""ElevenLabs sound effects for this episode (cached). Only ever published mixed into the film."""
import sys; from pathlib import Path
EP=Path(__file__).resolve().parent; sys.path.insert(0,str(EP.parent.parent))
from epn import eleven
from concurrent.futures import ThreadPoolExecutor
A=EP/'audio/sfx'
LIST=[
('alarm','Spaceship emergency alarm klaxon, looping, with rumbling and electrical sparks',6,True),
('keyring','A bunch of metal keys jingling violently',1.2,False),
('onekey','One single metal key drifting and softly chiming, tiny, airy',1.2,False),
('static','Radio static burst with beeps, old black box recorder',1.5,False),
('phone','Old telephone receiver picked up and dialling tones',1.2,False),
('launch','Huge rocket launch, ignition roar building and rumbling away',6,False),
('hum','Very quiet deep space hum, soft airy drone, calm',10,True),
('plink','Tiny metal toy set down on metal, one small clink',0.5,False),
]
if __name__=='__main__':
    with ThreadPoolExecutor(2) as t: list(t.map(lambda x:eleven.sfx(A,x[0],x[1],x[2],.55,x[3],ep=EP),LIST))
    print('ElevenLabs used',eleven.used())
