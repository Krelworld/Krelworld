# Development roadmap

Statuses: Not started, In progress, Implemented, Awaiting validation, Validated, Blocked, Deferred.
"Validated" means played on a phone-sized screen, looked at, and passed its critic. Real-iPhone confirmation
comes from the owner. Design detail is in GAME_DESIGN_BIBLE.md (section numbers below).
Models: FH Fable High, FM Fable Medium, OH Opus High, OM Opus Medium. One critic pass per package, at most
two revision rounds, then ship or cut.

## Already in the game (do not rebuild)

3D world under pixel sprites; autonomous football with officials, unrecognised goals and impostor rulings;
football states and twelve combinations; no-referee football; the hydration plant and its tokens; about
twenty one-tap interferences; five authored schemes (visitors' keg, two referees, twelfth man, drugs plant,
bribes); disguises, face-cutting and wearing, the dress; dog, horse, bike, cars, coach, lorry; knife, sniper,
improvised weapons; security with warnings and a holding room; phone and Ricky; pawn shop and shops;
referee mode (three big buttons) and footballer mode (kick and foul); soft kick-off clock; thin street;
punch button that walks in; QA harness with replay.

## Work packages

| ID | Package | Bible | Depends | Model | Status | Critic | Done when |
|---|---|---|---|---|---|---|---|
| WP0 | Handover documents | all | none | FH | Implemented (1 Dec) | none | Owner has read them |
| WP1 | **Freezes.** Sentry in the build; a watchdog that reports and recovers when speed is 0 with nothing on screen; on-screen diagnostics; find and fix the cause; stress scripts for chase, alert, hide, capture | 9 | Sentry sign-in | FH | Validated (2 Dec): owner played 30 minutes of trouble on his iPhone, no freeze | Owner's phone | No freeze in 30 minutes of trouble on the owner's iPhone; every pause path restores itself; stress scripts pass |
| WP2 | **Option F clean-up.** Two objectives and a compact preparations summary replace plan cards; remove the keg puzzle (keep lorry, drayman, stowaway; plant reachable without it); remove wife's unsolicited calls; fix Ricky never arriving; NPC options pruned to what's worth pressing; no building-entry flicker | 2, 3, 4 | WP1 | OH | Validated (2 Dec): deployed (Build 01:33 UTC) and checked by the owner on his iPhone: "All good" | FM: clarity, friction: done (2 Dec), four findings fixed, rest logged | New player states both objectives in 20 s (critic did, from frames); pause menu fits one screen (measured at 390 by 664, fullest case); no dead-end Talk options (Talk only while someone has something left to say) |
| WP3 | **Hands-on quality.** Combat mode (tap is attack, hold to continue); Wardrobe and Items tabs; role permission table for disguises; face mask as a proper sprite; capture and death animations before the newspaper; detention in an outside building; Ronson on a lead with follow, defend, target, recall; HUD 40 to 50 per cent smaller | 5 to 9, 16 | WP2 | OH | Awaiting validation (2 Dec): built, played on a phone-sized screen, through its critic; deployed 2 Dec 13:55 UTC; the owner will test it on his iPhone together with WP5 | FM: responsiveness, mobile (rubric `critics/hands-on.md`): done (2 Dec), two rounds, six majors acted on, leftovers logged | Common item actions in 3 taps or fewer; a rampage with no menus; uniform access behaves as the table says |
| WP4 | **Asset benchmark.** Install Blender; Meshy models of Grozz (eight motions), a footballer (kick, tackle, celebrate), a horse, one building with interior, one machine section; render to sprites at the game camera; compare in game with current art | 16 | none (can run beside WP1 to WP3) | OH builds, FH judges | Not started (spend approved, about 250 Meshy credits) | Owner decides | Side-by-side frames and a written verdict on quality, consistency, cost, size, phone performance |
| WP5 | **Special footballs and the delivery machine.** Ball identities; vending; feeder and visible route to the pitch; queue; exploding, magnetic (with magnet), decoy, chocolate | 11 | WP2, WP4 verdict | FH designs, OH builds | Awaiting validation (2 Dec): built, played on a phone-sized screen, through its critic; deployed 2 Dec 13:55 UTC; the owner will test it on his iPhone together with WP3 | FM: causality, payoff (rubric `critics/payoff.md`): done (2 Dec), two rounds, five majors acted on, leftovers logged | Each ball bought, loaded, seen arriving and doing its thing in every role; state clean afterwards |
| WP6 | **Commentary and match presentation.** Two commentators (event-driven, pre-recorded); presentation director; broadcast camera when spectating; victory celebration, the riot cinematic | 10, 12 | WP2 | FM writes, OM wires, OH director | Awaiting validation (2 Dec): built, played on a phone-sized screen, through its critic; deployed 2 Dec 13:55 UTC; nobody has heard it yet (the owner's ear). Replays and a dugout shot not built | FM: comic timing (rubric `critics/comedy.md`): done (2 Dec), see CRITIC_LOG.md; owner's ear: to come | No silence on an obvious event, no repeats in ten test matches, never over each other |
| WP7 | **The other preparations** (2 Dec: the Preparation Centre building removed; the same effects are set off in the dressing rooms, the kit room and the officials' room, see the handover). Spring boots, tactics printer, celebration programme, VAR bureaucracy, wrong team talk; targeting by team, group or player; at least two combinations that outdo their parts | 11 | WP5, WP6 | OH | Awaiting validation (2 Dec): built (the Preparation Centre, a works building by the pub; ten products and a dial; four combinations), played on a phone-sized screen, through its critic, leftovers amended; deployed 2 Dec 17:28 UTC from branch `claude/nice-hawking-6it488` (merge back pending). Also, on the owner's word: made hard to miss; Grozz's tannoy battery | FM: do pathways feel earned (rubric `critics/preparations.md`), two rounds, see CRITIC_LOG.md; win-rate script `tools/prep-balance.ts` | Each visibly changes the match; no preparation wins alone more than about 90 per cent (highest alone: 26 of 30) |
| WP8 | **After the match.** Krunch News from the event log; coach scene; playable home interlude with branches and flags; defeat endings | 12 | WP6 | FM writes, OH builds (in the event one Fable session wrote and built it) | Awaiting validation (2 Dec): built, every branch played on a phone-sized screen, through a critic. Merged and deployed 2 Dec 15:46 UTC on the owner's word. Nobody has heard it | Owner (to come). FM: comic timing (rubric `critics/comedy.md`): done (2 Dec), see CRITIC_LOG.md | All branches play (ten scripted runs: every outcome reached); flags carry to the semi-final (seen on its start card, and in `test/aftermath.test.ts`) |
| WP8a | **Overhaul after the deep-research report** (3 Dec): heads removed; the dead silent; fight target held; one dip for capture; one cut to sit or stand; walk-over pick-up; knife glint; the lorry's way into the bay; screams governed; cut-aways one short look; no doorway card | owner's notes | WP8 | OH | Built on the work branch, played on a phone-sized screen (see the handover); critic and the owner's phone to come; deployed 3 Dec 17:24 UTC with WP8d | FM: hands-on (rubric `critics/hands-on.md`) | The owner's section-1 list no longer seen on his phone |
| WP8b | **Owner's notes on the overhaul** (3 Dec, two rounds): referee disguise warns before it slips; coke into a pipe by the line; the pipes' payoff into the captain's special drink; Grozz's voiced spiking lines; nobody crossing the pitch; cut-aways to what Grozz did to the match. Second round: a coked side attacks the other lot and the officials, a knife kills; footballers' attack sheets; lion and Portugal kit not found out for nothing; ball works beside the pipes | owner's notes | WP8a | OH | Built on the work branch, played on a phone-sized screen, two critic rounds (CRITIC_LOG.md, 3 Dec: pass with leftovers); awaiting the owner's phone; deployed 3 Dec 17:24 UTC with WP8d | FM: hands-on | The owner's notes no longer seen on his phone |
| WP8c | **The start of a match, the leftovers, and atrocities on the pitch** (3 Dec, night): a curtain over the loading ground (no black screen with the bare HUD), Start eases in; the critic's leftovers (stab readable, one line after a cut-away, no empty tunnel shots, cups in view, no walk-off line over a body); coked footballers stamp heads flat, a knifeman carries on at the body, VAR stops play and finds no law against it (new commentary recorded) | owner's notes | WP8b | OH | Built on the work branch, played on a phone-sized screen, critic run (CRITIC_LOG.md); awaiting the owner's phone; deployed 3 Dec 17:24 UTC with WP8d | FM: hands-on | The black screen seen again on his phone; VAR stoppages felt as too frequent |
| WP8d | **The end of him, saves, quick start, footage, lip** (3 Dec, late): death and arrest play out GTA-style with a one-word card and the checkpoints (no front page); save to the phone from the checkpoint sheet, Continue on the title card; Quick start straight to a seat at kick-off; Krunch News shows viewer footage of what he did; some of the crowd call him a fat cunt, the dying scream (voiced) | owner's notes | WP8c | OH | Built on the work branch, played on a phone-sized screen, two critic rounds (CRITIC_LOG.md); no front page at full time; renamed Quest of Glory; WP8a–8d merged and deployed 3 Dec (Build 2026-12-03 17:24 UTC, packs `35d1bad5f5`); awaiting the owner's phone | FM: hands-on | A death or arrest that leaves him stuck; a save that doesn't load on his phone |
| WP9 | **Weapons and money.** Hammer, katana, handgun, shotgun, machine gun, chainsaw; cash drops (done early, 2 Dec, with a health meter: see the handover); bounded domino reactions | 7 | WP3, WP4 verdict | OH | Not started | FM: feel | Each weapon distinct; no reaction loops |
| WP10 | **Brain-eating and zombies** (owner: keep) | 13 | WP9 | FH designs, OH builds | Not started | FM; timer tuning by script | Optional, hidden, capped, never required |
| WP11 | **Jungle Stadium** (semi-final v Brazil): map, weather lab, creature lab, wildlife, dancing bear, chainsaw tree, new disguises | 14 | WP1 to WP7 validated on the quarter-final | FH designs, OH builds | Not started | Full critic set | Vertical slice first: one weather, one creature, one combination, end to end |
| WP12 | **Future Stadium** (final v Argentina): production line, rules factory, exchange, adverts, about five contraptions | 15 | WP11 | FH designs, OH builds | Not started | Full critic set | Needs owner's rules and contraption choices first |
| WP13 | Horse feel, jetpack assessment, crowd variety, lighting and grounding | 11, 16 | WP4 verdict | OH / OM | Not started | FM: visual | |

**Between packages (2 Dec, from the owner's phone after WP8; merged on the main branch, awaiting his word to deploy
and then his phone; no critic has seen any of it):** a health meter and loot on the ground (the cash drops of WP9,
early); armed police arrest only by walking up; the fist as the attack button with a weapon slot; one-tap searching;
the game pauses while choosing; skip to kick-off; arms, legs and heads; a hundred new fight lines; the Preparation
Centre's effects moved into rooms in the ground; the pub's waste vat and the beer line's cut-aways. Detail in the
handover.

Owner stops: after WP1 (phone test, passed 2 Dec), WP2 (deploy and phone check, passed 2 Dec), WP3 with WP5 (phone test together, owner's word 2 Dec), WP4 (art decision: agreed 2 Dec, being built out in another session), WP7 (is the quarter-final fun), WP8 (the evening: his ear and his phone), then each stadium.
The owner's rule from Option F stands: do not expand the campaign until one stadium is demonstrably
stable, intuitive and entertaining.

## Deferred

BrowserStack; other 3D generators; free part-mixing creature designer (use an authored library); thirty
contraptions per stadium (choose about five); the old semi-final and final venues in code (`sf`, `final`:
re-skins to be replaced by WP11 and WP12).

## Open questions for the owner

1. The rules for the rules factory, and which Future Stadium contraptions.
2. Whether the rare jetpack is wanted once assessed.
3. Meshy tier upgrade when production starts (after WP4).
