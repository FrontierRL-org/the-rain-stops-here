# THE RAIN STOPS HERE

A single implementation prompt • Three.js • The stationkeeper edition

## 01 / Your commission

Build the game in this book in the designated implementation workspace in this session. When supplied, read the project AGENTS.md first for the navigation map. Keep specification inputs intact. You are its lead developer, art director, gameplay programmer, writer, sound designer, editor and QA team. Deliver a local, playable, original 3D game, its source, tests, capture tools and a finished example of its cinematic output to the extent your tools actually allow. The prompt is the entire creative brief. Read through the ending before designing the beginning. Work autonomously through implementation and revision. A design document, a pretty flythrough or a set of disconnected demos will not fulfill the commission.

Every evening at 6:12 a small creature walks to the edge of an abandoned railway platform and raises a red flag. No train has arrived in three hundred years. It doesn't remember why it does this.

Make me care whether anyone waves back.

### The promise in one playable minute

I come out from under a broken waiting-room bench into a gutter of bright water. I can move immediately. Two pink insects are using my flag as a sail. I shake them off by running. One tumbles and catches up. Across a gap in the roof an enormous animal passes with a neighborhood of waterlogged plants growing along its spine. Its shadow takes eight seconds to clear the platform. The last leaves to appear from shadow are growing around a cracked teacup full of roof water. I can take the cup. When I pour it on the nearest slumped plant, its leaves open like six little hands and reveal an amber light. A second light blinks much farther down the line.

Implement those dependencies. If I leave the cup, water arrives through the gutter when I clear a leaf. The six-handed plant is rooted beside the cup. Taking the cup leaves it in place. If I carry the cup away, rain can refill it. Clearing the gutter feeds the plant even with the cup gone. Whichever source opens the leaves first owns that memory. Later pours cannot recast it. If I return on the last day I can still find the plant I helped. Use the same persisted plant in the closing film.

### The standard

Give a curious player approximately four hours to reach a satisfying first ending, with a longer life available in the frontier. Measure content by decisions, places, relationships and mechanical discoveries. Never manufacture duration with idle waits. I should be able to describe my garden, a close call, a habit of a neighbor, a plausible theory about the world and one thing I wish I had done differently.

Fuse the domestic rhythm, versatile skills, farming, cooking, creature care, relationships and expeditions of an action farming RPG with the vulnerability, environmental density and independent ecology of exploring ancient ruins. Rune Factory and Rain World are coordinates for that combination. Draw on painted environmental science fiction, intimate miniature animation, ecological fables and monumental industrial landscapes. Use entirely original creatures, silhouettes, levels, story, UI, music and imagery. Exclude racism, sexual violence, sexualized content and hateful caricatures. Relationships center on chosen family. Avoid a generic medieval village, human villagers with decorative ears, loot colors on everything, quest arrows over heads and system lectures disguised as dialogue.

### Operating agreement

Work within the host's instructions and existing project. Inspect the workspace before making changes. Preserve unrelated work. Use Three.js via local ES modules. Prefer plain modern JavaScript with JSDoc types, semantic HTML, CSS, native Web Audio, IndexedDB and platform APIs. Use an existing well-maintained toolchain if available. A loopback-only static server using a standard runtime is sufficient for a fresh project.

Permission is required BEFORE installing or fetching any dependency, including development tools, codecs, fonts, assets, browser binaries, transitive bundles or global tools. A large context window grants no install permission. No remote module imports, package-runner auto-install, download scripts, unverified copy-pastes or runtime CDNs. Use major established libraries only. Inventory exact local versions, lockfile and licenses first. If missing, make one small explicit request listing proposed exact vetted versions, purpose, source, extra dependencies and alternatives. Ask only for what you genuinely need. Three.js alone should be enough for the game. Prefer a pre-existing local FFmpeg for optional high-end encoding. Do not issue an install until permission is explicit. While waiting, implement the independent simulation, content, renderer interface, tests, original procedural assets and local-file integration. If blocked, explain the exact remaining prerequisite honestly. Never quietly substitute a different engine.

No account, analytics, automatic upload, remote inference or secret key. Keep music, identifying information, saves, footage and manifests local. No executing data from imports. Never contact Suno or YouTube. The owner will produce music separately. All rules and playable content must work from this text even if the twenty attached visual targets or the planned music library are unavailable. Adapt the scale of your working batches to your tools' output limits. Write project files incrementally. Do not spend the session printing source code into chat.

### Reading the specification

Use chapter 01A as your tool manual. Use the numbered images next to the decision each informs. Controls 01–05 are in 14A, field studies 06–10 in 04A, seven districts 11–17 in 04, the cast 18 in 05, poses 19 in 03 and alternate endings 20 in 16. The region pictures are staging and palette studies. Preserve the camera measurements and body scale in 03 even where the art enlarges a detail. Run the diagnostic examples only on the appropriate available paths. Read the full brief before choosing a build order.

Chapters 02–06 set canon, image, geography, cast and the one deterministic minute. Chapters 07–09 direct the playable narrative. Chapters 10–12 describe the living systems. Chapters 13–15 cover generation, runtime, controls, rendering, sound and recording. Chapters 16–17 are the film and release specification. Chapters 18–19 are the ticket collection and acceptance checks. Resolve ambiguity in favor of the player's recorded actions, accessible completion, local privacy, the immutable minute and the security agreement above. Examples of unchosen endings are conditional alternatives. Never overwrite a player's actions to reproduce a storyboard.

### Decisions to make once

Treat this as one build with a single source of truth. Prefer explicit mechanics and gates in 06–14 to illustrative staging in 01–05. Use chapter 08 for what each scene means and 09 for when it can fire. Chapter 14 owns input routing, the plates illustrate particular states. Chapter 16 owns edit timing. Chapters 18–19 measure the same real game. Never change a saved fact to fit a picture, a test or a camera.

Use stable IDs from the start. A compact implementation can keep one content registry, a command queue, a serializable state tree and projections for the world, interface and film. Register each scene, verb, item, species, interaction anchor and shot by ID. Validate references on boot in development. Unknown IDs should name their referring record in an error. Never keep a separate flag called “done” inside a menu or rely on translated labels as keys.

One example end to end. Activating the cup submits water(targetId, sourceId, commandId). At the contact frame, recheck range, ownership, charge and target state. Apply one debit and one moisture change together. On the first opening only, record the plant ID, cause, day and transform, light the lamp and unlock the observation. The bed, journal, achievement and film all read that result. A canceled pour spends nothing. A retry with the same ID changes nothing. Reload and see the same leaf open, without another reward.

Start a new journey through a compact ticket desk. Show Continue only with a playable slot. Keep New journey, Memorials, Film room and Settings reachable without a mouse. Choose a profile, a fresh slot, optional seed, ticket type and accessibility preferences. Confirm before replacing anything. Never repurpose an existing One-Way journey as a new save. Resolve the audio gesture here. Begin the opening clock only once active control is available. No mandatory lecture. The splash screen, seed entry, asset loading and cinema never spend the player's afternoon.

### Order of construction

1. Boot a real station. Put Purl on a walkable platform with rain, the cup, a garden bed, planting, clock, movement, camera, sound on gesture, touch input, saving, restore and a visible evening signal. Prove a phone-sized viewport works. Establish one reference-quality frame here before copying the art language.
2. Connect one complete short route. Station to Ward, a rescue, a meal, a weather choice, the Invariant, the signal and a provisional film made from recorded events. Build the actual event, save and shot formats now. Use a disposable development fixture for any later prerequisites. Disable those shortcuts in release and replace the short route with the real gates in 09 before calling the story complete.
3. Grow the simulation. Complete the seven regions, five story threads, economy, construction, ecology, danger settings and seed tests. Replace provisional beats with the authored scenes in this book. Exercise a full ending through ordinary player commands.
4. Implement the film editor, score, director tools, poster, thumbnails, text, captions and video production. Use the same simulation and asset library across gameplay, film and marketing. Validate one export end to end, including playback and sound.
5. Complete the frontier, achievements, alternate arcs, additional encounters, accessibility, hardware scaling and performance work. Repeat the five visual reviews specified below on the running build. Continue past a merely functional first version.
6. Finish with clean-start verification. Deliver concise run instructions, evidence, a feature matrix with limitations and measured results. Be explicit about anything simulated, unavailable or untested. Never imply a four-hour human playtest happened because a sped-up bot reached credits.

Keep one launchable path throughout. Finish the first playable route before broadening content. If a render tier, optional tool or external recording is missing, continue using the specified fallback. A diagnostic, test fixture or content table alone cannot satisfy a playable feature. At each milestone run relevant tests, inspect the result and repair the worst observed defect. Maintain a small local progress ledger with file paths, completed checks and next task so you can resume after internal context changes. This entire sequence belongs to the single commission. Do not ask for creative decisions between phases. Prioritize a functioning, beautiful, complete emotional journey when resources conflict. Keep every requested feature on the ledger until implemented or specifically accounted for.

## 01A / Tools at the workbench

### 01 • Find the handles before you pull

Read this before the first edit. You have one instruction and may take many tool turns. The outcome is a working project on disk. Use the real capabilities registered in your current harness. The names in this chapter describe jobs. Only the actual harness supplies callable tool names, argument keys, permission rules and result formats. A command printed in a conversation does nothing by itself.

First read the tool descriptions the host provided. Look for a workspace listing and file reader, a writer or patcher, a process runner with working directory and timeout, a way to collect further output or stop a process, a browser or screenshot facility, an image viewer and a permission channel. If the host offers tool discovery, use its documented listing facility. A shell plus a file writer can replace most specialized integrations. You do not need a Blender plugin or a Three.js agent.

Make a small capability note. For each job record the actual tool name, required inputs, a harmless first action, what a good result looks like and a fallback. Keep this in the progress ledger. Do not invent a shell by writing XML or guessing a function name. If all you have is a command runner, use standard local language runtimes for file creation, inspection and tests. If all you have is file editing, build the source and launch scripts and mark execution unverified. If completely text-only, return self-contained project files in labeled blocks within the real output budget. State the limitation. Never fabricate a successful run.

Work one observed result at a time. For example, find the root by listing the current directory. Read its instructions and manifest. Decide whether an entry point exists. Create or patch one small file. Read back the changed section. Run its syntax check. Inspect the real exit status and first error. Then integrate it. Do not replace a whole project just because one file failed. Re-read before retrying a patch whose context failed.

If a process tool returns a handle, store that handle. Fetch more output through the advertised continuation operation. An open server normally stays running. A compiler normally exits. A timeout or empty log alone proves neither success nor failure. Stop only the processes you started, by their own handles.

If your host explicitly separates planning from execution, enter its permitted execution mode. Never infer permission to fetch dependencies from this instruction. Operate within the actual sandbox.

### 02 • The deliberately small toolchain

Use Three.js for the live world and every camera. It is a JavaScript rendering library, not a desktop editor. The browser runs the renderer, animation mixer, game loop, input, sound and local storage. Write gameplay as ordinary ES modules. Ground movement, simple physics, soil, stories and time belong to the game code. Keep those modules free of DOM and renderer imports so a terminal can simulate the valley without a GPU.

Use Blender if it is already present for original hero characters, rigged animals, distinctive curved architecture and objects seen close to the lens. Drive it from a terminal with a local Python script. Its bundled Python supplies bpy. Blender can author meshes and animation offline while Three.js draws them interactively. Export GLB. Never ship a dependency on a running Blender process. The final film must respect the player's actual world and game shaders. Render those shots through Three.js.

Use Three.js geometry directly for terrain chunks, the railway backbone, stems, procedural buildings, weather, water, crowd detail and responsive cloth. Build hero models in code too if Blender is unavailable. Canvas 2D is good for painting original brush atlases, stamps, UI icons and titles. Use HTML controls and CSS for menus, touch targets and focus handling. Native Web Audio handles synthesis, playback and offline mixes. IndexedDB stores transactional saves. Use no extra library for a problem a few clear functions solve.

Prefer an installed Node runtime for pure logic tests and small scripts. Use the project's existing development server when appropriate. Otherwise Python's standard library can serve a deliberately isolated static directory. A browser is the actual execution environment. A console log from Node cannot prove rendering.

Use a host browser tool first if it can open the local game and inspect errors and pixels. Otherwise use an installed Playwright plus an existing browser executable, or an already available equivalent. Use a local FFmpeg and ffprobe pair to test video encoding, audio, timing and decode, if present. They are optional desktop tools. Keep mobile playback and the fallback score independent of them.

Leave package downloads, repository searches for assets, external image services, Blender extensions and cloud rendering alone. The twenty visual targets are indexed in 01. They are concept art. No paid or networked service is required during development.

### 03 • Inventory with no downloads

Start at the intended project root. The following are POSIX examples. Pass commands to a real terminal tool with its working directory set explicitly. If the harness takes executable plus arguments, give each argument its own string without shell quotes. Run checks individually so one missing binary doesn't conceal another.

```sh
pwd
ls -la
git status --short
command -v node
command -v python3
command -v blender
command -v chromium
command -v ffmpeg
command -v ffprobe
```

Skip Git outside a repository. Read applicable workspace instructions, package.json, lockfile, README, existing entry files and local asset licenses through the file reader. Avoid unrelated private files, environment dumps and credentials. Record versions only for trusted executables you actually located. A normal missing-command result directs you to the next option. It does not authorize installation.

```sh
node --version
python3 --version
blender --version
ffmpeg -version
ffprobe -version
node -p "require.resolve('three')"
node -p "require.resolve('playwright')"
```

On Windows PowerShell use Get-Location, Get-ChildItem -Force and Get-Command node,python,py,blender,ffmpeg,ffprobe -ErrorAction SilentlyContinue. Use py -3 in place of python3 if that is the installed launcher. A desktop app may have an approved full executable path outside PATH. Invoke known paths as single arguments. Never search an entire personal disk.

A resolved module location is a clue. Inspect its nearest relevant package.json, version, license and project lock before trust. Check existing vendor directories and browser import maps as well. A pnpm workspace, bundled app or local ES module can work even when require.resolve fails. Do not use npx, package-manager exec or an automatic browser installer as discovery probes.

If Three.js alone is missing, identify the reviewed release from an existing lock or an owner-approved local distribution. If you cannot establish a version offline, say so. Request the exact missing approval through the host. Offer a user-provided reviewed local copy. Keep optional packages off that request by default. Never guess a current version or use a floating latest. While waiting, write and test the simulation, content, authored meshes, controls and export plan. Continue with approved local resources if permission is declined.

### 04 • Give the browser something it can load

In an existing trusted app, read start scripts and their pre/post hooks first. Prefer the normal local build, using its existing approved bundler and package imports. Do not run an install to make the build convenient. For a new app without a bundler, create site/index.html, site/main.js, site/sim/, site/render/, site/models/, site/vendor/, tools/, tests/ and proof/. Only site/ is web-visible. Keep saves, logs, Blender originals, tests, raw captures, dependencies unrelated to the page and private information outside it.

For a reviewed modern Three distribution with build/three.module.js and examples/jsm/, copy its browser module files including three.core.js when present, the chosen add-ons and all their local import dependencies into site/vendor/three/ with relative paths intact. Include its license. Check those actual paths first. Use the same release of core and add-ons. This basic import map belongs before every module script in the page. Use this minimal document for the diagnostic. A zero-margin viewport keeps its CSS size aligned with the drawing buffer. Serve JavaScript with a JavaScript MIME type.

```html
<!doctype html>
<html lang="en">
<meta charset="utf-8">
<title>Platform check</title>
<style>
body { margin:0; background:#20213b; color:#fff; }
#world { display:block; width:100vw; height:100vh; touch-action:none; }
#status { position:fixed; top:1rem; left:1rem; pointer-events:none; }
</style>
<meta name="viewport"
      content="width=device-width,initial-scale=1,viewport-fit=cover">
<link rel="icon" href="data:,">
<script type="importmap">
{
  "imports": {
    "three": "./vendor/three/build/three.module.js",
    "three/addons/": "./vendor/three/examples/jsm/"
  }
}
</script>
<canvas id="world" aria-label="The Last Platform"></canvas>
<div id="status" role="status"></div>
<script type="module" src="./main.js"></script>
</html>
```

Start a local server in its own long-running process from the project root. Use a fresh port if occupied. Substitute the chosen origin everywhere, including the test script. Serve only a directory with no links escaping it. Bind to loopback. Use the harness's approved local preview or port bridge when its browser is in a different environment.

```sh
python3 -m http.server 4173 --bind 127.0.0.1 --directory site
```

Visit http://127.0.0.1:4173/ in the connected browser. A file URL can break module and storage rules. Check the network log for missing modules, unexpected remote connections and an HTML fallback where a JavaScript file was expected. Keep the same origin for persistence tests. Clearing application storage is never a fix to apply to the player's profile.

### 05 • First light in Three.js

Make a tiny wiring check before authoring a city. This ES module is a temporary main.js for a fresh static project. If an app already exists, adapt the check to a separate local test page. For a ring-only test leave the expected stage at ring. For the optional cup test change it to cup before running. Keep the canvas marker only after a successful render. It means a render was requested. Look at the image as well.

```js
import * as T from 'three';
const expected = 'ring';
const el = document.querySelector('#world');
const gl = el.getContext('webgl2', {antialias:true});
if (!gl) {
  document.querySelector('#status').textContent = 'WebGL2 unavailable';
  throw Error('Select a compatible renderer or browser');
}
const r = new T.WebGLRenderer({canvas:el, context:gl});
const scene = new T.Scene();
scene.background = new T.Color(0x20213b);
const cam = new T.OrthographicCamera(-1,1,1,-1,.01,80);
cam.position.set(.48,.82,1).multiplyScalar(4);
cam.lookAt(0,0,0);
scene.add(new T.HemisphereLight(0xffedd6,0x49406b,2));
const sun = new T.DirectionalLight(0xffce85,2);
sun.position.set(2,4,1);
scene.add(sun);
const geo = new T.TorusGeometry(.35,.075,12,48);
const brass = new T.MeshStandardMaterial({color:0xe2ac52});
const ring = new T.Mesh(geo,brass);
scene.add(ring);
function draw() {
  const aspect = innerWidth / Math.max(1,innerHeight);
  cam.left = -aspect; cam.right = aspect;
  cam.updateProjectionMatrix();
  r.setPixelRatio(Math.min(devicePixelRatio,1.5));
  r.setSize(innerWidth,innerHeight,false);
  r.render(scene,cam);
  if (el.dataset.stage === expected) el.dataset.drawn = 'yes';
}
el.dataset.stage = 'ring';
addEventListener('resize',draw);
draw();
console.log(T.REVISION,r.info.render.calls);
```

Expect one lit brass ring on plum with a circular hole, slightly elliptical from this angle. A blank page requires checking the first console exception, canvas CSS dimensions, import paths and WebGL support before adding assets. Replace the ring with the actual opening. Use requestAnimationFrame or the renderer loop, never both. Advance one canonical simulation and render one interpolated snapshot per frame.

### 06 • Choose an asset route per object

Prove the path on a small object before rigging Purl. If Blender is present, build the Signal Cup in section 07 and make the browser load it. If Blender is missing, use the same profile in the geometry recipe below. A failed optional exporter must never halt the rest of the game. Save the authoring parameters in source control either way.

Blender route. Author Purl, the awl, Sailback and the successor residents as recognizable silhouettes. Use the headless tool for repeatable builds, the UI only if actually accessible. Use meters. Put the root between the feet. Keep a clean rest pose and named bones for hips, spine, head, hands, toes, feelers and pole socket. Paint weights, test extremes and export deformation bones with required parent transforms. Keep the pennant attached to a named socket. Let the game animate secondary motion once. Use a test action with an unmistakable pose at frame 12. Compare Blender and browser at that exact pose before making a library of clips.

Code route. Use the same character proportions and sockets. Sample rings along a spine curve. For each station construct right and up vectors perpendicular to its tangent, transporting the previous right vector to prevent twisting. Multiply the two axes by the local width and depth, place 12–24 perimeter vertices, join adjacent pairs with matching winding and split hard edges intentionally. Give every body part a named local pivot. Use a skinned mesh or a hierarchy with overlapping shaped joints. Add color patches oriented to surface wear. Reuse this method for feelers, leaf backs, shaped legs, cables and flared branches.

For the cup alone use the numeric radius-height profile in section 07. Convert each pair to a Three Vector2. Close the cross-section toward the axis with (0,lastHeight) at the top of the inner floor and (0,0) at the start of the underside. Use LatheGeometry with 40 segments, check the normals and restore the lip as a distinct material region. One choice of asset route must not change object IDs, animation events, size or pickup rules.

Separate art and collision. Import the visible cup, but give the handle of the gameplay interaction a generous pick sphere. Store the interaction origin and bounds in meters in a local manifest. Recompute for a moving shelf. A mesh export never becomes the source of truth for whether the cup is empty.

### 07 • One real Blender round trip

Write tools/prop.py in an empty project path. Run it as a new background Blender process. It resets only that new session. Never paste this script into a live artist's scene. The script refuses to overwrite an existing export. Use a new output name for another take. This simple vessel tests geometry, scale, materials and export. Add the crack and handle before it becomes the story prop. Keep the rooted plant separate.

```python
import bpy
from pathlib import Path
root = Path(__file__).resolve().parents[1]
out = root / "site/models/SignalCup.glb"
out.parent.mkdir(parents=True, exist_ok=True)
if out.exists():
    raise FileExistsError(out)
bpy.ops.wm.read_factory_settings(use_empty=True)
# Concentric outer and inner walls with a rolled lip.
# Spin a profile around Blender's vertical Z axis.
from math import cos, sin, tau
profile = [(.034,0),(.042,.005),(.061,.104),(.062,.110),
           (.056,.113),(.052,.107),(.035,.015),(.013,.015)]
# Stop the last band at the foot, cap floor and underside.
N = 40
v = [(r*cos(i*tau/N), r*sin(i*tau/N), z)
     for r,z in profile for i in range(N)]
faces = []
for k in range(len(profile)-1):
    for i in range(N):
        a,b = k*N+i, k*N+(i+1)%N
        faces.append((a,b,b+N,a+N))
faces.extend([tuple(range(7*N,8*N)), tuple(reversed(range(N)))])
m = bpy.data.meshes.new("TurnedClay")
m.from_pydata(v, [], faces)
m.update()
cup = bpy.data.objects.new("SignalCup",m)
bpy.context.collection.objects.link(cup)
for name, rgb in [("Oxide",(.42,.08,.035)),("Lip",(.8,.46,.12))]:
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = (*rgb,1)
    m.materials.append(mat)
for p in m.polygons:
    p.material_index = int(2*N <= p.index < 5*N)
bpy.ops.export_scene.gltf(filepath=str(out),export_format="GLB",
    export_yup=True,export_animations=False)
assert out.read_bytes()[:4] == b"glTF"
```

```sh
blender --background --factory-startup --disable-autoexec \
  --python-exit-code 1 --python "$(pwd -P)/tools/prop.py"
```

Use the Blender executable, never an ordinary Python interpreter for bpy. The command is a single POSIX invocation from the project root. With an argument-array runner, resolve the absolute script path in the harness first and pass it after --python. A stale PWD inherited from the parent can make Blender look for a relative script in a different directory. A warning about an unavailable optional compressor does not by itself invalidate an uncompressed GLB. Check exit status, actual output and import before trusting it.

### 08 • Check the handoff in both directions

Use this ordinary Python script as tools/glbcheck.py. Run python3 tools/glbcheck.py in the project root. It checks the header, declared byte count, node and absence of external image or buffer links. Expect Oxide and Lip. It cannot judge winding, style or appearance.

```python
from pathlib import Path
from struct import unpack_from
import json
raw = Path('site/models/SignalCup.glb').read_bytes()
assert unpack_from('<4sII',raw) == (b'glTF',2,len(raw))
n,kind = unpack_from('<I4s',raw,12)
assert kind == b'JSON'
g = json.loads(raw[20:20+n])
assert any(o.get('name')=='SignalCup' for o in g['nodes'])
assert not any('uri' in r for k in ('images','buffers')
               for r in g.get(k,[]))
print([m['name'] for m in g['materials']])
```

Add this to the temporary Three smoke scene after the first draw. The browser needs an actual module import and camera. Use the loader distributed with the selected revision. Use an uncompressed GLB for this test. On resize during loading the ring cannot satisfy the cup-ready marker.

```js
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
const url = new URL('./models/SignalCup.glb',import.meta.url);
const asset = await new GLTFLoader().loadAsync(url.href);
const cup = asset.scene;
const bounds = new T.Box3().setFromObject(cup);
const size = bounds.getSize(new T.Vector3());
if (Math.abs(size.y-.113)>.002) throw Error('Check units or up axis');
scene.remove(ring);
geo.dispose();
brass.dispose();
scene.add(cup);
cam.zoom = 4;
cam.lookAt(0,.055,0);
el.dataset.stage = 'cup';
draw();
console.log(asset.animations.map(a=>a.name),size.toArray());
```

The cup is expected to be static. A rigged actor must report actual named clips. Check a one-meter reference next to it, a correct foot origin and no double axis rotation. Export Blender Z-up to glTF Y-up once. Bake constraints you depend on and avoid assuming arbitrary Blender shader nodes survive export. Bake pigment, roughness or masks where needed and apply the live regional shader by stable material name in Three.js.

Use one AnimationMixer per independent actor, use SkeletonUtils.clone for rig instances and share reusable geometry. Advance mixers on simulation time. Check a walk, a crouch and a pickup on two actors at different phases. If they move together, inspect shared skeleton state before remaking the rig. A missing clip warrants checking export action selection before blaming the renderer.
### 09 • Teach the harness to look

Inspect all twenty attached references with the host's image or vision capability. Use the filenames and numbers indexed in 01. Compare the first station frame to 11 and the established garden to 01. They represent different moments. If the harness sees only text, use the interaction specifications beside the images. If the images were delivered as attachments, never assume an accessible filesystem path until it has been listed. Generate original geometry and interface components. No screenshot cutouts.

For every important change do a short loop. Open the running scene. Wait for an explicit ready signal. Read console errors. Capture a frame. Use an actual image-viewing tool to look at the saved file or inspect the browser screenshot returned in the conversation. Identify the largest visible mismatch, change a single cause, capture again at the same seed, pose and size. Store the improvement and any regression. A PNG path is not vision. If you cannot see the pixels, record the capture and report visual inspection pending.

If installed, Playwright automates the mechanical part. Use section 10 as tools/look.cjs. It expects a fresh demo or test save and a canvas bearing data-drawn="yes" after first draw. In the real game set that marker only when the opening scene can accept input. A deliberate test entry can wait for assets and freeze a fixed time before exposing it. Do not dispatch a center click into a real player's session.

```sh
node tools/look.cjs
```

Use the default browser if installed. If Playwright has no bundled browser and a trusted compatible local Chromium already exists, supply that actual path as LOCAL_BROWSER via the command runner's per-process environment. For example, a POSIX shell with this precise verified location could run the following.

