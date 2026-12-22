"""ElevenLabs sound effects for this episode (cached). Only ever published mixed into the film."""
import sys; from pathlib import Path
EP=Path(__file__).resolve().parent; sys.path.insert(0,str(EP.parent.parent))
from epn import eleven
from concurrent.futures import ThreadPoolExecutor
A=EP/'audio/sfx'
LIST=[
('dawn','Quiet empty city street just before dawn, faint air, one or two distant birds, no traffic, no voices',10,True),
('arrive','A 1960s car drives closer at low speed and brakes gently to a stop on asphalt, engine drops to idle, close, dry',2.5,False),
('idle','A small 1960s four cylinder car engine idling steadily, exterior, close',5,True),
('loom','A big old diesel lorry approaching fast head on, low roar rising quickly to very loud, then abruptly cut',3,False),
('flip','One heavy mechanical split-flap clock digit flipping, single satisfying clunk, close, dry',0.8,False),
('inside','Inside a 1960s car driving at steady speed on a country road, engine hum, road rumble, muffled',6,True),
('pass','A car passes extremely close at high speed in the opposite direction, sharp doppler whoosh with short horn',2,False),
('kitchen','Very quiet kitchen at night, wall clock ticking slowly, soft valve radio hiss, close, no voices',6,True),
('creep','A vintage car creeping forward very slowly, low engine burble, tyres rolling on asphalt, close',4.5,False),
('brake','A single soft mechanical switch click followed by a brief brake squeak, close, dry',0.8,False),
('away','Several 1960s cars and one old bus pull away together from standstill, engines rising, city street',5,False),
('harbour','Harbour at sunrise, gulls, water lapping on a stone quay, distant ferry horn, light traffic passing',7,True),
]
if __name__=='__main__':
    with ThreadPoolExecutor(2) as t: list(t.map(lambda x:eleven.sfx(A,x[0],x[1],x[2],.55,x[3],ep=EP),LIST))
    print('ElevenLabs used',eleven.used())
