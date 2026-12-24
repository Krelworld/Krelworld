"""ElevenLabs sound effects for this episode (cached). Only ever published mixed into the film."""
import sys; from pathlib import Path
EP=Path(__file__).resolve().parent; sys.path.insert(0,str(EP.parent.parent))
from epn import eleven
from concurrent.futures import ThreadPoolExecutor
A=EP/'audio/sfx'
LIST=[
('polarwind','Cold polar wind blowing across open ice, steady, lonely, no voices',8,True),
('drill','Heavy industrial rock drill grinding down, then stopping',2.5,False),
('falling','Air rushing past very fast in a long tunnel, constant roaring whoosh',8,True),
('clang','One loud comic metal clang, something hitting a steel pipe',1.0,False),
]
if __name__=='__main__':
    with ThreadPoolExecutor(2) as t: list(t.map(lambda x:eleven.sfx(A,x[0],x[1],x[2],.55,x[3],ep=EP),LIST))
    print('ElevenLabs used',eleven.used())
