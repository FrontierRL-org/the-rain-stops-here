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
