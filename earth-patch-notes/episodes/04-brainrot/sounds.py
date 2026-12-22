"""ElevenLabs sound effects for this episode (cached). Only ever published mixed into the film."""
import sys; from pathlib import Path
EP=Path(__file__).resolve().parent; sys.path.insert(0,str(EP.parent.parent))
from epn import eleven
from concurrent.futures import ThreadPoolExecutor
A=EP/'audio/sfx'
LIST=[
('palace','Ancient stone hall ambience, oil lamps crackling softly, faint echo, no voices',8,True),
('parlour','Quiet Georgian drawing room, mantel clock ticking slowly, page turning now and then, no voices',8,True),
('train','Inside a 1920s railway carriage, steady clickety clack, pencil scratching, no voices',8,True),
('tv','Old valve television hum and faint static hiss in a quiet living room, no voices',8,True),
('toilet','A single deep toilet flush in a tiled bathroom, reverberant',3,False),
('opera','A single grand operatic male tenor holding one long absurdly dramatic note on ah, tiled bathroom reverb, no words',3.5,False),
('pond','Still pond at dawn, gentle water lapping, distant loon, light birdsong, no voices',10,True),
('pop','One bright cartoon pop, very short, dry',0.5,False),
('coin','Retro arcade coin pickup blip, very short',0.5,False),
('click','A single loud mouse click, dry',0.5,False),
('crunch','Crisp soap cutting crunch, close microphone, satisfying',2,True),
('airhorn','One short party air horn blast',0.8,False),
('scratch','Vinyl record scratch stop, abrupt, dry',0.8,False),
('boing','Cartoon spring boing, short, silly',0.8,False),
('trombone','Sad trombone, four descending notes, wah wah wah waah, comedic',2.5,False),
('whistle','Slide whistle going down quickly, silly',1,False),
('bonk','Cartoon hollow bonk on the head, very short, dry',0.5,False),
('quack','One rubber duck squeak, short, dry',0.5,False),
('gasp','Small theatre audience gasping in shock together',1.2,False),
('rewind','VHS tape rewinding fast, squeaky whirr, rising pitch',2.5,False),
]
if __name__=='__main__':
    with ThreadPoolExecutor(2) as t: list(t.map(lambda x:eleven.sfx(A,x[0],x[1],x[2],.55,x[3],ep=EP),LIST))
    print('ElevenLabs used',eleven.used())
