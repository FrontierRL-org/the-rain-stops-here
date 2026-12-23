# Station test kit

Run from the directory containing [PROMPT.md](../PROMPT.md). The kit has two targets. The default target exercises a tiny self-contained HTML fixture with tool, journal and garden controls. Only `--game` runs the production contracts and visits the implementation. A fixture pass says nothing about game quality.

## Start locally

Use an existing recent Node.js (tested with 24), an already available Playwright package resolvable from this directory and a compatible local Chromium. The first command needs only Node. Ask before any download or installation, including a browser. Avoid package runners which may silently install software.

```sh
node testing/run.cjs --units
node testing/run.cjs --seed 612 --steps 64
node testing/run.cjs --seed 612 --steps 64 --headed
```

Use `LOCAL_BROWSER=/absolute/path/to/chromium` in the environment to select an existing binary when Playwright's own browser is unavailable. Headed mode needs a display. Any failed stage stops the sequence. The last command includes the earlier stages, in order.

1. Run [the state and input tests](unit.test.cjs) and [the brief checks](brief.test.cjs). In game mode add [the production contracts](production.cjs).
2. Drive Chromium headless with a 1366×768 mouse and keyboard layout, then a 390×844 emulated touch layout. Each gets a fresh browser context.
3. If requested, repeat those same two plans in headed Chromium. Review label legibility, occlusion, focus, animation and layout after rotation. A virtual display and touch emulation cannot establish real phone performance.

The [walk](walk.cjs) uses a 32-bit unsigned seed and 1–5000 steps per layout. The first 15 steps guarantee preview, rotation, cancel, nested navigation, a single pour and two equipment changes. Subsequent steps use deterministic random choices among legal actions. Desktop varies keyboard and mouse, touch uses taps. Both swap viewport dimensions. Expect different streams between input types and identical streams between headless and headed versions of the same input type.

## Connect a game

Keep the implementation and the kit in separate directories. Run the game's own unit suite first. Enable the station scenario **only in a disposable test build**. Start that build's normal offline server on loopback. Supply both the source directory and the server port. Never point the runner at a player profile.

```sh
node testing/run.cjs --game ../game --units
node testing/run.cjs --game ../game --port 4173 --seed 612 --steps 64 --headed
```

### Unit interface

Export seven named functions in `tests/rain-api.mjs` under the game root. Import the real modules that own time, inspection, editing, transactions, terrain and saves. Translate the fields if necessary. Keep all decisions in those modules. Read [production.cjs](production.cjs) for exact examples. Its 62 cases include negative inputs and boundary values.

| Function | Contract |
|---|---|
| `signals(from, to)` | Count daily 18:12 crossings in absolute game minutes, excluding the start and including the end. |
| `minuteFrame(tick)` | Return the zero-based sample of the Invariant at 60 Hz, including wrap at 3,600. |
| `inspection(input)` | Resolve the chapter 09 decision. Return `{reply, released}`. The reply is `oru`, `graduate` or `none`. The boolean describes the latch. Assume a valid near keeper for a pass. A side screen may give visibility without a qualified lens. |
| `voice(input)` | Return whether this performance can be heard in the shared cut. Test the actual event, actor, action, presence, approval, mute, decoding and duration. |
| `waterRow(input)` | Commit the row and return `{remaining, wet}` with cell IDs in contact order. If repeated, deliver the same command ID twice. May return a Promise. |
| `cell(position)` | Decompose a world coordinate into `{cell, offset}` with offset in [0, 50) meters, including negative world positions. |
| `canResume(input)` | Check the current run, revision, lease and status before consuming a One-Way continuation. Return a boolean or Promise. Exercise real database races separately. |

### Browser interface

The runner requests `http://127.0.0.1:4173/?qa=station&seed=612` with the chosen port and seed. The fixture fulfills this URL in memory. Game mode needs the real server. Keep the scenario local, with a fresh station, two water charges, two available pours and no ambient refill during the test. The game owns the scene, inputs and mutations.

Expose a synchronous, read-only `window.__rainRead()` in the test build. Return `ready: false` while loading, relaying an input or settling a layout. Return a plain snapshot like this when settled. The runner waits up to ten seconds for readiness after each input.

```json
{
  "kind": "game", "ready": true,
  "panel": "world", "tool": "can", "preview": null,
  "water": 2, "pours": 0,
  "duplicateCommands": 0, "pendingPointers": 0, "invalidNumbers": 0
}
```

Derive the counters from command IDs, active pointers and numeric checks in the real simulation. Count successful pours since scenario start. Mark the actual visible, keyboard-operable controls with `data-qa` identifiers. The runner clicks, presses Enter, uses Escape for back, or taps. Touch targets must have at least 48×48 CSS pixels. For a canvas HUD use the same accessible controls and command handlers that players use. Keep the other tool slots intact.

| Panel | Identifiers and effects |
|---|---|
| `world` | `wheel` opens on the equipped tool. `journal` opens the book. `pour` uses one charge with the can equipped. |
| `wheel` | `pick` and `can` change the preview. `equip` confirms it and returns to the world. `back` cancels. Both clear the preview. |
| `journal` | `map` opens a nested map. `back` returns to the world. |
| `map` | `back` returns to the journal. |

Rotation preserves the current selection and panel. It has no button. The action stream and assertions live outside the game. Do not feed expected states to the application.

## Read a failure

The runner prints a temporary evidence directory. Save `unit.tap`, the per-mode JSON histories with inputs, versions and observations, and screenshots. On a browser assertion failure it stops at the first failing prefix, prints a POSIX replay command and attempts to save a failure screenshot and a Playwright trace. Use a locally available `playwright show-trace /path/to/trace.zip` offline. Keep the game revision and environment with the report. No trace upload is needed.

For longer runs use multiple seeds, for example `--seed 173 --steps 250`. Chapter 19 requires wider UI coverage, at least twenty long input seeds, real journeys, persistence faults and film checks. Chapter 13 separately covers world generation. Neither suite is satisfied by repeating this small station scenario. Test physical touch, gamepad, audio and GPU behavior on suitable hardware when available.