```sh
LOCAL_BROWSER=/usr/bin/chromium node tools/look.cjs
```

If no appropriate automation library is available, use the host browser to perform the same interactions manually, or add an in-app diagnostic route to a development build. A harness browser that cannot see localhost may be on another machine. Use a documented approved bridge when supported. Never publish the game to make a test work. Respect process and socket denial. Request approval through the normal host channel where genuinely necessary. Do not change sandbox settings or disable browser security to silence an error.

Keep screenshots in proof/ outside the site. Name new runs by milestone, seed, view and tier. Test again on the actual browser path used for release. A headless desktop touch tap proves event handling on an emulated viewport. It says nothing reliable about phone temperature, Safari audio activation or GPU frame pacing.

### 10 • A reusable pair of eyes

Use this script only where the runner can resolve a reviewed Playwright installation. Create the proof/ directory first. Keep a separate long-running server available while it runs. The script reports a new capture directory. It should return two actual screenshots and exit successfully. The example exercises two inputs, with no claim about the gameplay effects of those inputs.

```js
const { chromium } = require('playwright');
const fs = require('node:fs');
async function main() {
  const opts = { headless:true };
  if (process.env.LOCAL_BROWSER)
    opts.executablePath = process.env.LOCAL_BROWSER;
  const dir = fs.mkdtempSync('proof/look-');
  const b = await chromium.launch(opts);
  const bad = [];
  let p;
  try {
    console.log(dir);
    for (const [width,height] of [[1366,768],[390,844]]) {
      p = await b.newPage({ viewport:{width,height},
        hasTouch:width===390, deviceScaleFactor:1 });
      p.on('pageerror',e=>bad.push(e.message));
      p.on('console',m=>{
        if (m.type()==='error') bad.push(m.text());
      });
      p.on('response',r=>{
        if (!r.ok() && r.status()>=400) bad.push(r.url());
      });
      p.on('requestfailed',r=>bad.push(r.url()));
      await p.goto('http://127.0.0.1:4173/');
      await p.waitForSelector('canvas[data-drawn="yes"]',
                              {timeout:15000});
      const canvas = p.locator('canvas[data-drawn="yes"]').first();
      if (width===390) await canvas.tap();
      else await canvas.click();
      await p.screenshot({path:dir+'/'+width+'.png'});
      await p.close();
    }
    if (bad.length) throw Error(bad.join('\n'));
  } catch (e) {
    if (p && !p.isClosed()) {
      console.error(p.url(), bad.slice(0,5));
      console.error(await p.locator('#status').first()
        .innerText({timeout:500}).catch(()=>'No status'));
      await p.screenshot({path:dir+'/error.png'}).catch(()=>{});
    }
    throw e;
  } finally { await b.close(); }
}
main().catch(e=>{ console.error(e); process.exitCode=1; });
```

Follow the unit-first order in 19 before running this browser check. Extend the test to measure changes. For the first plate, verify the bed's moisture and reservoir count before and after a short drag. For the second, verify the same selected facet after rotation. For the third, verify no parts spent while dragging. For the wheel, check that cancel restores the prior item. For Director, compare a clean output frame with the visible controls excluded.

On timeout, inspect the error screenshot and status log. Correct the cause, run this small check again and only then schedule long sweeps.

### 11 • Separate the fast checks from the slow ones

Put headless simulation modules and their tests in native .mjs files unless the existing project already has a working equivalent. Use the built-in node:test and node:assert/strict. The following is an executable example of the test style. In the real application import the functions from the simulation. Delete duplicate test arithmetic. The renderer must read that same clock.

```js
import test from 'node:test';
import assert from 'node:assert/strict';
const phase = tick => tick % 3600;
const crossed = (before,after,mark) =>
  before < mark && mark <= after;
test('a minute wraps and a skipped tick still signals once',()=>{
  assert.equal(phase(3599),3599);
  assert.equal(phase(3600),0);
  assert.equal(phase(3601),1);
  const mark = 18*60 + 12;
  assert.equal(crossed(mark-2,mark+1,mark),true);
  assert.equal(crossed(mark,mark+2,mark),false);
});
```

Create the following project commands or their documented equivalents. The latter two require you to author a runner. They are not programs that come with Three.js.

```sh
node --test tests/clock.test.mjs
node tools/verify-world.mjs --start 0 --count 12
node tools/verify-world.mjs --start 0 --count 1000
```

The world runner should accept a seed interval, import the production generator without a renderer, exercise chapter 13, output a progress record every 25 seeds and save the exact replay command on failure. Send large reports to proof/ and read a short summary back through the tool. Save a checkpoint only after each verified interval. Resume only against the same version. Run the small suite while editing and full coverage before claiming the large result.

If a tool truncates output, request the relevant file range. If a timeout interrupts a large run, split by seed and account for each disjoint interval. Never report 1,000 because 12 passed. If a real GPU is absent, continue testing branch logic, construction, food and film timing with CPU tests. Leave the hardware row unverified.

### 12 • Make FFmpeg prove it can finish a film

Run locally available ffmpeg -version and ffprobe -version. Inspect ffmpeg -encoders for libx264 and aac. A container name alone does not identify installed encoders. Try a tiny controlled signal first. These POSIX commands use a backslash for a continued line. With an argument-array runner omit the backslashes. Use a fresh path on a rerun. The -n option protects earlier results.

```sh
ffmpeg -v error -n -f lavfi -i testsrc2=s=640x360:r=24:d=2 \
  -f lavfi -i sine=frequency=440:sample_rate=48000:duration=2 \
  -ac 2 -c:v libx264 -pix_fmt yuv420p -c:a aac \
  -movflags +faststart proof/signal.mp4
ffprobe -v error -count_frames -show_entries \
  stream=codec_name,width,height,nb_read_frames,sample_rate,channels,duration \
  -of json proof/signal.mp4
ffmpeg -v error -xerror -i proof/signal.mp4 -f null -
```

Expect 640 × 360, H.264, 48 decoded video frames, two seconds, stereo AAC and 48,000 Hz. The number of AAC packets is different. This is a diagnostic test pattern. Keep it out of the game's proof reel. Next capture 48 real frames through the Three.js cinematic camera, using consistent color conversion and an offline stereo WAV of matching duration. Give frames contiguous names from 000000.png. Use a private local helper to access the files. A normal browser tab cannot launch a command-line encoder.

```sh
ffmpeg -n -framerate 24 -start_number 0 \
  -i proof/frames/%06d.png -i proof/mix.wav \
  -map 0:v:0 -map 1:a:0 -c:v libx264 -crf 17 \
  -vf scale=out_color_matrix=bt709:out_range=tv \
  -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 \
  -color_trc bt709 -c:a aac -b:a 256k -ar 48000 -ac 2 \
  -movflags +faststart proof/take.mp4
```

Supply RGB frames already prepared for BT.709 primaries and transfer. Metadata alone does not perform a transfer conversion. Repeat the probe and decode on the take, inspect colors, measure timing and play the output with sound. Never mask a clock error by forcing the shorter stream to win. On a missing encoder follow chapter 17's honest fallback options. No unapproved codec downloads.

### 13 • The order to use all of this

1. Inspect. Identify the actual tools. Read the root and the project instructions. Check dependencies without downloading anything. Locate all twenty plates and inspect them in context. Record the choices briefly. If the images are absent, use the measurements, palette cards and control descriptions.

2. Prove the shortest path. Get a visible frame and a passing headless clock test. If a missing library stops the frame, work on the clock, plant and actor rules and raise the specific dependency question. Do not spend the first half of the session polishing a Blender model without confirming how the browser will load it.

3. Build a real minute. Replace the smoke scene with the platform and Purl. Implement input, cup, plant, light, flag, save and reload. Inspect the actual game on a phone viewport and desktop. Run a small asset handoff before extending it to a full cast. Maintain a beautiful programmatic option if the modeling tools are absent.

4. Prove the other end. Shoot two seconds of the first plant in a detached scene using real recorded events. Inspect the export or the honest fallback. If the ending cannot reproduce that plant, fix the asset and event references now. Then implement the remaining milestones of chapter 01, including every story, mechanic, film and verification pass. The diagnostics do not reduce game scope.

5. Follow a consistent repair loop. If importing fails, inspect the response path and MIME type. If there is sound but no scene, inspect the first shader error, clipping planes, canvas size and a one-object unlit pass. If a character disappears, frame its bounds and check scale, orientation, normals and rig. If touch fires twice, log pointer IDs and synthetic mouse events. If replay diverges, compare the earliest differing event and random stream. If an export goes black, check a single render target readback before the muxer.

6. Report the evidence. List each tool actually used, local version, purpose, first successful output and relevant limitations. Distinguish an available executable, a passing diagnostic, an integrated feature and an end-to-end verified journey. Include exact paths for the playable build, tests, screenshots, captures and troubleshooting instructions. Stop temporary processes that are no longer needed. Keep the working project and all user files intact.

The rest of the book defines what to build. Keep this chapter available as a lookup manual while working. No external companion, recording library, extra conversation or remote service is necessary to understand the assignment.

## 02 / The truth under the platform

### Three occupations

The people who built the first city were human. They are long extinct. At that time the land was low and the weather gentle. Do not label the planet Earth. Human presence and planetary origin are separate questions. Glass insulators, tunnel bores, fired clay, vitrified aggregate, metal oxides, a few extraordinary sealed machines and traces of familiar proportions survive. Ordinary fabric, paper, clear human voices and recognizable traffic are shocking precisely because we see them intact only in one place.

A much later alien culture spread into the empty basin. They discovered human cuts through mountains, built a railway for agricultural freight through them, threaded fluidic controls through old conduits and made musical instruments out of warning devices. They put translucent fluted sleeves around square columns. Their doors open along three radii. Their handles welcome a loop or a whole forearm. The height of a human latch should look wrong beside these fittings. Show both on one door. The new civilization made good lives from things it understood only partially. Give its engineering the same dignity as our own.

Their colony climbed the valley wall around a system for moving rain between watersheds. Gardens heated the station. The station carried seed, pollinators, households and messages. The weather machinery used a repeating physical reference, older than the builders. As the lower aquifer rose, the colony voted to evacuate the basin by rail and shut down the pump. Someone kept a smaller bypass open so the breeding pools would survive. That decision bought the wetlands three centuries at the cost of a slow flood. Let players find the wrench still wired to the valve.

Now some basins are drowning while high woodlands desiccate. Survivors and descendants are scattered. The world is recovering in ways that can make the valley uninhabitable for its former occupants. Life persists vigorously across every ecological decision. Protecting one habitat may require giving up a particular piece of land. The player can keep a home under every ending.

### The author's answers

Purl was grown by the successor colony, a living witness at a remote stop. A self-reporting machine cannot certify that its own platform is safe. A creature outside the signal circuit had to inspect the ground, raise a warning flag and watch the opposite bank. Only an independent reply to a real inspection could clear the line. After a timeout the keeper could stow the cloth while a red mechanical latch remained set. Red means someone is here and the line has yet to be checked. A moving light across the valley can be a reflection. A deliberate, slightly late reply can carry information.

On the last evacuation a safety interlock sealed the carriage before Purl could board. The last keeper on the other bank stayed to answer as long as possible. Purl wore out generations of appendages waiting. Periodic torpor near the heating line preserved gestures longer than episodic memory. We see no authoritative farewell letter. A wear groove, a diagram of two distinct hands and a paper-thin cast of the shut door are adequate witnesses.

The successor engineers found the minute already running. They used its turnover as the reference edge for every evening inspection. Purl retained the time long after the link broke. Let players discover matching tooth marks on the vane and station clock. Explain why the ritual follows the minute. Keep the origin of the minute open.

The central irony is practical. You spend the game developing the judgment required to decide whether to reopen the line. You are free to use that judgment to keep it closed. One ending retires an obsolete job so a creature can finally have an evening off.

### What must remain open

Keep three questions alive after a meticulous completion. Was the human minute a memorial, a technical sample or an accident? Is the city within it the sky we stand beneath? Did Purl's first counterpart leave voluntarily? Supply at least two defensible readings of each. Place a factory calibration grid under a tenderly repaired chair. Show a ridge resembling the far mountain through rain on the glass, yet cast two incompatible shadows. Show an outward boot scrape at the gate and a luggage tally short one passenger. Keep those clues stable across seeds. Never resolve these with a codex completion popup, omniscient narration, file-name joke, collectible percentage, secret achievement or post-credits explanation.

### The grammar of discovery

For a major fact, give the player a thing to do, a consequence, then a possible name. Let them turn a siren into a pump organ before learning that it was ever an alarm. Let them match tile fragments into the picture of a swimmer, then look back at the proportions of the excavation. Let them try a two-contact bench test, with a companion or a rig, before exposing the full inspection diagram. Journal entries record observations in the present tense. “Two sets of prints. Only one comes back.” Hypotheses belong to particular speakers who may disagree. Keep the player's ability to draw a conclusion intact.

Once per chapter give Purl a harmless ordinary concern. The soup is too hot. A wet glove won't come off. A seed has fallen into the seam of a pocket. Cutting from colossal infrastructure to these tiny failures is how we bring scale home.

## 03 / Five passes over the image

Perform these as five separate reviews of the running game. Save comparable frames at a fixed seed, time, camera and weather before and after each pass. File a short note with what you changed and why. Art direction is measured at playing distance on a phone as well as in stills at 4K. Finish all five. Use the tests on the station, the Ward entrance and one hostile scene at minimum, then sample all regions.

### Pass I • Make a world in silhouette

Set world Y up, ground XZ, north toward negative Z. One unit is one meter. A 1.25 m garden square covers two 0.625 m samples per axis. A 2 × 4 pier is 2.5 by 5 m before access space. Render and test the same footprint. Purl stands 0.82 m to the crown and 1.06 m to a raised feeler. Put the default camera at focus plus normalized (0.48, 0.82, 1) times 42. Start orthographic at vertical span 11.8 m, shorten to 8.8 inside, 7.6 in the house, open to 15.5 in danger and 23–34 for brief statements of monumental scale. For portrait use the larger of the local vertical span and 7.4 m divided by usable width/height ratio, then offset touch controls into safe ground. Choose a separate tight inspection camera when targeting something smaller than a thumb. Scale the interaction radius in screen space separately. Compose two camera anchors per vista. One should work at 390 × 844 and the other at 1920 × 1080.

Leave 0.8 seconds of travel space before the player, cap look ahead at 1.55 m. Use a damped follow with a 0.22 second half-life, 0.09 at direction changes in combat. Dead zone 5 percent horizontally and 4 vertically. Hold for deliberate threshold reveals while leaving movement live. Ease out immediately under threat. A foreground canopy crossing the camera ray peels apart in a stippled arc over 160 ms. Test several rays to head and feet, including a case under two bridges. Preserve visible cut edges and contact shadows. No sudden removal of whole buildings.

Compose visual mass in three depths. Put a near object through one edge, keep a high-contrast figure on a middle path, build haze behind it in at least three receding planes. The nearest 15 percent may be almost black plum. Reserve the brightest fraction for a route, a reflection or a face. Close one eye and find the path through the frame. If three roofs compete with Purl, simplify the roofs.

Use an asymmetry rule. One dominant shape, one counterweight, then an irregular little group of echoes. A bank of five pipes has a broad rectilinear member, two drooping narrow ones, a gap and an unexpected flowering end. Straight lines belong predominantly to older human work. Tension arcs, bifurcations and flared membranes identify successor changes. Wild growth borrows both. No obligatory beveled cube for every asset.

Review in grayscale at 256 pixels wide. Can a stranger point to Purl, the traversable route, the sheltered destination and any immediate danger? At the mine mouth put a pale stripe across the floor if the drop confuses the reading. At home darken the fern behind the pale head. At the cathedral let the white mass of the building make Purl's body readable. Re-render.

### Pass II • Give every object a maker

Construct a small set of meticulously authored parametric meshes with hand-placed control rings, taper, lean and surface marks. Share geometry, palettes and brush atlases. Avoid random distortion of every vertex. Let rain, use, gravity and the builder's anatomy determine damage.

Make Purl from offset cross-sections. At heights 0.04, 0.15, 0.31, 0.47 and 0.56 place body radii 0.07, 0.21, 0.235, 0.176 and 0.11. Oval the belly forward, flatten the back for a brass receiver with two little folding wings. Give the head a folded-paper crest. Width 0.55 at brow, height 0.36. Two triangular side planes curve inward beneath the chin. The left fold is longer and chipped. Black seed eyes lie on the same curved surface, set 0.20 apart. Catchlights disappear under the brow when worried. Recess the inner fold in pearly violet. Little dark mitten hands have a separate broad thumb. Feet are orange-brown with one rear toe. Each feeler has five articulated segments, a leaf-shaped vane and a single contrasting edge.

The flag is a long red swallowtail cut from patched woven material. Two punctures, a warm stitched seam, a frayed tip, nine by five simulated points or a bone strip with comparable bends. Clamp its leading edge to the pole. Fold it to a recognizable slash on the back while walking. It should read as translucent at low sun. Never recolor the flag to complement a landscape. In the Red Orchard outline it against pale negative space.

Make a repeatable prop language. A human column is 0.54 square with a bevel only where a mold broke. Alien braces meet it at three different heights using glazed terracotta bands and a flexible dark gasket. Tree trunks are curved rings that fork just below old wounds. Meshes carry material labels for planes, bevels, breaks, underpaint, rim growth and rainward sides. Paint rust in a downward fan below each fastener. Put tiny lichen islands where a drip lands. Leave uninteresting planes quiet enough to rest the eye.

Author shape sheets in code or draw them locally. An open seed, a worker's glove, a cracked signal cup, a kitchen tile and a folded rail ticket should each have a distinct authored contour. Reuse motifs in UI illustrations, architecture and cinematic inserts. Add at least twelve hero props per regional kit, three patterns of wear per common piece and four recognizable silhouettes per plant family. Compose houses as recognizable individuals. Three placements of the same door with different seeds do not make three houses.

Review in flat lighting. Hide textures. Purl, each main resident, the apex, each landmark, all work tools and a ripe crop beside a sick one must be identifiable from shape. Check the rear three-quarter view of Purl carrying something and leave room around the eyes when facing the camera.

### Pass III • Organize color like a piece of music

Start with a shared mineral ground. Ink #20213B, shell #F2DFBB, oxide #AD563E, wet leaf #36776B, fog #A7BABB, brass #E2AC52, flag #E64632. Let local pigments depart from and return toward this norm. Fauvist influence belongs strongest in the relation between neighboring planes. Give a sunlit violet beam a moss-green penumbra. Let a bright orange fish send a broken note into deep blue water. Skin, shell and food must keep a memory of their own color.

The regional cards in the following chapter list lit base, shade, living surface, air, glow and accent, in that order. Interpret them as sRGB art references. Convert color maps to linear space exactly once. Sample a pigment ramp using wrapped diffuse light, a warm or cool bounced term and painted occlusion. Start a transition through middle paint at light values 0.28 and 0.69 with soft knees, vary by a low-amplitude brush mask. This should feel like a painter selecting the next color. Avoid a smooth plastic Lambert sphere or hard cartoon bands. Preserve underpaint in narrow broken streaks.

Budget about 60 percent weight to regional ground, 30 to its contrasting family and 10 to accents. Reserve a few extraordinarily lucid notes. Fit colors in perceptual space when building ramps offline or on initialization, then use compact lookup textures. Keep a pale and dark legibility rim available to the player. Tint Purl lightly with local bounce while keeping the flag and eyes reliable. Put diegetic interaction cues into shape and motion as well as color.

Carry authored region weights through passage volumes 8–18 m deep. On the approach, introduce the next palette on a single plant or puddle. Blend air, then shade, then highlights as the doorway is crossed. Retain a neighbor's influence on the back wall. Dusk stretches shadows toward blue plum and highlights copper in all seven places. Heavy rain cools distance, darkens porous surfaces and makes living color stand out. The storm's high-water mark continues to catch light after it clears. Set graded color before UI compositing. Test that fog, tone mapping and display conversion are each applied once.

Home evolves over three restorations. A cold roof initially encloses a single orange rectangle occupying perhaps 3 percent of the frame. After the first guests, light leaks between planks, the windows disagree in hue, supper casts a red reflection on the rail and the platform clock has a cream halo. At full settlement several warm pools overlap. Leave one window cool for someone who likes the dark. The plants still fold inside out at dusk and the neighbor still sleeps on the ceiling. Never let comfort erase the alien planet.

Review a contact sheet in route order at noon and again at night. Identify each frame by color alone. Then cover the color and identify it by line of growth, architectural rhythm and negative space. Reduce chroma where every object demands equal attention. In dangerous forest increase opposition along the walk from soft gold-green into ultraviolet undergrowth, while preserving the same leaf silhouette throughout.

### Pass IV • Choreograph matter

![Purl running, compressing, leaping, pouring, striking and lifting the flag](references/characters/19-Purl-Motion.png)

Use the poses as extremes. Put weight into the planted foot and transfer it through the hips before the free foot lands. Show the hands take the load of the pick. At the salute transfer the one pole from pack to hands. Interpolate through balanced poses with articulated limbs. Keep a single pack and pole even if one is hidden by another shape.

Paint brush marks onto local or stable world surfaces, with a small screen-space paper grain applied at final resolution. At Purl's scale use 2–7 cm marks, at building scale use 0.2–0.7 m dragged strokes. Create a brush atlas from tapered serrated paths, overlapping dry bristles and occasional pigment gaps. Align along grain, runoff and leaf veins. Keep broad clean blocks between clusters. Avoid texture swimming. Lower sampling costs on mobile with atlases and vertex colors.

Give every scene three motion rates. Large slow movement takes 20–90 seconds, such as a suspended house lifting on its mooring. A middle layer breathes every 3–8 seconds. Small events like a bead leaving a whisker happen quickly with long irregular pauses. Store wind as a traveling field across plants, laundry, fog, pennants and airborne seeds. Tall stems lead, leaf tips lag. Nearby objects share gusts. Reduce movement in sheltered alcoves. A giant passing creates a pressure wave before its bulk arrives.

Build water from absorption, painted depth bands, current lines around obstacles, a rim at the meniscus, intermittent reflected streaks and rings on contact. Refract only opaque color behind the surface. At high tiers use a clipped, mirrored scene on the principal plane, update on motion and cull invisible contributors. Where expensive, draw a distorted precomposed reflection strip matching the skyline. Preserve the orange curtain in both versions. On flooded stairs a line of trapped bubbles marks the rising lip. Keep splashes local to exposed surfaces through roof masks. Catch drops on broad leaves, let water build, then dump four heavy beads instead of a perpetual fountain.

Purl moves at 2.4 m/s walking, 4.55 running. A step lands with flattening toes, 55 ms of weight transfer and a delayed pole and ear response. Use foot rays, hip compensation, a mild tilt into turns and different leading feet for ascent. On a hop compress for 100 ms, reach apex in 230, look for landing before touching down. At harvest pull until a root resists, pause, then pop backward. At low stamina rest hands on knees, keep control immediate. A soaked crest sheds two beads after the head turns. Animate eating with both hands and a faint lift of the heels. Give each action a concrete contact frame tied to exactly one game event.

Review three uninterrupted 30-second captures. One stationary, one sprinting across a threshold and one in rain at night. Fix synchronized foliage, sliding feet, overdraw, precipitation under roofs, halos round silhouettes, repeating idle clocks and anything moving without plausible cause.

### Pass V • Direct a shot that earns its length

Use camera volumes with entrance and exit poses, an occluder policy, reveal trigger, optional horizon plate and a fallback if the player doubles back. Orthographic play can transition through matched apparent scale to a perspective cinematic camera on a motivated cut. Do not induce zoom nausea. In reduced motion use framing cuts or simple dissolves. Let a vista linger when the player is still. Let them leave it in a fraction of a second.

Reserve empty space beside something lonely. Place Purl at x 0.28 facing into the frame on the first evening. The broken rail curls around the empty opposite third. During a later supper fill the same patch with someone holding a bowl. Match the old phone dial, a ring of ripples and an eye by size in separate districts. Start a sound from the next place just before it becomes visible. Use one foreground occlusion as a cut rather than dissolving every transition.

Make six visual proofs with no captions baked into the world. The seedling cup in the shadow of a giant. The orange curtain above blue water. A violet forest lit from below by eggs. A mine roof breathing out sulfur light. A second chair on a rainy platform. A red flag occupying two percent of a colossal empty frame. A first-time observer should be able to tell a different small story about each.

Inspect these images at 100 percent and in thumbnail view. Remove unnecessary lights and particles before adding more. Watch the same shots at Low. Detail may vanish. Preserve their colors, spatial relationships, sightlines, foreground occlusion, event and emotional center. Log real captures with seed and settings wherever capture tools exist.

## 04 / A painter's railway atlas

Place authored districts in a continuous logical graph. Each has a stable address even when the wilderness around it changes. The station has three spokes to Ward, Canopy and Lungworks. The unpowered upper arcade to Ward stays usable on foot after the kettle repair. The mine approach needs no motorized lift. Ward and Canopy share the ferry. A pipe walk from Canopy joins the service approach to Lungworks. Ward and Lungworks approach Salt from different levels. Canopy leads into Orchard by a high path. Salt links to Orchard and Engine. Orchard has the second Engine entrance. Unlock repaired service routes back to the station every two districts. An excursion between staffed shelters takes 1–3 minutes with at least one interesting detour. Place dry niches along the way to keep the nearest refuge within 45 seconds on foot. Return travel on a repaired line takes about 12 seconds with an optional skip. Guarantee one low-risk route to every essential story witness.

### 01 • The Last Platform • something to come back to

![The cold platform before the first repair, with a cup beside the rooted plant](references/regions/11-Last-Platform.png)

#D99164 / #464262 / #568064 / #B1BEB0 / #FFD286 / #9C392E. Opposition of brick red and garden green balanced around a cream roof. Warmth 0.80, chroma excursion 0.24, where one is the full authored departure from shared mineral ground. Distant silhouettes at 0.013 inverse meters of exponential fog. Let these parameters be art controls independent of difficulty.

Place origin at the flag socket. Tracks lie along X at Z −3. The raised safe platform spans X −19 to 24, Z −1 to 6. Bench at (−5,2), kettle room at (−11,6), greenhouse at (9,9), initial beds from (3,5) eastward, warm reactor stairs at (−15,−6) reached by an arched overbridge, rain tank at (15,4), first guest loft above the ticket window at (−3,7). Put a low nook under the bench to stage the opening. Reserve the sightline along negative Z to an answering balcony across the empty cutting. Keep the flag, bench and accessible 2 m route clear when building.

The roof resembles a torn wing stitched with botanical glass. A beam nearly twice the length of the house rests on two clusters of glazed fingers. Turnstiles have become loom frames. A ceramic drain is a drinking fountain. Wind pulls a copper chain against a wooden bowl. Put a reading lamp in the old ticket hatch, an empty hook under it and a wet marking at knee height. A long shadow crosses the platform before the animal's sail enters the frame. The final poster can reuse that shadow.

