# Decision log

Settled questions, newest first. Do not reopen without a new reason. The long narrative record up to 28 Nov
is `DECISIONS.md` (archive; read only if you need the why in depth).

| Date | Decision | Why |
|---|---|---|
| 2 Dec | Benchmark art loads only with `?bench=`, from `bench/` beside the game, never from the packs; Grozz uses it only in his own clothes | Normal play must not download or change anything; kits are recolours the rendered sheets do not take |
| 2 Dec | Sprites from 3D models are rendered at 22 degrees, not the world's 38, with the hard pixel pass | Both judges: at 38 heads become domes and the figures stop matching the cast |
| 2 Dec | Nobody rings Grozz, and the plans never open themselves, while he is in trouble (chased, held, hiding, down, in custody, or heat at caution or above); a call waits for a quiet moment, up to three minutes | A call pauses the world; the wife's call nine seconds after a witnessed incident landed mid-chase |
| 2 Dec | Nothing in the game waits on sound: a line not ready in 1.5 s is skipped, a decode gives up after 8 s | An iPhone whose audio has been interrupted can leave a decode unanswered for ever (also seen in Chef Marina) |
| 2 Dec | The health watch may undo any pause that has nothing on screen to show for it, end a call that stops moving, and restart the frame loop; it says so in one hint line and records it | Stability is priority zero; a wrongly freed pause costs less than a frozen game |
| 2 Dec | Sentry through its browser SDK with only three integrations, no wrapping of timers, events, fetch or console; the DSN is treated as public and may be committed | The build already answers fetch and XHR from its packs; Sentry documents DSNs as safe to publish |
| 2 Dec | The source map is built but not deployed | It is 4.6 MB a build in the site's repository; stacks can be read from `dist/` |
| 1 Dec | Brain-eating and zombies stay in scope | Owner: "keep" |
| 1 Dec | Keg puzzle removed; lorry, drayman and stowing away kept | Owner (Option F s14): confusing, poor feedback |
| 1 Dec | Semi-final is Jungle Stadium v Brazil; final is Future Stadium v Argentina | Owner; the "future semi-final" brief becomes the final |
| 1 Dec | Dog is Ronson (no rename; the briefs' "Bronson" is wrong); mascot is Lenny | Owner |
| 1 Dec | Hybrid art pipeline to be proved by a benchmark: Meshy models, Blender renders to sprites, PixelLab for the rest; machinery as live 3D meshes | Consistent rigs and motions; the world is already 3D |
| 1 Dec | No Tripo, Hyper3D, Scenario, Mixamo, Spine, Aseprite, Cascadeur, Rokoko, BrowserStack for now | Overlap, or cannot be driven from here |
| 1 Dec | Plan cards and step lists to collapse into two objectives plus discovered opportunities | Option F s4 supersedes Option E |
| 1 Dec | About five mechanics per stadium, not thirty | Owner's own rule: five extraordinary beats twenty superficial |
| 28 Nov | No tannoy jingle; nobody repeats a line just said; alarm sounds spaced out | Owner: sounds on repeat |
| 28 Nov | Guards cannot grab Grozz within four seconds of clocking him; punch button always there near people | Owner: caught too fast; attacking should be easier |
| 28 Nov | Kick-off waits until he goes in (max eight minutes); supporters outside capped | Option E; too many people, no time to learn |
| 28 Nov | Football reads states, never plans; curated combinations | Option E |
| 27 Nov | The world is drawn in 3D under pixel sprites | Owner compared on his phone: "looks and feels so much better" |
| 27 Nov | Authored schemes on top of four frozen shared rules (custody, obligation, attraction, attention) | Option D: emergent chains were not reliably funny |
| 27 Nov | Every action says what it does before you press it; one indicator at a time | Owner: "some indication of what stuff does"; text noise |
| earlier | Phaser, not Godot; deterministic 60 Hz sim; static site | Stage 0 engine test |
| standing | ElevenLabs stock or library voices only; commentary pre-recorded, never generated at run time | Owner |
| standing | Do not sanitise the violence, swearing or satire; mobile first | Owner |
