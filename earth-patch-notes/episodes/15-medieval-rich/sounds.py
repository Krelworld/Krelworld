"""ElevenLabs sound effects for this episode (cached). Only ever published mixed into the film."""
import sys; from pathlib import Path
EP=Path(__file__).resolve().parent; sys.path.insert(0,str(EP.parent.parent))
from epn import eleven
from concurrent.futures import ThreadPoolExecutor
A=EP/'audio/sfx'
LIST=[
('gunpop', 'Small medieval brass cannon firing indoors, comic pop and echo', 1.6, False),
('anvil', 'Blacksmith hammer hitting an anvil twice', 1.4, False),
('bubbles', 'Alchemist cauldron bubbling over a fire, glass clinking', 5.0, True),
('poof', 'Failed alchemy experiment, soft comic explosion and a cough', 1.6, False),
('purse', 'Small leather purse of silver pennies dropped on a wooden table', 1.2, False),
('velvet', 'Heavy roll of velvet cloth thrown open across a shop counter', 1.2, False),
('meow', 'One short cat meow, polite', 0.9, False),
('harbour', 'Medieval harbour, gulls, creaking wooden ships, water', 7.0, True),
('feast', 'Old men eating a big dinner in a hall, cutlery, chuckling, no clear words', 6.0, True),
('sizzle', 'Roast meat sizzling on a spit over a fire', 4.0, True),
]
if __name__=='__main__':
    with ThreadPoolExecutor(2) as t: list(t.map(lambda x:eleven.sfx(A,x[0],x[1],x[2],.55,x[3],ep=EP),LIST))
    print('ElevenLabs used',eleven.used())
