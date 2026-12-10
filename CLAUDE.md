# Quest of Glory (in `stadium/`; called Knockout Day until 3 Dec)

A darkly comic, adult British football-hooligan game for phones (portrait iPhone first, mobile browser).
You are Grozz: fat, bald, late forties, exceptionally stupid, morally bankrupt. Two objectives, always:
**1. Get into the stadium. 2. Make England win.**

**Redesign (owner, 9 Dec: "Model b. You can overrule my current rules").** The game is now a **story of jobs**
("Ninety Minutes", `stadium/docs/redesign/OPTIONS.md`): one job at a time, given by a person, in one line of
eight words or fewer with one marker; a fight on every job; each job paid off at once by one full-screen set
piece that says whose doing it was; the match gives the jobs and its clock moves at job boundaries. The line
says what to achieve, never how: never fail the player for improvising. The open sandbox that was the whole
game until 9 Dec is kept untouched as **Free Roam**. Where an older document disagrees with OPTIONS.md
sections 3 and 5, OPTIONS.md wins.

**After he played it (owner, 10 Dec: "you've completely ruined the combat ... you can no longer smash anyone up, the
objectives aren't clear enough, don't have enough feedback, cutscenes or dialog and the match cutscenes still feel
weird").** The story must never be thinner than Free Roam (OPTIONS.md section 9, which wins over sections 3 and 5
where they differ): the fist hits anyone and weapons are picked up and used; every job's fight is a gang that rushes
him, not one man who blocks; Kev rings before each job and says who, where and why, voiced, with Grozz answering;
under the job's line there is always a line saying what to do right now, ticked off as it is done; a passed job says
"Job passed" and what it paid, and wipes whatever he is wanted for; goals in the match scenes are struck in front
of the camera.

**Principle: simple actions, elaborate consequences, spectacular payoffs.** Complexity lives in what happens,
not in buttons, menus or steps. Satire of hooliganism, violent games and media, and institutions that take
the absurd seriously (Brass Eye, The Day Today, GTA, Hitman, Wallace and Gromit). Do not sanitise it: the
swearing, grotesque cartoon violence and gore stay. Never whimsical, never cute.

## Read first, in this order
0. `stadium/docs/redesign/OPTIONS.md` : the redesign the owner chose on 9 Dec (Model B), and its rules.
1. `stadium/docs/PROJECT_HANDOVER.md` : where work stopped and what to do next.
2. `stadium/docs/DEVELOPMENT_ROADMAP.md` : work packages, status, which model does what.
3. Only what your package needs from: `GAME_DESIGN_BIBLE.md`, `TECHNICAL_ARCHITECTURE.md`,
   `ASSET_AND_AUDIO_GUIDE.md`, `TOOL_INTEGRATIONS.md`, `DECISION_LOG.md`, `CRITIC_LOG.md` (all in `stadium/docs/`).
The owner's original briefs are in `stadium/docs/briefs/` as text. Do not reread them unless the bible is unclear.

## Hard rules
- Work on branch `claude/determined-lamport-hhdywr` only. No pull requests unless asked. Never push `wip-*`.
- The owner plays on a real iPhone. A feature is not done until it has been played and looked at on a
  phone-sized screen (scripted session with screenshots), not merely unit-tested. Say plainly what was and
  was not seen. Emulated is not real-device.
- Stability is priority zero. Do not grow a system that is unstable.
- Loop: implement, play, observe, critique, revise, retest, validate. The builder is never the only judge.
- The critic is run by the building session itself, as a helper on Fable at medium effort (the roadmap's
  "FM"), once the package plays end to end. Give it the phone-session frames, event log, metrics and the
  rubric in `docs/critics/`, not the code or your opinion. At most two revision rounds. Record the result in
  `docs/CRITIC_LOG.md`, then tell the owner the package is ready for his phone.
- No visual or audio noise: one piece of writing in the world at a time; no jingles; no repeated lines.
  In the story: no banners, clue cards or state tags (Kev's call before a job, the step line and the "Job passed"
  card are the exceptions: owner, 10 Dec); a set piece is black bars, one caption, one subtitle, 15 to 25 seconds,
  and a tap skips its tail.
- Every action says what it does before you press it (`outcomes.ts`).
- In the story the result follows the jobs (a failed job is retried). In Free Roam football is autonomous:
  plans write states (`fstates.ts`) and England can still lose, except that a plan which has taken writes the
  match (owner, 5 Dec, `script.ts`).
- The four shared world rules (custody, obligation, attraction, attention) are frozen. No new global rules.
- No paid generation beyond what TOOL_INTEGRATIONS.md records as approved. No secrets in the repository.
- ElevenLabs: stock or library voices only. No model names in code, commits (beyond the attribution line) or assets.
- After every work package: update PROJECT_HANDOVER.md and the roadmap, commit, push.

## Commands (run in `stadium/`)
- Type-check `npx tsc --noEmit -p .`   Build `node build.mjs`   One test file `npx tsx --test test/<file>.test.ts`
- `test/stadium.test.ts` and `test/new.test.ts` are slow (tens of minutes): use `--test-name-pattern`.
- Play it on a phone-sized screen: `node tools/qa/session.cjs tools/qa/scenarios/<name>.json --3d` (frames in `qa-out/`).
- Play it as text: `npx tsx tools/qa/textplay.ts --seed s --cmds file.txt`
- Play the evening after the match by itself: `node tools/qa/evening.cjs NAME '{"win":true,"facts":["riot"]}' 'gun,up,oi,out'` (frames in `qa-out/evening-NAME/`).
- Deploy (after tests): see PROJECT_HANDOVER.md. Live at https://krelworld.github.io/Glory-Quest/

## Names (canonical)
Grozz; Shezleigh (wife, East End Cockney, the intro voice is definitive); Ronson (his dog, an XL bully); Lenny the Lion (mascot); Scronson Flabbergast (England manager, thick Yorkshire);
Spliff Ricky (dealer); Lionel (Cash Kings); Krunch News. Quarter-final v Portugal, semi-final Jungle Stadium v
Brazil, final Future Stadium v Argentina.
