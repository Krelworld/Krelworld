"""ElevenLabs sound effects for this episode (cached). Only ever published mixed into the film."""
import sys; from pathlib import Path
EP=Path(__file__).resolve().parent; sys.path.insert(0,str(EP.parent.parent))
from epn import eleven
from concurrent.futures import ThreadPoolExecutor
A=EP/'audio/sfx'
LIST=[
('night','Tropical coastal night, gentle waves on a reef, soft insects, warm and calm, no voices',8,True),
('morning','Early tropical morning, a rooster far away, small birds, gentle surf, no voices',6,True),
('ring','An electronic office desk telephone rings twice, 1990s warble tone, close, in a quiet empty room',4,False),
('pickup','A plastic telephone handset lifted from its cradle, close, dry',0.7,False),
('office','Quiet small office room tone, faint computer fan, distant birds outside a window',6,True),
('church','Outside a seaside church on a Sunday morning, one bell tolling slowly, soft breeze in palm trees, gentle surf',5,False),
('yachts','On the deck of a sailing yacht, light wind, water slapping the hull, rigging clinking, gulls',5,False),
('flip','One heavy mechanical desk calendar card flips over and lands with a deep satisfying clunk, close, dry',0.9,False),
('tick','A large tower clock mechanism ticking, slow, heavy, close',4,True),
('midnight','Midnight celebration in a small town square: church bells ringing, sirens, car horns, crowd cheering, fireworks',7,False),
('shift','Deep soft low whoosh sliding from left to right with a gentle sub thump at the end',1.6,False),
('harbour','Harbour at night in the 1890s, wooden ship creaking, calm water, crackling beach fire, distant fireworks pops',8,False),
]
if __name__=='__main__':
    with ThreadPoolExecutor(2) as t: list(t.map(lambda x:eleven.sfx(A,x[0],x[1],x[2],.55,x[3],ep=EP),LIST))
    print('ElevenLabs used',eleven.used())
