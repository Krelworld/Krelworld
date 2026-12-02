Build specification for work package 5 (designed 2 Dec 2026). Builders work from this; where the code turns out different from what it says, the code and the bible win and the difference goes in the builder's report.

# WP5 build specification: special footballs and the delivery machine

Read-only study; nothing was edited, built or run. Every existing file, function and coordinate named below was read in the code. All numbers are starting values to tune by test.

## 1. Player's story

Grozz steps off the coach and sees, beside the hydration plant, a red machine with four balls in its windows; stood at a window, the main button reads "Buy exploding ball £75" and the line over it says what that ball does. He taps, and the ball is in his hands. Three steps right he taps "Put ball in feeder", then "Pull the lever": a bucket lift carries the ball up a tower and a chain drags it along an overhead cage run, over the plaza and the outer wall into the ground. At the next kick-off, goal kick or corner, a spring arm by the south touchline flings it onto the pitch, wherever Grozz is and whatever he is wearing. Whoever kicks it is blown out of his boots, everyone near is thrown, and the restart is retaken with an ordinary ball.

## 2. Data model

### Ball identity (football owns it; nothing in `src/football/` imports the stadium)

`src/football/types.ts`:

```ts
export type BallKind = "exploding" | "magnetic";      // the official ball, altered
export type SecondKind = "decoy" | "chocolate";       // a second ball; never official
// Ball gains (all optional; absent = the ordinary match ball):
kind?: BallKind; kicked?: number;                      // tick of its first kick as this kind
origin?: { type: RestartType; team: TeamIdx; x: number; y: number };  // the restart it arrived for
export interface SecondBall {
  kind: SecondKind; team: TeamIdx;                     // the side that goes for it
  men: Id[];                                           // who is drawn to it, fixed when it lands
  x: number; y: number; z: number; vx: number; vy: number; vz: number;
  owner: Id | null; lastTouch: Id | null; freeUntil: number;
  from: number; until: number;                         // ticks: landed, hard stop
  eaten: number; eatFrom?: number;                     // chocolate, 0..1
  goalAt?: number; ruled?: boolean;                    // decoy
}
// MatchState gains:
second?: SecondBall; pull?: { x: number; y: number };
// Footballer.intent gains "eat".
```

`m.ball` is the official ball at all times. The guarantees:

- **Only the official ball scores.** Only `m.ball` goes through `stepBall` and `handleDead` (`match.ts`). `m.second` is stepped by the new `src/football/special.ts`, which never writes `m.score`, `m.physicalGoals`, `m.pending` or `m.next`.
- **Clean afterwards.** `stepSpecial(w, m)` is the first call in `stepMatch`. In any phase other than `live` or `restart` it deletes `ball.kind`, `ball.kicked`, `ball.origin` and `m.second`, so a real goal, half-time, full time and the shootout all clear everything. Each ball also has its own end (section 4).
- **Checkable.** `ballsClean(w): string[]` in `src/stadium/balls.ts` returns the violations, empty when clean: no `kind`, `kicked`, `origin` or `second`; no `st.balls.live` or `flight`; nobody with intent `eat`.
- **An untouched match is unchanged.** With no `kind` and no `second`, `stepSpecial` returns at once and draws no random numbers.

### Doorways (`src/football/api.ts`, each wrapped by one line in `src/stadium/matchfx.ts`)

| Function | Does |
|---|---|
| `specialBall(w, kind)` | Phase `restart` only. Sets `ball.kind`, copies `m.restart` into `ball.origin`, emits `fb_ball_in`. |
| `secondBall(w, kind, team, x, y)` | Phase `live` or `restart`, no second ball present. `men` = that side's playing outfielders, not `controlled`, not `boltAt`. Emits `fb_ball_in` with `second: true`. |
| `setPull(w, p \| null)` | Writes `m.pull`. |
| `plainBall(w, why)` | Clears `kind`, `kicked`, `origin`; emits `fb_ball_plain`. |
| `kickSecond(w, actorId, dx, dy, speed, vz)` | `intruderKick` for the second ball (within 1.3 m). |

No new football state in `fstates.ts`, no badge, no new global rule.

### Small edits to existing football files

- `ball.ts` `kick()`, last line: `if (b.kind && !b.kicked && (m.phase === "live" || b.kind === "exploding")) b.kicked = tick;`
- `util.ts`: `export const lured = (m, a) => !!m.second && m.second.men.includes(a.id) && a.fb!.status === "playing" && !a.fb!.controlled && !a.fb!.boltAt;`
- Skip lured men in five places:
  - `ball.ts` `contact()` loop;
  - `ai.ts` `stepPlayers`, the chaser loop and the per-man loop (beside `if (fb.controlled) continue`);
  - `restarts.ts` `setTargets`, the `steer` loop in `stepRestart`, and `pickTaker`'s `all`.
- `match.ts`: `stepSpecial(w, m)` at the top of `stepMatch`.

### Queue (`st.balls?: BallsState` in `src/stadium/state.ts`; only when `PACE.calm`)