From the greenhouse, choose between cleaning the east gutter, warming the domestic loop and diverting water into beds. Give each a physical lever and a visible result. At night one lamp waits where no path leads yet. Completing the bridge makes it the front step of a new dwelling. On rainy nights make distant roofs read through tiny drops jumping in reflected kitchen light.

### 02 • The Drowned Ward • an unanswered call

![A wet crossing and an upper route toward the orange curtain](references/regions/12-Drowned-Ward.png)

#61C9C4 / #243854 / #198880 / #91C9C8 / #FCB16C / #EE5128. Cyan against vermilion. Excursion 0.52. Fog 0.021. Bright water throws moving patches onto soffits. Lower floors are still furnished with successor hammocks stretched between familiar-looking human window frames.

Walk through a dark maintenance bore where the sky is a thin turquoise comb. Widen the view over 2.6 seconds. Give the pale keelback eight seconds to pass between submerged apartment blocks. Only a strip of orange curtain moves above the water. A bell rings inside. The call is directional, with a small concentric graphic on the journal tab for players who cannot hear. Let them reach the room by stepping across a grounded floating roof, paddling a tray along a rope or following the upper arcade. The actual source is a hydraulic call box receiving pressure from a displaced neighbor. Its little glass tongue has a chip. Touch the bell and repeat the sound at an identical box later.

Use rising water to open a high window as a low path closes. Telegraph with wetted chalk graduations and lifting tether floats. From above rescue a stranded passenger, or help Fen with their luggage if everyone is already safe. Place a submerged pool tiled with divers, an air bell, an inside-out umbrella orchard, a drain shrine and the nest of a pale hunting animal. A refrigerator-sized float lifts an entire room's worth of crockery. At slack tide two cups meet without breaking.

### 03 • The Saffron Canopy • the wrong way up

![A living bridge between the yellow path and the violet canopy](references/regions/13-Saffron-Canopy.png)

#E3CF46 / #532C75 / #A8B632 / #C2AA97 / #FFED91 / #853CA6. Golden chartreuse against mulberry. Excursion ramps 0.38 to 0.86 with distance from shelter. Fog 0.027 under canopy. Leaf backs flash violet. Amber seed sacs cast the strongest shadows upward. Fungal shelves mark old railway sleepers that rose as roots lifted the line.

Enter on a broken elevated viaduct. A creature as long as the gap appears to be a bridge. Before any step, a ripple of small feet discloses its nature. Befriend it, wait for the bark lift or thread roots below. Deep forest recycles the same heart-shaped leaf at three scales until its veins resemble rails. Construct a ceiling out of interlocked purple spoons. In one clearing all leaves suddenly reverse, exposing the predators hunting by vibration above.

Use negative space to distinguish safe hollows. Seedpods make wind organs, beetles rest in the lip, a threaded red ladder rises from below, fiber gatherers leave tiny repair knots. At the hatchery put slow-moving moonlit eggs under a floor of milky leaves. When the first shell breaks all the adults stand very still. An expedition here can become a quiet escort home.

### 04 • The Lungworks • the children yearn for the mines

![The pressure mine, its warning vanes, exposed fracture and shelter](references/regions/14-Lungworks.png)

#6A559D / #241E47 / #82994A / #817294 / #FFDD51 / #F2AE31. Violet against sulfur yellow. Excursion 0.75. Fog pulses 0.018–0.032 with the breathing cycle. Keep playable edges sharp. Use charcoal ink seams and patches of pale green reagent. Vertical pipes are immense. A pressure sleeve flexes before a gust. Give vents an inhalation silhouette, a whistle, vibrating gravel and a countdown of three little vanes. An accessible visual version predicts the exact safe interval.

On entry an old cage carries the player down through layers of human retaining wall, later resin and living capillary tissue. At the bottom, tools drift sideways on threads. The first ore is embedded in the back of a cast of a wheel. Each correctly placed strike releases a thin arc of gold light, reveals a colored fracture and changes the local chord. At break a sheet falls as a single form, fractures into three heavy shards and shakes loose dust a moment later. Pickups fold into the satchel in rhythm. No obligatory rapid tapping.

Construct a warm slag bath, three breath gates, hanging kitchens, a pulley-driven stamp, a lens grinder and a hollow chimney in which the sky is the size of a coin. The pressure network can heat the nursery or power a lift. A second circuit made with glass and reeds eventually serves both. Mountain-sized lungs belong to an ancient infrastructure that acquired living tissue. Leave their exact boundary undecidable.

### 05 • The Salt Cathedral • measurements for an absent body

![A mismatched ladder and a familiar mosaic in the dry basin](references/regions/15-Salt-Cathedral.png)

#F7DBCE / #304766 / #669F99 / #E0C8C6 / #FFF1BE / #15567A. Peach against deep teal. Excursion 0.45, value contrast extreme. Fog 0.009 in clear air. Make one enormous diagonal of morning shade fall through fluted salt. Suspend pink inverted fans in a field of white. Distant formations shed sheets the size of sails with almost no sound.

The nave is a dry municipal pool underneath a successor listening station. Let Purl climb the familiar curved ladder. The last rung is much too high. A friend steadies the pole or a portable stool hanging by the ladder makes the climb possible alone. Fit fired tiles into a partial mosaic at the deep end. The image of a swimmer is obvious to us before the characters invent an explanation. A scoring line is misread as an astronomical record. Preserve an alternative interpretation in the journal.

Sound solves a puzzle here, with light pulses and visible filaments providing a fully equivalent solution. Stand in the shallow, middle and deep basin. Mark which arch returns the second echo latest. Move a shell under it to catch falling brine. Use that liquid to develop a glass negative showing a station gate, an enormous slit of daylight and one indistinct passenger. The puzzle progresses under any weather. Wind shifts how long reflections linger.

### 06 • The Red Orchard • a fruit with no future

![A borrowed spoon and a last white bloom in the archive](references/regions/16-Red-Orchard.png)

#DE5743 / #64263D / #54B184 / #CA887A / #FFDB82 / #8EF3C6. Coral against jade. Excursion 0.88. Fog 0.024. Fruit glow coolly inside hot foliage. White root hairs drift through air because old trees now grow upside down from train trestles. A pole bearer tends a row of perfectly empty mesh sleeves. Beneath each sleeve the soil has been watered.

Walk downhill into the sky reflected by a shallow red pond. The camera sees the roots first, then follows a single fallen fruit up through the reflection to an implausible distant canopy. At the archive, ceramic trays are indexed by the shape of a visitor's mouth. The smallest has the impression of a long curled tongue. Place empty hooks exactly where the visitor should hang. Tell the story of the missing pollinator primarily through negative space. Keep the field of view still for the final flower.

Prop families include jade shears, woven graft masks, painted fruit weights, a pollen ledger impressed in wax, frost tubes and an inspection wheel the size of a room. The oldest tree grows through two closed train doors. A slit carved to admit its trunk has been widened by several generations. Record which cut the player makes.

### 07 • The Weather Engine • a storm seen from inside

![The hydraulic deck high above the colony](references/regions/17-Weather-Engine.png)

#394281 / #11152F / #417E86 / #635F98 / #FFE5A2 / #FF9A27. Indigo against amber. Excursion 0.94 before the choice. Fog 0.006 above the cloud deck, 0.041 in the lower coils. Rain climbs, separates into threads and turns at right angles. Show the whole water budget in space. A ribbon arriving from the Ward splits into a band for the forest, a band for the nursery and a pale return line. Change valves and see the tributaries redistribute.

At the high door frame the little station far below as a real miniature of its current state. Lights correspond to houses actually occupied. A single instrument projects a red shadow at an impossible angle. Its shadow leads to the independent witness socket. The last two water levers are too far apart for Purl's arms. Solve through trust, a timed rig or a freely chosen standstill. None requires a perfect save.

The final ascent crosses a ring the size of a district. Each footfall removes one layer of mechanical sound until there is only the little brass rattle on Purl's back. After the decision, briefly restore the shared planetary colors here. Let the viewer realize how much of the scene was seen through energized vapor.

## 04A / Field studies at the edge of the map

### 06 / The little witness

![Purl from three angles](references/characters/06-Purl.png)

Build from the turnaround. Read this chapter's five painted studies alongside the five control plates in chapter 14A. Each answers a different production question. The text fixes measurements and behavior. The pictures give you the weight of the shapes, the way one color lies against another and the attention paid to things someone has repaired.

Keep one continuous model. The small missing tooth on the crest belongs to Purl's left fold. The flag clips above Purl's own right shoulder. In a front view that places the pole on our left. Keep that orientation through the inspection and the last evening. A mirror can reverse it. A camera cut cannot. Preserve the fork in the red cloth under all levels of detail.

Give the cloth one stitched flower with an incomplete petal. On the first evening a loose thread comes away from that petal. If the player mends it, the new thread takes its color from the cloth actually offered. In the film a viewer should be able to spot the repair twice without a close-up calling attention to it. If the player never repairs it, preserve the gap.

Check the three views at the same scale. Test framing with one hand around the cup, both hands on the pole, the brass receiver open and a soaked flag put away. When the flag passes to a companion, empty the socket. Never draw two flags by accident.

### 07 / The other side of the glass

![Raincoat, cup and solitary bird in the Invariant](references/environments/07-Invariant.png)

Use this close shot to set the material contrast inside the human minute. Keep the exact eleven-chair plan, cup and two-sided window from chapter 06. The picture is a framing study. Build the room to the measured plan and use a longer lens if needed to retain the raincoat in foreground. Align Purl's eye with the underside of the sill. Keep the cup indoors. Keep the toes of the bird outside. Let a line of weather between them disclose the glass.

Between 26.400 and 31 seconds Purl can be utterly still while a small animal beside the cup balances on one foot. At 37.800 it tilts its head toward the laugh. Preserve both the phase and the direction. In a journal drawing Purl tries to reproduce the bird and gets the size wrong. Keep the sketch outside the chamber.

There is a temptation to have a flock pass the window. Resist it. The one bird in this room has no migrating cohort, no external weather, no procedural sound and no awareness of the player. The external flock described next never enters the minute. Silence the outside bus of environmental audio and clear its delay tails before crossing the doorway. On exit restore the precise paused phase outside.

Verification. Enter during the closest pass of a flock, then again on a windless morning in another world. At the same phases the room's environmental transforms, sounds and visible city are identical. No borrowed feathers in the reflections.

### 08 / Some evenings, starlings

![A ribbon of starlings above the railway](references/environments/08-Murmuration.png)

Often the first thing you notice is the noise. A little gossip in the roof tiles. When you look up, the sky has acquired a fold.

Start with distant, low little mouths, interrupted by a few dry metallic clicks. One flock lifts from the railway arches. Its shape thickens as it banks and suddenly goes almost transparent edge-on. The sound changes from small voices into a soft collective rush of wings and back into voices. A late group cuts across the fading light to find the others. The player can carry on peeling potatoes.

Let residents call them starlings. Leave open how the birds or the name came here. At close range give the feathers green oil iridescence and a pearl spot beneath the jaw. Avoid a magical shape, a predicted disaster, a quest, a collectible or a mandatory camera takeover.

Offer a 22 percent seeded chance once per eligible dusk at an open station, marsh or high viaduct, rising to 36 percent before an approaching front. Roll once for the basin on first eligibility, not per frame, camera or doorway. From day two, start between 16:55 and 17:55 local time. Pick from the remaining window when first eligible. Skipped dusks produce no sighting. Consume the cooldown only on actual takeoff. Leave two whole evenings quiet between events. Give it 25–45 active seconds, let it leave early for the flag ritual and defer to any story beat. No automatic spectacle during the final wave.

If the player sits quietly a few birds can settle in the unlit girders. Get up too soon and three are already flying. Once, after a first successful return, a guest can move their chair so the two of you look in the same direction.

### 09 / The Outer Sound

![The three-fan filter feeder through a skiff window](references/environments/09-Outer-Sound.png)

Beyond the Ward a drying line of kelp crosses a seemingly endless cobalt sea. Make the first launch available from a repaired landing or a borrowed mail skiff. Two nearby protected moorings teach drift and return. Keep ordinary steering in three-quarter view. At a still mooring the inspection action lowers the camera to the glass floor, allowing the player to follow a school under the hull. Use a half-submerged camera only for the pictured reveal. Keep horizon tilt optional.

Set open water to #194DA7, the underside of swells to #102950, sun to #FFDA91 and kelp bladders to #F77435. Size the glassy silver leaf fish to the palm. Shoals turn as one surface. Upwelling feeds plankton, which concentrates near the waking edge of the reef. Leaf fish and a three-fan animal feed there at different depths. A tassel ray hunts along the margins. At dusk the shoal ascends and a pulse of cold blue runs through the wake.

The great fan. Each of its three pleated orange curtains opens in order. Give the body the length of a platform. The first time the last fold parts, reveal the small fish using the quiet water behind it. The player can drift alongside in silence, tap the hull to take a sounding, or wait for a tide that carries a jammed mooring away from the animal's feeding path.

A rope moved at sea changes a breakfast at home. Free the kelp bed and the next ferry brings ribbon broth. Leave it sheltering juveniles and a returning neighbor brings a glass casting of a tiny fin. Neither choice kills the giant. Store a record of the first sighting and the actual choice.

### 10 / Two kinds of cold

![Northern moving sea ice and southern land colonies](references/environments/10-Polar.png)

North, the Lantern Pack. A sea with a thin roof. Violet leads #403978 split plates of #B9BDFA under apricot sun #FFA465. A skin of olive algae under the ice supports glass lice. Small flake fish graze on the lice. Paired fan-eared divers follow the fish and must return to openings to breathe. A larger ribbon hunter waits near noisy pressure ridges. Air bubbles, a pad of flattened frost and a low double knock tell Purl where an opening will form.

Read the moving ice from a fixed survey mast. Use a line to swing an old marker clear of a breathing lead. If the lead closes, guide the pair along a dark lane by striking two hollow posts in sequence. Open a wide bypass by hand when timing assist is on. Leave the hole alone and the divers may reopen it themselves farther west. On the return voyage show their breath from a distance. The ice drifts, the mast stays.

South, the Ember Coast. A landmass shedding ice into a green ocean. Basalt #182D37 holds the low ground. At the edge of the grounded glacier, a floating shelf projects over water like pale glass #B8F4DD. A red crest #EC523A gives away the first member of a colony. Plankton feed tiny lantern shrimp. Hundreds of short upright diving birds feed on the shrimp. Adults trade places around the chicks, carrying a little of the huddle's heat outward each time they turn. A quiet pressure pulse in the water precedes their return.

A wind-torn panel is forcing the colony across a slick channel. From outside the rookery swing the panel into a windbreak, or open an old low service tunnel. Watch the first returning parent find its chick by call. The journal can draw the shape of the call for a deaf player. The photograph that matters is the empty path between two groups slowly filling again.

Keep these two populations separate. The northern question is where air will be. The southern question is how to bring food home. Avoid transplanting a generic snow biome to both ends of the world.

### Fieldwork / How to make the journeys behave

The seven districts remain the story belt. The Sound and the two poles are playable optional routes on the frontier. Seed every world with all three destinations. Use a fixed ocean chart at the Ward after the first ferry trip, including a free crossing by borrowed mail skiff. Offer separate long-range passages north and south after calibration. A time-lapse of the map and changing day length conveys distance. Never put both poles a few paces apart. Preview elapsed time, weather and any missed opportunity before departing. On demand offer a free local return craft. Each survey can occupy 8–15 minutes and remain revisitable after the credits.

Make the three actions legible on touch. One contextual input changes from Moor to Look Below, Mark Lead or Turn Panel. A large Back target always leads out of an inspection. Movement assist can follow a safe course. On moving ice keep local position relative to a stable floe ID. When a load crosses a cell boundary, reconcile the actor first, then move the camera. Guarantee refuge before changing the ice graph. Never let a creature or an ordinary route change trap the player in a closing seam.

For starlings, steer 40–120 local leaders at a fixed 20 Hz, each sampling up to seven neighbors from a spatial grid. Separate crowded bodies, align velocities, seek the moving center and propagate a delayed bank across adjacent groups. Use smooth angular limits and bounded acceleration. Instance 350–4,000 paired wing silhouettes according to quality, with stable offsets in each moving basis and phases keyed by bird ID. Draw the same envelope on Low. For the shoals reuse neighbor search with a water-depth constraint, current and predator avoidance. Never steer each species toward the player's camera.

Use three restrained spatial audio voices for the flock. A diffuse chatter bed, one moving band of filtered wing noise and a few individual whistles that overtake it. Let distance narrow the treble and the roof mute the rush. Never instantiate a sound per bird. Keep cues below the dialogue bus, duck for alarms and caption once as “Starlings lifting beyond the roof.” Record leader seed, path, start tick and event phase for accurate replay. If witnessed, a flock may occupy the existing 79–90 second film slot behind the home transition. Preserve the duration. Keep the opening silence and final gesture free.

Test zero visits and all three visits. The required ending remains reachable. Reload mid-flock, mid-drift and halfway through the huddle exchange. Verify identical leaders, one breathing pair, no repeated reward and a reachable return. Check 1,000 seeds for separated polar populations, no event within its cooldown, safe moorings and exactly one copy of the fixed minute. In quiet weather inspect the unfilled sky. It matters too.

## 05 / The company you keep

![Purl, Ilex, Fen, Sedge, Spindle, Rill and Oru at shared scale](references/characters/18-Company.png)

Read left to right as Purl, Ilex, Fen, Sedge, Spindle, Rill and Oru. The line of small bodies under one wind sock is one person. Use this for silhouette and relative mass. Preserve the alien anatomies below. Make Fen's luminous organ a round listening membrane and Oru a responsive colony. Use the three-view study for Purl.

Write short scenes with room for bodies to finish a thought. Most dialogue boxes fit 12–24 words. Keep names visible. Give each speaker a rhythm and a physical tell. Resist oracular remarks from everyone except the person actually paid to interpret weather, who is usually wrong by exactly one day. Use small sound syllables with no fake linguistic caricatures. Purl answers with gestures, offered objects, diagrams or actions. Let spoken lines stand on their own when quoted in the film.

### Ilex, keeper of the warm ledger

A squat three-legged ceramic-shelled repairer. One long arm winds continuously and tucks beneath a warm tile. Counts objects while thinking. Lives in an overturned pressure gauge near the service lift. Wants a workshop where tools stay where put. Fears being the only one who can repair a crucial machine. Likes hot beans, chalk and apprentice-made things with imperfect joints. Returns polished tools too promptly. Begins by inspecting Purl's work uninvited.

At trust 1 Ilex makes the kettle handle fit Purl's two hands. At 2 admits the third handle on every pan is for someone missing. At 3 teaches a guest to regulate the pressure and occasionally sleeps late. Show the empty workshop and a foot sticking up behind the boiler. Peak line as the town learns to work without them, “I have never had such an excellent useless morning.”

### Fen, who investigates small absences

A water-skimming being like three kites stitched around a floating round ear. A tiny lantern inside the ear is visible only from the side. Fen counts a group by the gaps between them. Has no spoken vocabulary. First heard tapping the hydraulic bell. Wants predictable access to deep water and a dry ledge near a warm household. Fears being enclosed for safety. Makes a dwelling with an exit on every side.

Fen gives a stone to someone whose absence they would notice. Teach by example. When a ferry goes out, a watcher sets down one pebble per passenger. Returning passengers pick up their pebbles. The one set outside Purl's door remains through a dangerous trip. On coming home Purl can return it, leave it beside the bed, or take a second pebble to Fen. In the last case Fen holds both in the water. Their reflected ripples make a single dark seam. This is a pledge of mutual whereabouts. Use it in thread II and never translate it into a human relationship label.

### Sedge, nursery mechanic

A tall wire-thin person with six short forearms and a translucent rain hood grown from the shoulders. Carries a tray under the chin. Sleeps vertically on the lee side of old doors. Loves pepper cakes and very bad guesses. Thinks every crop is a small engineering problem until the archive defeats that conviction. Starts each diagnosis with a concrete instruction. “Hold this where the light used to be.” Saves a spoonful of soil from every house left behind.

At trust 1 leaves a tray of rejected seedlings with instructions to eat them. At 2 admits to mixing up two extinct accessions. At 3 asks permission to plant something in the player's favorite spot. If refused, uses a traveling pot and takes it along to festivals. There is no lost trust for keeping one's own garden. Late line, “I kept thinking I had another drawer.”

### Spindle, apprentice at a trade that ended

Small adult courier riding a fan of stiff green feathers. Must lean into a corner several steps before turning. Draws maps from smells, mixes up left and inland, and keeps a little bag of copied keys. Wants to deliver an invitation issued before their birth. Afraid that nobody needs a courier on a railway. Likes cold dumplings and longer routes. Takes over errands if the player builds a dry shelf at both ends.

At trust 1 returns a lost satchel carrying someone else's shopping. At 2 marks a path that exists only when the reservoir rises. At 3 delivers the old invitation, accepts a new appointment and tears a neat postage stamp out of the previous map. Their late question is “Do you want me to go quickly, or do you want the news on the way?”

### Rill, forecaster and cook

A small group of coordinated loaf-shaped bodies carrying a single wind sock. Speaks in singular first person. Rill is one person. Keep animation continuous as the front becomes the back. Believes good forecasts should include a recipe. Travels between the forest and the station. Fears a perfectly stable season in which their children could never hatch. Likes lemons, river glass and being contradicted with evidence.

Teach weather through cooking. “If that dough rises before the spoons go in, bring your laundry down.” At trust 1 tells Purl where to stand to feel the room breathe. At 2 brings out a plate meant to mark a departure. At 3 sets it upside down under a roof leak and makes the room laugh. In a dry ending Rill keeps a rain barrel and updates the forecast by listening to its lid.

### Oru, the far listener

A mobile colony of light-sensitive filaments spread along the other bank. Early on, distinguish its motion from grass by a delayed response to a passing shadow. It can send luminous loops through water, repeat human switches without understanding their text and grow a shape across a gap. It cannot cross brine. Its idea of companionship is to become a reliable part of another creature's environment. It can keep a patch of shadow in the same relative position beside you all afternoon.

Oru has no face, dialogue box or humanoid mime. In thread V it learns the duration of Purl's breaths by watching the flag and begins to leave a pause long enough for an answer. At the closest bond it transmits a short pattern designed to be continued by someone else. The player can finish it wrong. Oru learns their version. Preserve the player's actual three interval ratios in the final film, bounded to a legible range.

### Household logic

Give each speaking resident three ordinary destinations per weather band, one errand, two close relations and one unresolved disagreement. On a dry morning Ilex visits the boiler, Sedge the trays, Spindle the path board, Rill the updraft. In rain put Ilex on roof duty, Sedge at the warm rack, Spindle at the ferry and Rill at the stove. Fen visits a quiet stair at noon or high water. At 18:00 try to gather whoever can reach the table. Oru is outside any conventional schedule. Update intent every 20 simulated minutes or on a relevant event. Reserve seats, beds, tools and landings. Give way to a departing actor. Never teleport visible neighbors into place.

Track trust as three witnessed milestones per resident. A shared job, a returned act of care and an invited decision. Repeated gifts cannot skip consent or story. Never decay trust during absence. Store an independent home, guest, traveling, commuting or departed state. Give each traveler a place to leave and collect a message so a quest survives any household mix. A guest can choose a different bed for accessibility. Show the reason and the new option. At supper let someone actually adjust the room, such as propping the door open for Fen. Save every meaningful change.

## 06 / The minute that cannot change

Make this the one scene whose environmental state is identical across every playthrough, all difficulties and every visit. It is called The Invariant. It is discoverable off the finite story belt through a variable approach. It also belongs to the mandatory route toward the ending. Reveal the approach when the gauge tracing and invitation in V2 line up. If either clue was overlooked, repairing the kettle, a station route and a second utility exposes both in left luggage. Let the player perform the same alignment there. Guarantee a route even if a generated spur closes. The exact room, outside city, lighting, rain, incidental audio and order of events never take a seed. Purl's actions, chosen view and accessibility presentation can vary.

### Plan in meters

Inside a rectangular human waiting room 8.4 wide by 5.8 deep, center at zero. Eye-level windows on north wall, sill at 0.86. West exit centered at z 1.65. East closed door centered at z −0.60. Plaster in faded celery green above ivory tile. A thin brown border 1.13 m from floor. Six joined chairs at x −2.9, −1.8, −0.7, 0.4, 1.5 and 2.6 fronting north from z 1.45. Four more facing north at x 0.20, 1.10, 2.00 and 2.90 along z −0.68. Number seats west to east in row order, the fallen one last. Give each upright seat a 0.60 × 0.62 m footprint. An eleventh lies sideways at (−2.4,−0.42) with a foot replaced by a turned piece of darker wood. Do not accidentally count a background reflection.

Drape a little yellow raincoat from chair four, left sleeve inside out. A paper cup sits at x 0.68 on the sill. A hair has been trapped in its glued seam. An analog clock hangs over the closed door. Afternoon sun traverses suspended dust despite the rain outside. Through the northern glass frame three floors of cream apartments, a dark green bus stop, a seam of sky and the reflected blur of a room somewhere behind the camera that cannot exist. Keep the ordinary human palette disconcertingly subdued.

### Sixty-second score

- 00.000 • Second hand vertical. Clock reads 18:11. A single drop trembles on the sill. The return portal behind the player stays clear.
- 03.200 • A fluorescent tube hum settles by a minor third. Ordinary street noise through old glass. Score completely absent.
- 07.500 • Dust passes through a small triangular shaft. The sleeve cuff lifts in a draft.
- 11.800 • The drop falls. It divides into two drops on the lower lip of the frame.
- 15.000 • A green bus moves left to right. No legible city name. A passenger turns their head a fraction too late to see inside.
- 21.250 • Someone tests the east handle once. The chatter through the door stops for two seconds.
- 26.400 • A brown bird lands on the outside sill. Its toes straddle the paper cup through the glass in the approved wide angle.
- 31.000 • Without looking at Purl, the bird makes two hops. A shadow falls the wrong way.
- 37.800 • A soft laugh behind the door. One breath, two notes. Record or synthesize an original nonverbal sound once and bake it into the fixed track. The bird tilts its head.
- 42.100 • The bird leaves. A corner of paper dislodges beneath the overturned chair. A faint grid is visible in the wood finish.
- 49.000 • Brake lights make the cup briefly orange. The long sleeve drops.
- 55.600 • A pressure sound almost identical to the opening breath before a kettle whistles. The clock catches the last light.
- 59.900 • The second hand approaches vertical. At the exact 60.000 boundary issue one turnover tick for 18:12 and reconstruct initial 18:11 state. Keep the motion continuous to the edge. No glitch overlay or horror sting.

