"""ElevenLabs sound effects for this episode (cached). Only ever published mixed into the film."""
import sys; from pathlib import Path
EP=Path(__file__).resolve().parent; sys.path.insert(0,str(EP.parent.parent))
from epn import eleven
from concurrent.futures import ThreadPoolExecutor
A=EP/'audio/sfx'
LIST=[
('theatre','Large empty old theatre auditorium at night, quiet room tone, a distant creak, no voices',10,True),
('coins','Handful of gold coins dropping one by one into a china piggy bank',2.2,False),
('emptied','China piggy bank being shaken, completely empty, one last coin falls out',1.8,False),
('oink','One small surprised cartoon pig oink',0.7,False),
('harpsichord','Fast brilliant solo harpsichord flourish in an 18th century room, stops abruptly',3.5,False),
('meow','One polite cat meow in a quiet room',1.0,False),
('purr','Contented cat purring close up',4.0,True),
('gallop','Child galloping round a wooden floor on a hobby horse, clip clop shoes',2.6,False),
('riotcrowd','Big excited 19th century crowd outside a theatre pushing and shouting, no clear words',8,True),
('fainting','Three heavy bodies thudding onto wooden floorboards one after another, crowd gasps',2.4,False),
('cough','Man coughing very loudly and deliberately in a quiet theatre, theatrical, twice',2.4,False),
('applause','Theatre audience applause and cheering, old wooden theatre',5.0,True),
('till','Old brass cash register ringing and drawer sliding open',1.2,False),
('vaultdoor','Huge steel bank vault door closing with a heavy clunk and spinning lock',2.6,False),
('projector','Old 1930s film projector running, soft whirr',6,True),
('mallcrowd','Enormous excited crowd inside an echoing shopping mall, screaming fans far away, no clear words',10,True),
('tannoy','Shopping mall public address chime, three notes',1.4,False),
('pump','Cosmetic pump bottle squirting once, wet comic squelch',0.8,False),
('tuneup','Studio headphones clicking on, tape rolling, short beep',1.0,False),
]
if __name__=='__main__':
    with ThreadPoolExecutor(2) as t: list(t.map(lambda x:eleven.sfx(A,x[0],x[1],x[2],.55,x[3],ep=EP),LIST))
    print('ElevenLabs used',eleven.used())

