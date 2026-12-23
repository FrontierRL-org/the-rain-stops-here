# Implementation ledger

## Capability inventory — 2026-12-21

- Host: macOS, Apple silicon, 14 CPU cores, 24 GB RAM.
- Node 22.23.1; npm 10.9.8; Python 3.13.13; Google Chrome installed.
- FFmpeg 8.1.2 and FFprobe installed; Blender installed.
- Three.js pinned at 0.180.0, esbuild 0.25.12, Playwright/Playwright Core 1.66.0 using local Chrome.
- Implementation root: the game workspace on the build machine.
- Specification root remained untouched.
- User explicitly authorized dependency downloads/install; only the four pinned development/runtime packages above were installed.

## Milestones

1. **Canonical simulation and content — complete**
   - Paths: `site/src/content/world.js`, `site/src/sim/{state,clock,agronomy,story,invariant,commands,achievements,film-model,persistence,coordinates,frontier,rng}.js`.
   - Commands: `npm test`, supplied station contracts.
   - Result: 49 production tests pass; 133 supplied unit contracts pass.
   - Evidence: `tests/*.test.mjs`, `tests/contracts.mjs`.
   - Risk: human four-hour pacing unmeasured; documented.

2. **Station, opening, persistence — complete**
   - Paths: `site/index.html`, `site/src/styles.css`, `site/src/main.js`, `site/src/ui/*`, `site/src/render/*`.
   - Commands: `npm run check`; supplied 64-step desktop/touch walk; 20×250 input walks.
   - Result: real WebGL frame, 18:12 opening, cup/gutter, planting, kettle, save/Continue, IndexedDB CAS/lease/memorial tests.
   - Evidence: `proof/tour/`, `proof/smoke-station.png`, `proof/kit-long-*.log`.
   - Risk: physical mobile hardware untested; documented.

3. **Seven districts, five story threads, economy, building, mining — complete**
   - Paths: `site/src/render/region-kit.js`, `asset-kit.js`, state/command modules.
   - Commands: `node --test tests/story.test.mjs tests/features.test.mjs`.
   - Result: full zero-resident route from first 18:12 through all 25 scenes; shop, 16 crops, 10 recipes, serving, graft, 12 plans, building/undo, three optional frontier expeditions, eight seeded small detours.
   - Evidence: `proof/playtest-log.md`, `proof/regions-contact.png`, `proof/shop.png`, `proof/small-stories.png`.
   - Risk: neighbourhood schedules compact rather than full resident planner; documented.

4. **Invariant, ending, film, export — complete**
   - Paths: `site/src/sim/invariant.js`, `site/src/render/game-render.js`, `site/src/film/film-stage.js`, `site/src/audio/*`, `tools/export-film.mjs`.
   - Commands: `node tools/export-film.mjs`, `node tools/export-film.mjs --reuse-webm`.
   - Result: 100-seed identical 60 Hz phase; qualified Oru, friendly-red-latch and rest endings; 350 s film captured and decoded as H.264/AAC 8,400 frames, 48 kHz stereo; privacy scan empty.
   - Evidence: `proof/invariant-bird.png`, `proof/film/The-Rain-Stops-Here/`, `proof/film/export-report.json`.
   - Risk: procedural miniature cinema style, not painted concept-art parity; documented.

5. **Frontier, optional routes, tickets, accessibility — complete with documented limits**
   - Paths: `site/src/sim/frontier.js`, `tools/verify-world.mjs`, panels/settings.
   - Commands: `npm run verify:frontier`.
   - Result: 1,000 seeds × 16 cells, zero failures/fallbacks, 1,000 distinct signatures, 2,000 seams, 25 capsule seeds, 200 30-day ecology runs, 8/8 defect cases. Frontier in-game survey ledger and sound/north/south optional regions work. 72 unique ticket definitions/predicates, local union/hidden masking.
   - Evidence: `proof/frontier-verify.json`, `proof/frontier.png`, `proof/tour/region-{sound,northIce,southCoast}-1440.png`.
   - Risk: frontier presented as validated survey ledger rather than continuous 3D terrain; gamepad and physical touch untested; documented.

6. **Clean-start verification, captures, release package — complete**
   - Commands: `npm test`, `npm run check`, `npm run build`, direct `file://` test, supplied station kit, `node tools/capture.mjs`, `node tools/export-film.mjs`.
   - Result: 1.17 MiB offline single HTML, zero external requests in direct `file://` Chrome launch; 16-image tour with zero errors; clean film package; 20×250 long walk logs complete.
   - Evidence: `dist/The-Rain-Stops-Here.html`, `proof/single-build.json`, `proof/tour/capture-report.json`, `EVIDENCE.md`, `README.md`.
   - Risk: no literal four-hour human playtest or independent viewer study; no 4K/iOS/gamepad hardware test.

7. **Feedback repair: continuous world, model clearance, responsive symbols, distinct film — complete**
   - Paths: `site/src/render/open-world.js`, `site/src/render/game-render.js`, `site/src/render/region-kit.js`, `site/src/render/asset-kit.js`, `site/src/ui/{icons,shell,panels}.js`, `site/src/styles.css`, `site/src/film/film-stage.js`, `tools/{audit-world,audit-ui,audit-film,film-coverage}.mjs`.
   - Commands: `npm run check`; supplied kit 64; `node tools/audit-world.mjs`; `node tools/audit-ui.mjs`; `node tools/film-coverage.mjs`; `node tools/export-film.mjs`; `node tools/audit-film.mjs`.
   - Result: all ten districts are built once in one live Three.js world with 11 external + 3 internal continuous walkable connectors and optional atlas fast travel. World audit passes 10/10 safe spawns, 74/74 reachable anchors, 14/14 linked connectors, 8/8 grounded resident stages and 0 suspicious prop/actor overlaps. The 200-capture desktop/portrait/landscape UI matrix reports 0 clipping, overflow, overlap or symbol-fit issues. Film coverage records 36/36 unique nonblank acts; the new real-time encode decodes 8,400 frames with 0 blank frames, 0 duplicate candidates and 0 unexpected static runs.
   - Evidence: `proof/openworld-audit.json`, `proof/openworld-contact-sheet.png`, `proof/ui-audit.json`, `proof/ui-audit/`, `proof/film-coverage/coverage-report.json`, `proof/film-audit.json`, `proof/film-audit-contact.png`, newly encoded `proof/film/The-Rain-Stops-Here/Film.mp4`.
   - Risk: physical phone/gamepad/4K hardware and a literal four-hour human pacing run remain untested; deterministic headless/emulated verification cannot replace those.
   - Next action: rebuild the single-file offline package and rerun its direct `file://` test against the repaired source.

## Next action after handoff

Open `dist/The-Rain-Stops-Here.html` and use **New journey**. For a development pass, run `npm run check`; for film work, use `tools/export-film.mjs --reuse-webm` after changing the FilmStage.