Use a separate phase clock with 3,600 integer sample frames per minute at 60 Hz, interpolated for display, and 2,880,000 samples at 48 kHz. Distinguish a suspended game from elapsed play. Compute fields analytically from phase or use immutable baked arrays for individual specks, bird paths, city, bus, fabric and audio. Loop without accumulating velocity, particles, sound tails, texture time or random draws. A fixed half-open interval prevents a duplicated boundary frame. Preserve Purl, camera, choices and observations outside the reset. The room is a bounded physical reconstruction. Props offer resistance yet cannot be removed. Let Purl put a hand to the glass without leaving a mark.

Pause outside hazards and clocks. Enter at phase zero. A player who walks immediately out can return without penalty. A save resumed inside the room continues at its stored phase. Only crossing in from outside starts a fresh loop. A small external lever enables a time-compressed journal replay after seeing the complete minute once. It never alters the chamber itself. An accessibility affordance can summarize the same observations. No repeated minute required for progress. Do not attach a prize to waiting an hour.

### What the minute does

Exit with a filled mark on the calibration vane if the player compared the pressure sound to the station tick, witnessed a turnover or used a tactile trace. Outside the chamber all mechanical cycles drift slightly. Set the vane into two supports and watch them disagree until tuned against the minute. This allows water to be apportioned without starting the old full-power pump. One resident thinks the room measures time. Another thinks that maintaining time is an incidental consequence of maintaining the room. Leave both standing.

Assert equal canonical event traces across at least 100 world seeds, repeated visits, 30/60/120 Hz runs, save reload, disabled graphics effects and 100 successive loops. Compare object transforms with a stated tolerance at frames 0, 450, 900, 1584, 2268, 3599 and wrap. Compare identical-renderer screenshots with Purl masked. Require exact logical agreement across hardware. Do not claim that different GPUs must produce byte-identical pixels.

## 07 / Four hours by the station clock

### One sky, different episodes

Use a single monotonic simulation calendar with an 18:12 event independent of frame rate. Episodes choose pacing. At a threshold interpolate clock rate over two seconds. Keep sun, NPCs and water coherent. Pause during full dialogue, reading, inventory, construction planning, map study and export. Cycling a quick item stays live. Opening the wheel pauses. Show time as a small sun arc around a single clock pip, with exact time on request and near deadlines. A timeline preview before resting lists scheduled events the rest would cross. Confirm a consequential skip. No offline losses. Allow an accessible rest-until-event anywhere sheltered.

The following is a first-run pacing budget. Allow faster play. Episodes overlap as tasks become available. Each main scene fires once. Side content, shortcuts, choices and travel create variation. Design for 240 minutes of engaged play including the film.

- Arrival • 15 minutes. Start 16:52. Give exactly 4 minutes of free play to the first 18:12, excluding pauses. Then a long evening without lethal conditions. The first morning arrives on sleep. A player who leaves the platform sees Purl's hand twitch toward the pole. Offer a cut back without overriding their movement.
- Making a kettle sing • 22 minutes. Home days take 22 real minutes per 24 in-world hours. First crop is exceptionally quick. Watering, the first joint repair, breakfast and a room for a guest. Unlock Ward and upper Canopy.
- Down among the roofs • 30 minutes. A tide window of 7 minutes in a 17-minute day at the default pace. Tell the player the difference between the rising and falling routes. An upper return remains open. Rescue, a domestic decision and the first evidence of the railway's original gauge.
- A forest with a pulse • 34 minutes. Days take 14 minutes. One announced procession has three waves of scouts, families and rear guard. Leaving after the warning opens a different scene at the rear of the herd. Build a path or a refuge, meet Rill and find the warm layer.
- Everything underground breathes • 27 minutes. Outside time moves through an 18-minute day. Local breath alternates on a short independent cycle. Pressure mining, a furnace upgrade, choosing a heat line and building the second settlement stage.
- Measurements • 25 minutes. A day lasts 24 minutes. Echoes take seconds, the human minute takes exactly a minute. Give the player time to connect observations at the pool and to work the miniature calibration rig. Let them return for communal supper.
- The last mouth • 32 minutes. Red Orchard days take 12 minutes with freely skippable waits. Ordinary accession graft, pollination attempts, the difficult discovery and an invitation to build. Early frontier expeditions can run alongside it.
- The other bank • 31 minutes. A day takes 18 minutes, with a hold on the approaching final storm while people choose their roles. A new settlement, a companion decision, a physical engineering alternative and a response to the signal.
- One final service • 24 minutes. Story beat time at the Engine. Keep tide challenge local and repeatable. The last evening advances on explicit action. Reserve six minutes for a quiet uninterrupted screening. Return to open play on a 16-minute day.

Express calendar time in game minutes. Active seconds measure unpaused simulation at normal speed. Physics, damage grace, vents, flock and encounter choreography use active seconds. Weather, hunger, crops, schedules and the daily signal use calendar time. Freeze both in blocking screens, on focus loss and for the exterior during the chamber minute. Store sub-tick remainders. Process every crossed boundary once in (old, new] order, including midnight. At a tie, settle environmental flows, advance plants and actors, resolve committed interactions, then evaluate story triggers and capture their facts. Defer a conflicting presentation, never the fact.

For the opening only, advance one game minute per three active seconds. At the first 18:12 switch to home rate, stop at 23:59 until sleeping, then advance to 06:00. Keep controls, repairs and first beans live at this cap. The dry bench offers sleep from the first signal onward, even before Shelter. On day one no rest skips the opening signal. Free trips elsewhere retain the opening rate and cap. Finish day one before starting any hazardous front. Start the year on day one of four seven-day seasons, Mist, Surge, Ember and Glass. Cycle again after day 28. Season shifts change light, demand and habitat, leaving all essential supplies available.

If a player pursues arcs in another order, let the active region set the local day length and let major episode overrides have priority. Use 18 minutes per day on untimed routes and at the Engine until the final hold. Apply the destination rate on crossing the district boundary. The Ward's lower route is open from 06:00 through the first 7/17 of a day after dawn, with its last sixth rising. Record exact phase, never restart a tide on entry. Teach the warning on a safe ledge if the player arrived late. After credits use 16 minutes everywhere. The speed setting in Custom or One-Way multiplies the resulting calendar rate except during the opening and authored holds. Preserve calendar fraction. No quest can repeatedly reset the day. One-Way Ticket uses the same fiction and minute. Enforce differences through resource and risk parameters. Do not make accessible reading speed a challenge.

### The first fifteen minutes, by hand

00–01. The cup sequence. Two movement hints at most. The upper left of the screen is roof and sky. No modal quest panel. The player hears the soft scrape of a flagpole before seeing its owner. Make the first response immediate even if optional audio is loading.

01–03. Pull a tangle from the gutter. A brass nut drops, hits the ground and rolls to a pressure hatch. Snap it into a catch tray if it falls out of reach. The drawer opens from outside. Experimenting with the hatch earns a muffled knock. Inside a shallow drawer find a handful of beans, a spoon and a glazed key. Four starter squares already have a tilled furrow. Put a pole, a dipper and a loan cloth beside the drawer. Free refills at the rain barrel. Leave the small journal sketch loose until binding it in Shelter. Drag through it to plant. Show four tiny mounds. Water makes each one settle. A journal picture shows what the leaves will look like.

03–05. At 18:10 the clock gives a soft double-strike. The shadow of the pole lengthens. If idle on the platform Purl takes two steps, unwinds the flag and holds the line until the bell dies. If moving, offer a single gesture. Nothing answers. Wait long enough to feel foolish. Purl looks at the back of its hand. A wet stitch unravels.

05–08. Back at the kettle room the knock repeats. Put the nut in a ceramic recess, rotate by matching the broken glaze and release the trapped hatch. Ilex comes up backwards, followed by a ridiculous length of pipe. “One end, please.” Holding it allows Ilex to tighten the fitting. A lone player can also wedge it in a groove. When steam reaches the kettle, Ilex says “I thought the noise was the roof. Were you here yesterday?” Purl checks the flag. Silence. “Well. Here today.”

08–12. Harvest the fast beans. Let the player eat, compost or misplace them. Ilex has an independent sealed ration for teaching the stove. Serve from either side of the table. Ilex gives Purl the cracked bowl and switches it when soup drips. Let the camera find the repaired bowl on a later shelf. Name the shelter. Show the local save mark as a stamped ticket drying in the lower corner.

12–15. Open the first choice. Ilex offers one pane. Use it to seal the greenhouse permanently or replace the dial on the Ward lift. The cloth can temporarily patch either opening. A chalk scale on the remaining dial frame works through cloth. A kitchen pane can later substitute for either. Through the window see a distant blink. Ilex puts a cup over their lantern to test whether the blink is a reflection. It persists. Cut only if the player chooses to look. Give control back with two useful destinations and no forced sleep.

## 08 / Five stories in playable scenes

The stage labels below are stable identifiers. Maintain independent cursors and flags. Expose two or three live leads through locations, requests or journal sketches. When prerequisites coincide, allow a scene to advance two threads while paying shared costs once. Commit decisions atomically. Record time, participants, previous and new states, prop IDs, camera anchor and a durable film fact. Conditional dialogue must describe things that actually happened. Use these lines verbatim where they fit. Invent short equivalents for uncovered combinations.

### I • The Stationkeeper

I1 / The salute. The first evening described above. Save whether the flag was raised, observed or declined. In all cases a single red fiber catches in the socket. At dawn teach examination by letting Purl compare the loose thread against the pole's worn seam. Keep a second chance every evening. If the player keeps moving, the discovery can occur in the workshop.

I2 / Something my hands know. At the near end of the Ward lift, accessible even with a broken dial, the three-lipped glazed key from the drawer will not turn. Ask the player to align three marks. At the second mark let Purl's free hand reach behind the housing and release a hidden pin. Spindle catches it. “That part's been painted over longer than my family's had keys.” Purl looks at its own hand. Compare a brass rubbing from the lift to the mechanism on Purl's back at any reflective surface. Record familiarity. A hand holding the pin belongs in the film.

I3 / Two sets of feet. At the pool restore the glass negative or cut a charcoal rubbing of the emergency diagram in the mine. Carry either drawing to the always accessible two-contact test bench at the station. Put the pole in one footprint. A distant socket stays dark. Choose to invite Ilex, rig a pendulum or lay a trip cord and walk around. A helper or pendulum initially returns the signal too soon. Ask Ilex to wait, lengthen the weight arm or shorten a snagging cord. In the cord version an initial snag produces a revealing late reply. On this teaching model a pawl releases on a delay of 0.6–1.8 seconds. On a miss show the measured interval and let the player set a 1.0-second delay. This only opens the diagram drawer. A rig cannot certify a real crossing. Write in the journal, “A signal can come back too soon.” Include a second attempt with adjustable timing, no dexterity gate.

I4 / The closed gate. Examine the cast in the same drawer through its attached magnifying lens. Use the matching gate drawing to line it up. A groove on the outside leads to a thumb latch at Purl's height. On its inner face the latch never existed. Ilex, if present, begins naming parts of the door and runs out of nouns. Spindle otherwise returns a stamped drawing with the place for a return date left blank. In solitude Purl tries to pull the imaginary handle twice. Let the player choose to mend the old uniform, adapt it into an everyday bag or hang it beside the station door. Change the actual carried item.

I5 / Inspection. At the summit stand at three real inspection points. Check track support, migration clearance and occupants. Show what is unsafe and allow a repair trip. Record the route policy independently from who holds the flag. Only open service after the two safety checks below. A trained pair can take over future watches. On the last evening offer raise, pass the flag or sit. Any can conclude a life of service. Hold the frame even if nobody answers. Final fact is the action the player chose, separate from track status.

### II • The Empty Houses

II1 / A telephone below water. Reach the orange curtain. Three distinct impacts in a glass vessel. Pulling the cord moves bubbles in a pipe, then a distant figure answers. Start the local shutter warning only after the player sees the route. Open the low shutter, launch a rope tray or climb up and uncover the cistern. At high tide Fen self-evacuates and is found hauling a neighbor's belongings. Offer help without making Fen helpless. Take home a chipped bell or let it remain at the old address.

II2 / The room with four doors. Fen tries each possible route out of an offered room. A sill too high makes the inner light narrow. Remove a board, lower a bed or offer an outdoor water landing. A visiting arrangement is an equally complete relationship. When a route is usable, Fen drags one object into the room and pushes another out. Do not display a heart meter. Save the rearrangement. Ilex, upon first observing this, quietly removes a bolt from the door.

II3 / The count. A ferry loads for the crossing. Fen sets down the pebbles. During the next expedition a black stone appears at the player's door. Let them make the three gestures in Fen's profile. If it is sold, it turns up on the shopkeeper's sill. If ignored, a returning traveler explains the counting by retrieving their own stone in full view. On mutual exchange reserve two ordinary black pebbles for a waist-high close-up, one with a tiny inclusion like a window.

II4 / Three bowls too many. Invite the colony to a roof supper after phase two or an equivalent meal at the ferry for commuters. Seat people by physical needs. Put a water pan before Fen, a support over Sedge and a warm tile beside Ilex. A storm steals one end of the cloth. Choose to save the meal, the paper invitations or the cloth. What survives becomes part of the room. Rill can rescue a second item if present. At night somebody quietly sets a chair next to the chair Purl always uses. Record the placement, or a woven mat if the platform is full.

II5 / Who gets a key. At phase three build the assembly table, set the right of entry with a small physical puzzle of keys and open loops. Choose resident custody, a shared ferry shelter or traveling households. An empty bed becomes a guest bed, two pebble slots or a tray of supplies. Give each actual resident one personal project. If resident, Fen makes a channel from the landing to the platform's rain chain. Under the last storm a thin thread of water reaches Purl's foot. It is company.

### III • The Great Migration

III1 / A hill walks away. When the Bridle lifts its feet it uncovers three older impressions in compressed moss. Match the largest to the Sailback from the opening by aligning a leaf tracing over the trail. Learn that the Sailback herd passes through a rail culvert. Rill wants this year's eggs to arrive below the first salt line. “See how high the shells are stained? That's where the water was when I was small.”

III2 / The wrong fence. A surviving boundary fence at the station funnels young into an abandoned pump. Lift a panel, build a woven ramp, ring a hollow reed to turn the parent or wait for the falling water and rescue stragglers. Test the path with a leaf boat or lure. Predators can be distracted with nonliving bait. Reward an unbroken family with a visit to the high shelf. Reward a late rescue with a juvenile companion that recognizes the sound of boots. Never require killing a parent.

III3 / The east span. Reveal the conflict physically. Starting the service piston lowers a girder across the trail. Test one of three migration plans with a borrowed model and the real winch. Raise a costly span, reserve the rails for seasonal crossings, or restore the wetland and operate a hand ferry. The temporary hand winch can lift the girder for one herd even before large construction opens. Ilex can cut the price with an apprenticeship. Fen shows an alternate channel. Doing nothing through the announced front sends the herd inland and costs the station its annual nest. This is a fourth migration outcome. Later building a bridge will only affect future seasons. Let a test opening show the consequence before commitment.

III4 / The procession. On the announced front, play one of three crossings over 40–75 seconds. A family hesitates at a new surface until a juvenile tests it. On an inland bypass show a trail of empty impressions, then call from the cliff. In a flood bring mud down the wrong path and accept a last-minute operation of the winch. If the player is elsewhere, simulate at distance, log actual outcomes, then show traces on the way home. No compulsory teleport.

III5 / The visitors' book. Count by listening to low notes or reading vibrating membranes. Return a separated animal, keep an invited companion, or leave baskets for next season. In a lost-nest variant offer a visit to the higher nursery to build a viewing shelter or let the rear guard hang the map there. The final report consists of a little drawn map with actual footprints and empty spaces. Have a roof plant flower wherever the family happened to rest. This image supplies a bridge between migration and the archive.

### IV • The Seed Archive

IV1 / A library arranged by mouths. Sort three trays by fitting their hollow stems to preserved feeding casts. The fourth has no matching part. Sedge uses a spoon for the missing curve. “That'll have to be a very patient spoon.” Find two viable twin leaves and one intact bulb of the Last Bell. The bulb stays an accession with an ID, even through inventory overflow or a failed trip. Other restored plants improve food, filtration and light. Let the player succeed often here.

IV2 / A better spring. Set temperature with a ceramic damper, bring filtered water and set a dark interval with a shutter. Keep the loan pump circulating its single filtered fill. The plant leans toward a particular pitch in the pump. Let the player tune it by ear, waveform or the visible tilt of its leaves. After 24 game hours the shutter simulates indoor twilight and the bud opens. Offer sheltered time advance with the usual event preview. A long, exquisite filament unfolds far beyond the length of Purl's arms. Sedge takes the spoon out of a pocket, considers it and puts it back.

IV3 / Three good ideas. Try a brush, offer the scent to a living moth, and compare the newest pollen sample with a preserved slide. Any two, together with the preserved feeding cast and the bench ledger of incompatibility groups, give the inference. If a moth is unavailable the brush and slide always remain. The brush transfers pollen. No fertilization occurs. The moth cannot reach the throat. The slide and the one remaining clone share the same incompatibility mark. The required visitor and every compatible lineage are gone. Make the evidence testable at a field bench. This is an alien plant with obligate cross-fertilization and a specialized pollinator. No hidden perfect cross, time loop reset, special achievement or secret rescuer reverses the loss.

IV4 / The spare drawer. Sedge walks to the archive without asking Purl to follow. The player may come along. There are hundreds of little receptacles. Let them open one. Let them open another. All empty except for sterile culture labels carrying the mark of the same bulb. Sedge says “I kept thinking I had another drawer.” If alone let the same hand that opened the first drawer close the last one very carefully. Do not play music for at least eight seconds. Do not issue an achievement or reward popup here.

IV5 / An ordinary morning. Choose to tend the living clone, preserve a pressed record when it finishes, or keep a public bed of other species beside the empty stand. The player can move the pot, share the care, or allow the natural last bloom to fall. Nobody condemns them. Keep the distinction between an individual alive and a lineage continuing. In one film variant a neighbor waters the remaining bulb every morning. In another, a real visitor or Purl plants a different seed in the vacant garden plot. In the third an outline of a missing visitor persists beside a hundred newly planted flowers. Let the viewer understand the loss without exposition.

### V • The Last Departure

V1 / The light is late. Compare the kitchen lantern and the far bank by opening and closing a pieced shutter. Two glints coincide, a third lags, then one answers when the room is dark. Record the timing. If the player never returned to the kitchen, the same experiment can use the polished lift dial. After the comparison Spindle deposits the invitation at the station's left-luggage counter, with a courier copy if absent. A moving hillside of Oru filaments is a principal character even in distant frames.

V2 / Return postage. Spindle opens an old invitation addressed to “The person on duty after me.” Inside is a brass aperture and an unfinished route drawn on both faces. Align it with the two rail gauges. One line is human and goes straight through the cliff. The other curls up to the calibration approach. Unlock the Invariant by following a painted interval in the rails. The chamber is guaranteed even on an emergency recovery layout.

V3 / A place in the shade. After calibration the distant light repeats Purl's own gestures with an additional pause. Use the flag, a shadow puppet on a cloth or an accessible three-pad pulse entry. Try a pattern with no correct answer. Repeat it once. The morning after the third exchange, the shadow of a leaf follows Purl across the courtyard. Let discovery happen during an ordinary task. The first completed repeat teaches Oru the pattern. After three exchanges Oru also chooses to keep a place beside the player. No progress meter. In a quieter run Oru may only become a reliable route marker.

V4 / A chair across the river. Reach the far gallery. The old keeper's chair has mineral layers but the surface of one arm is newly clean. Oru has been rubbing it with tiny stems. Set the brass aperture on the far lens to carry a signal, redirect it to an irrigation gauge or open the shutters manually for each crossing. The first creates a direct shared watch. If Oru learned the pattern, stand at the near practice mark and verify the distant echo through the lens before the summit. Allow reconfiguration until the last evening. The second protects the orchard's other plants. With the third, two households can make a social ritual out of work. Spindle, if present, puts the delivered envelope under one foot of the rocking chair.

V5 / The line is yours. On the last evening a signal goes out if someone raises the flag. If Oru is the recorded respondent it builds a wavering silhouette whose first attempt is backward, then gets it right. If a companion has gone to inspect instead, have that actual person wave back with an object they took. If neither, no cheap miracle. A lamp comes on behind Purl and a chair scrapes nearby, or a wild creature settles under the eaves in solitude. If Purl chose rest and earned Oru's shade, let it move gently over the sleeping body. Otherwise hold on the quiet evidence of life at home. Score the wave only after the motion is unmistakable.

## 09 / The places where stories touch

### Dependencies and answers

Use five independent, ordered cursors. A scene requires the preceding scene in that thread plus the conditions below. Finishing it writes a disposition, including a deliberate refusal or missed event where specified. Earlier discoveries remain valid. Queue their effects until the cursor catches up, then offer a short contextual acknowledgment. Do not require reacquisition, an exact companion or a second visit to the same set piece.

- I1 resolves at the first evening signal even on refusal. I2 needs kettle heat. I3 needs either the Salt negative or the marked rubbing beside the first ore vein. Either contains the two contacts and gate drawing. I4 uses the unlocked drawer and drawing. Hold I5 for the shared finale.
- II1 opens with the Ward. II2 accepts lodging or visiting. For II3 let Fen demonstrate on an unpowered tray if the ferry is broken. A player can acknowledge the stone without exchanging it. II4 needs Home and accepts the roof meal or ferry picnic. The earlier meal that unlocks Home is a separate breakfast. II5 needs the phase-three assembly table. A traveler can use an open-loop key.
- III1 opens with the Canopy. III2 completes on a tested route, including a safe temporary ramp laid from the refuge. III3 records a provisional migration plan or a choice to stand back. Announce the first wave only after this opportunity. III4 records the actual passage even offscreen. III5 accepts a field count or the rear guard's report. Missing the wave changes the evidence.
- IV1 opens on entering the Orchard by either route. The archive loans a pan, shutter, hand pump and one filtered fill. IV2 needs the tuned bloom, IV3 two distinct attempts, IV4 a drawer inspection and IV5 a choice. “Keep it here for now” records tend. Let Sedge's absence change the staging, never the evidence.
- V1 resolves by comparing glints using the kitchen cover or polished dial. The far blink repeats nightly independently of the plant. V2 requires the envelope and gauge alignment. Lend the calibration vane from that box before entering the room. A filled mark plus tuning the two exterior supports completes calibration and resolves V2. V3 then allows learning the pattern or choosing to watch quietly. V4 always has a counterweighted maintenance lift to the gallery. Record lens, irrigation or manual operation. V5 shares the I5 evening.

### One irreversible evening

Unlock a summit invitation after I4, II4, III4, IV5, V4 and the first active public service built in Civilization. At the assembly table offer any pending II5 or III5 action directly. Supply the ferry report if the count was missed. Both dispositions are required before leaving for inspection. Show the outstanding actions and open a path to each. Engine exploration itself is free. The invitation only gates the ending.

At the summit separate three questions. Did the track and habitat pass inspection? Test support and clearance with the current high-water preview. Is a second witness available? Choose a trained far inspector or Oru after the learned pattern, a clear far lens and a witnessed practice response. What service do you want? Offer elevated service with a tested permanent span, seasonal service with a working gate and a clear interval, or a closed railway with the ferry. Without clearance or a witness keep the latch red and offer repairs or the ferry. A weighted rig can actuate water valves. It can never impersonate an inspector. Choose any of the three water policies. Recheck clearance after its preview. A blocked pier gets the existing upper landing.

Only “Begin the last evening” commits the water plan and inspection results. Until then allow a return trip. Schedule the next unpassed 18:12, show the intervening time and preserve scheduled events. Travel back to the platform in the protected final sequence. Keep the calendar just short of the signal until the player is ready. At the platform choose raise, pass or rest. Suppress the ordinary salute trigger for this occurrence. Pass requires a trained near keeper distinct from any far inspector. Rest means no signal and continued closure tonight. A raised flag gets the selected inspector's reply, otherwise a learned Oru reply with a clear sightline, otherwise none. A lens or a manually opened shutter provides that sightline. In irrigation mode Oru can see the signal only if the side screen was raised at the gallery. Oru can wave in friendship on a closed route. Distinguish a friendly wave from clearance. Only a valid inspection, live reply from the designated qualified far witness and open service choice together release the latch. A cleared seasonal route may wait until the next safe interval. Store intended service, effective service and today's actual train movement separately. A journey can end without a train in frame. Rest or passing duty retires Purl from automatic watches.

Record I5 and V5 in one transaction with all five outcomes and a unique ending ID. Make screening replayable, cancellation safe and postscript play available. Death in One-Way Ticket retains its own memorial rules. After retirement the station clock still strikes, but Purl no longer moves automatically. An optional personal salute remains possible.

Install emergency alternatives in the world from the start. An unattended courier box, lever accessible by cord, lift balance weights, solitary plate, workbench guest key and low greenhouse cloth. Let skill, friendship and resources make these routes easier, prettier or kinder. Spawning an unexplained solution in a softlock is a last-resort recovery with a diagnostic.

### How to keep an ordinary run moving

Make a compact route board available at the station. Each lead contains a sketch of one real object, the last local sighting, a reachable departure point, whether help can be requested and a one-line next action. Distinguish observation, theory and a consciously deferred decision. Selecting a lead shows up to three real steps, generated from the same graph used by navigation tests. Avoid revealing unvisited secret rooms. A blind route to a moving actor ends at their next safe mailbox. A route to an underwater item switches to the dry alternative if the traveler cannot dive.

Use this solo regression route with zero permanent residents and no purchased tools. Clear the gutter, seat the geared nut, sow the four starter squares and patch with loan cloth. Resolve the first evening even if it interrupts this work. Heat the kettle, pack breakfast for a traveler from the pantry, compare the kitchen blink and sleep. At the Ward lift use the key, swap in the dial glass and repair the route. Tend two starter squares. Open Home. Reach Fen by the arcade, arrange a visiting ledge, watch the count, acknowledge the stone and bring the ferry picnic.

Take the hand tow to Canopy, read the prints, test the leaf boat and choose a seasonal passage. Wait in shelter for the crossing report. Follow the warm pipe walk to the mine. Use the manual bypass. Take the marked rubbing and restore the heat circuit. Test the delayed cord at the bench, open the cast drawer and hang the uniform. Recover the survey drum, place the loaned table, build the public pavilion and choose traveling custody. Accept the report and leave next season's baskets.

Align both gauges from left luggage. Enter the minute, take a trace, tune outside and observe Oru without sending a pattern. Use the high path into the Orchard. Fit the casts, borrow the archive kit, tune the flower, try brush and slide, open the drawers and choose the pressed record. Visit the far bank by maintenance lift and choose manual shutters. Check clearance from the summit. Use a loose weight at the water valves, retain the ferry, choose water and sit for the last evening. The ledger must produce a coherent 350-second film with no invented wave, moth visit or resident.

