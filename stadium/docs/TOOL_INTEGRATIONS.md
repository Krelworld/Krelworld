# Tools and integrations

Verified from the development environment on 1 Dec 2026 unless marked otherwise. No secrets in this file
or anywhere in the repository; keys are injected by the environment's proxy (use a dummy key in requests).

## Connected and working

| Tool | How | State on 1 Dec | Approved use |
|---|---|---|---|
| **Meshy** (3D models, rigging, animation) | REST at `api.meshy.ai/openapi/v1` (v2 for text-to-3D), proxy-injected key. Client: `tools/bench/meshy.py` (logs every charge to `tools/bench/ledger.jsonl`). The MCP server is not needed. Docs for agents: `https://docs.meshy.ai/llms-full.txt`. | 2 Dec: about 5,230 credits (the balance rose from 269 to about 5,300 mid-session on 2 Dec, apparently the tier upgrade; monthly reset now 1 Jan). WP4 spent 164. | Benchmark of about 250 credits approved 1 Dec (164 used). Production use needs a new yes from the owner. |
| **PixelLab** (pixel art) | REST at `api.pixellab.ai/v2` (docs for agents: `/v2/llms.txt`, `/mcp/docs`), proxy-injected key. Scripts `tools/pl_*.py`, `tools/bench/pl_skeleton.py` (redraw a sprite in the poses of a 3D motion: `animate-with-skeleton-v3`, 3 generations per direction for 4 to 14 frames). | 2 Dec: a **Tier 3 subscription with 10,000 generations a month** (about 6 used on 2 Dec), plus $15.13 in credits. | Existing workflow. A full character by skeleton redraw (11 motions x 8 directions) is about 264 generations: ask before a batch that size. |
| **ElevenLabs** (voices, sound effects) | REST at `api.elevenlabs.io`, proxy-injected key. | Pro tier. Owner added credits 1 Dec (was 952,092 of 977,981 characters used; resets 13 Dec). Check `GET /v1/user/subscription` before a big batch. | Stock or library voices only. |
| **Playwright** | Installed (1.63), Chromium only. `tools/qa/session.cjs`. Do not reinstall. | Working. | Free. |
| **Sentry** (fault reports from players' phones) | The browser SDK (`@sentry/browser`, lean set-up in `src/view/sentry.ts`) is in the build since 2 Dec. It sends only when a DSN is built in: `SENTRY_DSN=... node build.mjs`, or one line in `stadium/sentry.dsn`. A DSN is a public address for sending reports, not a secret, so it may be committed. `sentry.io` and its ingest hosts are reachable from the development environment. | **No DSN yet, so nothing is sent:** reports stay on the phone (menu, Diagnostics, Copy report). The quickest way to finish: the owner creates a Browser JavaScript project at sentry.io and pastes its DSN. The CLI sign-in (one-time code, five minutes; https://sentry.io/agent-handoff.md) is only needed to create projects or upload source maps from here, and the CLI is not installed in a fresh session's container. | Free plan. |

Meshy prices (its documentation, 1 Dec): textured model 30 credits; rigging 5 (humanoids and four-legged
animals; must be textured; under 380,000 triangles); animation 3 per action from its library; text-to-motion
3 or 10; remesh 5; retexture 10. A rigged character with eight motions is about 60.

## Installed per session (not kept by a fresh container)

- **Blender** (free, approved 1 Dec) as the Python module `bpy` 5.3.0. A fresh container needs, about two
  minutes: `apt-get install -y libegl1` (bpy will not even start without libEGL), then
  `python3 -m venv /opt/blender-venv && /opt/blender-venv/bin/pip install bpy==5.3.0`. Render with
  **Cycles on the CPU** (an 88 px cell at 4x takes about half a second a frame on four cores); Workbench and
  EEVEE run but are slow or fussy without a GPU. Scripts: `tools/bench/render_sprites.py` (sprite sheets),
  `tools/bench/prep_mesh.py` (meshes for the 3D world). Run them with `/opt/blender-venv/bin/python3`.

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
