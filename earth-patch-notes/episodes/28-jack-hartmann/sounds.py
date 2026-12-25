"""ElevenLabs sound effects for this episode (cached). Only ever published mixed into the film."""
import sys; from pathlib import Path
EP=Path(__file__).resolve().parent; sys.path.insert(0,str(EP.parent.parent))
from epn import eleven
from concurrent.futures import ThreadPoolExecutor
A=EP/'audio/sfx'
LIST=[
('strum', 'One bright open chord strummed once on an acoustic guitar, ringing out', 1.6, False),
('golfhit', 'A golf club swinging and hitting a golf ball cleanly off a tee, swish and click', 1.0, False),
('plunger', 'A rubber sink plunger pulled off a tiled floor with a comic pop', 0.8, False),
('kidscheer', 'A hall full of small children cheering and clapping, short and happy, indoors', 2.5, False),
('carhum', 'Inside a car driving steadily along a quiet road, soft engine hum and tyre noise, no voices, no music', 6.0, True),
('barroom', 'A small quiet bar at night, low murmur, a glass set down, no music', 6.0, True),
]
if __name__=='__main__':
    with ThreadPoolExecutor(2) as t: list(t.map(lambda x:eleven.sfx(A,x[0],x[1],x[2],.55,x[3],ep=EP),LIST))
    print('ElevenLabs used',eleven.used())
