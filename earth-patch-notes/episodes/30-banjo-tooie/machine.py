"""The game's connection data, each edge with where it was read. Source keys:
IGN = IGN guide, per-world "Jiggies" pages (updated Nov 2024); GMTK = Mark Brown, "The World Design of
Banjo-Kazooie". Worlds are numbered in the order the game opens them; 0 is the Isle O' Hags hub."""
WORLDS = ['Isle O\u2019 Hags', 'Mayahem Temple', 'Glitter Gulch Mine', 'Witchyworld', 'Jolly Roger\u2019s Lagoon',
          'Terrydactyland', 'Grunty Industries', 'Hailfire Peaks', 'Cloud Cuckooland']
COST = [0, 1, 4, 8, 14, 20, 28, 36, 45]          # Jiggies to open (28 still to verify)
# walkable passages between worlds: (a, b, one_way, dead_end, source)
PASSAGES = [(1, 2, 0, 0, 'GMTK'), (1, 5, 0, 0, 'IGN'), (1, 7, 0, 0, 'IGN'), (2, 3, 0, 0, 'GMTK'), (3, 5, 0, 0, 'IGN'),
            (4, 2, 1, 0, 'GMTK'), (4, 6, 0, 1, 'IGN'), (5, 7, 0, 1, 'IGN'), (7, 6, 0, 1, 'GMTK'), (7, 4, 1, 0, 'GMTK')]
RAIL = [2, 0, 3, 5, 6, 7]                         # stations (Hailfire has two: fire side and ice side)
# things carried or changed: (from, to, label, source)
CHANGES = [(1, 2, 'Dilberta the rat', 'IGN'), (5, 1, 'stolen treasure', 'IGN'), (2, 3, 'flying saucer crate', 'IGN'),
           (3, 5, 'missing dinosaur', 'IGN'), (3, 7, 'Gobi the camel', 'IGN'), (3, 5, 'burgers and fries', 'IGN'),
           (5, 0, 'sick dinosaur', 'IGN'), (4, 7, 'fallen alien', 'IGN'), (6, 4, 'sewage', 'IGN'),
           (8, 7, 'George the ice cube', 'IGN'), (7, 4, 'warm water', 'IGN'), (8, 5, 'lake water', 'IGN'),
           (7, 6, 'a Jiggy, by pipe', 'IGN'), (2, 8, 'Canary Mary', 'IGN'), (1, 7, 'the stone disguise', 'IGN')]
# a move taught in world a that a Jiggy in earlier world b needs: (a, b, move, source)
MOVES_BACK = [(2, 1, 'Bill Drill', 'IGN'), (3, 2, 'Split Up', 'IGN'), (5, 2, 'Springy Step Shoes', 'IGN'),
              (5, 3, 'Taxi Pack', 'IGN'), (5, 4, 'Hatch', 'IGN'), (7, 4, 'Glide', 'IGN'), (6, 5, 'Snooze Pack', 'IGN'),
              (6, 3, 'Claw Clamber Boots', 'IGN'), (8, 6, 'Sack Pack', 'IGN'), (7, 6, 'Shack Pack', 'IGN')]
