# Redesign options (9 Dec)

The owner, after playing the 6 Dec build on his phone: "The game needs a full redesign. The openness of it
is overwhelming for players. The various cutscenes during match are cluttered and overwhelming. The idea of
fucking with the match is great. The combat feels amazing. The cutscenes are hilarious." He asked for a full
audit, research, and alternate models that are more intuitive, more linear and maybe more like GTA.

This file is the answer. It is a proposal: nothing in the game has been changed. The evidence is in three
reports, which this file summarises and does not repeat:

- `audit-inventory.md`: everything that is built, counted from the code.
- `audit-coldplay.md`: an independent first-time playthrough on an emulated iPhone, judged from frames only.
- `../research/linear-structure.md`: how other games put a line through a sandbox, with sources.

What was and was not seen: three new films on an emulated iPhone 13 (the guided route, a player who ignores
the guide, a fight) and the whole-match film from 6 Dec. Nothing was heard and nothing was on a real phone.
Eight of the frames are in `frames/`.

## 1. The short version

Both complaints have one cause. **Everything is available at once before the match, and everything pays off
at once during it.** The parts are good. The order is missing.

- Before the match a new player has about 20 ways to interfere (about 80 separate levers), 18 ways in, 72
  things he can do, 7 shops and 22 side jobs, all open from the first second. The game points at 4 of them.
- During the match at least 12 set pieces, 10 goals and 11 replays land in seven minutes, under 9 to 14
  pieces of writing. The seven best moments are excellent and they crowd each other out.
- The combat he loves is not on the route. A player who follows the guide to his seat never throws a punch.

I recommend **Model B below ("Ninety Minutes")**: the match is on, it gives Grozz one job at a time, each
job has a fight in it, and each job is paid off straight away by one full-screen set piece. The present
sandbox is kept as a Free Roam mode that opens after the first win. Section 5 sets it out; section 8 lists
what I need decided.

## 2. What the audit found

### Before the match: too wide

| What a stranger meets | Number | Source |
|---|---|---|
| On the first screen | 8 buttons, 13 pieces of text, a 24-word instruction; neither objective is stated (`frames/1-first-screen.png`) | cold play |
| Ways to interfere, open at once | about 20 routes, about 80 levers; 4 are signposted | inventory |
| Ways into the ground | 18; none locked | inventory |
| Things he can do | 72 live actions; about 50 people to tap, each with 3 to 8 actions | inventory |
| Shops and things on sale | 7 shops outside, about 25 things; 80 items exist and the guided route needs 3 | inventory |
| Side jobs in the menu | 22 (5 impossible at this ground) | inventory |
| The guided route to the seat | about 22 actions, 6 sheets opened, the same machine visited 3 times, 5 pickpocket attempts | cold play |
| What the guided route costs | £155 as played, from a £50 start | cold play |
| First payoff on the guided route | 3 sheets and about 12 taps away (`frames/2-rickys-shop.png`, `frames/3-drinks-sheet.png`) | cold play |
| Clues that fired for plans he is not on | 13 in one guided run | cold play |
| Deadline | none: kick-off waits for him | inventory |

Two findings matter more than the counts.

1. **The natural first move gives the dullest game.** The stranger walked towards the stadium, as anyone
   would. He pulled some bunting down, which by a four-link chain left a turnstile unguarded, and he was
   inside 62 seconds after starting with nothing set up. The game paid him £20 for it. Sitting down skipped
   him to kick-off, and he watched a 0-0 half of ordinary football while the arrow pointed back at the pub.
   The chain itself is a superb piece of the sandbox, and the game never showed him the part that mattered
   (`frames/5-bunting-chain.png`).
2. **Fighting is off the route.** The guided route is a phone call, three shops, three machine sheets and
   a timing-bar minigame played five times. The log of that run contains no blow by the player. The
   security systems punish fighting, and nothing in the guide asks for it.

### The match: everything at once

The filmed match (fully rigged: powder, pills, weapons, three balls) ran 7 minutes 10 seconds and ended 8-2.

| In those seven minutes | Number |
|---|---|
| Set pieces | at least 12 |
| Goals | 10 |
| Killings | 5 |
| Replays | 11 |
| Commentary lines | 81, one every 5 seconds |
| Pieces of writing on screen | never fewer than 9; 12 to 14 at the worst (`frames/6-match-banners.png`, `frames/7-halftime-card.png`) |
| Worst stretch | two goals, two replays and a murder in 41 seconds |

