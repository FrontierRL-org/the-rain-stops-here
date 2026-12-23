# The Rain Stops Here

![The Rain Stops Here title screen](docs/title.jpg)

> Every evening at 6:12 a small creature walks to the edge of an abandoned railway platform and raises a red flag. No train has arrived in three hundred years. It doesn't remember why it does this.
>
> Make me care whether anyone waves back.

**Play it:** [games.frontierrl.com/play/the-rain-stops-here](https://games.frontierrl.com/play/the-rain-stops-here/)

The Rain Stops Here is a complete, original Three.js action-farming fable built by STAR (FrontierRL) from a single written brief. Story and design: John Haugeland.

A small stationkeeper wakes under a bench at the Last Platform, finds one cracked cup of rainwater and a thirsty six-handed plant, and starts bringing a living valley back to an empty railway. The game has ten procedural districts in one continuous walkable world, five interlocking stories, sixteen crops, ten recipes, twelve building plans, a deterministic side-room called the Invariant, five ticket types (including a one-life One-Way Ticket), local-only saves, and a 350-second film assembled from the player's own decisions.

![At the Last Platform, beside the cracked cup](docs/station.jpg)

## What is in this repository

| Path | What it is |
| --- | --- |
| [`game/`](game/README.md) | Complete game source, tests, tools, documentation and the offline build. Start with the game's own [README](game/README.md). |
| [`game/dist/The-Rain-Stops-Here.html`](game/dist/The-Rain-Stops-Here.html) | The whole game in one 1.2 MB offline HTML file. Open it in Chrome, Edge, Firefox or Safari. |
| [`prompt/`](prompt/README.md) | The complete brief that produced the game, preserved as submitted. |

![The ticket desk: Hearth, Wanderer, Wild, Custom and One-Way Ticket](docs/ticket.jpg)

### The prompt that made the game

Everything STAR was given is in [`prompt/`](prompt/README.md):

- [`prompt/PROMPT.md`](prompt/PROMPT.md) is the implementation brief: 1,692 lines, chapters 01 through 19, from the promise in one playable minute to the acceptance tests.
- [`prompt/AGENTS.md`](prompt/AGENTS.md) is the start-here map for the brief.
- [`prompt/references/`](prompt/references) holds the twenty numbered art-direction plates the brief refers to (01 to 20).
- [`prompt/testing/`](prompt/testing/README.md) is the supplied Playwright test kit, and [`prompt/voice/`](prompt/voice/README.md) holds four timed film voice lines.
- [`prompt/documentation/complete-book.pdf`](prompt/documentation/complete-book.pdf) is the illustrated book edition, and [`prompt/documentation/tool-guide.md`](prompt/documentation/tool-guide.md) is the tool manual.
- [`prompt/soundtrack/suno-prompts.md`](prompt/soundtrack/suno-prompts.md) holds 250 music briefs written for the score.
- [`prompt/evaluation/`](prompt/evaluation) holds the observer notes, risks and scoring rubric.

The short instruction that accompanied the brief:

> Read AGENTS.md and the whole of PROMPT.md, inspect the referenced images, then build and test the game in the designated implementation workspace. Ask before downloading or installing any dependency.

STAR built the first playable version on December 21, 2026, and the working repository records five follow-up revisions through December 23 (v2 to v6). The ledger of what was built and verified is in [`game/PROGRESS.md`](game/PROGRESS.md) and [`game/EVIDENCE.md`](game/EVIDENCE.md).

## Play and run it

- **Online:** [games.frontierrl.com/play/the-rain-stops-here](https://games.frontierrl.com/play/the-rain-stops-here/)
- **Offline:** open [`game/dist/The-Rain-Stops-Here.html`](game/dist/The-Rain-Stops-Here.html) directly in a browser. No server, network or install is needed.
- **From source:**

```sh
cd game
npm install
npm run serve
# open http://127.0.0.1:4173/
```

- **Tests and rebuild:**

```sh
cd game
npm test             # 51 production, story, film, audio and frontier tests
npm run build        # rebuilds dist/The-Rain-Stops-Here.html
npm run check        # tests plus a clean headless Chrome boot
```

Controls, the source layout, the dependency inventory and the honest limits are documented in [`game/README.md`](game/README.md). Saves stay in your browser; the game makes no network requests.

## Notes on this publication

- The game source here is the latest revision, v6 (tagged `v6` in the working repository). Its single-file build matches a fresh `npm run build` bit for bit.
- The original build workspace also contained about 550 MB of capture, audit and film artifacts under `proof/` (screenshots, review sheets and a 350-second film export). That media is not included here; the source, tests, single-file build and evidence summary are.
- The prompt pack is preserved as submitted, so its own README still links to the private working repositories it came from, and it describes the brief as a working draft.
- Screenshots in [`docs/`](docs) were captured from an earlier Chrome build; [`docs/v6-contact-sheet.jpg`](docs/v6-contact-sheet.jpg) shows the v6 desktop and phone verification states.

## Credits

- Story and design: John Haugeland
- Built by: STAR, FrontierRL
- Three.js 0.180.0, MIT license; see [`game/THIRD_PARTY_NOTICES.md`](game/THIRD_PARTY_NOTICES.md)
