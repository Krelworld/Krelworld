# Tools and integrations

Verified from the development environment on 1 Dec 2026 unless marked otherwise. No secrets in this file
or anywhere in the repository; keys are injected by the environment's proxy (use a dummy key in requests).

## Connected and working

| Tool | How | State on 1 Dec | Approved use |
|---|---|---|---|
| **Meshy** (3D models, rigging, animation) | REST at `api.meshy.ai/openapi/v1`, proxy-injected key. The MCP server is not needed. | 394 credits, monthly reset 14 Dec. Owner will upgrade the tier when asked. | Benchmark of about 250 credits approved 1 Dec. Bulk generation needs a new yes. |
| **PixelLab** (pixel art) | REST at `api.pixellab.ai`, proxy-injected key. Scripts `tools/pl_*.py`. | $15.13 balance; subscription generations 9,851 of 10,000 after the footballers' eat, sick and fall sheets (2 Dec: 40 used, eight directions a job). After WP8's bedroom, shotgun and reporter (2 Dec): 9,730 left, $15.13 unchanged. After the footballers' punch, kick, headbutt (twice: the first drew a second man) and stab sheets (3 Dec): 9,573 left, $15.13 unchanged. After the drinks rack (one image, 10), its filling animation (`tools/pl_anim.py`, animate-with-text, 3) and the footballers' drink sheets (two characters, eight directions each, 16) (4 Dec): 9,544 left, $15.13 unchanged. After the referee sheets, the VAR room picture, the bare England players' cheer and the footballers' throat, gut, hack, stamp, hammer and pole-swing sheets (two characters, eight directions, 12 animations) (4 Dec): 9,179 left, $15.13 unchanged. After Grozz's own weapon blows (5 Dec: a bald state of the fat fan, "fanbald", then hammer, wrench, brick, chair, bottle, pint glass, pool cue and corner flag in eight directions; bottle, glass, flag and cue drawn twice, the first tries unusable): 9,073 left, $15.13 unchanged. The same eight blows on the dress body (5 Dec, owner: "build animations for when he's in a dress and wig"; the hammer drawn twice, the first an axe): 9,001 left, $15.13 unchanged. Stage 4's story-beat art (6 Dec, `docs/stage4-sheets.md`: dance, hug, kiss, plead and burger for both footballers, plead on the suit, boo for three crowd bodies, gibs and the fizzing ball; dance, hug and two boos drawn twice): 367 used, 8,624 left, $15.13 unchanged. | Existing workflow. |
| **ElevenLabs** (voices, sound effects) | REST at `api.elevenlabs.io`, proxy-injected key. | Pro tier. Owner added credits 1 Dec (was 952,092 of 977,981 characters used; resets 13 Dec). Check `GET /v1/user/subscription` before a big batch. 2 Dec, after the commentary set (969 recordings): 971,857 of 1,159,799 used. After WP8's evening (112 lines, five effects, sixteen read back as text): 991,931. 3 Dec, the crowd's lip and the death screams (`tools/crowd_gobs.py`: 12 shouts and 4 screams, a man's and a woman's take each, every take read back by speech-to-text, 9 bad takes made again): 1,004,424 to 1,006,446. The lip varied (eight new lines, both voices, all read back): 1,006,960. The coach's six new lines (`tools/coach_lines.py`, four takes redone, all read back): 1,007,533 by the account's count. The audit's rulings (103 commentary recordings, six news lines, three re-recorded lines for the £50 start, eight chime candidates from sound effects, read-backs): 1,012,158. 4 Dec, the captains' special-drink lines (`tools/drink_lines.py`: 44 recordings, 4,088 characters, every take read back): 1,014,154 of 1,159,799. The visitors' own toasts (twelve of those re-recorded, 1,154 characters, all read back): 1,015,438 by the account's count. 4 Dec, the NPCs recast in gruff Cockney and northern voices (`tools/npc_voices.py`, 237 recordings, eight library voices added, none deleted): 1,015,438 to 1,023,325 by the account's count. Grozz's sewage pint (three lines): 264 characters. 4 Dec, late: referee-mode, streak and weapon commentary, the streak news and Shezleigh, the bedroom and the celebration (one library voice added for Scronson, Paul - Deep & Warm - Yorkshire): 1,031,635 of 1,159,799 by the account's count. | Stock or library voices only. 5 Dec: the commentary bank rewritten and re-recorded (569 lines, same stock voices, 24,840 characters; about 82k left to 13 Dec). 6 Dec, Stage 3 (WP10c): the whole bank recorded in the recast voices (library voices "Terry - British male radio host" and "Gerald - Exciting Older Character", used by id, not added; none deleted), 2,267 recordings with the score and shoot-out tags, about 109,000 characters of text sent (eleven takes made again after the read-back), every take read back by speech-to-text: 1,065,827 to 1,121,253 of 1,281,011 by the account's count (55,426 charged, about half the characters sent: the default speech model, as used for the samples, appears to bill at half rate), 159,758 left. 6 Dec, late (WP10e, the match direction): 41 new exchanges (man counts, the drugs lines, the replay asides, more horror on the killings), 73 recordings, 4,650 characters, all read back: 1,123,614 of 1,281,011 by the account's count. Then eight lead lines on the killings rewritten and recorded (8 recordings, 508 characters sent): 1,123,750 of 1,281,011, **157,261 left** to 13 Dec. |
| **Playwright** | Installed (1.63), Chromium only. `tools/qa/session.cjs`. Do not reinstall. | Working. | Free. |
| **Sentry** (fault reports from players' phones) | The browser SDK (`@sentry/browser`, lean set-up in `src/view/sentry.ts`) with the DSN in `stadium/sentry.dsn` (a public address, not a secret, committed). Sent from the published game only; a local build or a scripted session sends nothing unless `?sentry` is on the address. CLI: `~/.local/bin/sentry` (0.51.0), installed per session by the owner's handoff (https://sentry.io/agent-handoff.md) and signed in by a link he approves. | **Working since 2 Dec.** Organisation `krelmor-bastion`, project `knockout-day` (platform javascript). A test error and a test jam arrived with readable stacks; the twelve test issues were marked resolved. Errors only: no tracing, replay or user feedback (offer them to the owner if wanted). | Free plan. |

Meshy prices (its documentation, 1 Dec): textured model 30 credits; rigging 5 (humanoids and four-legged
animals; must be textured; under 380,000 triangles); animation 3 per action from its library; text-to-motion
3 or 10; remesh 5; retexture 10. A rigged character with eight motions is about 60.

## Approved, not yet installed

- **Blender** (free): the Python build `bpy` 5.3.0 resolves for this Python (3.13) in a dry run. Approved
  1 Dec. Rendering untested. No EGL library seen, so plan on the CPU renderer. Alternative needing no
  install: render sprite sheets with Three.js in headless Chromium at the game's own camera.

## Considered and not recommended (do not reopen without a new reason)

| Tool | Why not |
|---|---|
| Tripo, Hyper3D (Rodin) | Overlap with Meshy, which is already paid for. Revisit only if Meshy fails the building test in the benchmark. |
| Scenario | Overlaps PixelLab and Meshy's image models. Its API host did not resolve from here. |
| Mixamo | No API; needs an Adobe login by hand. Meshy rigs and animates. |
| Cascadeur, Rokoko, Spine, Aseprite | Desktop applications or hardware; nothing here can drive them. Sprite packing is done in Python. |
| DeepMotion | Possible later for bespoke motions if Meshy's library and text-to-motion fall short. |
| BrowserStack | Real-iPhone automation at about $200 a month. Only if Sentry plus the owner's phone cannot find the freezes. |
| Runtime language-model commentary | Owner rejected; commentary is authored and pre-recorded. |

## Helpers and models

The helper tool accepts a model (Opus, Sonnet, Haiku or Fable) and an effort level per helper, so a Fable
session can run Opus helpers without the owner switching. Only Fable helpers have been run so far. Four
parallel helpers exhausted the weekly allowance on 28 Nov: run at most two at a time, with narrow briefs,
and have each commit as it goes. Remaining usage cannot be read from inside a session.