```ts
type AnyKind = BallKind | SecondKind;
interface BallsState {
  hopper: AnyKind[];                                   // in the yard feeder, lever not pulled
  transit: { kind: AnyKind; t0: number; t1: number; from: "yard" | "hatch" }[];
  queue: AnyKind[];                                    // the pitch-side magazine, next first
  flight?: { kind: AnyKind; t0: number; t1: number; tx: number; ty: number };
  live?: { kind: AnyKind; from: number; cause: number };
  wantAt?: number; coolUntil: number; used: number; magnet?: Id;
  fired: Partial<Record<AnyKind, number>>;
}
```

- **Size:** `hopper + transit + queue` is at most 3.
- **Transit:** 12 s for the first ball of the day, 6 s after that, 2 s from the hatch.
- **Release:** on `fb_restart` of type `kickoff`, `goal_kick` or `corner` (never throw-in, free kick, penalty or drop ball), set `wantAt = tick + 1`. The one-tick wait lets `ballout.ts` claim the restart first.
- **At `wantAt`, fire the head of the queue if all hold:** `m.restart` still there; period 4 or less; not `m.halted`; no `st.ballOut`; no `live` or `flight`; `tick >= coolUntil`.
- **Flight:** 84 ticks from the launcher.
  - Official kinds fly to the restart spot. Each tick `m.restart.readyAt = max(readyAt, t1 + 45)` (the lever `ballout.ts` already uses); at `t1` call `specialBall`.
  - Second kinds fly to their own landing spot. The restart is not held; at `t1` call `secondBall(.., 1, ..)`.
  - If the restart vanishes mid-flight, the ball goes back to the head of the queue.
- **After a ball ends:** `coolUntil = tick + 20 * 60`, `used++`.
- **Persistence:** the queue survives half-time. Nothing fires in the shootout.

### Items (`src/core/items.ts`, `src/stadium/affordances.ts`)

| id | name | price | size | props | colour | affordance |
|---|---|---|---|---|---|---|
| `ball_exploding` | Exploding ball | 75 | large | none | 0x1c1c1c | `tool` |
| `ball_magnetic` | Magnetic ball | 95 | large | none | 0x8f959c | `tool` |
| `ball_decoy` | Decoy ball | 50 | large | none | 0xff7a1a | `tool` |
| `ball_chocolate` | Chocolate ball | 60 | large | none | 0x5a3418 | `tool` |
| `magnet` | Giant horseshoe magnet | none | small | `metal` | 0xc8102e | `tool` |

- Large means one ball in the hand at a time, so he carries it.
- `tool` makes the bag tile read "Use it" and light the targets: `ballTargets(w, pc, it)`, called from `view/itemhelp.ts` beside `specialTargets`.
- The chocolate ball is deliberately not `consume`: one tap in the bag must not eat £60.
- Unloaded balls pawn at the default 35 per cent (`pawnOffer`).
- Elsewhere: `SHOPS.kiosk.stock.ball_chocolate = 60` (inside the ground) and `SHOPS.merch.stock.ball_decoy = 50`, set in the scheme's `init` as `scheme_special.ts` does.

### Magnet

- One exists. The first magnetic ball bought spawns it (pocket if there is room, else at his feet); later purchases do not.
- Verb `magnet`:
  - within 6.5 m of a net spot (±37.2, 0) and `|pc.y| <= 5` (the front row of either end stand qualifies; no pitch access needed): "Lob magnet in net", and the item goes to the ground at that spot;
  - anywhere else: "Put the magnet down", at his feet (in the "…" list).
- Every 30 ticks `stepBalls` calls `matchfx.pull` with the magnet's position (its carrier's if carried), or null if it is gone or more than 90 m from the centre spot.
- **Half-time:** the magnet stays put and `m.dir0` flips in `startNextPeriod`. East net: England's goal in the first half, Portugal's goal in the second. Nothing else is coded.
- Getting it back needs the verge (`take` reaches 2.6 m): trespass, or the Lenny suit.

### Actions

Registered as a scheme, `defineScheme({ id: "balls", on: () => PACE.calm, ... })`, in `balls.ts`. That reuses the `scheme` verb, `schemeOptions` in `context.ts` (no edit) and replay recording. No clues, conditions or variants; `things` returns Instinct marks only, never a board.

Action ids: `buy_<kind>`, `load`, `unload`, `lever`, `drop` (hatch), `turn`, `lob`, `put`.

## 3. Where things are

Add `export const BALLWORKS` to `layout.ts`. Quarter-final coordinates; mirror x for `sf` in a `ballSpots()` helper, as `plantSpots()` does.

| Thing | Where | Solid |
|---|---|---|
| Vending machine | x −33.6 to −31.2, y 64.2 to 65.0, faces south, h 2.1. Windows at x −33.3 (exploding), −32.7 (magnetic), −32.1 (decoy), −31.5 (chocolate). Stand at y 65.8; the nearest window within 1.7 m is the main button. | `prop(-32.4, 65.0, 2.4, 0.8, 2.1)` |
| Feeder | x −30.9 to −29.5, y 64.2 to 65.2. Hopper mouth (−30.5, 65.2), lever (−29.8, 65.2). Stand (−30.2, 66.0). | `prop(-30.2, 65.2, 1.4, 1.0, 1.6)` |
| Lift tower | (−30.2, 64.5), ground to 6.2 m, on the feeder's back | inside the feeder's footprint |
| Run (x, y, height) | (−30.2, 64.5, 6.2) → (−30.2, 45.5, 6.0) → (−9, 45.5, 5.8), bracketed to the outer wall's south face → (−9, 38.8, 5.6) over wall and concourse → (−9, 28.6, 2.6) down over the South Stand → (−9, 27.7, 1.9) | no; posts are view-only |
| Hatch | post against the stand's back wall at (−9.0, 39.0); stand (−9, 39.9) | no |
| Launcher | (−9.0, 27.7) on the south verge, footprint 1.4 by 0.7 | no |

