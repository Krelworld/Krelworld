# WP7 build spec: the other preparations

Bible section 11. Five machines, one way of saying who they hit, and a few combinations that do more than
their parts. The contract for this package's code; where the build departs from it, DECISION_LOG.md says so.

## The place: the Preparation Centre

A works building of its own (owner, 2 Dec: "a factory type building"; bible s11: "a dedicated building of absurd,
over-engineered football machinery"): brick and corrugated iron, a north-light roof, a chimney, pipes and gauges on
the outside, on the plaza just north of the pub (x -42.5 to -31, y 47.5 to 56.5, quarter-final coordinates; the
semi-final mirrors x). Its big doors open on the street everybody walks along from the coach to the turnstiles, and
it is straight up the screen in the first frame off the coach, across the street from the hydration plant (its first
machine). Over the doors: **PREPARATION CENTRE**, and under it "Matchday Operations. Both Teams Served." Outside the
doors the Operative, in a brown warehouse coat, calls to whoever walks past. Inside, five Heath Robinson machines
along the north wall facing south (the camera's side); Grozz stands in front of them. From the back a brass
pneumatic tube rises on a mast and runs north over the outer wall into the ground. Every product goes up that tube in
a capsule: the capsule can be seen going (the view), and where it lands is shown by a cut-away the first time each
machine is used (the hydration plant's "MEANWHILE" beats).

Inside, in front of the middle machine, the **dial**: a big brass wheel on a post, marked WHO GETS IT, pointing
at one of ten plates. Everything the machines make goes to whoever the dial points at when the lever is
pulled. Default: PORTUGAL: THE LOT. Pressing at the dial turns it one plate on.

    PORTUGAL: THE LOT, PORTUGAL: DEFENCE, PORTUGAL: MIDFIELD, PORTUGAL: ATTACK, PORTUGAL: No. <star>,
    ENGLAND: THE LOT, ENGLAND: DEFENCE, ENGLAND: MIDFIELD, ENGLAND: ATTACK, ENGLAND: No. <star>

The groups are the starters' positions (keeper in THE LOT only). The plate names the opponent of the day.
"Their star" is the side's `star` (the one footballer worth doing it to). Who exactly is resolved when the
product lands, from the men then playing in those positions.

## The five machines (left to right)

Each machine has one or more **windows** (stand in front of one: the main button names it, the line over the
button says what it will do, as the ball machine). Pressing sends it. No money, no items: the choice is what
and at whom. Each machine has one product in the tube at a time (about 8 s), and a new one from the same
machine replaces, for the men it reaches, what that machine gave them before. **When it lands:** before
kick-off, at kick-off; once the match is under way, at the next break (half-time, or before extra time). VAR
is the exception: it lands at once.

| Machine | Windows (main button) | What it is |
|---|---|---|
| THE BOOT PRESS | one: "Spring the boots" | A steam press that hammers coil springs into a row of boots |
| THE TACTICS PRINTER | three: "Print ALL OUT ATTACK", "Print PARK THE BUS", "Print MARK THEIR KEEPER" | A wardrobe-sized dot-matrix printer with three big picture cards |
| THE CELEBRATION PROGRAMMER | one: "Programme the celebrations" | A pianola punching a paper roll |
| THE TEAM TALK GRAMOPHONE | five: "Play MANNERS", "Play TEAMWORK", "Play ME ME ME", "Play KILL", "Play DISCIPLINE" | A horn gramophone with five records racked on it, a speaking tube into the ground |
| THE VAR TELEX | one: "File a VAR complaint" | A telex, a rubber stamp and an in-tray, tube to the VAR van |

## What each does on the pitch (football/ai.ts, authority.ts; written by states, never by the machines)

Per man (`ManMods` in football/types, written from `fstates.ts` "man states"):

- **Springs.** He bounces as he runs (the view: a hop per stride). Faster in a straight line, worse at
  turning. Aerial balls are his: he can head a ball up to 4 m (others 2.35). Every so often at full tilt he
  goes up three to six metres and comes down five to eight metres on, on his feet or on his face; a man on
  the ball loses it. His lunges start further out and, missed, carry him past. Shots harder and wilder.
- **ALL OUT ATTACK.** He plays on the last line of the attack and does not come back past halfway.
- **PARK THE BUS.** He stays in his own box, spread across it, and never crosses halfway.
- **MARK THEIR KEEPER.** He stands in a ring round the opposition goalkeeper, always, unless the ball comes
  within a few metres. (The keeper is crowded; his throws are intercepted; when the ring gets the ball it is
  already in front of goal.)
- **Celebrations.** After a completed pass, a won throw-in, a won tackle, or nothing at all every so often,
  he celebrates for two to four seconds and plays no part: knee slide, aeroplane, off to the corner flag,
  shirt over his head (running blind), badge kiss. Team-mates near him may pile on. At most three at once a
  side; ten seconds between one man's celebrations.
- **MANNERS.** He does not tackle until he has waited a second and a half, then gently; he hands the ball to an
  opponent who asks for it closely enough (now and then); he helps fallen opponents up.
- **TEAMWORK.** His side does not shoot until ten passes have been strung together since they won it.
- **ME ME ME.** He never passes unless he has to; he dribbles and shoots from anywhere.
- **KILL.** He tackles like a man who has been drugged (the existing `wired` numbers) and clatters people
  off the ball now and then.
- **DISCIPLINE.** He holds his formation slot exactly, does not mark, does not chase the ball unless it is
  within five metres of his slot, and marches in straight lines.

Per side (`MatchMods.var`):

- **VAR.** Every goal by the men named is reviewed: play stays stopped, the review takes 18 to 30 seconds of
  play time, a strap reads what is being checked (in turn), and then the goal stands or not. Disallowed six
  times in ten, for a reason of its own ("the scorer's armpit was offside"). Their penalties are reviewed
  too: overturned half the time (a free kick on the line instead). Aimed at England, it does the same to
  England.

## Combinations (curated; each told once, as the existing ones are: event `fcombo`)

| Id | Name | Needs | What it does that neither part does |
|---|---|---|---|
| `orbit` | INTO THE CROWD | springs and celebrations on the same man | His celebration is a backflip on springs that clears the advertising boards: he lands in the stand and is out of the match for about forty seconds before he is passed back down |
| `routine` | THE ROUTINE | celebrations on a side, a decoy ball | Their decoy "goal" sets off a full choreographed routine at the corner flag: all eleven, the keeper too, for twenty-five seconds, while the real ball is in play |
| `gridlock` | VAR GRIDLOCK | VAR on a side, a decoy ball | VAR takes the decoy goal under review and cannot get out of it: until the end of the half no goal by anybody can be given; at the break VAR rules on the lot at once (the named side's struck off, the other side's given) |
| `trampoline` | THE TRAMPOLINE | springs and PARK THE BUS on the same men | Shots at their goal are met by men going up like rockets: a shot passing near one of them is blocked half the time |

## Balance

England's win rate is measured by a script (`test/prep.test.ts`), seeded matches, each preparation alone on
its most obvious setting (aimed at Portugal: the lot; for the printer and the gramophone each card and record).
Untouched England wins about 13 in 30. No single preparation may win more than about 90 per cent. Each must
change the match measurably (shots, passes, positions, fouls, goals given or struck off), not just its badge.

## Events

Stadium (prepcentre.ts): `prep_dial { plate, label }`, `prep_sent { machine, kind, plate, label, t1 }`,
`prep_landed { machine, kind, team, ids, label, when }` (in the dressing room, or for VAR the van),
`prep_on { machine, kind, team, ids }` (in force from kick-off or the break).

Football: `fb_spring_leap { by, h, team, ball }`, `fb_spring_fall { by, team }`, `fb_spring_header { by, team }`,
`fb_celebrate { by, team, kind, why }` (kind: slide, plane, flag, shirt, kiss, pile), `fb_polite { by, on, team }`,
`fb_pass_chain { team, n }` (at 10, 15, 20), `fb_greedy { by, team }` (a shot from more than 25 m by a ME ME ME man),
`fb_var_start { team, by, what }`, `fb_var_check { team, text }`, `fb_var_end { team, by, given, reason }`,
`fb_orbit { by, team }`, `fb_orbit_back { by, team }`, `fb_trampoline { by, team }`.
State: `prep_seen { machine, kind, team, group }` the first time each is seen in play (the commentators say so once).

## Commentary keys (assets/audio/commentary.json)

`pr_springs_{eng,opp}`, `spring_leap`, `spring_fall`, `spring_header`, `pr_attack_{eng,opp}`, `pr_bus_{eng,opp}`,
`pr_keeper_{eng,opp}`, `pr_party_{eng,opp}`, `celebrate_pass`, `celebrate_nothing`, `celebrate_pile`,
`pr_polite_{eng,opp}`, `polite`, `pr_team_{eng,opp}`, `pass_chain`, `pr_me_{eng,opp}`, `greedy`,
`pr_kill_{eng,opp}`, `pr_drill_{eng,opp}`, `pr_var_{eng,opp}`, `var_start`, `var_given`, `var_off`,
`var_pen_off`, `orbit`, `orbit_back`, `routine`, `gridlock`, `gridlock_end`, `trampoline`.
"eng"/"opp" is the side it was done to. As ever: no names, no numbers, "the visitors".

## View

- `view/three/prepcentre.ts`: the static row, the sign, the dial, the tube mast and run (from `PREPCENTRE` in
  layout.ts), as `ballworks.ts` does for the ball works.
- `view/prepView.ts`: what moves: the dial's needle and the lit plate, each machine working when used, the
  capsule up the tube, the cut-away's far end; on the pitch the bounce and the leaps (a height above the
  shadow), the celebrations (poses made from the sheets there are: tilts, slides, a shirt over the head), the
  man in the crowd, the VAR strap in the one message slot.
- `view/broadcast.ts`: sat watching, a leap, a celebration's pile, the man into the crowd, the routine and a
  VAR review get a shot (the referee with his finger to his ear).

## Not in this package

Money for the machines; a second Preparation Centre at the other venues (the semi-final mirrors this one);
new footballer sprite sheets beyond what PixelLab's remaining allowance gives (celebrations are posed from
existing frames unless a sheet can be had).
