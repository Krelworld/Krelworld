"""ElevenLabs sound effects for this episode (cached). Only ever published mixed into the film."""
import sys; from pathlib import Path
EP=Path(__file__).resolve().parent; sys.path.insert(0,str(EP.parent.parent))
from epn import eleven
from concurrent.futures import ThreadPoolExecutor
A=EP/'audio/sfx'
LIST=[
('xylo', 'Three bright notes on a toy xylophone, going up', 1.4, False),
('squeak', 'One rubber toy squeak', 0.7, False),
('tuning', 'Theatre orchestra tuning up in a pit before a show, quiet audience murmur', 6.0, True),
('dinerrain', 'Quiet late night diner, rain on the window, soft clink of cups, no voices', 7.0, True),
('snow', 'Quiet winter evening in a small town, soft wind, distant church bell once', 7.0, True),
('clock', 'Kitchen wall clock ticking in a silent room', 5.0, True),
('sleigh', 'Sleigh bells shaken twice, cheerful', 1.5, False),
('toyfail', 'Cheap electronic toy melody slowing down and dying as the batteries run out', 2.5, False),
('flute', 'School band flute playing a short simple phrase, slightly wobbly', 2.2, False),
('boing', 'Soft comic cartoon boing as a puppet pops up', 0.8, False),
]
if __name__=='__main__':
    with ThreadPoolExecutor(2) as t: list(t.map(lambda x:eleven.sfx(A,x[0],x[1],x[2],.55,x[3],ep=EP),LIST))
    print('ElevenLabs used',eleven.used())
