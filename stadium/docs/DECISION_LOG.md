# Decision log

Settled questions, newest first. Do not reopen without a new reason. The long narrative record up to 28 Nov
is `DECISIONS.md` (archive; read only if you need the why in depth).

| Date | Decision | Why |
|---|---|---|
| 2 Dec | WP2 closed: the owner played the WP2 build on his iPhone through the checklist and said "All good" | The roadmap's owner stop after WP2 |
| 2 Dec | WP1 closed: the owner played the WP1 build on his iPhone for 30 minutes and it did not freeze | The roadmap's test for WP1 |
| 2 Dec | Two objectives (get into the ground; make England win) on a chip under the score, big for the first ten seconds, and leading the pause menu; no pinned plan, no plan cards, no step lists, no pointer | Option F s4 and s6 |
| 2 Dec | A preparation shows in the menu only once Grozz has started it himself (its first step came true), with who it hits, whether it's ready and when it lands; at most three on the menu, all in the notebook | "A compact picture of what has been prepared"; nothing handed out |
| 2 Dec | The pause menu is one screen: objectives, preparations, Notebook / Go back / Settings, Diagnostics and Close; the rest moved to those three sheets | Option F s4: minimal scrolling; the menu was three screens |
| 2 Dec | Keg puzzle removed in code: no loose kegs, no rolling, no visitors' keg scheme (hose to the visitors, the '66 tankard, the reporter). The drayman, his lorry and stowing away stay; the drayman's hose down the drain stays as its own prank | Owner (Option F s14). The hose is a pub and delivery system, not the keg sequence; the brief says not to remove those indiscriminately |
| 2 Dec | Nobody minds the hydration plant; England's pipe is open from the start; "wrong pipe" means something in England's that will do them harm | The only gate on the plant was the keg roll |
| 2 Dec | Talk is offered only while the person has something left to say | Option F s4: no Talk on someone with nothing to say; staff used to repeat their lines and the crowd shrugged |
| 2 Dec | Shezleigh never rings unbidden; she answers when he rings her | Owner (Option F s23) |
| 2 Dec | Ricky comes to wherever Grozz is (into the ground too) and every ending of his errand is said: sold, bored, nicked, flattened, couldn't reach you | Owner (Option F s23): promises are kept or visibly broken |
| 2 Dec | Through a door: in at 0.3 m, out only 1.1 m clear, one dip each way | The building-entry flicker was a dip on every wobble at the doorstep |
| 2 Dec | Benchmark art loads only with `?bench=`, from `bench/` beside the game, never from the packs; Grozz uses it only in his own clothes | Normal play must not download or change anything; kits are recolours the rendered sheets do not take |
| 2 Dec | Sprites from 3D models are rendered at 22 degrees, not the world's 38, with the hard pixel pass | Both judges: at 38 heads become domes and the figures stop matching the cast |
| 2 Dec | Nobody rings Grozz, and the plans never open themselves, while he is in trouble (chased, held, hiding, down, in custody, or heat at caution or above); a call waits for a quiet moment, up to three minutes | A call pauses the world; the wife's call nine seconds after a witnessed incident landed mid-chase |
| 2 Dec | Nothing in the game waits on sound: a line not ready in 1.5 s is skipped, a decode gives up after 8 s | An iPhone whose audio has been interrupted can leave a decode unanswered for ever (also seen in Chef Marina) |
| 2 Dec | The health watch may undo any pause that has nothing on screen to show for it, end a call that stops moving, and restart the frame loop; it says so in one hint line and records it | Stability is priority zero; a wrongly freed pause costs less than a frozen game |
| 2 Dec | Sentry through its browser SDK with only three integrations, no wrapping of timers, events, fetch or console; the DSN is treated as public and may be committed | The build already answers fetch and XHR from its packs; Sentry documents DSNs as safe to publish |
| 2 Dec | Only the published game reports to Sentry; local builds and scripted sessions never do (`?sentry` for a deliberate test) | The first stress run after the DSN went in filled the owner's new project with its deliberate faults |
| 2 Dec | Sentry gets errors only: no tracing, session replay or user feedback until the owner asks | Lean phone build; the health watch's own trail does the job of breadcrumbs |
| 2 Dec | The source map is built but not deployed | It is 4.6 MB a build in the site's repository; it is uploaded to Sentry at deploy instead, and stacks can also be read from `dist/` |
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