Checked against `layout.ts`, `game.ts`, `npc.ts`, `pranks.ts`, `beer.ts`:

- **Yard corner is free.** Pub wall at x −34.5 to −34; plant at x −25.7 to −23.5; arrival spot (−26.6, 65.6); hose (−29.5, 70.7); lorry at (−28, 74); pub door at y 66 to 70.
- **Run clears everything on the ground.** Tree at (−32.5, 59.4) is 2.3 m west: check the canopy in a frame and move the run to x −29.4 if it clips. Merch stall is at y 47 to 52; outer wall y 44 to 45.
- **Hatch.** Bar counter at y 41.6 to 42.4, bar queue at (−13, 40.8), stand back wall segment `wall(-20, 38, -4, 38.6)`.
- **Launcher.** Pitch stewards at (−24, 27.4) and (0, 27.4); Lenny's round at y 26.6; TV camera (−18, 25.6); `pitchSpot` (−14, 26.4); spare-ball prank at (10, 26.2); sprinkler valve (−31, 26.2). At x −9 it is inside the seated camera's 34 m span at kick-off.

Reach:

- **Before getting in:** vending machine and feeder are public, in the first frame, and nobody minds them (as the plant since WP2). The merch stall also sells the decoy.
- **In the ground with a ticket:** the hatch on the south concourse. "Drop ball down hatch" while carrying a ball; "Turn the magazine" when the queue holds two or more. The kiosk at (30, 43.2) sells the chocolate ball.
- **On the pitch (referee, player, Lenny, invader):** the launcher offers "Turn the magazine" within 2 m.
- **Whatever the role:** loading is finished before the role matters; release is automatic.

## 4. Each ball

All of it is in `src/football/special.ts`, called from the top of `stepMatch`.

### Exploding (official; doorway `specialBall`)

- **Arrives** on the restart spot. `ball.kicked` is set by the first `kick()` from anyone: the taker, or Grozz through the `kick` verb, live or dead ball.
- **Next tick, `detonate`,** radius R = 11 m, k = 1 − d/R:
  - every playing footballer of either side in range: `stunUntil = tick + 90 + 240k`, velocity outward at 18 + 50k m/s, `fatigue += 0.25k`;
  - officials in range: `downUntil = tick + 60 * (1.5 + 2.5k)`;
  - the kicker, if a footballer and not `controlled`: `stunUntil = tick + 420` and `queueSub(w, m, kicker, "blown_up")`. A substitute comes on at once, or his side plays short;
  - `m.stoppage += 8`; `plainBall`; emit `fb_ball_exploded { x, y, by, team, r, thrown, out }`;
  - `beginRestart(w, m, origin.type, origin.team, origin.x, origin.y, 7)`: the same restart, retaken with a plain ball.
- **Stadium side** (`balls.ts`, on the event): everyone else on the pitch within R gets `downUntil` and `a.knock`; all thrown footballers get `a.knock` for the flight.
- **Hurts either side.** `pickTaker` gives a kick-off to the first forward, and `m.firstKick` is 0. An exploding ball at the opening kick-off therefore removes England's star, Kaneham. Portugal kick off the second half and after England score. The magazine turn is how the player aims it.
- **Lasts** from landing to the first kick: one or two seconds.
- **Commentary** (`commentary.ts`, big):
  - in: "A new ball has come on from the touchline. It is ticking."
  - payoff: "{kicker} kicks off, and the ball has exploded. He struck it well. We will restart with a different one."
- **Cause labels:** "GROZZ SENDS AN EXPLODING BALL TO THE PITCH", then "{KICKER} KICKS IT. IT EXPLODES".

### Magnetic (official; doorways `specialBall` and `setPull`)

- **Arrives** on the restart spot and is inert until kicked in live play.
- **Pull,** each tick while `kind === "magnetic"`, `kicked`, no owner, phase `live`, at least 6 ticks after the kick, and `m.pull` set:
  - accelerate 30 m/s² toward the pull;
  - blend the velocity direction 10 per cent a tick toward it (so it homes rather than orbits);
  - cap speed at 24 m/s;
  - ease `z` to 1.0 m with `vz = 0`.