- **Nothing caps it.** The code has 26 authored kinds of beat and about 30 kinds of incident, and only
  spacing rules between them. The written match that the first guided step switches on is allowed up to
  280 seconds of beats inside a match of 300.
- **The viewer cannot tell what he caused.** Captions name two footballers he has never heard of. One
  banner, "FIXED, YOUR WAY: THEIR NUMBER 10", followed a burger gag that also fired in the stranger's match,
  where he had set up nothing.
- **The score stops mattering** by the third goal.
- **The project's own clutter metric is wrong.** It reports at most 2 pieces of text. It does not count the
  top bar, the state tags, captions or banners.

### What works, and why

The cold-play critic's seven best moments were the first stamp, the hammer on the referee
(`frames/8-best-moment-referee.png`), the kiss, the mutiny, the burger walk-off, the whole side running for
the coach, and the ending. They share one staging: one subject held in close-up for 6 to 10 seconds, one
caption, a reaction shot, then one deadpan line from the booth after it. The ending is the cleanest of all
because it is letterboxed and the whole interface is gone.

Before the match, the best thing is the cut-away straight after he tampers ("MEANWHILE: ENGLAND'S DRINKS",
`frames/4-meanwhile-payoff.png`): he does it and at once sees it land. That is "fucking with the match" in
its purest form, and today it is 12 taps from the start.

Combat feels good for reasons that are easy to keep: one button that renames itself to the next blow, a
second from punch to burst head, a different line from Grozz per kill, blood that stays, bystanders who
react.

### Other facts that shape the options

- **Three matches' worth of set pieces are being spent in one.** Only one ground is built (the semi-final
  and final are the same ground mirrored and re-skinned). Spread across three matches, the 26 beat kinds
  are about the right amount.
- **The result is already written.** Since 5 Dec, powder down England's pipe switches on a written match
  England always win. `CLAUDE.md` still says nothing scripts a result. The two statements disagree today.
- **A seed of the recommended model is already in the code.** `src/stadium/director.ts` reads one job at a
  time off the match ("Their number 10 is running the game. Stop him"). It is switched off whenever the
  match is written, which on the guided route is always.

## 3. Rules any redesign should follow

Each comes from the research note, and each answers something the audit found.

1. **One job at a time, given by a person, in one line of eight words or fewer, with one marker.** Every 3D
   GTA mission; Plants vs. Zombies' "eight words on screen".
2. **Freedom inside the job, never between jobs.** The line says what to achieve, never how. Rockstar's
   best-known fault is failing players for improvising. If he kills the man he was meant to bribe, the job
   bends.
3. **A fight on every job.** The best-feeling verb goes on the critical path. Being skint is the reason to
   hit someone.
4. **Each job is paid off once, straight away, by one moment that has the whole screen.** One set piece per
   thing he did, and no set piece for anything he did not do.
