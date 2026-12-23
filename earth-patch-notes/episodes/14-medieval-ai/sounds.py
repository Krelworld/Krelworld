"""ElevenLabs sound effects for this episode (cached). Only ever published mixed into the film."""
import sys; from pathlib import Path
EP=Path(__file__).resolve().parent; sys.path.insert(0,str(EP.parent.parent))
from epn import eleven
from concurrent.futures import ThreadPoolExecutor
A=EP/'audio/sfx'
LIST=[
('phonehi', 'Cheerful little smartphone start-up chime, three bright notes', 1.2, False),
('phoneno', 'Tiny sad phone notification, two falling notes, unsure', 1.2, False),
('think', 'Phone assistant thinking, soft electronic bubbling ticks', 2.0, False),
('market', 'Busy medieval market street, geese, cart wheels, distant murmuring, no clear words', 8.0, True),
('hush', 'A noisy crowd suddenly falling completely silent, then one goose honk', 2.4, False),
('crowdgasp', 'Small crowd of people gasping in amazement outdoors', 1.6, False),
('doorbolt', 'Heavy wooden door with iron bolt sliding shut at night', 1.4, False),
('bronze', 'Huge hollow bronze statue head waking up, deep metal groan', 2.0, False),
('brassbreak', 'Brass machine bursting apart, springs, plates and cogs clattering on a stone floor', 2.4, False),
('queue', 'People waiting in a line outdoors at night, shuffling feet, coughs, a goose, no clear words', 7.0, True),
('clayballs', 'Small clay balls rolling on a wooden table and clicking together', 1.6, False),
('trumpets', 'Badly played medieval trumpets and squeaky pipes in a silly street procession, comic, triumphant', 5.0, False),
('horse', 'Slow horse walking on cobbles', 4.0, True),
('jeer', 'Medieval crowd laughing and jeering in a market place, no clear words', 5.0, True),
('unroll', 'Old stiff parchment unrolled slowly on a table', 1.4, False),
('pillory', 'Heavy wooden pillory frame closing and latching', 1.2, False),
('cell', 'Quiet stone prison cell, slow water drips, distant chain', 7.0, True),
('splat', 'One cabbage hitting wood, comic splat', 0.8, False),
('dish', 'Silver dish ringing on a wooden shelf', 1.2, False),
]
if __name__=='__main__':
    with ThreadPoolExecutor(2) as t: list(t.map(lambda x:eleven.sfx(A,x[0],x[1],x[2],.55,x[3],ep=EP),LIST))
    print('ElevenLabs used',eleven.used())