- Emit `fb_ball_pulled { x, y, tx, ty }` once.
- **Everything else is the engine's own.** Defenders deflect it (`contact`). The keeper may save, at roughly 75 per cent an attempt; a held ball is pulled out of his hands' next throw into the net behind him (an own goal); a parry is pulled back in.
- **What counts as a goal:** exactly what counts for any ball. `handleDead` makes the candidate and `ruleGoal` rules on it. Kicked by a non-player, the referee disallows it as an intruder goal.
- **Ends,** with `plainBall`: on the goal (phase leaves live); at its first dead ball after being kicked (`phase === "restart" && kicked`: a corner off the keeper, or a throw-in when the magnet is in a stand or in Grozz's pocket); after 45 s; at period end.
- **Ends change:** see section 2. The same magnet scores for Portugal in the second half.
- **Commentary:**
  - in: "Replacement ball. It appears to be humming."
  - pulled: "That pass has changed its mind. It is going to the far goal on its own."
  - the goal uses the existing `fb_goal` lines.
- **Cause:** "GROZZ SENDS A MAGNETIC BALL TO THE PITCH", then "IT FLIES INTO {TEAM}'S NET".

### Decoy (second ball; doorway `secondBall(w, "decoy", 1, x, y)`)

- **Lands** at (−6·d1, −12), where d1 = `dirOf(m, 1)`: just inside Portugal's half. `until = from + 40 * 60`.
- **Who chases:** `men` only, Portugal's outfield. Their keeper and all of England play the real match by the unchanged AI. A lured man holding the real ball drops it.
- **Their play:**
  - the nearest lured man within 0.9 m takes it (`owner`) and dribbles at carry speed toward England's goal;
  - the others take `slotTarget(m, a, true, offLine, sec.x, sec.y)`;
  - within 15 m he shoots: 21 m/s at the goal mouth with ordinary shooting error. Emit `fb_decoy_shot`.
- **England never touch it;** it passes through them, and England's keeper ignores it.
- **In the net:** `goalAt = tick`, emit `fb_decoy_goal { team, by, x, y }`. Lured men celebrate by the corner flag for 4.5 s. At +150 ticks emit `fb_decoy_ruled { official }`: the referee if `refereeAvailable`, else null. At +270 end, reason `no_goal`.
- **Other ends:** wide or out of play (`out`), 40 s (`cleared`), a real goal or period end (`play_stopped`), booted out by Grozz (`out`).
- **Every end** emits `fb_second_end { kind, why, x, y }` and deletes `m.second`. The men are simply released, 40 to 60 m out of position.
- **Commentary:**
  - in: "There are now two balls on the pitch. {Opp} have chosen the wrong one."
  - goal: "{Opp} have scored. With the other ball."
  - ruled by an official: "The referee has had a look and says no goal: it is not the match ball. {scoreline}"
  - ruled by nobody: "Nobody has given it. The scoreboard has not moved. {scoreline}"
  - out: "Their ball has gone out of play. Nobody is taking the throw."
- **Cause:** "{OPP} SCORE WITH THE WRONG BALL".
- **Leave alone:** the prank "Throw another ball on" (`pranks.ts`, halt `two_balls`) is separate. The decoy never halts play.

### Chocolate (second ball; doorway `secondBall(w, "chocolate", 1, x, y)`)

- **Lands** at (−(HL − 6)·d1, −17): by Portugal's own corner, outside their box, so the offside line and England's shooting lanes are untouched. `until = from + 25 * 60`.
- **Who stops:** all of `men` sprint to a ring 0.9 to 1.4 m round it. Within 1.5 m a man stops with intent `eat`. The first bite sets `eatFrom` and emits `fb_choc_bite { n }`.
- **How long:** `eaten` rises to 1 over 12 s while anyone is eating. With the run there, Portugal's outfield is out for about 15 to 18 s.
- **End** (`eaten`): each eater gets `stunUntil = tick + 90` and `fatigue += 0.1`.
- **England meanwhile:** nothing scripted. Ten play against a goalkeeper by the ordinary AI, and may still miss.
- **If Grozz kicks it** (`kickSecond`), the eaters get up and follow it; `eaten` keeps its value.
- **Commentary:**
  - in: "A second ball has come on. It is brown, and {Opp} have all turned to look at it."
  - bite: "{Opp} have committed {n} men to the chocolate."
  - end: "The chocolate has gone. {Opp} are getting up. Slowly."
- **Cause:** "{OPP} STOP TO EAT THE BALL".

## 5. Every role

One implementation; the differences fall out of existing rules.

| Role | What differs |
|---|---|
| Spectator in a seat | Nothing mechanical. The seated camera widens to span 60 and centres between the two balls while `m.second` exists. If the magnet is in his pocket, the magnetic ball flies out of play at him and the existing ball-to-Grozz flow may hand it over. `ball_kept` or `ball_hoofed` then calls `plainBall(w, "kept")`. |
| Referee | The real referee is away, so a decoy goal is "ruled by nobody" and expires. `impostorRuling` in `rules.ts` is not touched. Inside R he is flattened like anyone. His whistle, penalties and send-offs work as before with any ball. Launcher in reach. |
| England player (`fb.controlled`) | Never lured, never auto-removed. If he kicks the exploding ball he is the one thrown (down 5 s, `hurt += 2`) and no England player is lost. He can boot the decoy out, which frees Portugal early (his mistake to make), or boot the chocolate. |
| Opposition player | Not lured: his ten team-mates leave him alone on the pitch. He can put the decoy in England's net himself (it still does not count), and kick the magnetic ball into his own net for a real own goal under the existing rule. |
| Lenny | Pitch access. He walks the magnet into the net and takes it out again at half-time, turns the magazine at the launcher, and can lead the eaters round the pitch by kicking the chocolate. Thrown by the blast. |
| Pitch invader | As Lenny, with stewards after him. Any steward within R is thrown too. A goal from his kick of the magnetic ball is disallowed by the existing intruder rule. |

The `kick` verb in `rules.ts` gains one branch: if the second ball is within 1.5 m and nearer than the match ball, call `kickSecond`. Same label, same `whatItDoes`.

## 6. What the player is told

`ballsHint(w, pc, arg)` in `balls.ts`, called from `outcomes.ts`: `case "scheme": return specialHint(...) ?? ballsHint(...) ?? schemeHint(...)`.

| Label (four words or fewer on the button) | `whatItDoes` |
|---|---|
| Buy exploding ball £75 | Goes off at its first kick. Whoever kicks it goes with it. |
| Buy magnetic ball £95 | Kicked, it flies to the magnet. The magnet comes with it. |
| Buy decoy ball £50 | A second ball. {Opp} think it's the match ball. Goals with it don't count. |
| Buy chocolate ball £60 | A second ball, all chocolate. {Opp} stop and eat it. |
| Put ball in feeder | Sits in the hopper till you pull the lever. It takes three. |
| Pull the lever | Up, over the wall, into the ground. Fired on at the next kick-off, goal kick or corner. |
| Take ball back out ("…" only) | Back in your hands. |
| Drop ball down hatch | Straight to the pitch-side magazine. No getting it back. |
| Turn the magazine | The next ball goes to the back. Next up: the {kind} one. |
| Lob magnet in net | The magnetic ball flies here. After half-time this is the other lot's net. |
| Put the magnet down ("…" only) | The magnetic ball flies to it, wherever it's lying. |

- Buy is always offered, so he can read it. Failure reasons use the existing `action_failed` hint: "£75. You've got £40." and "The feeder's full. Three's its lot."
- `ITEM_TIPS` for the five items reuse the buy lines. The magnet's tip is the "Put the magnet down" line.

**Pause menu:** one entry however many balls. `defineMission({ id: "balls", title: "Special Delivery", ... })` in `balls.ts`.

`missions.ts` gains one optional field on `MissionDef`: `live?: (w) => Partial<Pick<Prep, "what" | "who" | "state" | "note">>`, applied at the end of `preparations()`.

Stages:
1. "Buy a ball from the machine"
2. "Put it in the feeder"
3. "Pull the lever"
4. "Wait for a kick-off, goal kick or corner"

`live` fills in:

- **what**, for the next ball, with "Then: {kind}, {kind}." appended when more are queued:
  - "The next ball explodes at its first kick."
  - "The next ball flies to your magnet once it's kicked."
  - "A second ball goes on. {Opp} play with it; their goal doesn't count."
  - "A chocolate ball goes on. {Opp} stop to eat it."
- **who:**
  - exploding: "Both sides";
  - magnetic: the side defending the magnet's net this period, or "Nobody yet: the magnet's in your pocket";
  - decoy and chocolate: {Opp}.
- **state:** "under way" while only held, in the hopper or in transit; "ready" with a queue and nothing fired; "landed" once `used > 0`; "off" at full time.
- **note** when ready:
  - before kick-off: "Lands at kick-off. {side} take it."
  - at the first-half break: "Lands when the second half starts. {side} take it."
  - otherwise: "Lands at the next kick-off, goal kick or corner."
  - with the magnet in a net during period 1, append: "After half-time that's England's net." (or {Opp}'s).

No board on the machine, no toast, no new HUD piece, no new line for Grozz. The only other new words are the commentary and cause labels in section 4 and the painted plates in section 7.

## 7. View

### Machine

New `src/view/three/ballworks.ts`, `buildBallWorks(w: World3D)`, called from `world3d.ts` beside `safe("hydro", ...)`. Static meshes through the same `Builder` (`box`, `cyl`, `bar`) and `a.paintM` as `three/hydro.ts`. Oxblood body 0x7a1c1c, brass 0xc8a040, cream plates: unlike the yellow plant.

- **Vending cabinet:** painted front with four dark windows, a price plate under each (£75, £95, £50, £60), "OFFICIAL EXPERIMENTAL BALLS" across the top (painted, like HYDRATION), a tray.
- **Feeder:** brass hopper funnel, a glass column for three balls, a big lever on a backplate, three lamp sockets.
- **Lift tower:** four corner bars with cross braces, two gear discs on the south face.
- **Run:** two rails 0.36 m apart (`bar`) with a square hoop every 1.6 m. An open cage, not glass: no transparency to sort, and the ball shows. Stilts on the outer wall top; two thin posts on the stand.
- **Hatch:** a post with a funnel and a crank.
- **Launcher:** base, coil spring (stacked thin `cyl`), cup arm, a three-slot rack.
- Push `spec.ao` rectangles under the solid parts. Keep it to three parts (`ballworks`, `ballworks-run`, `ballworks-pitch`) and about 1,500 triangles for the run.

### Moving parts

New `src/view/ballsView.ts`: `drawBalls(sc)` and `ballsEvent(sc, e)`, modelled on `hydroView.ts` and using the `Pen` pattern from `prankView.ts`. That gives the same picture in 3D (`stage.paint`) and in the flat fallback.

Drawn from `ballsView(w)`:

- a gold ring pulsing on the window he is stood at;
- the bought ball dropping into the tray (0.4 s);
- balls sat in the glass column;
- the lever up or down;
- lift buckets climbing and gears turning while `transit` is non-empty;
- each ball in transit as its own picture moving along the run (`along(run, k)`);
- one green lamp per ball in the magazine;
- balls sat in the launcher's rack;
- the arm cocking 0.3 s before `ball_fired` and whipping over;
- the ball in flight on an arc (peak 7 m) with a shadow.

Camera:

- Pulling the lever sets the scene's existing `lookAt` lean toward the ball for 4 s. It is a lean; he keeps control.
- No cut on loading.
- One optional cut only when a ball fires while Grozz is outside the ground (`!VENUE.inside`): `playScene` with two beats, launcher 1.2 s and landing 2.6 s. `playScene` already skips on a tap and refuses while he is chased.
- Fast-forward drops to 1 on `ball_fired`, `fb_ball_exploded`, `fb_decoy_goal` and `fb_choc_bite`.

### The four balls

All drawn by `ballsView.ts` with `Pen`. `stadium.ts` skips `st.ball(...)` (line 3511) and `drawBall` (line 2766) while `m.ball.kind` is set. Each special ball is drawn at 0.45 m with an ink outline: the ordinary one is 0.3 m, too small to carry a pattern at phone size.

| Ball | Look |
|---|---|
| Exploding | Black. A fuse with a white and yellow spark that flickers every other frame; a red ring pulsing on the grass at 0.6 m. |
| Magnetic | Steel grey with one red and one blue half; a faint blue ring. When pulled: three jagged blue-white arcs redrawn each frame to the magnet and a six-dot fading trail. |
| Decoy | Hi-vis orange with black panels. |
| Chocolate | Brown, 0.5 m, a torn gold foil collar. It shrinks to 0.2 m with bite notches as `eaten` rises; a brown smear grows on the grass. |
| Magnet | Red horseshoe 0.9 m tall with white tips, stood upright in the net (or flat where dropped). It judders two pixels while pulling. |

### Payoffs

- **Explosion:**
  - `cameras.main.flash(80)` and `shake(350, 0.012)`;
  - fireball of expanding orange and yellow discs for 0.5 s, then eight black smoke puffs rising for 2 s;
  - ten leather panels on arcs;
  - a 3 m scorch mark that stays for the match;
  - the kicker's two boots left smoking on the spot for 20 s;
  - bodies use the existing `knock` recoil and `fall` sheets, a dozen at once, radiating.
- **Pull:** the arcs and trail; players within 8 m play the existing `notice` reaction once. The ball slams into the magnet with `sparks()` and stays stuck to it through the goal pause.
- **Decoy goal:** lured men use `cheer` if the footballer sprite has it, else `idle`. On the ruling the decoy goes in a 0.4 s orange puff.
- **Eating:**
  - intent `eat` is the bent-over half of the `search` sheet if the footballer sprite has it; else the last-but-one `fall` frame with a two-pixel bob;
  - a brown dot at each mouth; brown crumbs popping up round the ball;
  - when it ends, the nearest eater is sick through the existing `spews` list.

### Sound

Existing clips only (`CLIPS` in `audio.ts`); nothing loops or repeats on a timer.

| Moment | Clip |
|---|---|
| Buy | `kaching`, then `pickup` |
| Refused | `nope` |
| Ball into feeder or hatch | `turnstile_clunk` |
| Lever | `barrier_clang` |
| Each transit, once, volume by distance | `keg_roll` |
| Arrives in the magazine | `detector_ok` |
| Magazine turned | `scan_beep` |
| Launcher fires | `whoosh` |
| Ball lands | `kick` |
| Explosion | `gas_whoomph`, `wall_crash` at rate 0.8, `crowd_ooh`; `bodyfall` fires by itself as bodies land |
| Pull starts | `whoosh` at rate 0.6 |
| Ball hits magnet | `barrier_clang` |
| Decoy goal | `crowd_jeer` |
| First bite | `munch` three times, staggered over 2 s |
| Mid-feast | `gulp`, once |
| Feast ends | `spew` |

### Icons

New `tools/art/ball_icons.py`, drawn in code like `tools/art/token_icons.py`, writing `assets/icons/ball_exploding.png`, `ball_magnetic.png`, `ball_decoy.png`, `ball_chocolate.png` and `magnet.png` at 48 px. Add the five ids to `ICONS` (`stadium.ts` line 123). No paid generation.

## 8. Tests and phone sessions

### `test/balls.test.ts`

Football level (`createWorld` and `createMatch`, as `test/football.test.ts`):

1. **"an untouched match is the same match"**: scores and final ticks for seeds a, b, c equal constants recorded before any WP5 edit.
2. **"the exploding ball goes off at its first kick and the restart is retaken with a plain ball"**:
   - `fb_ball_exploded` within 2 ticks of `fb_kickoff`;
   - `thrown` holds men of both sides;
   - then `kind` undefined, phase `restart`, same type and team;
   - score and `physicalGoals` are [0, 0].
3. **"it takes whoever kicks it, whichever side"**: `firstKick` 0 and 1; the kicker's `goneReason` is `blown_up`.
4. **"the magnetic ball flies to the pull and the goal is an ordinary goal"**: pull behind +x, 10 seeds. The side attacking +x gets `fb_goal` within 20 s in at least 8; the count of `fb_goal` equals the score; the ball is plain after.
5. **"after half-time the same magnet scores for the other side"**.
6. **"a magnetic ball with no magnet is just a ball"**: no `fb_ball_pulled`; plain at the first dead ball.
7. **"only the official ball scores"**: decoy in the net.
   - score and `physicalGoals` unchanged;
   - no `fb_goal` or `fb_goal_line` from it;
   - `fb_decoy_goal`, `fb_decoy_ruled`, `fb_second_end` in that order;
   - `m.second` gone.
8. **"the fooled side leave the real ball alone and the others never touch the decoy"**.
9. **"chocolate: their outfield stop, their keeper doesn't, and it's gone in 25 seconds"**: at least 6 men with intent `eat`, never the keeper; ends `eaten` between 10 and 25 s; no `eat` intents after.
10. **"a real goal, half-time and full time clear every special ball"**.
11. **"one ball, one score"**: 12 seeds with a scripted mix of all four at restarts. At the finish, score equals the `fb_goal` events per side, `m.second` is undefined, coordinates are finite.
12. **"a checkpoint mid-special replays the same"**.

Stadium level (the `calm()` helper from `test/special.test.ts`):

13. **"the works stand clear"**:
    - no overlap with any wall, prop or solid furniture;
    - `findPath` reaches every standing spot from `arrivalSpot()`, and the hatch from a turnstile;
    - the pub door to lorry path is unchanged.
14. **"buy, load, lever: three presses, each says what it does"**: main-button labels; non-empty `whatItDoes`; money down by the price; `ball_sent`, then `ball_queued` on time.
15. **"too poor, hopper full"**: refused with the stated reasons.
16. **"taken back out before the lever, never after"**.
17. **"one ball a kick-off, goal kick or corner, never a throw-in, twenty seconds apart"**.
18. **"turn the magazine"**: offered at the hatch and launcher only; the head goes to the back.
19. **"the magnet"**: lobbed from the front row it lies at (±37.2, 0); put down elsewhere it lies at his feet; carried, `m.pull` follows him.
20. **"there is one magnet"**.
21. **"every ball in every role"**: a table of 6 roles by 4 balls. Each has its payoff event and `ballsClean(w)` is empty within 30 s. Plus the role rows of section 5:
    - referee, Lenny and invader inside R are down and alive;
    - a controlled Grozz is never in `second.men` and never removed;
    - `kick` moves the second ball;
    - an invader's kick of the exploding ball removes no player.
22. **"the ball that comes to Grozz is an ordinary one"**.
23. **"one line in the pause menu"**: states and texts per kind; never more than one entry.
24. **"England can still lose"**: 10 short matches with all four used well. England do not win all 10; report the rates in the handover.
25. **"the short test day has no ball works"**: with `PACE.calm` off there is no `st.balls` and no `balls` scheme.

Also run in full, once, after the props go in: `test/special.test.ts`, `test/football.test.ts`, `test/option_e.test.ts`, `test/pranks.test.ts`. Run the slow `stadium.test.ts` and `new.test.ts` at least by pattern on anything that touches the pub yard.

### Phone sessions

`tools/qa/scenarios/`, run with `node tools/qa/session.cjs <file> --3d`. Existing steps only: `eval`, `walk`, `option`, `tp`, `until`, `shot`, `hud`, `click`.

One scene method for QA only: `qaBalls(kinds)`, which calls `qaFill(w, kinds)` in `balls.ts` and is reachable from an `eval` step.

| Scenario | Shows |
|---|---|
| `balls-buy.json` | Money by `eval`; walk to a window; buy; walk; load; lever; six shots over 12 s of lift and run; `until ball_queued`; pause menu shot; a `hud` step (HUD share and world-text count unchanged). |
| `balls-exploding.json` | Full journey, then a seat. Shots at `ball_fired`, `fb_ball_exploded` and the retaken kick-off; `eval` prints `ball.kind`, `second` and the score. |
| `balls-magnetic.json` | Buy; `tp` to the East End front row; "Lob magnet in net"; seat; pull and goal; then the second half with the magnet left in place. |
| `balls-decoy.json` | Full journey and seat: two balls, their goal, the ruling, the scoreboard. |
| `balls-chocolate.json` | Full journey and seat: the feast at the start, middle and end. |
| `balls-ref.json`, `balls-eng.json`, `balls-opp.json`, `balls-lenny.json`, `balls-invader.json` | Role set-up as the existing `refmode.json` does it; `qaBalls` with all four over two fills; shots at each payoff with Grozz in frame. |
| `menufit.json` (existing) | Re-run with the extra entry. |

Headless Chromium draws 3 to 7 frames a second. Give `ballsView.ts` a `freeze` hold like `finale.freeze`, so the 1.4 s flight and the blast can be photographed at stated moments. Say in the handover that they were seen held still, not in motion.

## 9. Two builders

No file is shared.

**Builder A: football, sim, tests**

- `src/football/`: `types.ts`, new `special.ts`, `api.ts`, `ball.ts`, `match.ts`, `ai.ts`, `restarts.ts`, `util.ts`, `commentary.ts`
- `src/stadium/`: new `balls.ts`, `state.ts`, `layout.ts`, `matchfx.ts`, `rules.ts` (the `kick` branch only), `outcomes.ts` (one line), `missions.ts` (`live`), `game.ts`
  - `installBalls()` goes in the install list;
  - `installBallsWatch(w)` goes beside `installBallWatch(w)`;
  - `stepBalls(w)` goes after `stepStates(w)`.
- `src/core/items.ts`, `src/stadium/affordances.ts`
- `test/balls.test.ts`
- the architecture note

**Builder B: view, machine, scenarios**

- new `src/view/three/ballworks.ts`; new `src/view/ballsView.ts`
- `src/view/three/world3d.ts` (one line); `src/view/itemhelp.ts` (tips, `ballTargets`)
- `tools/art/ball_icons.py` and the five icons
- `tools/qa/scenarios/balls-*.json`
- `src/view/stadium.ts`, nine surgical hooks:
  1. `ballsEvent(this, e)` beside `hydroEvent` (about line 343);
  2. `drawBalls(this)` beside `drawHydro` (about line 2871);
  3. skip the plain ball while `kind` is set (lines 2766 and 3511);
  4. `ICONS` (line 123);
  5. seated span and centre while `m.second` exists (lines 1386 and 3272);
  6. the `eat` pose in the figure's sheet choice (about line 4060);
  7. four event names in the speed-reset list (about line 358);
  8. `qaBalls`;
  9. the off-site cut through `playScene`.

**Interface.** A commits this as a compiling stub in the first hour, before any behaviour.

- **Types:** `BallKind`, `SecondKind`, `SecondBall`; `m.ball.kind`, `m.second`, `m.pull`; `fb.intent === "eat"`.
- **From `stadium/balls.ts`:**
  - `BALLS: { kind, def, name, price, second }[]`
  - `ballSpots()`: vending rectangle and windows, feeder, mouth, lever, lift, `run: [x, y, z][]`, hatch, launcher, nets; mirrored for `sf`
  - `ballsView(w)`: `{ on, window: AnyKind | null, hopper, transit: { kind, k, from }[], queue, lever: boolean, flight: { kind, x, y, z } | null, magnet: { x, y, carried, pulling } | null, scorch: { x, y }[] } | null`
  - `ballTargets(w, pc, it)`, `ballsClean(w)`, `qaFill(w, kinds)`
- **Stadium events:**
  - `ball_bought { kind, by, item }`
  - `ball_loaded { kind, at, n }`
  - `ball_unloaded { kind }`
  - `ball_sent { kinds, t1 }`
  - `ball_queued { kind, n }`
  - `ball_turned { next }`
  - `ball_fired { kind, fx, fy, tx, ty, t1, restart, first }`
  - `magnet_set { x, y, end }`
- **Football events:**
  - `fb_ball_in { kind, x, y, second, team }`
  - `fb_ball_exploded { x, y, by, team, r, thrown, out }`
  - `fb_ball_pulled { x, y, tx, ty }`
  - `fb_ball_plain { was, why }`
  - `fb_decoy_shot { by }`
  - `fb_decoy_goal { team, by, x, y }`
  - `fb_decoy_ruled { official }`
  - `fb_choc_bite { n }`
  - `fb_second_end { kind, why, x, y }`

## 10. Risks, and what to cut first

Risks:

1. **Old tests shifting.** Two new solid props and five new items load for every test, not only the calm build (`layout.ts` is static). Run the old suites before and after. If a number moves, make the two yard machines non-solid like the hatch and launcher.
2. **A missed `lured` skip.** A lured man takes a free kick or controls the real ball. Tests 8 and 21 are there for this.
3. **Restart held for a ball that never lands** (period ends mid-flight). The flight must give the ball back to the queue and stop touching `readyAt`.
4. **The pull orbiting, or a keeper holding it repeatedly.** The 45 s cap and the first-dead-ball end bound it. Tune the 10 per cent blend first.
5. **Balance.** The magnet in their net is close to a free goal; the opening-kick-off bomb costs England their star. Measure with test 24 before the critic. Levers: pull acceleration, keeper save chance against a pulled ball, price.
6. **Readability.** A football is a few pixels on a phone. The halos, 0.45 m size and marks on the grass carry it; check every ball in a seated frame.
7. **Draw calls.** The pitch view is already over budget; three parts and a short triangle count for the run.
8. **Pause menu height** with one more entry (`menufit.json`).
9. **Commentary is text until WP6** records it; the lines here are written to be voiced as they stand.

Cut in this order if it does not fit:

1. kiosk and merch stock;
2. the concourse hatch (turning then only at the launcher);
3. Grozz kicking the second ball;
4. the seated camera widening;
5. the decoy's dribble and shot (replace with the nearest man hoofing it toward England's goal each time he reaches it);
6. the magazine turn;
7. the off-site cut.

The four balls, the one-entry pause menu line and `ballsClean` are not for cutting.