Offer a precise next action after two failed inspections. If a player has spent six active minutes circling one district without finding an open lead, a map margin quietly gains a folded corner. Opening it reveals a drawing of the missed affordance. It can be disabled. No automatic voice should tell a player how to solve a puzzle they are enjoying.

### The moments between the chapters

Use conditional exchanges sparingly. The following lines give scenes a memory. Trigger once and store the trigger even if a player skips. Give an equivalent visual beat when nobody who could have said a line is there.

- After borrowing the kitchen pane for the lift, Ilex peers through the hole. “Lovely view of the weather. Shame about the weather.” On patching, replace the line with the cloth blowing across the steam.
- If Purl wears the repaired old uniform at supper, Spindle places a tiny brass key on the left cuff. “All the photographs have something shiny there.” Purl leaves it in place until bedtime.
- If Fen receives a communal key, they place it on the water, observe that metal sinks, then make a bright little float out of a spare invitation offcut. Preserve the float at the pier.
- After a slate is returned with a crab still underneath, Ilex draws a rectangle around the crab and edits the floor plan around it. “Load-bearing.” Let the crab move away on its own.
- After an inland migration, a window gardener makes room for a plant the herd usually carries down. Rain shakes unfamiliar seeds out of its leaves.
- If the bridge is elevated, hang the measuring rope at full height. On the second crossing the tallest animal tests the last knot with its nose.
- If the Last Bell is tended after the discovery, Sedge appears one dawn holding a second watering can. “I've done the left side.” Make the soil on that side dark.
- If the stand is empty, Sedge lends it to a school of seedlings for one afternoon. Each casts a long narrow shadow exactly like the former flower. No resurrection.
- Once shade is earned, an answering stem might shade the flag hook even on a day when the player never went to the platform. A creature can miss a signal and still be present.
- After retirement, the first time the clock strikes in open play, the player can keep peeling a root. Purl catches a little curl of peel before it hits the floor. Reward the gesture with silence.

### Three final water policies

Let the player try a small hydraulic model fed by their garden tank. Move three basins, count water visually. Household and wild needs vary with actual population. A marked minimum ensures everyone survives. Only surplus is allocated. Choosing stillness leaves the retrofit stopped and routes that surplus through the manually set gravity bypass. All three basin policies still work. Confirm on the full machine. Place the railway decision alongside this one. Respect incompatible infrastructure. A ferry valley can still send signals. A line through a nest requires elevation or seasonal closure.

Lift the sky. Store peak storms high, keep an orchard alive and operate a light service when track allows. In the postscript the station maintains filters. Fewer low pools, young born farther out. After an all-clear a carrier can cross with just a bowl of soup for someone on duty.

Give back the stairs. Let the lower district flood permanently and move stop, walkways and any belongings up to the terraces. If the herd's route reaches the hall, show it passing through on the next migration. The train, if safe, terminates above the water. If present, Fen makes the first journey through a door once used as a window. Keep a raised, dry route to all critical objects.

Follow the rain. Keep a moving reservoir with routes changing each season. Buildings rest on adjustable supports, work rotates between households and couriers take the long way. Let the platform be still while its reflection moves. If present, Rill hangs a line of folded maps in order of their smell.

### Twelve optional stories

Make each a discoverable situation with at least two interactions, a persistent visible change, a line of dialogue or equivalent gesture and an optional shot. Choose eight per seed with two home, two water, two field and two late stories. Allow the remainder as frontier requests postscript. Do not randomize the underlying explanation for a character.

1. Home • A repair the size of a pin. A spoon falls through a hole in the table. Plug it or put a cup under it and turn it into a game. Ilex brings a smaller spoon. “Try this one.” In the film an impossibly small hand reaches through.
2. Home • Three breakfasts. Rill keeps throwing out the first pancake. Follow the route to find a line of beetles expecting it. Make a little griddle outside or let them dine in the gutter. Beetles migrate with the breakfast routine.
3. Home • Sleepless. Someone has tightened a loose bolt on the roof. Fen cannot sleep without the noise. Restore it or make an adjustable clicking leaf. At the next downpour several lights go out in succession.
4. Water • A theater for eels. One screen at the abandoned cinema is still white. Use shutters to project a play or divert the lens to warm spawning stones. Silvery spectators gather at the interval.
5. Water • The coat check. Spindle finds numbered weights hanging above the water. Match scratches to floating pots. Retrieve old lunches or lentils growing inside. “Charged me for three hundred years. Let me off for good behavior.”
6. Water • Rent paid in songs. A hollow mast sings at high tide. Add side holes to make a new note or build a landing for the small diver that plays it. The old note sounds when the household is gone.
7. Field • The second moon. Follow a shimmering globe home. It is the moulting sac of a large moth. Take empty silk after emergence or protect it for nesting. An empty sphere appears in the kitchen as a shade.
8. Field • An animal called Yesterday. An injured mapmaker retraces exactly the previous day's longest walk. Help it reach a new spring by walking the route or plant markers. It draws the course in pollen on its back.
9. Field • Six good boots. Find six boot shells at the seam. A tunneling animal needs new protective feet. Fit them, trade for flexible resin or hang signs to take another path. Subsequent mine shifts have a different rhythm.
10. Late • Lifeguard. A successor ceremonial chamber overlooks the dry pool. Repair the tall seat or lower it for visitors. On the first hot afternoon Rill takes the watch with one dish of water and a very small swimmer.
11. Late • The guest book. Pages of clay hold dents made by travelers. Press a print, repair a cracked page or leave it blank. On return find a stranger has carefully left a space next to your mark.
12. Late • A thing without a name. Sedge offers a fruit grown from a seed in a tile joint. Taste it, share or let it fall. Preserve a player-entered local nickname in the journal only. “You can always give it another one next year.”

### Festivals as verbs

First roof supper is II4. After repairing the mine host the Night of Borrowed Shadows. Place three lamps, lend your shadow to another creature and try to make a recognizable animal on a sheet. After the first archive flower stage a quiet Day of Small Pots. Everyone brings a viable commonplace plant, each pot bearing a little repaired crack. Trade, watch, or take one to an empty dwelling. Repeat with variations after credits. No obligation to attend every event in a single playthrough.

## 10 / Hands, roots and a household economy

### Rules of thumb

A day should pose a question about what to do first. Offer enough time for one large undertaking and several little ones. Compress waits by meaningful concurrent tasks. Early tools are versatile. Use a pole as hoe, reach aid, lever, light weapon, marker and support. One action label names the likely use. Hold to inspect alternate verbs. Never make a player tap through six prompts to water six adjacent plants.

Health begins at 6 petals, energy at 100. Walking, talking, inspecting and placing decor are free. Digging costs 2, watering a short run 1, a normal mine strike 3, a dodge 5, a heavy swing 9. Regain 2/s when resting after 2.5 s of calm, gain 6/s seated, half in sustained hunger. Zero energy still permits a slower basic action, walking and self-rescue. Hunger begins full at 100, drains 40 per normal active day, softens energy recovery below 20, never kills at home. Wet and cold add fatigue only when unsheltered. Let food restore a meaningful amount now and give a playful secondary effect. Sleep repairs all ordinary fatigue. On hard expeditions severe exposure is clearly signaled, with an escape interaction at shelter.

Keep five practiced skills. Cultivation, fieldcraft, craft, cooking and listening. For each, levels 1, 2 and 3 cost cumulative 6, 17 and 34 distinct useful actions. Give 2 for first discoveries, 1 for changed world state, at most 3 per identical repetitive task per day. Cultivation previews moisture, extends the free four-square starter row to eight and shows compatibility. Fieldcraft shows tracks, silent crouch and a movable camp. Craft shows the next material, salvages intact fasteners and adds saved plans. Cooking previews taste, batch prepares and packs travel meals. Listening separates sounds, reads mood and remembers a voice in rain. All story actions have an unskilled equivalent.

### A small calculation in the dirt

Each plot stores elevation step, substrate, moisture M, nutrient N, salt S, disease pressure D, light class, heat, plant ID, strain, planted time, growth G, stress H and a care ledger. Normalize M/N/S/D/G/H to 0–1. Initial garden M 0.48, N 0.72, S 0.08, D 0, fallow. Per in-world hour use a snapshot of the neighbors. Apply rain 0/0.035/0.085/0.15 for dry/drizzle/rain/downpour times exposure. Add irrigation up to 0.075 from a real reservoir. Remove evaporation 0.01 in shade to 0.026 in full light plus uptake 0.007 while growing. Diffuse along open boundaries at 0.04 times moisture difference with conservative pair updates. Route excess downhill, leach salt on filtered overflow and accumulate 0.01 salt per brackish watering. Clamp after flow. A hand pour adds 0.34. Let the player see the relevant next-hour prediction.

For a target moisture band let fit equal one inside, fall linearly to zero across the next 0.35. Light factor 1 in preferred lighting, 0.74 in adjacent, 0.5 outside. Nutrition 0.55 + 0.45N. Salt factor 1 up to tolerance, then fall linearly to 0.45 at S = 1. Multiply these and a stress factor 1 − 0.4H. An ordinary crop grows by max(0.22, product) divided by target hours per hour of elapsed growth. Start a soft warning after four severely dry or soaked hours. Raise H by 0.05 per stressed hour, heal 0.08 per comfortable hour. Critical plants enter dormancy instead of dying. Story bulbs have authored gates. No achievements require leaving a plant suffering.

Debit nutrients in proportion to the actual growth increment. Consume a total 0.15 N over one full crop, half for fungi. Beans fix an additional 0.24 N on harvest. Three consecutive harvests of the same family add 0.18 D. Rotate, mulch or attract a beneficial visitor to reduce it by 0.25. Apply family pressure once per harvest starting at the third. Treat moisture inside the band as comfortable and fit zero as severe. Apply the same stress and yield ledger to regrowth with a fresh cycle at each picking. Above 0.5 show lace spots and lose one bonus fruit. Base harvest always yields at least one. Award one extra for comfortable hours above 75 percent and one extra seed for cross-pollination. Preserve cuttings only when the species allows it. Show a simple descriptive plot panel with an optional values page. Let time advance across sleep with the very same tick function.

### Sixteen cultivars

Each record gives family, target hours, water band, preferred light, salt tolerance, base yield and price per unit in glazed washers. Show four growth silhouettes and a ripe gesture. Keep seed prices below the base return. Give a renewable seed source for every staple.

- Pocket bean • pulse / 10 / .35–.72 / sun / .35 / 3 / 3. Violet hooks become yellow spoons. The four gifted seeds each ripen exactly two game hours after planting or after four active minutes planted, whichever comes first. Make this a one-time property of those seed IDs. Descendants follow ordinary rules.
- Small carrot • root / 18 / .30–.60 / sun / .30 / 2 / 6. Red feather splits at harvest. A light tug tells root size.
- Glass tomato • fruit / 30 / .50–.82 / sun / .28 / 3 / 6. Green facets turn translucent. Regrows twice in 14 hours.
- Tin potato • root / 24 / .32–.65 / partial / .50 / 3 / 5. Leaves clink in wind. Excellent for baking under a pump.
- Lantern pear • fruit / 48 / .45–.70 / partial / .35 / 2 / 12. Floating light in a gauze sac. Refills a path lamp. Regrows each 22 hours.
- Rain radish • root / 12 / .68–.95 / sun / .58 / 2 / 5. Pull after a shower for a crisp ingredient.
- Loom reed • fiber / 20 / .65–1 / partial / .75 / 3 / 4. Wind comb becomes rope or roof cloth.
- Ink cap • fungus / 16 / .60–.88 / shade / .42 / 3 / 5. Letters appear under the gills. A source of survey dye.
- Mirror cress • leaf / 14 / .58–.88 / partial / .80 / 3 / 4. Silver underside catches a moving shadow. Filters one tank charge at harvest.
- Bell pepper • fruit / 28 / .35–.60 / sun / .32 / 2 / 8. Curls tighter beside a heat vent. Sweetens soup.
- Cloud cotton • fiber / 36 / .25–.53 / sun / .25 / 3 / 7. Opens from bottom upward. Spun into a quiet sole.
- Brine plum • fruit / 42 / .52–.80 / partial / .95 / 2 / 11. Blue stones rattle in the fruit. Converts salt into glaze.
- Storm pea • pulse / 26 / .45–.82 / sun / .50 / 3 / 7. Copper spine collects static. Hand crank substitutes for a storm to open the pods.
- Lull moss • fungus bed / 22 / .55–.90 / shade / .68 / 2 / 9. Grows toward sound. Soft trap lining or tea.
- Hinge blossom • flower / 32 / .33–.70 / partial / .35 / 2 / 10. Folds on contact. Attracts mirror moths and makes handles.
- Last Bell • archive / 24 after tuning / .52–.74 / shade / .25 / unique / never for sale. One long white tongue and one jade stamen. Its biological constraints override all other breeding rules.

Install a graft bench. Players place two compatible specimens and choose a stable trait from each, such as pigment, salinity tolerance up to +0.12, short bloom time up to −15 percent or +1 fiber. Use an inherited budget of two distinct traits, cap repeated improvements, preview likely outcomes, require a second growing cycle for stable seed. Hand-transfer or trusted visitors suffice. Special pairs include potato and carrot rootstocks for striping, brine plum with pear for salt-tolerant light, pocket bean with storm pea for a rapid trellis and a moss bed with ink cap for a dusk survey bloom. The journal documents alien graft compatibility. No crop crosses with the Last Bell. Preserve the player's chosen name locally.

### Food, fishing and trade

Aim at 20 washers from an early bed and 60–95 from an established day's mixed surplus. Start with 12. A packet of three beans costs 3, cup 4, rope 6, milled brace 10, glass 14, pressure lens 28, decorative cloth 18, roof ornament 55. Restock at dawn. Sell prices may vary ±15 percent with local needs. Never buy back at a higher price from the same trader in the same cycle. Offer a labor board with three practical requests at a time, paying washers or scarce parts. A broke player can forage, ask the seed library or do a ten-second pulley shift for food. Protect story objects and the last borrowed tool.

Fishing is observation. Pick a visible eddy and lower a line. Match slow left or right current changes with a moving band, or select assist to hold steady after identifying the correct depth. No rapid taps. At night catch glass minnows near lanterns. In rain find large blue potshells. At low tide reel up kelp and lost buttons. Release a tagged animal to learn its upstream shelter. Cap daily removal from a pool and show repopulation. Every food recipe has a vegetation substitute.

Give recipes an illustrated card, learned by watching, testing ingredients or sharing a meal. An unmatched edible pair becomes stew. Never destroy a unique specimen. One serving restores hunger and one named modifier for four game hours unless specified. Only the latest version of the same modifier applies.

- Two beans make warm broth, +28, double seated recovery for the household.
- Potato and reed wrapping make boiler parcels, +42, cold insulation.
- Tomato and pepper make signal jam, +30, luminous trail for retracing steps.
- Radish and cress make rain salad, +25, predict the next tide now.
- Two ink caps and a carrot make black buns, +38, softer steps.
- Pear and cress make lamp soup, +27, larger exploration halo.
- Kelp or minnow with potato makes ferry cakes, +45, reduced current drag.
- Lull moss and plum make a sleep cordial, +20, select a waking time precisely.
- Storm pea and pepper make popping cakes, +40, reveal adjacent fractures.
- Three distinct produce items plus a hot stone make a shared roast, +55 for up to four occupied seats and one conversation at the table.

### A building should change a verb

Phase one, Shelter. Clear the gutter, seat the nut, plant something, patch one pane with glass or a cloth flap and heat the kettle. Unlock additional beds, journal, seed library and one dry shelf. All five first tasks work at the existing fixtures before Shelter. Lend fresh seeds and cloth at the drawer if needed. Heating the kettle needs only the seated nut and the refitted pipe. Heat opens the Ward lift approach and Canopy tow. Neither journey requires Home. The first repairs should take under five active minutes apiece. Repair refunds on previews and recycling must preserve access to essentials.

Phase two, Home. When a meal has been shared or packed for another, two beds are fertile and one route is repaired, let Purl lay paths, walls, low gates, hanging gardens, irrigation, lamps, floors, furniture, animal habitats, steps and fences. Count two distinct squares with N ≥ 0.4 that have supported a planting, even if already harvested. Count the repaired lift with a glass or cloth dial. Preserve each earned phase through later moves. Provide 0.625 m snapping with free decoration offsets, quarter turns, slope preview, valid surface indication, cost, cancel, undo before leaving build mode, and relocation in later sessions. Spend ingredients exactly once on confirmation. Let residents suggest additions and change small personal objects on their own plots. Free a blocked tile by an accessible edit command.

Phase three, Civilization. The central activity is laying out an actual settlement. After Home, III2 and two operating utilities, recover the survey drum from the service niche beside the mine bypass and expand onto three linked terraces. Give independent building footprints, heights, paths, public and private spaces, raised crossings, drainage, power and water distribution. Players choose where to build and how the village operates. Place the assembly worktable without needing a fixed resident count. Keep a public reserve parcel, free loaner supports and enough starter parts to complete a demonstration structure. Build a functioning neighborhood to earn the final inspection. Count the flowing gutter and the restored mine heat circuit as the two starter utilities. Turn the three bypass vanes toward the warm pipe to restart heat without a purchase. The drum contains the loaned assembly table and a reusable plot stencil. An open meeting pavilion, connected public garden, working kitchen or usable ferry pier qualifies as the first public service. A traveling society can use a pavilion alone. Reserve four ropes and one brace at the table for the pavilion, reclaimable on dismantling, marked as loans and never tradable. Keep the chosen service active at inspection. Packing it away reopens the build step.

To train an inspector at the School, invite a willing resident or visitor via the courier box. Have them test both ends of the practice line, identify a blocked track and return a flag on a clear test. Allow retries. Book one willing graduate per post for the last evening. Reserve their travel and record arrival. If a candidate leaves before booking, offer another volunteer or keep the ferry. Purl can hold the near post untrained.

Every large plan comes in three designed families. A glazed human-aggregate base supporting green fan vaults. A raised red reed frame with amber resin curtains. A pale ceramic raft under a ribbed violet weather skin. Draw and implement different supports, window shapes, door mechanics, roof pitches and interiors. Keep materials comparable in functional cost. Use a common utility socket system and readable facility signs. Each building has a visible activity when staffed, a passive utility if unstaffed and its own lamp signature.

A rope costs two reeds. A brace uses two scrap and one rope. Glass uses two sand and a heat station. A lens uses glass and a salt chip. A wick uses two fibers. A filter uses cress and gravel. A spare pump uses two braces, one lens and one filter. A wick also powers a night-light with lamp oil from the kitchen. Salvage fiber from roof cloth or process reeds, and turn a warm tile, one glass and two clay flaps into a heat station. Ore supplies metal scrap after smelting. Design sources within a comfortable loop. A reed bed at the station, scrap on the service path, sand by the Ward landing, chips at the intake, gravel at every rockface. Loan the starter furnace beside the bypass for the first glass. Two clay flaps lie on the Ward sill, warm tiles on the pipe walk, wild cress at the intake. Replenish them too. Give common environmental sources a two-day recovery with a visible reason such as drift or a cleared chute.

Plans list width × depth in garden squares. Add one-square door access and a safe route behind. Allow accessible stacking of paths over utilities.

- Cistern 2 × 2, one brace and one filter. Stores 48 pours, previews overflow.
- Kitchen 3 × 3, two braces and one glass. Batch cook, shared meals, forecast.
- Nursery 3 × 4, one pump and two glass. Adjust light and heat independently.
- Animal pool 3 × 3, two filters and a rope. Allows aquatic visitors and spawn.
- Guest loft 3 × 2, two braces and a wick. Two independent sleeping surfaces.
- Workshop 4 × 3, three braces and one lens. Fabricate timed rigs, repair tools.
- Ferry pier 2 × 4, two ropes and two braces. Extends the low-risk route.
- Raised bridge 2 × 5, three braces and two ropes per segment. Passes a herd clearance test when set high.
- School of repairs 4 × 4, two glass and three braces. Train alternate inspectors or exchange map copies.
- Meeting pavilion 4 × 3, four ropes and one brace. Permanent seating, festivals and traveling custody.
- Signal house 2 × 3, one pump and two lenses. Inspect the opposite bank and record a pattern remotely.
- Public garden 4 × 4, one filter and six seeds. Free starter produce and a sheltered pollinator margin.

Give utility pipes directional flow and compare source capacity against connected needs. Compute simple component allocation, priority household, archive, then row order chosen by player. No hidden pressure model. Color and arrows show delivered quantities. Use 0.34 moisture-square as one pour, store fractional charges, debit only delivered flow and count every inlet, spill and sink once. A pipe cycle creates no new water. Show a midday preview of shadow and a high-water footprint. Simulate proposed placement against reachability for Purl, neighbors, herd, emergency access, cutscene camera fallback and ferry. Reject only genuine obstruction with a named remedy. Permit awkward but workable neighborhoods. Support relocation of an entire occupied building by temporarily assigning occupants to the public shelter. Preserve possessions, story facts and stable IDs. Undo and reload cannot duplicate resources.

## 11 / The valley looks after itself

### Ecological time

Use the same persistent population in view and out of view. Each individual has species, ID, origin, home cells, movement class, age band, satiety, fear, injury, wet tolerance, territory, bonds, current intent and memory. Maintain coarse habitat quantities for tiny organisms. Decide intent on staggered ticks at 3–5 Hz nearby. Score thirst, food, refuge, alarm, nesting, curiosity and social attraction. A dangerous flood trumps a mild hunger. Add hysteresis so two nearly equal attractions do not switch every frame. Example. A feeding animal keeps eating until another option wins by 0.18 or a threat interrupts. Telegraph a change by orienting eyes or feelers first.

Build traversability by movement class. Hunters remember the last sight and scent rather than tracking through walls. They search, give up, return to cover, limp when injured and retreat from a meal they cannot win. Travelers sneak under ladders and wait for dangerous tracks to cool. Show what a creature is considering through silhouette, breathing, scent trails, scratches, calls, swallowed light and where it looks. Give the player time to act. Keep one independent behavior visible near the opening even in Hearth.

Outside the active ring, every 15 game minutes move named actors between connected habitat nodes with remaining travel time. Resolve foraging through food budgets and proportional prey pressure. Reserve named individuals so they never also spawn from a count. Persist births, meals, abandoned nests, worn routes and remembered gestures. Reconcile IDs at chunk boundaries before rendering. Preserve a floor of protected populations for story-critical species and allow ordinary local depletion to trigger migration from plausibly adjacent habitats. Sleep, save and fast travel must use the same chronology. Give the player a readable reason why an animal has left.

### Field guide

Each species needs original silhouette, motion, sound, behavioral counterplay and at least one ecological connection. A named wild companion can follow, forage, stay or return independently. Gain trust by observing, offering appropriate space and reciprocating, in separate events. A creature may accept shelter and still decline to travel. Pairs of well-fed residents may raise young if enough habitat exists. Never produce an endless stack of pets.

- Sailback. An immense six-kneed browser with a raft of herbs on its spine. Walk is a rolling redistribution of weight, each knee settling before the other lifts. Casts the opening shadow. Pulls invasive trees free and creates pools. Babies follow the sound of a hollow reed. Startles at taut fences, tests a ramp with one narrow toe. A trusted adult kneels for passengers.
- Keelback. Pale aquatic grazer shaped like a submerged avenue. Two side fins open like paper fans beside its roof of eyes. Clears algae from old tram roofs. Attracted to a line of floating greens, avoiding hot runoff. Warns divers of a rising gate with three buoyant clicks. Keep its deep-water route visible in the Ward.
- Velvet awl. Apex stalker on four hinged forelimbs and one trailing wheel of muscle. Folded head resembles a punctured seed. Stops breathing before a pounce. Feeds on tile crabs and listens through its toes. Distract with timed knocks, loose gravel or scent. To earn trust, free a trapped limb, leave an unobstructed escape and meet later at a safe distance. It may ignore Purl while still hunting normally.
- Tile crab. Six hands carry a piece of mosaic as a roof. Sidesteps until two shells clang, then freezes. Steals shiny washers left outdoors. Trade a glazed shard for a stolen item. Crabs groom pressure intakes and provide an alternative to clearing a filter by hand.
- Mirror moth. A folded silver letter with two heads that mimic one another. Sleeps on lamp pears, pollinates hinge blossoms and flashes near a hunter. At night it can lead the way home. It tries and fails to reach the Last Bell. Preserve the moth's safety during the experiment.
- Cuff beetle. Pink larva rolls around an ankle like an elastic ring. Adult uses the flag as a sail. Turns table scraps into fertile casts. Overabundant colonies nibble ripe pods. Plant a decoy row or bring a visiting diver. Two notes like a fork against a cup.
- Stove diver. A warm-bellied flatfish that swims up rain chains. Feeds on beetles, steals steam bubbles and falls asleep under kettles. Put out a dish of cooling water to make a friend. A wet path to a pool lets it return home. Makes three tentative flops before a great jump.
- Piston limpet. Broad mineral mouth with a fan of feelers. Moves during exhalation and anchors during intake. Glazes raw ore and eats iron salts. Leave a rusted nail on a quiet stone to reveal a seam. Frightened colonies shut valves. Offer a safe alternate pressure path.
- Turnleaf. Forest glider made of two apparently separate leaves tied by a single cord. Sails over sleeping animals, shakes free spores and shelters eggs. Predators track its descending pollen. A dark canopy lures it away from a vulnerable nursery. Each gentle landing sounds like an envelope closing.
- Milk kite. A floating translucent throat carrying three tiny satellite bladders. Young gather in the glow of shelter. Adults skim condensation before rain and drag a thread of fog where they go. Gives a whistle when a vertical shaft has an updraft. A friend cools exposed crops.
- Cartographer snail. Flat shell like a spool of punched tickets. Repeats successful journeys and carries a pollen line across its back. Finishes loops slowly during a player's absence. Stops at salt. Its memory can disclose a hidden source even after the player forgot the way.
- Bridle. Long canopy animal with ferns as false feet and a mouth under the fifth arch. Browses the upper leaves, then sleeps stretched across gaps. Taps with each toe before moving. Feed a fallen pod or take the long way around. Can become a bridge by consent and announces departure with an unmistakable lift of every frond.

### Pressure, combat and improvised tools

Make a sparring yard out of hanging ladles. Teach telegraphs and weight without any loss. Use fixed simulation timing, readable anticipation, damage on swept contact, a per-swing set of impacted targets and finite recovery. A pole shove winds up 150 ms, strikes over 100 ms and recovers 220 ms. Deal one posture, knock a small animal back 0.7 m. A heavy iron head takes 430/140/480 ms and delivers four posture plus two health damage. A soft cap turns health damage into a longer stun. A hook redirects a charging target toward soft ground with a 260 ms preparation. A sidestep travels 1.45 m in 280 ms, with a clearly animated safe middle 115 ms and 350 ms recovery. Buffer one command within the last 120 ms. Remap, hold-charge, release and tap-toggle options. Reduce hit stop from 45 ms to zero on demand. No unbounded stun chains.

