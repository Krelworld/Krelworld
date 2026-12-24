"""ElevenLabs sound effects for this episode (cached). Only ever published mixed into the film."""
import sys; from pathlib import Path
EP=Path(__file__).resolve().parent; sys.path.insert(0,str(EP.parent.parent))
from epn import eleven
from concurrent.futures import ThreadPoolExecutor
A=EP/'audio/sfx'
LIST=[
('paintshake', 'Paint mixing machine in a hardware shop shaking a tin of paint, then stopping', 2.6, False),
('roller', 'Wet paint roller rolling up and down a wall, two strokes', 2.0, False),
('tinlid', 'Metal paint tin lid popped off with a screwdriver, small clang', 0.9, False),
('drumfill', 'Short tidy drum fill on a drum kit in a small garage, ending on a cymbal', 1.8, False),
('textout', 'Mobile phone text message sent, soft whoosh', 0.8, False),
('textin', 'Mobile phone text message received, two bright notes', 0.9, False),
('feet', 'A classroom of small children jumping up and down on a wooden floor in time, no voices', 3.0, False),
('schoolbell', 'Old electric school bell ringing once, short', 1.4, False),
('kidscheer', 'A theatre full of small children cheering and clapping happily', 4.0, False),
('timpani', 'A short kettle drum roll ending in one soft hit', 2.0, False),
('vibes', 'Four slow warm notes on a vibraphone, going up', 2.4, False),
('lava', 'Comic cartoon lava bubbling, three thick blubs', 2.0, False),
('woods', 'Quiet woodland in late afternoon, light breeze in tall trees, a few birds, no voices', 8.0, True),
('garagenight', 'Quiet suburban garage at night, faint electric hum of an amplifier, crickets outside', 7.0, True),
]
if __name__=='__main__':
    with ThreadPoolExecutor(2) as t: list(t.map(lambda x:eleven.sfx(A,x[0],x[1],x[2],.55,x[3],ep=EP),LIST))
    print('ElevenLabs used',eleven.used())