5. **Say whose doing it was.** "YOUR POWDER", not two surnames. A bill at full time lists each thing he did
   against what it caused (GTA V's heist payout).
6. **Length goes down as frequency goes up.** Blows stay under a second. A set piece is 15 to 25 seconds
   and a tap skips its tail. The biggest goes last.
7. **One new toy per match.** Quarter-final, semi-final and final each introduce one family and the final
   combines them.
8. **Failure costs seconds.** Arrest or death restarts the job at its last checkpoint with the walk skipped.
9. **Guide the first run, then open the same place.** Hitman's makers found their sandbox's "learning curve
   was way too steep" and answered with a guided first run on a level that is then replayed freely.

## 4. Four models

### Model A: "The Big Job" (the GTA heist)

The match is the heist. On the coach Kev lays out today's job on a beermat: three set-ups, then the match.

1. Each set-up is a short GTA mission in the town: go to the marker, fight or steal, use what he got on the
   machine, watch the MEANWHILE cut-away, get a JOB DONE card with cash.
2. During a set-up only that job's things invite a tap. The yard, street and pub stay walkable.
3. "Take your seat" starts a match of about three minutes. Each set-up gets exactly one set piece, in a
   fixed running order, biggest last. Goals get a three-second shot of the net.
4. The full-time card is the bill. Winning unlocks a second approach to the same match (the bent referee,
   say), as GTA V's heists offer Smart or Loud.

- **Keeps:** kick-off as the climax, sitting and watching, the town, most of what is built.
- **New work:** a fight written into each set-up, the one-job lock, the cap and running order in the match,
  the bill.
- **Weakness:** the gap between doing a thing and seeing it on the pitch is still the whole of the
  preparation, 8 to 10 minutes. The match still has to carry three payoffs in a row.

### Model B: "Ninety Minutes" (the match gives the jobs)

The match is on and England are bad. The match itself is the mission-giver: the booth names the problem, Kev
rings with one line, Grozz leaves his seat and sorts it, and the result plays at once.

1. One short job outside teaches the fight and the first tamper. Then he gets in and kick-off happens.
2. From then on, each job starts from a match situation ("0-1. Their number 10 is running it."). He goes
   into the back rooms of the ground, fights through one pinch, does one thing, and the screen cuts to a
   letterboxed set piece of what he just caused. The score changes. The next problem is stated.
3. Four or five jobs make a match. The match clock moves only at job boundaries, so nothing is missed and
   nothing is timed.
4. Full time is the bill, then the news, the coach and home, as now.

- **Keeps:** every set piece, the booth, the machines, the interior of the ground, the evening.
- **New work:** jobs as routes through two or three rooms with a fight; enemies who fight back; set pieces
  started by a finished job where today a timer starts them; the match flow around them.
- **Weakness:** sitting through a whole simulated match is no longer the centre (it moves to Free Roam).
  It is the bigger rebuild of A and B.

### Model C: "Away Days" (a level-based brawler)

Hotline Miami and Streets of Rage with a football match at the end of each level. Corridor levels (street,
pub, turnstiles, concourse, tunnel), a few enemies at a time, instant restart, a graded card. The tampering
is the button at the end of each level.

- **Keeps:** combat, the look, the set pieces as level endings.
- **New work:** level layouts, enemy types and waves, scoring. Most of the sandbox (schemes, disguises, the
  referee routes, the police ladder) is shelved.
- **Weakness:** it is a different game. "Fucking with the match" shrinks to a button, and this genre's
  usual complaint is repetition. Combat today is built for flattening bystanders, not for a challenge:
  one fan in five fights back.

### Model D: "The same day, on rails" (the smallest change)

Keep the game as it is and narrow the first play further: put the first bag in his pocket, put a fight in
the guide, make the arrow follow where he is going, lock every route but one on the first play, and cap the
match at one set piece per thing he did.

- **Keeps:** everything.
- **New work:** least of the four.
- **Weakness:** this is what 5 Dec did ("a touch more linear, while keeping the options"), and the verdict
  after it was that the game needs a full redesign. It treats the symptoms and leaves the structure.

### Side by side

| | Now | A: The Big Job | B: Ninety Minutes | C: Away Days | D: On rails |
|---|---|---|---|---|---|
| Open at minute one | about 20 routes | 1 job | 1 job | 1 corridor | 1 route, rest locked |
| Fighting on the route | none | one per set-up | one per job | all of it | one, added |
| First whole loop (do it, see it) | 12 taps, 3 sheets; 2 to 3 min | first set-up, about 2 min | first job, about 90 s | first level | about 1 min |
| Doing a thing to seeing it in the match | up to 10 min | up to 10 min | seconds | seconds | up to 10 min |
| Set pieces in a match | 12 or more, uncapped | 3, in order | 4 or 5, one after each job | 1 per level | capped at what he did |
| Sitting and watching a match | the centre | a 3-minute finale | Free Roam only | gone | as now, shorter |
| How like GTA | open city, no missions | heist: board, set-ups, finale | mission chain with a giver | not GTA | as now |
| What is reused | n/a | nearly all | most; match flow rebuilt | least | all |
| Size of the build (rough, in packages like WP10a to f) | n/a | 3 to 4 | 5 to 6 for the quarter-final | 6 or more | 2 |

The "Now" column is measured. The times and counts for the four models are targets, not measurements. The
sizes are rough and relative, and would be firmed up once a model is chosen.

## 5. Recommendation: Model B, opened with one job outside

### Why B

- **It fixes both complaints by construction, not by tuning.** One job is open at a time, so the openness
  is gone. One set piece follows each job, so two can never share a minute. The last two packages (WP10e and
  WP10f) tried to space out a crowded match with rules, and neither passed its critic in two rounds.
- **It makes the stranger's instinct correct.** He walks to the stadium. In B that is the right thing to
  do, and the match then tells him what is wrong and what to do about it.
- **It puts the two things he loves next to each other.** Fight, tamper, cutscene, inside two or three
  minutes, over and over. The median phone-game sitting is under five minutes (a free-to-play figure, so a
  guide, not a rule); one job is one sitting.
- **It attributes itself.** He has just done the thing, so the set piece needs no banner to explain it.
- **It gives the score a job.** 0-1, 1-1, 2-1: the match is the story and each job moves it.
- **It spends the material at the right rate.** Five set pieces a match across three matches uses what is
  already made, where today all of it fires in one.

Why not A: it is cheaper and safer, and it is the fall-back. But it keeps the long gap between doing and
seeing, which is the root of the clutter, and its match still has to stage several payoffs back to back.
Why not C: it throws away the half of the game he called great. Why not D: it has been tried.

From A, B should take the board for the final (a free choice of approach once every toy is known). From C
it should take instant restart, the graded card, and optional rampage challenges on a line of powder, in
the manner of the top-down GTAs' kill frenzies.

### The quarter-final as five jobs (an illustration, using only set pieces that exist)

The opening film stays. Kev on the coach hands him a bag: "Ticket's forty-five. You've got a fiver."

| # | The line on screen | What he does | The fight | The set piece that follows | Score |
|---|---|---|---|---|---|
| 1 | Get the bag in England's tea | The drinks machine is four metres from where he starts. Pour it | The man minding the machine | MEANWHILE: England's drinks | before kick-off |
| 2 | Get into the ground | Rob somebody for the ticket money, or any other way in that he finds | Whoever he robs; or the stewards on the side gate | Kick-off. Portugal score first. Then the first stamp, "on your powder" | 0-1, then 1-1 |
| 3 | Put a bomb on the pitch | The ball machine, now inside the ground | Portugal's firm in the concourse | Their man stands over the ticking ball; the blast | 2-1 |
| 4 | Get rid of the referee | Half-time. His tea, the frock, the hammer or the dog: his choice | The officials' corridor | The referee killed; "New referee. The linesman." | 2-1 |
| 5 | Give England something to hit with | A weapon down the pipe | Whoever owns the weapon | The mutiny, the whole side running for the coach, the empty net, the whistle | 4-1 |

Then the bill ("YOUR POWDER: two goals and a skull. YOUR BALL: three Portuguese. YOUR HAMMER: one
referee"), a grade, Krunch News, the coach and home, as built.

Held back for Brazil and Argentina, all already built: the pills and their dancing, kissing Portuguese; the
bent referee and his sendings-off; Grozz as the referee; the VAR room; the twelfth man; the drugs test; the
magnetic and chocolate balls; the tactics boards and tapes; the tannoy; the streaker; the burgers.

### What is on the screen

Six things while he is on a job: the score and the minute, one line of eight words or fewer, the marker,
wanted stars when he is wanted, the stick, and the two buttons. During a set piece: black bars, one caption,
one subtitle. No banners, clue cards, phone calls, speed buttons or state tags in story mode.

### What happens to what is built

| System | In the story | In Free Roam |
|---|---|---|
| Combat, weapons, the powder frenzy, Ronson | On every job | As now |
| Drinks machine, ball machine, weapon down the pipe | Jobs | As now |
| The five ways to remove the referee; bribing him; being him | The ways to do the referee job; the semi-final's toy | As now |
| Disguises | A quiet way to do a job; never required | As now |
| The police ladder | Shown as wanted stars; no new rule | As now |
| The football engine | The stage the set pieces are played on; the result follows the jobs | Autonomous, and England can lose |
| Shops and money | One seller per match; money comes off people he has flattened | As now |
| Phone | Kev rings with the job | All contacts |
| Notebook, clue cards, 22 side jobs, 15 rigs, 22 preparation slots | Not shown; some become later jobs | As now |
| Opening film, evening news, coach, home scene | Kept | Kept |

### Risks, and the answer to each

- **Rails so tight the toy is gone.** Each job names an end, and two or three of the ways that already
  exist count. Any way into the ground counts for job 2.
- **Jobs that are chores.** No shopping on the route, no timing bars. The first bag is in his pocket.
- **Nobody worth fighting.** Combat on the route needs people who hit back. Portugal's firm is the standing
  enemy, and hitting them earns no stars. This is new work and needs tuning by play.
- **A large change to a game whose first rule is stability.** Build the story as a mode beside the sandbox,
  which is not touched and becomes Free Roam. Build one slice first (section 7) and judge it on the phone.
- **England always win.** A failed job is retried, as in GTA, so in the story they do. The uncertain match
  stays in Free Roam. If that is not enough, the final can end on something he has to play himself.

## 6. What this overrules

These are the owner's own rules, so they are his to change.

| Rule today | Under the recommendation |
|---|---|
| Bible 1: getting in and preparing "are not chapters" | They become jobs in order |
| `CLAUDE.md`: "Everything else is an opportunity, never an obligation" | In the story, the job is an obligation; in Free Roam the rule stands |
| Bible 10: "Kick-off is the culmination" | Kick-off is the start of the trouble; full time is the climax |
| `CLAUDE.md`: football is autonomous, nothing scripts a result | Already overruled on 5 Dec for a plan that has taken; in the story the result follows the jobs |
| Bible 2: no long mission lists with step text; no forced pans or long cutscenes | Stands: one line at a time, set pieces of 15 to 25 seconds, a tap skips the tail |
| The four shared world rules are frozen | Stands: wanted stars are a way of showing them |

## 7. The first slice

Before committing to the whole thing, build the first five minutes and put them on the phone: jobs 1 and 2
of the table above, ending on kick-off and the first stamp. It contains every new idea (one line, a fight
on the route, a tamper paid off at once, a set piece with the whole screen, attribution) and almost no new
art. If those five minutes are not better than the present first five, the model is wrong and little has
been lost.

Whatever is decided, three things could be fixed in the present build first, because they are faults in any
model: cap the match at one set piece per thing he did; remove the false "FIXED, YOUR WAY" credit; and make
the clutter metric count everything on the screen.

## 8. Decisions needed

1. Which model: B as recommended, A as the cheaper fall-back, or something between.
2. Whether the rules in section 6 may be overruled as set out.
3. Whether the sandbox is kept as Free Roam, or cut.
4. Whether to build the first slice (section 7) next.

## 9. After the owner played it (10 Dec)

The story of five jobs went live on 10 Dec. The owner played it on his phone and said: "you've completely ruined
the combat, it no longer feels kinetic, you can no longer smash anyone up, the objectives aren't clear enough,
don't have enough feedback, cutscenes or dialog and the match cutscenes still feel weird".

The first build had read sections 3 and 5 as "strip everything": fights were one man who blocked, bystanders
could not be hit, weapons could not be picked up, hints, toasts and bystanders' voices were hidden, a job was
eight words on a card, and a passed job said nothing. This section records what replaced that. Where it
differs from sections 3 and 5, this section wins.

| His words | What the story does now |
|---|---|
| "ruined the combat", "no longer feels kinetic" | Every job's fight is a gang (three to five, a named big lad among them) who come at him two at a time; the big lad comes when one or none of the others is left. An ordinary lad's blow costs 6 health, not 12, and each man down gives some back. |
| "you can no longer smash anyone up" | The fist hits anyone, as in Free Roam. Weapons lie about and are picked up and used. Hitting people who are not the job's men earns wanted stars and the stewards come. |
| "objectives aren't clear enough" | Kev rings before each job: who, where and why, in four voiced lines with Grozz answering (a tap moves it on; Skip ends it). The chip at the top carries the job's line and, under it, what to do right now ("Batter Portugal's firm (3 left)", "Take the ball off Fat Zé. It's a bomb", "Drop the bomb down the ball hatch"). |
| "don't have enough feedback" | Each step ticks off with a sound. A passed job puts "JOB PASSED" and what Kev paid (£10, £20, £40, £60, £100) across the screen, with a till sound and a buzz. A passed job wipes whatever he is wanted for (the GTA rule), and nobody comes for him while he watches what he did. |
| "cutscenes or dialog" | The calls above; bystanders' and fighters' barks and the commentary are back; Grozz says a line as the bomb goes down the hatch. |
| "the match cutscenes still feel weird" | An independent reader of the deployed film listed why (`CRITIC_LOG.md`, the cold read). Since then: every goal is struck inside the box at a cut to the goal-mouth, across a keeper who goes the wrong way, and the picture then goes to the scorer; the scenes are shorter and each shows one thing he caused; the camera sits closer; the commentators say nothing but the event; the referee scene has a second beat in which a foul is ignored ("NO WHISTLE"); in the last scene the picture follows Portugal as they run. The caption is in the top bar. |

The score now follows the jobs as 1-0, 2-0, 2-0, 3-0. Portugal no longer score first, and the fourth goal is cut:
each was a thing he had not caused.

Still true from sections 3 and 5: one job at a time; a fight on every job; each job paid off at once by a set piece
that says whose doing it was; never fail him for improvising; a failed job is retried beside its men; Free Roam is
untouched.