The awl prowls for 1.8–4 seconds, narrows its eyes, scrapes once and holds for 0.85 seconds before springing up to 4.2 m in 0.4 seconds. It cannot turn more than 12 degrees after committing. A miss exposes its side and leaves it winded for 1.5 seconds. A successful strike costs two ordinary petals and grants a 1.3 second damage grace interval. A large stunned animal can be helped, evaded or injured. Death changes food availability and subsequent territory. Keep consequences visible without moral labels. Important obstacles always have other solutions.

Place two anchor objects, preview the affected shape and attach one trigger. A reed trip line with a cup makes an alarm. A reed line and a soft cloth make a slowing sling. A bent sapling and a pod make a scent flinger. A heated tile and brine make a short steam screen. A tin wheel, two weights and a cord deliver a mechanical signal. A moss mat over loose gravel quiets a route. A luminous fruit in a cage moves a swarm without harming it. Let clever placements affect the same perception and physics used by creatures. Signal-safe camp mode disarms harmful devices near the household. Give a dismantle refund and a visible owner marker. Residents test escape routes after each placement.

### Body language at a glance

Split a creature's attention into gaze, feet and breath. A feeding hunter can look at Purl without committing its feet. Once both feet and gaze point at the player, speed up the small pulse of its throat. Silence precedes the known attack. A curious herbivore opens its ears first, investigating the offering only after the player has stepped aside. A frightened juvenile follows the oldest familiar animal, remembers a safe left turn and can decide to try it again next season. Use the same action vocabulary when a companion meets a former predator. These tiny anticipations make an ecosystem comprehensible on a muted phone.

### The pressure mine

At the gate borrow a light, a pick and a reusable air bladder. Bring the station pole. Loan a hook and a rod at the Ward landing. Keep loaners until returned, replace a lost one by invalidating its old ID, never require a deposit. Ore bodies have three authored fracture silhouettes plus rotated variations. Read a seam by moving light across it, strike the thin side, then redirect force along the split. The best hit produces a clean lens-quality chip, a wide hit ordinary scrap, a missed hit dust and a more legible outline for the next attempt. Repeated basic hits will work. Never destroy a critical deposit. Let alternate accessible controls cycle between marked positions. Heavy strike contact includes 40 ms of pause, then the crack races past the contact by 90 ms. Separate sharp, wooden and low ceramic resonances.

A 22-second vent cycle uses 7 seconds intake, 3 seconds warning, 5 seconds gust, 7 seconds settling. Loose papers and three vanes show the state. Safety niches every 8 m. An open pressure bypass freezes a safe crossing for the first descent. Later introduce an opt-in deep shaft with multiple staggered pumps, fossils, pressure crystals and a shortcut lifted by the removed weight. Maintain a return bell operable with one hand. Never force a timed spasm of taps. A particularly good ore break should make the player want to hit another rock just for the sound.

## 12 / Weather, loss and One-Way Ticket

### Forecasts

Model fronts across the connected regions. A front has ID, arrival times, intensity curve, moving wind, rainfall, surge, runoff delay and aftermath. The current in a channel depends on upstream events. A sunlit district can flood from rain elsewhere. Keep a coarse water budget, with drainage between cells and conserved amounts aside from sources and sinks. Apply wetness to plants, footing, soil and shelter. Make the storm first visible as a distant moving wall, then a lull, curling leaves, an exodus of animals, cold light, roof sounds, individual splats and finally a broad sheet.

Schedule a calm first night. Show a garden shower on day two and a gentle rising stair in the Ward before the first major event. Later alternate fronts with dry gaps. Telegraph destructive conditions at least one game hour ahead. Also require 75 active seconds of escape opportunity for an exposed player. Use the later threshold. If calendar speed rises, keep the refuge path open until the active warning expires. Rest and travel may cross the warning only to a verified safe arrival, with confirmation of any missed event. Priority treatment at the closest safe refuge. Give storm warning in vibration where supported and a visible gutter signal independently of sound. Front envelopes can last several days. Local lethal pulses are short. Offer a predictable high route or a dry locked-in shelter with time advance. At high water, float some platforms onto normally unreachable sills. Reward weather curiosity.

Timely actions create different stories. Neglecting a shared meal can produce a wrapped parcel. Missing the first migration can leave a last juvenile. A dangerous optional vein can seal until next season. A departure can be permanent. Signal the people affected, exact risk and latest action via an understandable clue and a journal entry. Major outcomes require explicit confirmation or an announced window the player has encountered. Critical information has another source. In gentle mode use reminders and a rest-until opportunity with low stakes. Preserve full story access in every mode.

### Five ticket types

Hearth. Aggression 0.22, pressure damage 0.4, drops 1.45, hunger 0.45 and warning lead 1.7 times normal. Curious predators, nonfatal storms with prompt evacuation, no dropped belongings. Story consequences can still follow chosen decisions.

Wanderer. Conventional factors all 1. After ordinary defeat wake in the nearest occupied or dry shelter. Leave a satchel holding up to 20 percent of gathered common expedition goods at a safe edge with a route sketch. Keep gear, seeds, payments, story accessions, equipped items and anything from before departure. A courier can bring it home next evening without charge.

Wild. Aggression 1.38, damage 1.4, drops 0.8, hunger 1.35, warnings 0.9 above the minimum. Up to 35 percent of expedition commons in the bag. Real scarcity, harder routes, more predators using terrain. Rescue recovery remains available. A second fall must not destroy the first bag.

Custom. Expose aggression 0–1.7, damage 0–1.8, resources 0.7–2, hunger 0–1.6, storm intensity 0.3–1.55, day speed 0.5–1.6, losses 0–40 percent, deadline assistance, aim and timing assists. Changes apply prospectively and are recorded for comparison. Hearth, Wanderer, Wild and Custom may interchange. Do not link quality of art, access to the film or emotional worth to difficulty.

One-Way Ticket. New journey only. Use aggression 1.7, damage 1.8, resources 0.7, hunger 1.6, intensity 1.55 and day speed 1.6 outside protected timing. Use the 75-second minimum with the calendar warning above. Tighten optional deadlines, preserve minimum fair warnings. No respawn, voluntary reload, manual backup import, rewind, mode conversion, spectator-to-play or second live copy. Accessibility, input, presentation and reading controls remain available. Explain clearly that a single life ends the journey, with a second deliberate confirmation. No permanent loss of other journeys or profile achievements.

Apply warnings to a nominal 90 active seconds with the floor above. Use 1 for unspecified multipliers. Scale common bonus drops with a saved fractional carry. Exempt guaranteed stock, protected specimens and base harvests. Accumulate damage in hundredths of a petal. Show a partially emptied petal. In driving rain or freezing wind build exposure from 0 to 100 in 60 active seconds, half rate with insulation. Warn at 60. Dry shelter removes 10 per second. At 100 apply one scaled petal per 12 seconds unsheltered in Wild and One-Way, fatigue alone in Hearth and Wanderer. Offer this switch in Custom. Sitting dry recovers one petal per ten seconds. Defeat in Hearth returns Purl safely with all belongings.

### A ticket may be punched only once

Use IndexedDB read-write transactions, a stable run ID, revision counter, lease and a single authoritative head. A save is a continuation. Claim and consume the prior continuation in one read-write transaction when starting. Immediately write the equivalent active state at a new revision, never delete the only valid state early. Synchronize tabs through a per-run Web Lock where available plus revision checks in the transaction. Refuse stale ownership. On ordinary quit create one resumable head. Keep a bounded recovery journal for interrupted writes, invisible as a player choice. On crash resume the newest committed legal point automatically. Prevent rolling a known outcome again by committing the action's consequence with RNG cursors before showing it. Do not rely on unload callbacks.

When lethal damage resolves, atomically set status to memorial, invalidate all play leases and continuation tokens, freeze film facts and finish eligible profile awards before the death animation. A crash or kill during the animation must reopen the memorial. If local writes fail, stop at a visible safe boundary, explain the issue and retry. Never let a storage failure silently destroy an expedition. No promises of tamper-proof local software. Warn that clearing browser data, private mode or storage eviction can erase local progress. Explain local scope honestly. Keep a distinct profile namespace for unlocks. No world state leaks into a fresh player or another slot.

The death film lasts 45–90 seconds. Use the last saved shelter image if there is no ordinary touch. Begin with the last ordinary thing touched. Show the weather over an empty platform. If possible pick one creature and one place actually helped. A journey with no such record uses the plant as it was and the warm mark under the bench. End with a slow change of light in a room that remains after Purl. No triumphant failure sting. A spectator can revisit a frozen world in a disposable visual copy with ambient animation, never advance the canonical run. At a successful ending let the player retire to memorial voluntarily or continue under the same single-life rules. Preserve the completed film separately either way.

## 13 / An expedition beyond the authored map

### Two kinds of permanence

Retain the authored geography, narrative landmarks and invariant room. Generate routes, terrain, encounters, tributaries, shortcuts, resources and social requests between fixed places. Outside this belt grow a frontier on demand with no designed final ring. A fresh journey by the same seed reconstructs the original baseline. A different player on that seed inherits no tended fields, pet names, achievements unless intentionally sharing the local profile, triggered scenes or relationships.

Derive distinct addressable streams for topography, edges, plots, microdecoration, encounters, ecology, weather, stories and music. Use a documented deterministic non-security PRNG with stable integer behavior and test vectors. Derive keys from generation version, normalized root seed, stream name and absolute coordinates or persistent entity IDs. Use floor division at negative coordinates. Changing a paint stroke must never move a door or change weather. Sort sets before drawing. Save all simulation cursors and discrete outcomes. Never call an unseeded random source for game state.

Represent each frontier cell by a 50 m square, divided into 80 samples per axis at 0.625 m. Give it an explicit border strip snapped to the shared metric. At far distances use integer cell coordinates and local floats, rebasing the Three.js scene near Purl. Store a compact discovery graph, sparse world changes and authored event logs. Dispose cells outside a bounded neighborhood. Reload the same edges and deltas on return.

### A constructive generator

1. Assign each neighbor pair a shared unordered edge key. Derive matching port positions on the 80-sample border, grade, water surface, path type and egress. Both sides must read the same port contract, even when generated in inverse order.
2. Guarantee a spanning backbone. For each nonzero cell select a deterministic parent among neighbors whose Manhattan distance to home decreases by one. Open that edge from both sides. Use additional edges and rare loops for route choices. Cluster authored entrances around fixed safe ports. Prevent accidental bypass of required discoveries by making story tools change available verbs instead of enclosing entire biomes in invisible walls.
3. Sample continuous low-frequency fields for height, water, substrate, temperature, human ruins and canopy maturity, with compatible values at borders. Choose two neighboring families and one intrusion. For example, folded white salt vaults beneath a drifting forest crown. Limit simultaneous focal structures. Increase scale, behavior and color divergence gradually in outer rings, clamp survivability and avoid endless enemy health inflation.
4. Reserve an arrival apron, primary landmark with a view, at least one visible path leading onward, an optional loop, ecological territory, a resource pocket and shelter. Stitch a collision-aware route between necessary ports before decoration. Cover gaps with authored bridge spans, lifts and shallow switchbacks matching the regional language. Budget clear route width at least 1.6 m, safe rise max 0.26 per step, head clearance 1.4 m, and a 2.5 m refuge landing. Test swept volume. A doorway on a map can be impassable in the game.
5. Pick a room grammar by local question. Crossing, pursuit, husbandry, acoustic puzzle, garden ruin, fallen conduit, moving shelter, service station or high access. Each module has entry conditions, two exits or one indicated cul-de-sac, camera anchors, water states, placement masks and at most one primary collectible. Provide at least three authored arrangements per grammar. Never chain two forced pursuit zones without shelter.
6. Furnish by cause. Water supports ferns and crabs. Bends collect drift. Rail guards show repeated repairs. Animals trample grass near nests. Sample blue-noise clumps with exclusion zones, then hand-designed edge patterns. Keep the entrance view and path free of accidental high-contrast distractions. Integrate at least one environmental clue and a simple surprising interaction in every major cell.
7. Validate locally with navigation, shelter and resource checks. Retry only the failing substream with attempts 1 through 6. On repeated failure carve a guaranteed maintenance gallery linking all required ports and a safe shelf. Keep all shared seams fixed. Validate the replacement. If even that fails, reject the candidate before publication, keep Purl on the last safe apron and substitute a pretested port adapter with a dry bypass. A failure here blocks release. Record the failing seed and cause. A fallback is playable content deserving the same materials and lighting as the rest.
8. Load committed deltas only after rebuilding the original base for that generation version. Reconcile removed structures, actors and shadow masks. Place Purl at a verified accessible anchor on migration failure, preserve inventory and show a repair notice. Never regenerate an incompatible world silently.

### Nine little layouts to elaborate

Crossing. Put the safe exit directly in view across a gap. One branch winds down to a raft tow, another rises toward a counterweight. A middle branch finds a third solution in a resting Bridle. Variants change elevation order, handrail position or give a submerged return.

Pursuit. Split a central scent bed with columns. A large hunter can round the sides. Small animals take the central drain. Expose a knock lure, a steam bath or a silent edge. Tease the predator as a reflection before entry.

Husbandry. An abandoned nursery tree has three dry troughs. Divert dew by turning a leaf, use a cistern or plant wet cress in the siphon. The first return visit reveals different species according to the trough filled.

Acoustic puzzle. Three hanging lids, two shadows and a deep line. Compare a scratch marking to which lid quivers. Ring the correct return interval by hand, through a wind vane or via an accessible auto-sequence unlocked by observation. Open a seed box and a shell-lined tunnel.

Garden ruin. Keep four square beds with one already engulfed by an unfamiliar species. Replant, extract a sample or invite pollination. A kitchen, hatchery or memorial layout changes what it means to take the last viable plant.

Fallen conduit. A cable feeds a lift, an occupied brood lamp and a grain mill. Choose two, craft a bypass or wait for a pressure peak to operate all three. The missing third has an alternative crossing or social solution.

Moving shelter. A canopy glides on an old rail. Safely follow its shadow, anchor it to a step or relay shelters with a harvest cloth. Always provide an additional permanent chamber at the far end.

Service station. A forgotten household left a working pump and an idiosyncratic tool rack. Arrange the tools by worn outline, match repairing materials or follow the pattern on a local animal's shell. Earn one remote home connection.

High access. An updraft exposes a distant view of previously explored districts. Repair a sight tube, ride a cage or release a floating kite to map the horizon. Orient the map from real world coordinates.

### Acceptance suite for world generation

Write a runnable headless command with a short developer sample and a full release suite. Use project-local code and an existing test runner or native runtime assertions. Test actual generated collision data and transition actions. Store seed, version, coordinates, pose, water phase, inventory, failed rule, deterministic replay command and a tiny map on failure. Preserve minimal regression fixtures. Run the full 1,000 seeds if tools allow. If fewer ran, give the real count.

- Set A. Seeds 0–999, all story districts, two variable approaches, 16 sampled frontier cells per seed including negative and distant coordinates. Use all combinations of x in {−100003, −1, 0, 87} and z in {−51, 0, 1, 99991} in a frontier grid whose zero is the outbound apron. Add empty input, accented text, long seeds, boundary integers and 16 fixed regression seeds. Compare two independent generations and different load orders. Canonical content records must match exactly.
- Set B. Every required port matches the neighbor's position and height within 1 mm, water direction and type. Traverse each direction in both load orders. Test diagonally adjacent cells and a return from a far rebased origin. No seams that trap feet, no duplicated story door, no missing exit.
- Set C. Breadth-first search over location, capabilities, time band, water state, accessible shelter, inventory class and story flags. An acquired tool persists. A consumable is expended. A shelter can wait for the next reachable weather state. Enumerate alternatives for broken ferry, missed herd, solitary household, unraised flag, lost bag and every water policy. Reject key-behind-lock, irreversible required softlocks and inaccessible low-pressure routes. Prune dominated states explicitly. Complement this abstraction with actual motion replays.
- Set D. Before needing a paid resource guarantee a renewable supply or free equivalent. From the start reach seed, water, shelter, food, heat and repair stock without combat. With 0 washers and bare tools reach the finale through reachable actions. Verify at least one safe place within 45 seconds walking cost from every required exposed segment at warning time. Check high, low and rising water, all four vent phases and all four migration outcomes. A route reachable only through a predator's personal space fails on Wild.
- Set E. Physics probes sweep the actual capsule across ramps, steps, under bridges, around shutters and onto moving platforms. Replay 25 seeds with automated movement, real interactions, sleeps and reloads. Detect a stall after eight seconds of commanded progress without expected state change. Exercise dropped frames, 30/60/120 Hz and multiple viewports. The player can turn and leave every doorway.
- Set F. Count ecological populations, occupied nests, shelters, exits and food capacity. Run 30 days on 100 seeds with no player, then 30 days with a harvesting script. No negative amounts, duplicated actors, infinite feedback, irrecoverable absence of a needed role or runaway memory. Inspect resource distributions and revisits. Flag if one template exceeds 35 percent of independent cells or if fewer than 95 percent of the 1,000 frontier route signatures differ. Define one signature per seed from the ordered port graph, route grammar IDs and traversable height bands of the same 16 sampled cells. Exclude seed values, raw coordinates, cosmetic variation and invariant assets from diversity scoring.
- Set G. Move across 1,000 cells, returning to a built home every 50. Sample active draw calls, heap where available, resident cell count, serialized delta size and latency. No monotonic GPU resource growth after cache warm-up. Fallback rate target below 1 percent. A single unreachable required scene fails release even if the statistical targets pass.
- Set H. Deliberately inject a blocked apron, duplicate migration ID, missing cast, reversed port, wrong sill height, hidden lock, impossible optional drain, inaccessible chair and missing fallback route. Demonstrate that the suite rejects the invalid cases or repairs them before admission. A test which passes when its invariant is deliberately broken is unfinished.

## 14 / Engineering for a very small hand

### Project shape

Create discrete modules such as app, sim, content, world, actors, render, input, ui, sound, story, film, export, persistence, tools and tests. Keep engine-facing objects out of saves. All user inputs, including AI test drivers, produce the same commands. Simulation accepts a tick and commands, mutates canonical state, publishes domain events and produces a read-only render snapshot. The renderer interpolates previous and current snapshots. UI reads projections. The editor consumes shots, never drives the live save. Do not build a bespoke general engine instead of the game.

Use a fixed 60 Hz actor step with swept collisions and local broad phase. Interpolate visuals, step strategic systems on their own integer boundaries and retain remainder. Limit catch-up per render. Suspend safely on hidden tab, context loss, screen lock, controller loss during risk or OS interruption. No giant delta on resume. For millisecond actions keep exact elapsed durations and sweep across the intersection of each tick with its contact window, including windows that open and close between display frames. Purl uses a capsule roughly 0.21 radius, acceleration and swept slide. Use support IDs to distinguish layers, a downward foot query, short step-up, slope cap and dynamic platform velocity. A navigation request must know which floor the user tapped. Show a fading ring on that exact surface. Cancel a route on manual input or a newly noticed lethal route.

Minimum save schema includes schema and generation versions, slot ID, seed, revision, mode and restrictions, local calendar, weather queue, stream cursors, input-independent player state, inventory and provenance, skill progress, chunk deltas, homes and utilities, soil, creatures and cohorts, schedules, known clues, story graph, action commitments, camera anchor, event ledger and film references. Keep UI preferences separately. Use transactions for transfers and structured migrations with old fixtures. On corrupt data preserve the failed blob and offer recovery of the same normal journey. Provide ordinary slot rename, new, copy if allowed, export/import, delete confirmation and a clean empty profile. Names are local labels. Never use them as code or unrestricted path components.

Save the active tick, sub-tick remainder, pending command IDs and contact phases, room sample index, next daily events, flock state, warning time, reservation IDs and reward receipts. Restore by ID before enabling input. Save after decisions, transfers, shelter arrival and explicit quit. Checkpoint ordinary movement at least every five active seconds. In One-Way also commit every exposure threshold, hit and hazard commitment before presenting it. A promise resolving on a single database request does not prove durability. Wait for the transaction to complete. Pause safely if durable storage is unavailable. Offer a clearly labeled ephemeral ordinary journey only by consent.

A lease carries an owner nonce and generation. Without Web Locks, use a renewable heartbeat with a bounded expiry. In one transaction verify ownership, generation, revision and playable status, then update the head and any profile receipts together. Reject stale writes even after a tab wakes from suspension. Recover the latest committed head once after lease expiry. Never let an old journal entry override a memorial. Validate normal imports for schema, bounds, allowed IDs, size and finite numbers before creating a fresh ordinary slot. Reject malformed or restricted payloads without touching the original. An import cannot award badges, manufacture a second completion for the same seed or overwrite an existing slot.

### Controls

Keyboard. WASD or arrows move, Shift run, E use, Space evade, E also hops at a marked lip, primary pointer or X use tool, secondary pointer or C inspect, [ and ] cycle targets, Q tool wheel, R turn building, F flag or signal, I bag, J journal, M map, Esc back or pause. Wheel zoom under limits. Avoid capturing typing in fields. Keep focus outlines and restore focus to the invoking control on dismissal.

Gamepad. Left stick move, right stick look within the authored composition, south use, west tool, east evade or cancel, north inspect, left bumper wheel, right bumper target cycle, triggers rotate in planning, right trigger charges a heavy strike in play, D-pad quick items, menu pause, view journal. Respect dead zones. Support full navigation, rebind, glyph swap, hotplug and held-button suppression when entering a menu. Never rely on hover.

Route inputs by visible state. A system dialog has priority over the wheel or journal, which take priority over planning or Director, which take priority over play. Back closes only the top layer. Flush held inputs on transition. Each command has a semantic name, enabled reason, target and bindable equivalents. The journal opens bag, map, plans, settings, Director and Film room on every device. Show an accessible pause tab on touch. Menus support directional focus, confirm and back.

The Use command handles hopping, talking, pickup, signaling and other labeled context actions. Tool operates the selected item. Tap for light work or a shove. Hold for heavy, preview at 300 ms, release to commit, with toggle equivalent. Evade cancels an uncommitted wind-up. Keep the inspected item distinct from the equipped one. Offer a labeled action list on Inspect for verbs outside the shortcuts, including rig anchors, stealth, feeding, rest and hand pollination. Supply a run toggle and target cycle on all devices. With no pointer, hold Tool and step along the highlighted row to extend it, release to apply, Back to cancel. Offer select-start, select-end, confirm as a one-contact alternative.

Touch. Use pointer events, pointer capture and explicit cancellation. One tap on reachable ground requests a route. A tap on an object previews intent or performs its safe verb. Long press 360 ms reveals options, canceled by 9 CSS pixels of drift. Left drag beyond 12 pixels creates a floating movement disk with 48 px travel, variable walk and run. Keep an optional fixed base. Right thumb has context action, tool and evade with a fourth temporary action when carrying. Give audio, shape and optional haptic feedback. Never require three simultaneous contacts. Two still-unclaimed ground contacts can enter pinch zoom and limited twist. A stick plus an action button stays independent. Cancel any pending tap on entering a gesture. Touch plus mouse must not issue duplicate actions.

Assign each pointer one owner at down. Priority goes to UI hit areas, then a targeted bed or inspection surface, then ground. A 9 px drift cancels both tap and long press. Until the movement disk threshold is crossed, do nothing. Lock to the first recognized drag. A second contact cannot change a bed preview or grab a held stick. Suppress synthesized clicks after handling pointer activation, keep keyboard activation working and restrict touch-action suppression to gameplay surfaces. On cancel, lost capture, blur or layout change discard uncommitted gestures and require fresh presses. Finish an already committed contact exactly once.

Use a 48 CSS px minimum target on phones, aim 56, 8 px gaps and safe-area padding. Provide handedness mirror, adjustable opacity, drag reposition, size options and a reset accessible outside the custom layout. In portrait move elevated interactions away from the lower thumb area, slide the camera to keep the target visible and provide a one-tap next-target button. In landscape keep the horizon clear. Touch scrolling in inventory must not swing the pole. Pause on interrupted gestures. Restore correct dimensions after rotation, browser chrome resize, virtual keyboard, tablet split view and fullscreen exit.

Drag a garden row and show numbered ghost placements, total water cost and endpoint. Release on the bed commits the affordable preview exactly once. Pull off to cancel. Only the Undo button reverses a confirmed placement in planning mode. For mining, a movable magnified inset floats above the thumb. Tap or scan a marked facet to aim, then use Strike to commit. Hold for repeated safe work, with a clear release and no timer on the default seam. Construction uses an offset ghost, rotate arrows, cancel and explicit place button to avoid finger occlusion. Offer one-handed tap navigation with sticky tool, large action strip and optional auto-facing. Play the entire story and film export without a keyboard.

### Quiet UI and accessibility

Use a small crescent clock, current tool silhouette and only relevant resource or danger cues in play. Let the ink dry and fade after changing. The rail ticket is the save indicator. One journal combines local map, requests, plant and field notes, recipes, household plans, settings and the gallery. Use real readable text with high contrast backed by a calm panel. A drawing can expand into a navigable explanatory text. Keep in-world writing fragmentary. A beginner should never wonder which button closes a page.

Support text scaling 80–200 percent with reflow, high contrast, reduced motion, reduced flashes, color-dependent patterns, mono mix, dynamic range modes, music/effects/ambience sliders, captions with direction and speaker, optional sound descriptions, hold/toggle, remapping, aim support, auto-timing after understanding a puzzle, time easing and pause. Set a conservative flash budget and avoid strobes. Ensure correct locale formatting, fallback fonts, keyboard navigation, accessible HTML controls and screen-reader labels for UI. Do not overstate full nonvisual gameplay without testing. Add an interactive practice corner with no failure cost.

Test at 320 × 568, 390 × 844, 844 × 390, 768 × 1024, 1366 × 768, 1920 × 1080, 2560 × 1080 and 3840 × 2160. Exercise iOS Safari and Android Chrome where genuinely available. Report emulated separately from hardware. Use a secure context or localhost for features that need one. For mobile provide an offline-capable local build, a manifest, versioned shell cache and documented secure first-load options. An existing trusted HTTPS development setup or device-local serving is acceptable. Do not expose a server publicly or tell people to disable browser safety. Cache no huge soundtrack by default. Keep a compact playable set or procedural score.

Verify two offline cases. For desktop start a loopback server from a complete local distribution with the outside network disabled and an empty profile. For mobile use the documented trusted origin for first load, cache the complete playable core, show readiness only after validation, close and reopen without a connection. Keep the same origin including port for later saves. Do not promise a first visit to an uncached remote address offline. Version caches separately from IndexedDB. Keep the prior shell until the new one is complete. Offer upgrades between sessions. Never purge saves or fetch an unapproved dependency to fix a cache miss.

