# Feature and verification evidence

> The original capture, audit and film artifacts under `proof/` were produced in the build workspace and are not part of this repository. This file records what was measured there.

Status meanings: **verified** = exercised by a real local runtime or decoded artifact in this checkout; **implemented** = present and unit-tested but not fully exercised on the target device or with human play; **limited** = a deliberate compact implementation differing from the most ambitious reading of the brief.

| Area | Status | Evidence | What was actually observed |
|---|---|---|---|
| Clean local boot | verified | `npm run check`, `proof/smoke-station.png`, `proof/offline-single.png` | Server and direct `file://` single-file launches drew WebGL station, accepted New journey, showed HUD with zero console/page/network errors. |
| Seamless open world | verified | `tools/audit-world.mjs`, `proof/openworld-audit.json`, `proof/openworld-contact-sheet.png`, `proof/openworld-connector.png` | All ten districts build once in one live Three.js scene. 10/10 safe spawns walkable, 74/74 anchors reachable within interaction radius, 14/14 connector centerlines walkable and linked at both ends, 8/8 resident stages walkable, 0 suspicious prop/actor overlaps, 0 browser errors. Walking crosses district boundaries without a scene load; the atlas is optional fast travel. |
| Core production contracts | verified | supplied station kit: 133/133 units; `tests/contracts.mjs` | 18:12 crossing, 60 Hz wrap, inspection, voice, water row, negative coordinate and One-Way resume contracts pass. |
| Full zero-resident route | verified | `tests/story.test.mjs`, `proof/playtest-log.md`, `proof/film/The-Rain-Stops-Here/Film.mp4` | Four active opening minutes, all five cursors to 5, phase 3, qualified Oru reply, latch release, 350-second film edit. |
| Friendly wave ≠ clearance | verified | `tests/story.test.mjs`, supplied inspection cases | Oru reply and red latch coexist; side screen cannot qualify release. |
| Rest / no answer | verified | `tests/story.test.mjs` | No invented reply, train or wave; unique rest ticket and coda variant. |
| Invariant | verified | `tests/core.test.mjs`, `proof/invariant-bird.png`, film stills 08–09 | Identical analytic phase across 100 seeds, 3,600-tick wrap, exact event sequence, one turnover receipt per boundary, 24 fps film excerpt. |
| Persistent first plant | verified | `tests/core.test.mjs`, `garden formula`/immutability tests | Cup-first and gutter-first have stable plant ID/cause; later pours/clone reload do not rewrite day/cause. |
| Farming | verified | `tests/core.test.mjs`, `tests/features.test.mjs` | 16 crop registry, exact four-minute/two-hour gift bean, water bands, diffusion, growth/stress, harvest, recipe, serving and graft tests. |
| Trade and fallback | verified | `tests/features.test.mjs`, `proof/shop.png` | Seed purchases, material purchases, harvesting sale, daily labor, free packet and lost-pepper fixture; story bulb never sold. |
| Building and undo | verified | `tests/features.test.mjs` | Cost once, undo returns exact resources, pavilion service activates/dismantles without duplication, phase gates. |
| Five story arcs + 25 IDs | verified | `tests/story.test.mjs`, `tests/features.test.mjs` | Independent cursors, dependencies, atomic dispositions, no duplicate signature effects, solo route, 72 ticket metadata. |
| Frontier generator | verified | `proof/frontier-verify.json`, `tests/frontier.test.mjs` | 1,000 seeds × 16 cells = 16,000; zero failure/fallback; 1,000 unique route signatures; 2,000 seams; 25 capsule seeds/400 cells; 200 30-day ecology runs; 8/8 injected defect cases; cache bounded at 16. |
| Frontier in play | limited / verified UI | `proof/frontier.png`; `tools/capture.mjs`; browser spot check | Interactive survey ledger walks validated shared-edge cells, records grammars/ring and free recall. Cells are not streamed as continuous 3D terrain. |
| Optional expeditions | verified | open-world audit/tour captures `tour/region-{sound,northIce,southCoast}-1440.png`, state/action tests | Each has three actions, persistent outcome, a district in the same continuous world, visual/accessible feedback and no damage to the apex. |
| Small detours | verified | `tests/features.test.mjs`, `proof/small-stories.png` | Twelve records, deterministic eight per seed, persistent done/choice/nickname receipts, ticket hooks. Uses focused panel actions rather than bespoke cutscenes. |
| 72 brass tickets | implemented / verified metadata | `tests/features.test.mjs`, Ticket journal view | 72 unique IDs, hidden masking, idempotent stamping, profile union and two-seed response evidence path. Not every optional ticket was earned in one playthrough. |
| Save safety | verified | `tests/core.test.mjs`; IndexedDB adapter | Revision CAS, run ID, live lease refusal, resume-token consumption, memorial refusal, bounds/finite/import validation and One-Way copy/import rejection. Browser IndexedDB clean profiles used by smoke/kit. |
| Controls: keyboard/mouse | verified | supplied 64-step walk; seeds 173 + 101–120 long walks | 250 actions per desktop seed across panel nesting, rotation, cancel/Escape, equip, pour; bounded/visible targets, no duplicate/NaN/leaked pointer. |
| Controls: touch layout | verified emulated | supplied 64-step and 20×250 touch walks; 390×844 captures | 48 px targets, no clipping/overflow, rotation in all panels, touch planning; emulated only, not physical hardware. |
| Gamepad | implemented, unverified hardware | `pollGamepad` mapping in `src/main.js` | Standard mapping, edge-triggered actions and dead zone exist; no physical controller test was available. |
| Accessibility | verified subset | Settings panel; font scaling/high-contrast CSS; captions/VTT; manual routes | Reflow tested in 390×844 and rotated landscape; text/controls/contrast/reduced-motion/caption settings are real. Full screen-reader/nonvisual gameplay and physical haptics not claimed. |
| Interface fit and symbol containment | verified | `tools/audit-ui.mjs`, `proof/ui-audit.json`, `proof/ui-audit/` | 43 states × 3 viewports plus scrolled captures = 200 screenshots: 0 overflow, overlap, clipped controls, elided text, zero-size symbols, offscreen actions, console, page or runtime errors across 1440×900, 390×844 and 844×390. Map nodes become responsive cards on compact layouts; long dialogue choices fit as a two-column grid. |
| Audio | verified offline + browser smoke | `tests/audio.test.mjs`, full 350 s `Film.wav` | 8/8 tests; AudioContext unlocks on gesture, pools/captions/SFX/motifs work; exact 48 kHz stereo WAV 16,800,000 frames, decoded cleanly, −1.1954 dBFS peak. |
| Film edit | verified | `tests/features.test.mjs`, `Edit.private.json` | 36 contiguous slots, 8,400 frames, 16,800,000 audio frames; fact propagation, voice window, credit rebuild/invalidation, exact tag. |
| Film shot coverage | verified | `tools/film-coverage.mjs`, `proof/film-coverage/coverage-report.json`, `proof/film-coverage-contact.png`, `visual-review.md` | 36/36 unique acts and PNG hashes, 36 nonblank, 0 duplicate candidates, 0 low-motion non-card frames, 0 runtime/layout errors; all 36 full frames and the 6×6 sheet inspected for composition, occlusion, cropping and text fit. |
| Film export | verified | `proof/film/export-report.json`, `Film.mp4`, 12 stills, Poster, Thumbnail, captions | Real-time Three.js capture then FFmpeg H.264/yuv420p 1280×720 24 fps = 8,400 frames, 350.000 s; AAC stereo 48 kHz 350 s; decode clean; privacy scan empty. |
| Visual direction | verified review | `proof/visual-review.md`, `proof/tour/`, `regions-contact.png` | Five passes on real screens/stage: silhouette, authored props/residents, regional palette, weather/motion, shot coverage. Procedural miniature look, not painted AAA parity. |
| Human pacing / independent viewer | unverified | none claimed | The four-hour human target and independent viewer comprehension were not measured. Automated route and film decoding are not substituted for that evidence. |

## Measured gaps

- The ten authored districts and their between-district routes are one continuous walkable Three.js world; the separate deterministic 50 m frontier still uses a validated survey ledger rather than streamed 3D cells.
- Neighbour scheduling is compact household/guest/resident state with regional animation, not a complete minute-by-minute NPC planner.
- No physical phone, gamepad, 4K display or iOS Safari run was available in this environment.
- Owner-produced Suno recordings are not bundled; the fallback Web Audio/offline score is complete.
- The 12 small detours are playable seeded panels with persistent outcomes, not twelve bespoke character animation scenes.
