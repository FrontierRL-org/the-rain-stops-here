# The Rain Stops Here

[![Draft checks and staging](https://github.com/StoneCypher/the-rain-stops-here-spec/actions/workflows/draft.yml/badge.svg?branch=main)](https://github.com/StoneCypher/the-rain-stops-here-spec/actions/workflows/draft.yml)

**Working draft** · [Current version](VERSION) · [Revision history](CHANGELOG.md)

Every evening at 6:12, a small creature raises a red flag at an empty railway station. No train has arrived in three hundred years. It doesn't remember why it does this.

[![Purl at the Last Platform, beside a cracked cup and a thirsty plant under a broken glass roof](documentation/previews/11.webp)](references/regions/11-Last-Platform.png)

> Make me care whether anyone waves back.

**Can one detailed prompt get a model all the way to a game worth playing for four hours?** This is the working brief for that experiment. The player tends a station, ventures out into the rain and brings pieces of a failed colony back to life. Five stories come together in a short film made from the player's own decisions.

[Read the illustrated book](documentation/complete-book.pdf) · [Open the prompt](PROMPT.md) · [Find a chapter](AGENTS.md) · [Run the test kit](testing/README.md)

The twenty images here are generated art direction for the proposed Three.js game. Select any study to open the original. The implementation repository's `main` stays empty until the first attempt.

## Give the model one submission

Open [Draft checks and staging](https://github.com/StoneCypher/the-rain-stops-here-spec/actions/workflows/draft.yml), choose the successful `main` run for your commit and download the one-shot ZIP. Extract it in a separate input directory. The [game repo's handoff tags](https://github.com/StoneCypher/the-rain-stops-here-game/tags) preserve promoted copies after the seven-day staging window.

Hand over [AGENTS.md](AGENTS.md), [PROMPT.md](PROMPT.md), the twenty original PNGs in [references](references/), [testing](testing/) and [voice](voice/). Keep the paths intact. Point the agent at a separate, writable game workspace. If the harness needs a starting instruction, use this one.

> Read AGENTS.md and the whole of PROMPT.md, inspect the referenced images, then build and test the game in the designated implementation workspace. Ask before downloading or installing any dependency.

For a harness that accepts only one visual document, use the [book](documentation/complete-book.pdf) and record the difference in inputs. It contains the brief and all twenty plates. The executable tests travel with the folder submission. The [tool guide](documentation/tool-guide.md) is a reading copy of chapter 01A.

<details>
<summary>Pack the current draft for a model that can read files</summary>

From the desired revision, run the command below. It reads the committed files at HEAD and writes the same ZIP as Actions into the parent directory. It leaves the review notes, reading copies and music catalog outside the submission.

```sh
python3 tools/bundle.py
```

Extract the ZIP where the model can read it. Keep the game workspace separate.

</details>

## A job outlives its purpose

Purl wakes under a bench. A cracked cup has filled with rain. Pour it on the plant or free a leaf lodged in the gutter. Either way, six leaves open. The game has to remember which of your actions brought the first light back.

| **The stationkeeper** | **The weight of the flag** |
|---|---|
| [![Three views of Purl with a brass pack and a single red flag](documentation/previews/06.webp)](references/characters/06-Purl.png) | [![Purl runs, lands, leaps, pours, strikes and raises the flag](documentation/previews/19.webp)](references/characters/19-Purl-Motion.png) |
| Keep the shoulder strap in the same place from every angle. | Watch which foot takes the weight before the hands lift the pole. |

## Seven stops on the line

Humans have been gone a very long time. Their successors found uses for what survived. Back home a turnstile has become a loom. Farther down the line, a ladder has rungs made for legs nobody here has.

| **The Drowned Ward** | **The Saffron Canopy** |
|---|---|
| [![Sunlit cyan water under brick arcades and a high orange curtain](documentation/previews/12.webp)](references/regions/12-Drowned-Ward.png) | [![A golden path runs into a violet canopy across a living bridge](documentation/previews/13.webp)](references/regions/13-Saffron-Canopy.png) |
| Follow a bell through flooded rooms. When the water rises, a window becomes a door. | Listen to wind moving through the pods. When the first egg cracks, every adult goes still. |

| **The Lungworks** | **The Salt Cathedral** |
|---|---|
| [![Yellow light marks a fracture in the purple pressure mine](documentation/previews/14.webp)](references/regions/14-Lungworks.png) | [![A curved pool ladder and a swimmer mosaic below enormous pale salt formations](documentation/previews/15.webp)](references/regions/15-Salt-Cathedral.png) |
| Three vanes warn of the next breath. The pressure can warm the nursery or run a lift. | A swimmer survives in fired tile. The people who found the pool think the lane markings describe the stars. |

| **The Red Orchard** | **The Weather Engine** |
|---|---|
| [![One white bloom under coral foliage and jade tools](documentation/previews/16.webp)](references/regions/16-Red-Orchard.png) | [![Two levers far apart on the hydraulic deck above the valley](documentation/previews/17.webp)](references/regions/17-Weather-Engine.png) |
| Someone is still watering the earth beneath empty pollination sleeves. | The two levers are farther apart than Purl can reach. Who came along? |

The district colors pull away from the brick and green of home, then settle back towards it as the vapor clears. Chapter 04 gives the palette, light and landmarks for each stop. Chapter 13 varies the routes between them.

## The company you keep

[![Purl, Ilex, Fen, Sedge, Spindle, Rill and Oru shown together at a common scale](documentation/previews/18.webp)](references/characters/18-Company.png)

*From left to right, Purl, Ilex, Fen, Sedge, Spindle, Rill and Oru. The little bodies under one wind sock are one person.*

Ilex makes the kettle fit Purl's two hands. Much later you may learn why every pan has a third handle. Five storylines advance separately through 25 playable scenes. A player who prefers an empty bench can finish the journey alone.

## A minute and a murmuration

| **The Invariant** | **An ordinary evening** |
|---|---|
| [![A raincoat and cup inside a human waiting room, with one bird beyond the glass](documentation/previews/07.webp)](references/environments/07-Invariant.png) | [![A murmuration twists into a dark ribbon above the line](documentation/previews/08.webp)](references/environments/08-Murmuration.png) |
| The same bird tilts its head at the same instant in every world. | On some evenings a flock comes in over the girders. Sit quietly and a few may stay. |

## Beyond the last station

<a href="references/environments/09-Outer-Sound.png"><img src="documentation/previews/09.webp" alt="Orange fans open below a skiff in the cobalt waters of the Outer Sound" width="920"></a>

Look through the glass floor of the mail skiff. As the last orange fan unfolds, a school of tiny fish appears in the calm behind it. What you do with a mooring rope here changes what someone brings to breakfast back home.

[![Drifting northern ice with breathing leads and a southern colony sheltered on dark rock](documentation/previews/10.webp)](references/environments/10-Polar.png)

**North, the Lantern Pack.** The ice moves under your feet. Find the next place a pair of divers can surface for air.

**South, the Ember Coast.** A panel torn loose by wind has split the rookery. Clear a way through and listen for the moment a returning parent recognizes its chick.

## Under the player's thumb

See the [five control studies](documentation/controls.pdf) and chapter 14A for touch, pointer and gamepad behavior.

| **Water a row** | **Place a pier** |
|---|---|
| [![A run of thirsty seedlings marked for watering with a thumb drag](documentation/previews/01.webp)](references/controls/01-Water.png) | [![A projected pier lines up with the landing on the water](documentation/previews/03.webp)](references/controls/03-Place.png) |
| One dot per affordable pour. Pull away to cancel. | Check the landing before spending the materials. |

<table>
<tr>
<td width="45%"><a href="references/controls/02-Strike.png"><img src="documentation/previews/02.webp" alt="Portrait mining view with a magnified fracture above the player's thumb" width="255"></a></td>
<td><strong>Read the fracture</strong><p>Magnify the seam above the thumb. Both diamonds track the same point.</p><p>Turn the phone mid-swing. The pick should land exactly once.</p></td>
</tr>
</table>

| **Change tools** | **Take the camera** |
|---|---|
| [![A raised enamel wedge previews the hook in the tool wheel](documentation/previews/04.webp)](references/controls/04-Tools.png) | [![Director view leaves room in the composition for a possible reply](documentation/previews/05.webp)](references/controls/05-Director.png) |
| Highlight the hook, then back out. The can should still be in your hand. | Hold the empty third of the frame long enough for someone to answer. |

## The last evening

[![Four framings of the same valley at dusk, including an empty far bank and a seated Purl](documentation/previews/20.webp)](references/cinema/20-Last-Evening.png)

The same composition can hold an answer, an absence or a decision to rest. Chapters 16 and 17 shape the journey into a **short film lasting 5 minutes and 50 seconds** with a cold open, a quick title, an optional player credit and a coda. A viewer should be able to follow it without ever touching the controls.

Only four moments call for a speaking voice. Each has a [performance direction](voice/README.md) and an [exact window](voice/cues.json). If a speaker was absent, leave the room sound. Purl stays silent.

The [Suno production book](soundtrack/suno-prompts.md), [CSV](soundtrack/production.csv) and [catalog](soundtrack/catalog.json) hold 250 music briefs. Voice and music recordings remain to be produced. The game can use its procedural score.

## What would convince us?

Run the opening twice. Use the cup once and the gutter once. Save, reload and watch the two film inserts. The plant should be alive in both. Only one should show a hand tipping the cup.

The [test kit](testing/README.md) runs unit checks followed by seeded Playwright walks, headless before headed. Its miniature station tests the driver. Connect the real game separately. The [failure review](evaluation/risks.md) explains what a lovely screenshot can hide. The [five-pass review](evaluation/review-0.4.2.md) records the earlier story and continuity decisions. Keep evaluation notes outside the model submission.

## Preserve a comparable first attempt

Record the exact commit, tag and input format before a run. Use the [run log](evaluation/run-template.md), [acceptance checks](evaluation/acceptance-tests.md) and [rubric](evaluation/scoring-rubric.md). Save the first generated implementation in its own repository before human fixes. Do not silently replace the original evidence.

## Private staging and handoff

[GitHub Actions](.github/workflows/draft.yml) checks pull requests into `main`, pushes to `main` and manual runs. It validates the book's sources and art links, rehearses delivery locally, tests the extracted submission with Node and exercises 64 seeded events in the station fixture using the runner's headless Chrome. For physical input, rotation and headed inspection use the [Playwright kit](testing/README.md). A successful workflow covers the submission and its fixture. The game requires its own evidence.

Only a successful run on the private `main` branch stages a download. The workflow uses a read-only repository token, two pinned GitHub actions and tools already on the runner. No Pages site is published. No cross-repository credential belongs in Actions.

To promote a synced draft after its checks pass, run `python3 tools/promote.py` with GitHub CLI access to both private repositories. It verifies the source branch, annotated draft tag, successful run and artifact SHA-256. It then puts just the 31 inputs in a parentless commit under `brief-v0.4.N` in the game repository. It leaves every branch alone and refuses to replace an existing tag. Rerun the workflow on the same `main` revision if staging expires before promotion.

Use the tag as **input only**. Extract its contents outside the workspace where the model will build the game. The first implementation commit belongs on its own fresh `main`, with no handoff commit in its history.

## Continue the draft

Use **0.4.0** as the starting draft. Increase the final number once per saved specification revision. Use VERSION as the current counter. Never move a tag, create a release or advance to 1.0 without an explicit decision.

When the prompt changes, run `python3 tools/render.py` to rebuild the three PDFs and the extracted tool manual from the same text. The renderer uses an existing ReportLab and PyMuPDF environment with Liberation and DejaVu fonts under /usr/share/fonts/truetype or RAIN_FONT_DIR. It reuses the original cover in tools/cover.pdf. After changing a plate, use `sh tools/previews.sh` with local ImageMagick 7 to refresh the lightweight README images. The specification checks need only standard Python. Keep the approval rule for any missing dependency.

1. Update main and fetch tags if a remote is connected. Edit the specification and refresh affected reading copies. Stage only intended files.
2. Review with `git diff --cached --stat`. Run `python3 tools/check.py`.
3. Run `python3 tools/revise.py "Describe the change"` once. This saves a commit, advances the annotated draft tag and attempts an atomic push of main and the draft tags to the private StoneCypher spec repository. Requires Git and gh with repository write access. Pass --local-only for work that must stay offline.
4. If sync fails, use `python3 tools/sync.py` to retry the saved revision without incrementing. It checks the destination, privacy, history, tag identities and final remote refs. Reconcile diverging changes manually. Never force-push. The sync runs on a draft revision, with no background watcher and no upload of uncommitted files or the separate game.

Keep original Blender files in Git LFS once configured. Use private object storage for recordings and rendered media, and record stable asset IDs and rights in the catalog. Keep credentials, saves and personal film credits out of Git.