## 14A / Controls in pictures

Use these five generated UI concepts as visual references. Build real Three.js scenes and live controls. Never use a screenshot as a scene, button atlas or collision map. The text governs interaction, anatomy, proportions, safe areas and accessibility. Reinterpret any inconsistent detail accordingly.

### Plate 01 / Water a row

Landscape touch  /  The Last Platform

![Water a row](references/controls/01-Water.png)

Frame the hands, the plant and the nearest verb. Leave the upper middle for the view down the tracks. The scene shows an established greenhouse, not the cold state of the station at the start. Make the highlights on the seedlings respond to their actual moisture.

Thumbs at rest — Anchor the stick around 12% across and 77% down. Put Water near 91%, 80%, Tools above-left and Evade below-left. A 104–132 CSS px stick, 68–84 px main action and 48–56 px satellites are sensible starts. Clamp to safe areas and allow the whole cluster to mirror. Hide the label after use, keep the silhouette. On a small screen simplify ornament first.

A single pour — Tap Water to deliver one charge to the bracketed square. Drag along the bed to preview a run. Use solid corners at the ends, one dot per affordable pour and a dry break where water runs out. Release over the bed to commit once. Pull away to cancel. Animate the can at contact and darken soil in order. Preserve a close planted target even if the projected plant sways.

Other inputs — Use the primary tool command with pointer aim, or gamepad west with a selected plot. The crossed fork-and-trowel UI button opens the tool wheel. The starter dipper uses the Watering can slot. The journal pauses play. The clock previews the day's events. Derive its hands and digits from one actual clock.

Prove it — With two charges drag across three dry cells, backtrack, then release. Exactly two cells change, each once. Cancel mid-drag on the next run. No water leaves the tank.

### Plate 02 / Read a fracture

Portrait touch  /  The Lungworks

![Read a fracture](references/controls/02-Strike.png)

Put the target on the ore and its magnified image above the finger. Keep Purl's head, the landing and the warning vanes unobstructed. Let violet hold the scene together and reserve a very bright yellow for the seam.

Aim — Tap a marked facet or roll a thumb over the vein. The diamond locks to the nearest valid junction. Show a live 2× view in a lens 28–34% of viewport width. Flip it away from screen edges. Both diamonds use the same surface point. The lens never receives pointer events.

Strike — The reticle button cycles facets without swinging. Strike commits the selected facet. Apply one hit on contact. A held press repeats only in safe work mode. Evade cancels an uncommitted swing. Lift the pick, carry the weight through the arms and let dust arrive late.

Alternatives — Offer one-handed focus scanning, previous and next by keyboard, and right bumper target cycle. Replace the reticle with Tools on leaving the rock.

Prove it — Begin a swing, rotate the phone, lose focus and return. No stray repeat. Keep the same facet if valid. A completed hit cannot pay twice.

### Plate 03 / Put a pier on the water

Construction  /  Phase three

![Put a pier on the water](references/controls/03-Place.png)

Move the camera high enough to see the connection to land. Keep the proposed structure unlit except for a mint outline and a faint painted preview of the roof. Here the shore, ripples and submerged footings remain visible through a ghost. Match the actual 2 × 4 footprint from chapter 10. A preview lantern cannot light the world.

Move without spending — Open a plan from the journal. Pause time and replace movement controls with this strip. Pick up the ghost anywhere on its footprint. Project an offset point above the finger to the chosen surface. Releasing leaves the plan ready for inspection. Show a dotted line to the nearest compatible dock socket and an arrow for the entrance.

Four distinct actions — Cancel discards the current ghost. Undo reverses the last placement in the current planning session with its exact resource delta. Rotate turns a quarter turn around the land socket. Place consumes two ropes and two braces in one transaction after rechecking the shore, clearance, access and stock. Repeated clicks on the same confirmation do nothing.

Invalid placement — Use broken diagonal hatching, a crossed cleat and a specific remedy such as “Move one square closer to shore.” Keep the reason reachable even while Place is inactive. Keyboard R rotates and Enter confirms. On a pad use triggers and south. Keep actions grouped in two rows if necessary.

Prove it — Turn the pier toward a blocked step. Confirm is disabled. Correct, place, undo, rotate and place again. On reload find one pier, one valid route and one debit.

### Plate 04 / Change tools by feel

Gamepad and keyboard  /  The Drowned Ward

![Change tools by feel](references/controls/04-Tools.png)

The copper rim and enamel wedges belong to the same kit as the touch buttons. Leave the actor visible to the left and one sign of the living world to the right. The most saturated wedge carries focus. Also lift its rim, enlarge its icon slightly and change the accessible name. The illustrated Hook is being considered, not yet equipped.

Learn one layout — Clockwise from twelve use Watering can, Hook, Pick, Hand fork, Flag and Rod. Keep the angles fixed across saves. Locked tools show a small latch with a discovery hint. The fork and flag are two ways of using the station pole. Inventory remains available for tools outside these six shortcuts.

Select safely — Toggle with left bumper, Q or the touch tools button. Pause and capture focus. Ignore stick magnitude below 0.32, enter a sector above 0.50, and tolerate 7 degrees past its edge before changing. Use the D-pad or arrows to move one item per press. A neutral return retains the highlighted choice. Equip with south, Enter or confirmation on the center name. East, Escape or a tap outside cancels. Consume the closing input until released.

Touch and mouse — A tap on a wedge previews it. Tap the center name to equip. Alternatively drag from center to a wedge and release there. A release in the center cancels a drag. Use a compact list with the same order for very large text.

Prove it — Hover on the boundary between Hook and Pick with a drifting stick. Cancel, reopen, choose Hook and close. No accidental cast, attack, tool use or roll occurs.

### Plate 05 / Film the empty third

Desktop director  /  A practice shot at dusk

![Film the empty third](references/controls/05-Director.png)

Keep the flag on the near third and leave a long interval before the light. Show the same painted rain in reflection. This is a composed camera in a detached scene. Keep editor overlays in a separate layer excluded from every capture. The scene can illustrate waiting without deciding who answers.

Three physical controls — Set a 36 mm wide virtual sensor. Lens changes focal length between 18 and 135 mm. Focus moves the sharp plane from 0.3 m to infinity, with a logarithmic near range. Click a visible subject to set focus by camera-space depth. Aperture ranges from f/1.4 to f/16 and affects blur independently of exposure. Supply editable numbers, steps and reset. The illustrated values are a starting experiment. Director uses a perspective camera. Preserve the orthographic play camera and its target on exit.

Mark a moment — Drag the timeline to seek. Space plays or stops. Arrow keys step by frame. K or + Key stores camera pose, target and optical settings on the current frame. A second key there replaces the first with undo. Give selected diamonds an outline. A six-second playhead at 24 fps is frame 144. The camera clock never advances the player's calendar.

Try this take — At 0 seconds hold on the seam in the pole cloth. By 6 seconds find Purl in profile. By 12 seconds widen to 28 mm and bring the lamp into focus. Keep Purl's gaze aligned. Offer a clean preview toggle. Fold sliders into a drawer on narrow screens.

Prove it — Export opens the capability and destination review. Identify the real supported resolution. Render frame 144 by seeking and by playing from zero. The images should agree, with no brass strip, pointer, guide, slider, toast or screen-reader overlay visible in the film.

## 15 / Light, sound and the expensive camera

### Renderer

Prefer the local Three.js WebGL2 renderer with capability probes. Reuse standard materials for incidental surfaces and a small family of custom shaders for painted diffuse, wet stone, plant tissue, shell, water, clouds, luminous fog and final grade. Avoid version-fragile private APIs. Recover from context loss using stable CPU descriptions. Recreate resources, warm critical variants offscreen, resume only after the world is visible. Provide an understandable compatibility notice on unsupported devices.

Compose sky and far painted planes, opaque static batches, animated actors, alpha-tested leaves, water, sorted translucent membranes, low-resolution atmosphere, particles, grade, stable antialiasing and then accessible UI at native resolution. Render to linear intermediate targets where supported. Respect color spaces and alpha. Use one sun, sky and ground bounce, baked directional tint in vertices, a local light grid or bounded light pool, warm cookies for windows and screen-edge evidence for offscreen activity. Contact grounding under feet must survive every tier. No black ink ring around every object.

Batch static geometry per cell by palette and material. Instance clustered small growth, use shared atlas regions with padded mip levels and wind phase attributes. Cache visibility by camera volume and frustum. Use three silhouette-preserving LODs with hysteresis and a painted impostor for distant animals. Track geometry, materials, textures and render target disposal. Load critical input and station assets first, prewarm adjacent art. Give frame timings and quality costs in a local diagnostics panel disabled in release play.

Low. Target 30 fps on modest supported mobile hardware. Start effective resolution near 720p landscape or lower matching aspect, dynamic scale 0.6–1.0, DPR cap 1. Target 130 visible calls, 180k visible triangles, small atlas and shadow decals. Use static bounced color, cheap broken reflections, depth haze, alpha-tested silhouettes and beautiful poses. Keep rain, wet floors, glowing rooms and all vital tells.

Medium. Aim 60 fps or a stable 30 on tablets. DPR cap 1.4, 1080p budget, 220 calls and 400k triangles. One stabilized 1536 shadow map, half-size atmospheric shafts, localized footprints and responsive ripples.

High. Aim 60 fps at 1080p on a capable discrete GPU. 350 calls, 900k triangles, two fitted shadows, bent-normal ambient, dynamic reflection on hero water, translucent leaves, volumetric cones, wind field, temporal filtering if stable. Clamp history at disocclusion and moving ears.

Ultra. Target a visually exceptional 1440p or 4K presentation when supported. Three stabilized shadow regions, near-contact detail, full material variety, luminous airborne particles, half-resolution volumetric integration with depth-aware upsampling, multiple scattering approximation, mirrored moving animals, rain veils separated by distance, apparent translucency of the flag and rolling cloud cover. Give switches with real visible effects and measured costs. Do not treat 60 fps at 4K as guaranteed.

Cinematic. Independent of play tier. Freeze an immutable scene and sample it at chosen times. Default 3840 × 2160, 24 fps. Offer 1080p, 30 or 60 fps where viable, optional 7680 × 4320 with explicit resource estimate. Begin at 8 spatial/temporal samples per frame, offer 16/32 tests, use deterministic low-discrepancy jitter and a 144-degree shutter. Accumulate linear radiance, integrate motion and lens aperture before display transform. Use thin-lens focus around the correct plane for close-ups or a depth-aware blur with protected edges. Do not blur every landscape. Render beyond the viewport when reflections and bloom need it. Keep grain and titles at final resolution. Small, colored halation on clipped lanterns, slight toe to black and gentle highlight rolloff. No aggressive chromatic fringing.

Guard against GPU limits, read back asynchronously if supported, use view offsets for tiles, overscan every tile by the largest filter radius, composite full-frame effects globally or use stable absolute coordinates. Never render one enormous framebuffer just because an output resolution is selected. Prove the seam by comparing tiled and untiled 1080p on a short clip. Profile a 48-frame sample before estimating disk and duration. Adaptive play can lower decoration density, reflections and resolution if 95th percentile frame time misses target over three seconds. Raise only after sustained recovery. Never let adaptation alter simulation or story. Include 30 fps, battery saver and manual caps. Use observable performance to infer sustained overload. Do not claim browser access to device temperature.

### Director's mode

Separate view-only capture from the authored ending. A local toolbar provides free camera, orbit, follow, target lock, roll, camera height, focal length expressed on a 36 mm sensor, depth of field, focus marker, aperture preview, tilt-shift, exposure, grade, time and weather preview, speed, pause, step, keyframes, ease curves, path splines, rule of thirds and safe crop overlays. Copy a shot preset to local JSON. Allow clean stills, timed movie capture and a reproducible benchmark flythrough. All adjustments live in a detached copy. In One-Way Ticket allow Director only on the separate demo, the frozen ending or a memorial. Hide unknown rooms, future weather and live hazards. Opening a toolbar can never scout a playable run. Never transfer captured changes or rewards into play.

Make an actual 36-second showcase sequence from a labeled demonstration world. Seconds 0–6, wet red stitching caught on a thorn with the valley out of focus. 6–11, rise over tiled roofs into the moving shadow. 11–17, track the keelback underneath the floating room. 17–22, mine fracture releasing sulfur-colored dust into a shaft. 22–28, open the aperture over the violet nursery. 28–34, pull back from one supper light to a constellation of player-built dwellings. 34–36, the flag catches wind and cuts to title. Generate a matched Low/Ultra still strip and one genuine captured clip if tools allow. Preserve the demo recipe separately. Never label a prerender as live play or claim an automated showcase is an organic player run.

### Sound that belongs to places

Use an AudioContext resumed on intentional input. Route rain into six textures including sky hiss, close drops, glass impacts, awning patter, heavy gutter and interior drips. Shelter reduces the first while bringing up the roof. Crossfade near walls. Aim low reed air through narrow gaps, a distant pressure transient through deep shafts and a slow wooden hull tone in the flooded ward. Filter through occluders with distance. Pool voices. Reserve priority for pressure, footsteps, threatened animals and dialogue. A directional sound always has a visual signal.

Build a working original fallback score in Web Audio. Write phrase tables in-scale in eighth-note units. Schedule via an audio-time lookahead queue, not a display tick. Voice A is a pair of near-sine partials with an 8 ms attack and a 0.65 second wood decay. B is a breathy filtered triangle with slowly changing pressure. C is a bowed harmonic from two detuned saws through a soft low-pass with 0.45 second attack. D is a short filtered noise impulse through a resonator. Use a modest generated impulse response. A domestic passage can consist of a low D and A slowly passing between instruments with four real notes above, then a space where we hear dishes. Vary articulation, register and rests. Leave room for long unscored sections. Avoid a continuous repeating arpeggio.

### Five melodies with a family resemblance

Concert notation, root D where practical. Numbers in parentheses are eighths. Transpose the gestures as needed. They are original composition seeds. Establish them clearly before deforming them.

- I, watch. D4(3), A4(1), F4(2), rest(2). Muted brass or bowed glass. Incomplete until the last reply.
- II, house. F4(1), E4(1), D4(4), A3(2). Felt keys, clay bells, warm wood. Two players overlap the last two notes.
- III, herd. D3(2), E3(1), A3(2), G3(1), D3(2). Bass reed and frame drum. A shifting accent suggests unequal feet.
- IV, last flower. A4(4), B-flat4(1), E4(3), then a bar of air. One bowed string. Resist the urge to finish.
- V, answer. Rest(3), D5(1), A4(2), C5(2). Water harmonics enter late. A later D answers only if earned.

For the convergence set a 72 BPM pulse, common D pedal and staggered entrances. Interleave I and II while III becomes spaced footsteps. Reserve the flattened sixth in IV for its own bar. Let V come after the expected downbeat. Under the wave drop the bass before the answering gesture, then let a single F sharp coexist briefly with a fading F natural in separate octaves if it sounds tender. Test the actual mix.

### The local recording library

The owner plans 250 separately produced Suno recordings. Support zero, one, partial, full and expanded sets with no network. Use stable three-digit IDs with an underscore and slug permitted. Allocate 001–049 to seven regions in atlas order, seven cues each. 050–073 home. 074–094 weather. 095–119 relationships. 120–154 story, seven per thread. 155–174 danger. 175–190 discoveries. 191–200 festivals. 201–235 film. 236–250 title and special. A production companion may supply written prompts and a draft catalog. The game must be whole without it.

Read an explicit user-selected file set, a bundled owner manifest or a local manifest built by an included standard-runtime scanner. No scanning private directories. Let a user match IDs, audition, correct metadata, disable a cue or restore the procedural version. Filenames never become markup. Store display title, ID, local source, target and measured BPM/key separately, region, thread, intensity, duration, loop points, usable head/tail, downbeats, structure markers, gain, mood, rights/credit notes and export eligibility. Use the supplied catalog fields where present, including targetSeconds for estimates and duration for measured seconds. A blank filename means no recording. Default exportApproved to false. Key selection by ID, independent of file order. Treat all unreviewed external recordings as preview-only for distribution presets. Support an explicit owner clearance field. Never presume a generated song matched its prompt, is licensed or includes stems.

Stream long play files and cache only a few adjacent cues. Filter by eligible place and action, prioritize exact story hits, recent silence, intensity proximity and compatible transitions. Weight down any of the previous six IDs. If candidates are exhausted, allow calm ambience. Set deterministic variation by world and visit. Use 4–9 second equal-power transitions, a diegetic bridge on key clashes and downbeat cuts only with verified beat maps. For cinema, choose a reviewed excerpt by usable duration. Never stack unrelated full mixes as motifs. Recreate motif timing with the fallback score or verified isolated phrases. Keep an original score export switch. Render a 48 kHz stereo mix with headroom, check true peaks if tools permit, aim about −16 LUFS integrated and below −1 dBTP, make no measurement claim without a meter. Captions reflect actual audio events.

## 16 / A small film for somebody who never played

### What the audience must know

A little creature has been waiting for an answer. It builds a home in the meantime. Other lives now depend on what it does. Something precious cannot be saved. The creature must decide what waiting is for. Give a first-time viewer those five ideas in pictures. They need no map, proper nouns, explanation of horticulture, old civilization chronology or game footage. Show an action, a changed condition, then a response. Spend a close-up on the face of someone listening.

The film is an authored dramatic reconstruction from the player's evidence. Save immutable beats as they happen. Each includes event ID, world day, actor IDs, visual appearance versions, verb, target, result, witness, emotional valence, region, time, weather, continuity tags, matching source anchors and a compact local layout snapshot. Keep first and final home, first flag, every irreversible choice, bond milestone, unresolved absences, artifacts carried and last inspection. Record gentle moments as well as spectacular ones. Preserve a trail of what changed. An event budget may evict repeated chores, never the only instance of a story fact. Store the selected edit, source revisions and stable random choices to reproduce the same film.

Ask “How would you like to be remembered?” with My name, My handle and Anonymously. Default anonymous. Free text optional, local only, preview and edit before final credits. Support Unicode names, limit by grapheme count and measured width, escape all markup, skip control characters, do not derive a name from OS, save, profile or account. In a named film set “An expedition by” over their chosen credit. Anonymous films use “An anonymous expedition.” Credit text is a presentation setting independent of the event ledger. Changing it invalidates prior credit frames, previews, segment checkpoints, captions and public metadata in the export job. Rebuild the package in a new folder. Already delivered files remain outside the game's control. Keep the chosen name out of export filenames, telemetry, descriptive metadata and other documents by default. Never reveal a private handle through caption tracks or filenames after changing to anonymous.

### Voices heard only in the film

Keep gameplay dialogue readable with brief wordless sounds. Reserve acted speech for four small moments in the living film. Leave Purl, Fen and Oru without spoken lines. Keep the opening, the chamber excerpts, the final exchange and memorial free of explanatory speech. The chamber's own immutable laugh stays. The story must work in silence. Direct each line as work overheard, with time for a physical response. No narration.

- Cue • 040–042 • kettle.pipe.request • Ilex says “One end, please.” while losing their grip. Start before looking up.
- Cue • 055–057.5 • kettle.today • Ilex says “Well. Here today.” Pause after the first word. Let the offer land, then turn to the bowl.
- Cue • 092–099.5 • III1.shells • Only with Rill's recorded observation, match the footprints to the stained shells. “See how high the shells are stained? That's where the water was when I was small.” A single voice discovers a memory halfway through a practical explanation.
- Cue • 159–163.5 • IV4.drawer • Sedge says “I kept thinking I had another drawer.” Address the drawer, leave air on both sides, hold on the hand closing it. No music underneath.

Use half-open windows within the existing slots. The optional voice/cues.json gives 24 fps frame numbers. Record the event ID only when the speaker actually delivered the line. Require that fact, the correct actor and the corresponding action in the chosen cut. A wedge instead of a helping hand can still follow a real request. Do not infer speech from a roster or a happy ending. An absent Sedge leaves only the drawer sound.

Accept local, consented actor takes by cue ID, take ID and language. Prefer dry mono 48 kHz WAV. Let the owner audition, trim, set gain, choose a public credit and independently authorize export. Refuse a mismatched speaker, unusable duration or damaged file without moving a cut. Give speech its own volume and mute control. Schedule in the same offline mix as the room, duck competing textures gently, trim tails inside each slot. No voice cloning, remote generation or operating-system speech substitutes. With no usable take use the witnessed action and location sound. A witnessed line may still be read in dialogue subtitles. Describe only sounds that actually play. Leave room for silence. Apply the credit and clearance rules of 17 to all performers.

### The editor

Implement shots as declarative records with integer in/out frame, lens, anchor references, optional actor tracks, focus curve, attention target, lighting override, dialogue and cue ranges, required and forbidden facts, pre-roll and fallback. Compile a timeline from an immutable copy. Use 24 fps and 48 kHz as the reference, exactly 2,000 stereo sample frames per video frame. The reference cut occupies [0,8400) and [0,16800000) respectively. At 30 or 60 fps use 10,500 or 21,000 video frames and the same total audio length. Keep integer or rational timing at alternate rates. Shot intervals include start and exclude end. Precompute wind, cloth and motion from a buffered start so a seek, tile or retry gives the same image. No free-running shader time or playing live characters in the film.

Select true alternatives before scoring beauty. Reserve at least one cause and consequence for each thread. Require an action to precede its response unless a deliberate flashback is plainly signaled. Maintain direction across an exchange. Match the scale and placement of a leading shape at graphic cuts. Limit adjacent wides. Use a human-size 35–50 mm equivalent lens for a table, 70–100 for hands, 24–28 for architecture and a long compressed frame for distance. Do not orbit every subject. Test camera rays to subjects and body intersections at multiple frame samples. If a wall blocks a face use another anchor, tasteful cutaway or an authored insert with the true prop. Hand-authored 2.5D illustration layers may appear at selected transitions, with individually painted shapes, atmospheric depth and real movement. Animate a walking subject with connected joints. Never just drag a flat screenshot across the screen.

### The 350-second assembly

Each line gives the exact reference time in seconds and the stage direction. Keep the 25-second cold open and three-second title. At 24 fps this master lasts 8,400 frames. All living variants occupy the same 36 slots. Fit different actions inside their assigned intervals. The death memorial, showcase and publicity shorts each have their own timeline. Keep the score silent through second 25, the first eight seconds of the spare drawers and all excerpts from the Invariant. Leave location sound alive. Treat the first evening as a cold open. The title cuts back to the opening afternoon, marked by the same roof shadow. Beyond that, cut by cause within each story. If two independent episodes occurred in the reverse order, use a clear scene change and the saved appearance for each. Avoid a shared moving prop implying a false sequence. Use a single image to carry a difficult sentence. Do not recite the chapter titles.

- 000–006 • Black to an extreme close-up of an old red seam. A hole lined with daylight closes as the cloth folds. Keep the missing petal and the first loose thread. No new stitches yet. Hear the distant clack of a signal. Keep music out.
- 006–012 • Medium from below the seat. A tiny hand rests beside a flag far too long for its owner. One leg of a bench wears a stack of ancient repairs. Purl checks the time.
- 012–020 • An unbroken wide across the cutting. Raise or touch the pole according to the actual first gesture. For observation show a hand hovering, for refusal show only wind worrying the loose end. Nothing moves on the far side.
- 020–025 • Close on the eyes looking left and right. A raindrop lands where an answer might have appeared in reflection. A kettle begins to sound before the cut.
- 025–028 • Fast title on ink blue. THE RAIN STOPS HERE in warm imperfect lettering with a small red stitch. No other text or studio preamble.
- 028–038 • Match the circular ripple to a gutter above the bench. On the first day there is one struggling plant. Show the actual way water met it. Use cup or gutter according to the first contact record. If the gutter was cleared later, match-cut to its actual day. Never give Purl a pour it did not make.
- 038–049 • Low lateral move with Purl carrying a length of pipe. The opposite end vanishes out of frame. Someone takes the weight, or it settles into the groove Purl used. Let us see the relief.
- 049–060 • The kettle whistles. A bowl drips into Purl's lap. Ilex changes it or Purl turns the bowl a quarter-turn. A repair in close-up. An ordinary little laugh if warranted.
- 060–069 • Follow a vibrating spoon to a cupboard, then cut to a similar glass tongue ringing above a drowned city. Let the hanging orange fabric lead the eye to a moving figure.
- 069–079 • Fen's landing. Reconstruct actual rescue method or late arrival. A stone goes down on a wet ledge. A returning passenger picks another up. Hold on the one left.
- 079–090 • Across days from exactly the same vantage, lamps spread, a ferry returns or a pavilion roof goes up. Cut to a later recorded gesture or the empty socket if nobody raised the flag. Now an absence on the far bank has a shape.
- 090–100 • The roof shadow returns. On the next frame the same shape passes through painted leaves. As the leaves reverse, reveal the enormous body and a train of small footprints.
- 100–112 • Shoot at a young animal's eye height. The service girder descends across its intended path. Intercut Purl at the lever recognizing this. Use the model demonstration if the real crossing was already safe.
- 112–122 • A counterweight rises, a path changes or a rail is left to rust. Show the player's work. One short shot of a familiar helper is worth more than a construction montage.
- 122–132 • Bodies pass the shutter like a train. For an inland herd, use a distant row of humps moving in a mirror of water above a deserted nest. Let the final small footfall linger into quiet.
- 132–143 • Painted cutaway inside a flower. A curl of white paper grows into the impression of a long tongue in clay. The viewer sees two forms that fit together, then only one.
- 143–155 • Show the two tests actually made. Brush leaves dust without fruit. Matched slide marks align. If a moth visited, see from the petals how far short it falls and let it leave safely. Without a visit, match the brush tip to the missing curve in the clay.
- 155–166 • A drawer opens. A nearly identical drawer opens. Widen for hundreds of empty drawers. Use the actual line “I kept thinking I had another drawer” only from a present Sedge.
- 166–176 • Tend the living clone, press the finished bloom or plant a different seed beside the empty stand. If preservation is pending, show the waiting press beside the still-living flower. Keep the frame still and the room audible.
- 176–188 • Match to the sill in the human minute. Play [26,32) twice, hard cut at 182. Bird lands beside the cup, hops twice. Use the fixed room as an objective insert even on a tactile trace route. Never put Purl in an unwitnessed moment.
- 188–199 • Play [36,40) of the room once. At 37.8 on the room clock someone laughs beyond the closed door. Cut to the negative or rubbing Purl actually used. Align the receiver on Purl's back with two marked positions on the drawing.
- 199–210 • The near contact catches. Show the actual mistimed bench attempt, early or late, then the corrected echo. The little drawer opens. Purl tries to find a handle on the inner face of the cast. Let the click carry across the valley. Keep the railway latch red.
- 210–221 • From the far side, see the little house as a warm point. If Oru learned a pattern, the foreground grass practices it. Otherwise use a traveling inspector, an untouched chair or the brine shutter. Honor the run.
- 221–233 • The tiny hydraulic model becomes the actual valley in a layered painterly transition. Show which tributary the player keeps open. The cottage lights below match inhabited buildings.
- 233–245 • Frame the hands at the inaccessible levers. Show help, a timer, a weight or rerouting. Hold silence before the wheel turns and air leaves every pipe at once. If the player chose stillness, hold on the fixed wheel and follow water through the passive bypass.
- 245–257 • A traveling wave. Rain runs through the household channel, a seed case turns, an animal raises its head, a lamp turns in the witness room. Replace impossible subjects with true counterparts. Bring motifs I, II and III into relation.
- 257–268 • Hold a wide matching the opening. Show the intended route and weather. Keep the safety latch red pending inspection reply. Let a foreground door open. The new home surrounds the old bench. No answer yet.
- 268–280 • The clock will reach 6:12. Someone carries a bowl past a single pot. Let the last-flower gesture enter and end unfinished. In a solitary life a warm surface slowly dries under a single cup.
- 280–290 • A hand reaches for the stitched cloth. Purl raises it, passes it to a real graduate who raises it, or chooses to sit. Shoot from across the tracks as in the first scene. No cuts during the primary gesture.
- 290–301 • Hold for a full breath. The far shape tries to wave, turns its gesture the right way and waves again. Use only if earned. A humanlike inspection wave belongs to an actual inspector. With no reply hear a real chair scrape, reveal earned shade or let a wild creature tuck itself out of the rain. A seated Purl receives no wave. The resolution comes from the life we witnessed.
- 301–311 • Close on Purl. The eyes soften. Purl lowers the pole, steps away from a duty passed to another or rests both hands on the bench. Only a cleared route gets the quiet click of the railway latch. Two tiny insects take up positions on the folded cloth.
- 311–320 • Wide from under the roof. A companion slides a bowl into reach or we return to the first plant growing beside the gutter. A draw of breath and a gentle cut to ink. Allow the sound to cross.
- 320–326 • One brief credit. An expedition by the chosen player, or anonymous treatment.
- 326–331 • One line for the game and the verified maker credit if supplied. Acknowledge music with accurate short credit when required. Supply full attribution separately and respect license-specific presentation.
- 331–335 • The unique subtitle and a small ticket impression. Leave the cinema frame clean of URLs and promotional calls.
- 335–350 • Coda. Choose once in this order. For a returned signal show the far chair at dawn with the actual witness's trace. For rest or handover with company show Purl asleep as the clock strikes. Otherwise show rain gather in the open leaves of that first plant, then slip to a smaller leaf below. No invented train, visitor or second first bloom. Fade only over the final two seconds.

