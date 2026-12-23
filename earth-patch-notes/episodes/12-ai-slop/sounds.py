"""ElevenLabs sound effects for this episode (cached). Only ever published mixed into the film."""
import sys; from pathlib import Path
EP=Path(__file__).resolve().parent; sys.path.insert(0,str(EP.parent.parent))
from epn import eleven
from concurrent.futures import ThreadPoolExecutor
A=EP/'audio/sfx'
LIST=[
('slop','Thick wet slime glooping into a wooden bucket, one comic splat',1.4,False),
('slosh','Bucket of thick slime sloshing with each step, walking',2.2,False),
('overflow','Thick slime bubbling and overflowing onto a wooden floor',3.0,False),
('engine','Huge old wooden machine, forty iron handles cranking, hundreds of wooden blocks clattering round',5.0,True),
('blocks','Hundreds of small wooden blocks flipping over at once then stopping',1.6,False),
('sheep','One embarrassed sheep bleat in a stone hall',1.0,False),
('modem','Old 1980s home computer beeping and whirring as it starts up',2.4,False),
('dotmatrix','Dot matrix printer printing one line',1.6,False),
('conveyor','Factory conveyor belt running with books dropping on it steadily',6.0,True),
('typingpool','Huge office of hundreds of people typing on computer keyboards, no voices',6.0,True),
('rooster','One huge deep rooster crow echoing over a suburb',2.0,False),
('bounce','Small sad bouncy castle deflating slowly, squeaky',2.4,False),
('river','Cold mountain river in a forest, birds, no voices',8.0,True),
('beer','Beer glass filled and put down on a wooden bar',1.8,False),
('lionyawn','Lion yawning lazily, ends in a small grunt',1.8,False),
('zoochime','Zoo public address chime, two soft notes and a click',1.4,False),
('radio','Garbled police radio burst with static, no clear words',1.8,False),
('robots','Thousands of tiny robots humming quietly in a server hall',6.0,True),
('reading','Dozens of people in a stone hall murmuring softly while reading to themselves, paper rustling, no clear words',8.0,True),
]
if __name__=='__main__':
    with ThreadPoolExecutor(2) as t: list(t.map(lambda x:eleven.sfx(A,x[0],x[1],x[2],.55,x[3],ep=EP),LIST))
    print('ElevenLabs used',eleven.used())

