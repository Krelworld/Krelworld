"""ElevenLabs sound effects for this episode (cached). Only ever published mixed into the film."""
import sys; from pathlib import Path
EP=Path(__file__).resolve().parent; sys.path.insert(0,str(EP.parent.parent))
from epn import eleven
from concurrent.futures import ThreadPoolExecutor
A=EP/'audio/sfx'
LIST=[
('shutter', 'A single camera shutter click, old film camera, crisp', 0.6, False),
('slime', 'A big bucket of thick gloopy slime poured onto a stage floor, wet splat', 2.2, False),
('siren', 'A police car siren, one short whoop, in a large indoor space', 2.0, False),
('crinkle', 'A foil snack packet crinkled and torn open', 1.4, False),
('batcrack', 'A wooden baseball bat hitting a ball, one sharp crack', 0.8, False),
('carhorn', 'A very small toy-like car horn, two comic beeps', 0.9, False),
('shopnight', 'Inside a huge empty department store at night, air conditioning hum, a distant trolley wheel, no voices, no music', 7.0, True),
]
if __name__=='__main__':
    with ThreadPoolExecutor(2) as t: list(t.map(lambda x:eleven.sfx(A,x[0],x[1],x[2],.55,x[3],ep=EP),LIST))
    print('ElevenLabs used',eleven.used())