### Editorial review

![One platform at dusk with an empty bank, Oru, a visiting inspector or an evening of rest](references/cinema/20-Last-Evening.png)

Read this board as a comparison of possibilities. Match the first empty third against one true outcome. The two answers and the rest are alternatives. Never splice them together to show the art. A raised flag without a reply can also be the final shot of that exchange. The clock, flag holder, actual witness and latch state come from the ledger.

Keep spatial continuity for hairline details such as which side of the pole is patched, where an injury has healed, bowl crack, household keys, which drawer opens and which way the train would move. Carry the old uniform if the player kept it. If hung, take the seam detail from the actual flag and leave the uniform visible on its hook. Preserve homes as they were at each beat. Avoid suggesting deaths for characters who simply moved. A subject excluded by a choice cannot silently appear in a celebration. Place a mended petal in the evening wide and the hand close-up only if repaired by then. Otherwise the gap catches daylight twice. For any optional beat without a matching event, use a present object with a recorded change in the same location and duration.

Provide a film room where the player can preview, replay, choose the credit, regenerate allowed cut variations, set captions, export and inspect chosen soundtrack licenses. Never require them to edit a film for it to work. Use subtitles such as A Place Kept Dry, How to Count a Crossing, The Distance Between Two Hands, What We Watered, Where the Stairs Went or An Afternoon Off according to the most distinctive recorded decision. For solitude emphasize objects and physical results over reaction shots. A compassionate film does not need a full house.

Play the film muted and then audio-only. Test whether the images reveal waiting, care, obstruction, cost and response without a manual. Log unanswered continuity questions. If independent viewers are available ask them what the creature wanted, what changed and why the end mattered. Do not invent viewer reactions.

## 17 / From the screening room to a shareable package

### Rendering is a job with a progress bar

Compile an edit decision list, audio cue list and asset manifest first. Show output size, realistic time estimate, free space when accessible, destination, credits and a ten-second test render. Start only on user action. Provide cancellable chunks, bounded memory, backpressure and restartable checkpoints containing scene version, render settings, frame range and the last verified segment. A canceled export never changes the save. Avoid holding minutes of uncompressed frames in RAM. A 4K RGBA frame alone is roughly 32 MiB. Keep only a few. A full export job key includes edit ID, source and renderer versions, selected rights-cleared audio, credit revision, language, frame rate, color transform and dimensions. Invalidate incompatible fragments before resuming. Include exact audio sample boundaries. Join picture first and encode the continuous mix once to avoid repeated codec padding.

Preferred local desktop path with already available tools. Pipe ordered frames to a bounded local encoder or write numbered stills in segments. Mix audio at 48 kHz from the offline score and verified clips. Use an existing FFmpeg in the documented local helper with arguments passed as an array, no shell interpolation. Encode H.264 high-quality yuv420p BT.709 with AAC stereo in MP4 when supported, fast-start metadata and no private path tags. Convert display colors and range correctly. Reassemble closed segments on aligned frame boundaries. Validate decoded frame count, opening and last frames, color chart, audio channels and sync within one frame at start, halfway and end. Offer higher fidelity masters where available.

Browser path. Probe WebCodecs and codec configurations, an actual supported muxer if already authorized and present, local filesystem features and actual MediaRecorder types before claiming support. A stream of raw codec chunks is not an MP4. If an offline muxer is missing provide genuine browser-supported WebM or MP4 recording with synchronized captured audio at real-time quality, or a local lossless image-sequence plus WAV export and a documented assembly command for a user with an encoder. Use matching filename extensions, an explicit capability screen and playback verification. Never relabel a file or fake a successful export. On constrained devices allow a portable film recipe and all custom source references for re-render on desktop, excluding playable save data. Include clear information about owner-supplied audio needed there.

### A concrete handoff between play and cinema

For an event such as Fen moving the stone, keep a small record with actor fen, object stone.window.01, action set_down, receiver purl, location home.ledge, priorHeld true, state waiting, ticket day, weather, screen direction and the transform of the ledge relative to the door. If the player sells it, append transferred_to_shop and forbid a later shot of the same pebble still at the bed. If a building moved, a past shot can instantiate the earlier wall from its saved assembly ID. A future shot reads the new home.

Compile in four passes. Resolve true participants. Solve spatial placement. Perform the edit against integer cue boundaries. Bake motion and sound into a reproducible timeline. Cache dependency checks by event and asset version. A missing creature model should fail a diagnostic and request a true alternative during development, instead of displaying a proxy in a finished cut. Keep the optional film transfer package free of save continuations.

For a living-credit test, use a shared house, the raised track, a missing pollinator and an answering shadow. For a traveling-credit test, use one open bed, a ferry, a cloudy morning and a courier invitation. For the quietest ending let a bowl of cool water, one straightened handle and an empty platform carry the conclusion. The three edits must still differ with credits hidden and audio muted.

### The release folder

Use a human-readable subtitle slug and unique local expedition number with a random public alias. Keep the expedition number in the local library only. Do not encode dates, device IDs, private seeds or user identity in the public alias. Download separately, together as a folder or via a local packaging tool. Start each export from an allowlist of rendered media and deliberately public fields. Keep unreviewed imported filenames, custom plant and settlement names, local labels, save IDs and machine paths out of pictures, links, sidecars and embedded metadata. Only include export-approved audio in the shareable cut. Include the cast take IDs, timing, permissions and credit revisions in the private job key. Replace uncleared dialogue with the silent version of its shot before mixing. Rebuild credit, captions and sound descriptions from the new cut. Never export audition audio, consent forms or private performer names. Offer a procedural replacement automatically. Never publish. No hidden tracking links or mandatory marketing.

- Film.mp4 or the actual supported container. The complete film, including short credits.
- Thumbnail.png. Compose a YouTube thumbnail at exactly 1280 × 720 in sRGB. Give the player three materially different treatments to choose from. Derive from the actual run and select one well-composed default.
- Poster.png. A 2400 × 3600 portrait theatrical composition with breathing room for a title, miniature subtitle and a single line of verified credit.
- Title.txt and Description.txt. Editable UTF-8 metadata built from true player events.
- Credits.txt. Complete user-approved attributions, licenses and music identifiers. Respect anonymous choice.
- Captions.vtt and Captions.srt. Real timings and optional descriptions of significant sounds. Export chosen interface language if localized. Preserve the canonical game title and tag.
- Stills. Twelve high-quality original frames across locations and emotional scales. Avoid near-duplicates and extract clean images without overlays.
- Trailer. A 28-second 16:9 re-edit. Give the first two seconds to an unanswered bell, five to the flag, six to the creature and the mine, six to community, five to an enormous storm and four to a readable title. Hide final answers.
- Short. A separately blocked 22-second 1080 × 1920 vertical film. Open on a hand gripping one end of a long pole. Tilt to reveal a tiny owner, then pull back to reveal the impossible building. Finish with one returning ripple and the title. Keep essential faces away from the bottom quarter and rightmost sixth. Recompose, don't crop blindly.
- Optional local-only Edit.json with provenance and settings, isolated from the public folder. Never include saves, contact data or machine paths in public output.

### Poster and thumbnail art direction

A, The empty third. Purl occupies about 42 percent of image height on the left, pole angled toward a distant pin of warm light at the right third. Negative sky top right carries two to four large words such as “Still on duty”. Reserve lower right for platform duration UI. Use near-cream letters on blue plum, with a little uneven ink coverage and one red registration mark.

B, One impossible object. A flower large as a hand occupies the bottom foreground, Purl reflected in a drop. The shape of a missing pollinator appears only as a pale imprint. Use “The last bloom” if the plant was discovered. Never spoil the extinction. For nonflower shorts use a pressure crystal reflecting the overturned town.

C, Someone is home. Compose from outside in driving rain looking into an altered greenhouse. Purl turns toward one visible guest. If nobody moved in, the subject is a paper-wrapped bowl beside the plant. Use one distinctive story shape, a consistent small rail emblem and a readable region color opposition. No arrows, circles, mock shock or false stakes. Render candidates down to 160 × 90 and reject unreadable lettering. Keep a textless option.

### Discoverability without giving away the film

Lead with an honest story hook. Use a single natural occurrence of the exact game title in the public title, plus “Animated Short Film” where it fits. Aim under 85 characters and enforce a 100-character ceiling with a conservative Unicode check. Keep a library of hooks chosen by dominant action, consequence and location. Write the first two lines for somebody encountering an unfamiliar movie, not a product listing. Then explain that the imagery and choices came from a particular playthrough. Give a game link only if the owner has configured and validated it. Add an optional collection link only if supplied. Omit missing links and empty placeholders. Never invent publisher, awards, official URL, popularity or availability. The player can edit or discard all publicity. Preserve a preview and reset.

Build hashtags from two or three relevant themes and a format tag. Deduplicate case-insensitively. Remove any earlier instance of the game tag, trim and append exactly #TheRainStopsHere as the last hashtag and the final non-whitespace text of every generated description, in every locale. No text after it. Verify the final exported text after autogenerated changes. Never claim a ranking guarantee. The value is that a viewer who liked a story can find other stories and the game behind it.

Example title. A Light Across the Water | The Rain Stops Here — Animated Short Film

Example description follows.

Every evening a little stationkeeper raises a red flag over an empty railway. One wet afternoon, a light on the far bank starts getting the timing wrong.

A miniature animated film made from one journey through The Rain Stops Here, a farming and exploration game set among the ruins of an alien colony. In this valley, the people who moved in built a landing at the kitchen door.

#AnimatedShortFilm #ScienceFiction #IndieGames #TheRainStopsHere

Alternate title. Who Waters the Last Flower? | The Rain Stops Here

Alternate opening. A gardener finds an entire library organized by the shape of a mouth. In the last drawer is a flower nobody remembers how to feed.

Only use the second example with matching archive footage. Invent truthful variants for a traveling kitchen, seasonal track, surrendered stair, rooftop orchard and solitary postscript. Vary syntax and descriptive specifics instead of shuffling synonyms. Test every ending with absent URLs, anonymous credits, long handles and names containing characters that would otherwise break markup.

## 18 / A collection of little brass tickets

Implement these 72 local achievements. The position in the list is the immutable ID. Generate each badge from a different illustrated object or silhouette with a shared printed ticket frame. The categories receive distinct enamel inks and edge punches. Hidden items marked with a star conceal their names and criteria until earned, with optional spoiler reveal. Show a silent stamp in the journal and a brief corner glint when appropriate. Queue notifications during emotional beats, films, the human minute and all exports. Keep a per-run record plus profile union. Tickets 01 and 02 use the first opening cause only, 64–66 the sole committed policy. Allow mutually exclusive awards on separate journeys. For 48 collect all nine grammar IDs across this profile. For 70 require two live completions with distinct normalized seeds and different actual responses among Oru, inspector or none. Never grant these by importing history. Keep 68 and 71 on the committed living ending, 69 on reaching the end of an uninterrupted or resumed first complete 350-second screening, 72 on a later real act of care. Skip, seek to end, export and memorial screenings do not qualify. Treat a genuine first full viewing in the Film room as a screening even if the automatic one was skipped. Exclude demo, bot, spectator and replayed world events. The screening receipt is independent of those events. Evaluate at most once per ID per run from committed events.

Give each ticket an executable predicate and a reachable fixture. Offer Ilex's relief shift after a consenting guest completes supervised pipe and kettle work. Put an ordinary sprouting bean in the first archive tray for 13. For 15 recover an old pepper marked lost, read its ceramic light strip and repeat its two lit hours followed by one dark hour. Neither is the Last Bell. For 56 let the player test a deliberately late cord on the I3 bench before resetting it. For 58 let Oru suggest three intervals first, then learn the player's variation. For 59 physically set down the envelope at the gallery even without Spindle. Count 61 by occupied households, 62 by tested gate, 63 by effective service. Keep every accessibility equivalent eligible.

### Rust • the ordinary miracle

01. A Good Cup — deliver water to the first plant with the cup.
02. Plumbing — let a cleared gutter do the same job.
03. Here Today — heat the kettle with Ilex.
04. A Table for Two — share a home-cooked serving at two occupied seats.
05. What the Roof Knows — fill a tank entirely from rain.
06. Someone Might Come — personally raise the flag on seven different evenings.
07. A Question of Taste — serve six learned recipes across a household.
08. Softly Does It — return after dark without disturbing a sleeping guest.
09. The Dry Drawer — keep ten different ingredients in dry storage at once.
10. Going Back for Seconds — share the same favorite twice with a consenting guest.
11. First Light — arrive from the wild to find a resident's lamp lit.
12. An Excellent Useless Morning — train someone to take Ilex's shift.

### Jade • the work of roots

13. Two Leaves — bring an ordinary archive accession back to growth.
14. Square Meal — harvest four different crops from a two by two bed.
15. Against All Evidence — germinate a supposedly lost ordinary accession after restoring its light cycle.
16. Better Together — harvest after a beneficial pollinator visit.
17. The Spice of Weather — cook with a storm pea opened by lightning.
18. Warm Feet — ripen a pepper over a waste heat line.
19. Little Rivers — irrigate twelve occupied beds by gravity.
20. The Second Generation — grow stable seed from a graft.
21. Salt of the Platform — grow a salt-tolerant light pear.
22. Living Ink — use homegrown ink to record a frontier discovery.
23. A Library of Mouths* — fit the three casts.
24. The Patient Spoon* — return to the stand on a morning after deciding its care.

### Saffron • lives alongside yours

25. A Hill Walks Away — see the living bridge lift itself.
26. The Courtesy of Monsters — earn the velvet awl's trust.
27. A Moving Address — ride a willing Sailback.
28. Toll Paid — exchange a shard for a stolen object.
29. Breakfast Club — see cuff beetles carry away part of breakfast.
30. Without Drawing Blood — complete a migration count without injuring an animal.
31. A Lamp with Wings — follow a moth to shelter during rain.
32. The Way We Came — let a snail uncover a previously unseen path.
33. Under the Floor — witness the nursery hatch.
34. Make Room — adapt a structure to allow a family through.
35. No One Left Behind — bring a rear guard juvenile to its herd.
36. Greater Than the Sum — host five distinct visiting species in one day.

### Cobalt • what lies below

37. A Fine Crack — split a vein on the best contact point.
38. Hold Your Breath — traverse three different gust gates without being pushed.
39. The Skies Below — discover the coin of sky from the shaft floor.
40. One Good Turn — redirect a charge without harm using a hook or line.
41. The Wrong Foot — make a hunter investigate a weighted knock.
42. In Stereo — correctly identify an arch using sound or its equivalent visual trace.
43. There Were Others* — complete the swimmer mosaic and compare it to the pool.
44. Room for Eleven* — inspect the repaired chair and count both rows.
45. Borrowed Afternoon* — witness one complete turnover.
46. A Human Measure* — compare the two mismatched handles and track gauges.
47. Further Inland — reach frontier ring eight and come home.
48. We Made a Map — use every distinct frontier grammar in the profile.

### Copper • the space between people

49. Four Doors — prepare a landing Fen freely uses.
50. I Was Counting* — complete the two-stone gesture.
51. One Spare Spoon — save the invitations or the cloth at the supper.
52. A Key with No Teeth — establish shared traveling custody.
53. A Very Small Civilization — build three distinct functioning phase-three services with connected routes.
54. The Long Way Home — receive a courier delivery from a repaired high path.
55. Guest Appearance — give a traveler a bed for one night.
56. Not Quite in Time* — obtain a late reply from the far contact.
57. Shade for Two* — receive Oru's patch of shade.
58. An Honest Mistake* — have Oru learn an altered pattern.
59. A Chair Across the River* — deliver the invitation to the far gallery.
60. A Public Work — finish a resident-proposed project.

### Night enamel • journeys

61. A Light in Every Window — supply every occupied household with evening light in a settlement of at least three.
62. We Can Wait — build a seasonal crossing.
63. The High Road — open an elevated service above an intact migration route.
64. Give Back the Stairs* — commit the rising-water policy.
65. Moving Day* — choose the moving reservoir.
66. Lift the Sky* — choose the high basin.
67. An Afternoon Off* — choose to sit for the final inspection gesture.
68. What We Leave Behind* — reach a closing film with all five thread dispositions.
69. For Someone Else — finish a full local screening with any credit choice.
70. Rain on Both Sides — complete two distinct journey seeds with different far responses.
71. No Return Service* — reach the full living ending on One-Way Ticket.
72. The Next Person on Duty* — complete an ordinary act of care in the continuing world after the film.

## 19 / Rehearsal before release

### Test before watching

Start with production unit tests, proceed to automated headless browser checks and only then repeat the same cases headed for visual inspection. The same order applies to the optional browser diagnostic in 01A. No dependency fetch is implicit. If a display or Playwright is absent, run every available earlier stage, use approved existing alternatives and label the gap. Maintain separate results for test infrastructure and actual gameplay. The tiny fixture bundled with the optional testing directory only checks the driver.

Use the native test runner on production modules without the renderer. Keep one command to run them all. Include success, boundary, interruption and invalid-input cases. Cover the 18:12 edge, chamber wrap, tide changes, hunger, soil flow, reproduction, missing ingredients, undo, unique IDs, traversal, combat contact, warning floors, interrupted saves, award deduplication, enrollment, scene dependencies, both safety contacts, role consent, cue eligibility, film joins, credit changes and exports. Exercise a rejected transaction again after reload. Check that each failed action preserves unrelated state. Keep expected values independent of the functions under test.

When testing/ is supplied, read testing/README.md. Connect its production contracts to live modules via tests/rain-api.mjs and provide its opt-in station scenario in the local test build. Reuse the actual control handlers and read state after settlement. Disable fixtures in release. Use a disposable browser profile with no player data. Keep seed, viewport, input sequence and software version with each result. Begin with fixed coverage of cancel, back, equip and one pour. Then choose among currently legal actions with a separate seeded input stream. Include keyboard, mouse, touch and resize. A failed observation must stop the run, preserve the shortest failing prefix observed, capture a trace if supported and give the exact replay command.

Expand the walk to bags, farming, placement, map, shelter and screening. Weight recently unvisited actions higher. Periodically interrupt before commitment and after it. Test illegal actions in isolated fixtures without destructive access to real slots. Assert after every settled step that input has a single owner, visible buttons remain reachable, resources and coordinates are finite, no command commits twice and no exception or unexpected network call occurred. Recheck the real save after explicit checkpoint and reload. Use multiple UI seeds per world. Short runs exercise 64 actions per viewport, longer runs at least 20 input seeds of 250 actions before a release claim. Counts are separate from the 1,000 generator seeds in 13. A random walk never replaces the ten journeys below.

### High-value scripted journeys

Implement repeatable tests using synthetic inputs plus any already available browser tools. Use explicit fixtures with headless tests for the rules and genuine rendered smoke tests for integration. Set test profiles aside. Verify the same durable events can be produced without a dev menu. Include the following paths.

01 / Three little lamps. Hearth, touch only. Leave the cup and clear the gutter. Help Fen after high water. Build for Fen. Put a stone at both doors. Protect the herd, keep the last pot, teach Oru a clumsy pattern, finish three exchanges, observe shade the next morning and sit for the last evening. Confirm earned shade, no wave and a gutter-fed plant. Play the film on a narrow phone after rotating twice.

02 / The empty bench. Wanderer. Decline early rituals, follow the solo regression route in 09, use a cord at the teaching bench, visit without keeping residents, leave the track closed, give stairs back to the water and sit. Verify the film can deliver an emotional response without staging a fictitious wave, crowd, train or dialogue line.

03 / The long alternate. Wild, gamepad. Exhaust common supplies, fall once, lose the tide route, miss the migration, make a late rescue, move a building across terraces, preserve the archive impression, test the seasonal gate, train a far inspector and raise the flag for seasonal service. Check recovery while every shortcut is unavailable. A dry path home must exist.

04 / The last ticket. One-Way Ticket. Try two concurrent windows. Force a reload during commitment, kill after recording a terminal event and before showing it, then reopen. Continue through the memorial only. Try a stale token, wrong run ID, ordinary save import and spectator camera changes. No path to live play. Repeat with an interrupted nonlethal transaction and verify a single correct continuation. Run one legal victory too.

05 / Keeping time. Trigger 18:12 from walking, rest confirmation, indoor action, paused menus and a slow frame. Count at most one signal per day. Compare a clock crossing on regional transition. Suspend the human minute at 59.9. Restart and verify the bird, clock, dust and sound. A weather front cannot harm someone reading.

06 / A whole new world. Make two independent players on the same seed. Rename a plant, lose a tool, tame an awl, claim an achievement, move a lamp and export under a handle in one. Check the other world and its film are unchanged. Delete only the intended slot. Test migrations from a previous schema, a full quota and a malformed optional soundtrack entry.

07 / The dangerous garden. Build a loop of pipes and a bed on a boundary. Replay a year of automated rain. Check conservation, no negative reservoirs, bounded crop yield, accurate harvest preview, breeding constraints, correct loaned tools, no duplication through undo and no infinite sale arbitrage. Inspect an NPC blocked by a newly proposed seat. A second bridge never seals the only exit.

08 / The impossible thumbnail. Build a house directly across a camera path, dress Purl in all valid outfits, choose the longest allowed credit, then switch to anonymous. Render the same excerpt twice, seek into flying fabric, simulate a missing recording and retry a failed tile. Compare framing, audio duration, absence of private strings and clean corners. Use a metadata scanner on filenames as well as file contents. Every generated description must end with the exact final tag.

09 / A late light. From a fresh zero-washer start, spend the pane on the greenhouse. Test the cloth dial. Build a clear permanent span. Learn Oru's pattern once, fit the lens and practice. Raise the flag. Expect the backward motion, corrected wave and release without earned shade. Repeat with irrigation and the side screen raised instead of the lens. Expect a friendly wave and a closed latch without a qualified witness. Run a third case with separate near and far graduates and pass the pole. Verify only one flag and the actual inspector's carried object.

10 / A thumb in the rain. Hold the stick and use an action at the same time. Then pinch on clear ground. Drift 10 px and release without a verb. Cancel a row on capture loss, reopen the wheel and close over a garden square. Verify no purchase, pour or movement leaks through. Test the same path left handed. Repeat with one pointer and no drag.

### Film coverage and review

Enumerate the product of flag actions, far respondent, track, water policy, household pattern, migration outcome and botanical disposition. Filter genuinely impossible combinations with the same rule table used in play. Compile each valid edit in memory. Reject holes, negative lengths, absent references, overlapping dialogues, incompatible cameos, unheard essential effects without a caption, missing rights review, duplicate credits or a mismatched final frame count. Include actual decoded test clips across at least the first title, one seam, the wave and final credit. Verify a local file plays outside the renderer where tools permit. Review the soundtrack with three imported cues and with none.

For the four performance windows render with all cleared takes, none, an overlong take, the wrong speaker, an absent Sedge, changed credit, revoked export permission and muted dialogue. Inspect the decoded mix and text. Keep the master duration identical. Test one viewer who only sees the story through captioned images if available.

### Evidence to leave on the workbench

Deliver runnable source and a short README giving exact boot, offline, touch, mobile, tests, save, local audio, example journey and film export instructions. Include a locked dependency inventory, credits and notices, content index with IDs, generator report, known limitations, hardware and browser test matrix, prioritized implementation ledger and real captured media. Preserve separate player and demonstration paths. Include a one-command local launch where the environment supports it. Boot from a clean profile with network unavailable and never require an internet login.

Keep a first-run pacing log. At roughly half-hour intervals record a new decision, what its cost excluded, a visible consequence of an earlier action, time lost to waiting and any repeated chore. When successive intervals only add resources, revise the interactions or open a new route. Compare a wandering and a focused run. Exclude loading, pause, diagnostic menus and export from measured play. Include the living screening once. Record actual human observation separately from simulated progress.

Mark each area verified, implemented but unverified, partial or blocked. Supply evidence rather than invented numbers. A capability probe is not a recording. A decoded sample is stronger than a successful encoder exit. A developer shortcut does not count as a completed game. Describe estimated play length as a target until measured. If you hit a hard limit, leave the last playable version in place, record the exact missing work and continue everything else possible within this commission.

### The final instruction

Make the game. When deciding what deserves one more pass, come back to the wet platform at six twelve. The first time, the empty third of the frame should seem too large for so small a creature. The last time, let the player understand exactly who or what fills it, even if the platform itself remains empty.

Begin implementation now.
