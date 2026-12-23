import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import {
  FILM_AUDIO_SILENCE_RANGES,
  FILM_DURATION_SECONDS,
  FILM_FPS,
  FILM_SLOTS,
  FILM_VIDEO_FRAMES,
  MOTIFS,
  EIGHTH_SECONDS,
  BAR_SECONDS,
  buildMotifPhrase,
  isScoreSilentAt,
  midiToFrequency,
  scoreIntervalOverlapsSilence,
  scoreTimeline,
  validateTimeline,
} from '../site/src/audio/offline-score.js';
import { AudioEngine } from '../site/src/audio/audio-engine.js';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = resolve(HERE, '..');
const PY_SCRIPT = join(ROOT, 'tools', 'synth_film_audio.py');

test('the 36 film slots are contiguous and sum to 350 seconds', () => {
  assert.equal(FILM_SLOTS.length, 36);
  assert.equal(FILM_SLOTS[0].start, 0);
  assert.equal(FILM_SLOTS.at(-1).end, 350);
  assert.equal(FILM_DURATION_SECONDS, 350);
  assert.equal(FILM_FPS, 24);
  assert.equal(FILM_VIDEO_FRAMES, 8400);
  let total = 0;
  for (let i = 0; i < FILM_SLOTS.length; i += 1) {
    const slot = FILM_SLOTS[i];
    assert.equal(slot.index, i);
    assert.ok(slot.end > slot.start);
    total += slot.end - slot.start;
    if (i > 0) assert.equal(slot.start, FILM_SLOTS[i - 1].end);
  }
  assert.equal(total, 350);
  assert.deepEqual(
    FILM_SLOTS
      .filter((slot) => [0, 25, 155, 166, 176, 188, 199].includes(slot.start))
      .map((slot) => [slot.start, slot.end]),
    [[0, 6], [25, 28], [155, 166], [166, 176], [176, 188], [188, 199], [199, 210]],
  );
});

test('the five motifs and convergence preserve the written note tables', () => {
  const compact = (id) => MOTIFS[id].notes.map((note) => [note.midi, note.eighths]);
  assert.deepEqual(compact('watch'), [[62, 3], [69, 1], [65, 2], [null, 2]]);
  assert.deepEqual(compact('house'), [[65, 1], [64, 1], [62, 4], [57, 2]]);
  assert.deepEqual(compact('herd'), [[50, 2], [52, 1], [57, 2], [55, 1], [50, 2]]);
  assert.deepEqual(compact('flower'), [[69, 4], [70, 1], [64, 3], [null, 8]]);
  assert.deepEqual(compact('answer'), [[null, 3], [74, 1], [69, 2], [72, 2]]);
  assert.equal(MOTIFS.converge.bpm, 72);
  assert.equal(midiToFrequency(69), 440);
  assert.ok(Math.abs(midiToFrequency(62) - 293.6648) < 0.001);
  assert.ok(Math.abs(EIGHTH_SECONDS - 5 / 12) < 1e-12);

  const converge = buildMotifPhrase('converge', 100, { seed: 612, velocity: 0.4 });
  assert.equal(converge.filter((note) => note.instrument === 'pedal').length, 1);
  assert.equal(converge.find((note) => note.instrument === 'pedal').midi, 38);
  const watch = converge.filter((note) => note.motif === 'watch');
  const house = converge.filter((note) => note.motif === 'house');
  const herd = converge.filter((note) => note.motif === 'herd');
  const flower = converge.filter((note) => note.motif === 'flower');
  const answer = converge.filter((note) => note.motif === 'answer');
  assert.ok(watch.length && house.length && herd.length && flower.length && answer.length);
  assert.ok(Math.abs(watch[0].start - 100) < 1e-9);
  assert.ok(Math.abs(house[0].start - (100 + BAR_SECONDS)) < 1e-9);
  assert.ok(Math.abs(herd[0].start - (100 + BAR_SECONDS * 2)) < 1e-9);
  assert.ok(Math.abs(flower[0].start - (100 + BAR_SECONDS * 4)) < 1e-9);
  // The answer has three eighths of rest before its first pitch, after the
  // bar-seven downbeat rather than on top of it.
  assert.ok(answer[0].start > 100 + BAR_SECONDS * 7);
  assert.ok(Math.abs(answer[0].start - (100 + BAR_SECONDS * 7 + EIGHTH_SECONDS * 3)) < 1e-9);
  assert.ok(converge.some((note) => note.motif === 'flower' && note.midi === 70), 'flattened sixth preserved');
});

test('score silence windows cover the cold open, spare drawers and both Invariant excerpts', () => {
  const byId = Object.fromEntries(FILM_AUDIO_SILENCE_RANGES.map((range) => [range.id, range]));
  assert.deepEqual([byId['cold-open'].start, byId['cold-open'].end], [0, 25]);
  assert.ok(byId['spare-drawers'].end - byId['spare-drawers'].start >= 8);
  assert.deepEqual([byId['invariant-i'].start, byId['invariant-i'].end], [176, 188]);
  assert.deepEqual([byId['invariant-ii'].start, byId['invariant-ii'].end], [188, 199]);
  assert.equal(isScoreSilentAt(0), true);
  assert.equal(isScoreSilentAt(24.999), true);
  assert.equal(isScoreSilentAt(25), false);
  assert.equal(scoreIntervalOverlapsSilence(154.9, 155.1), true);
  assert.equal(scoreIntervalOverlapsSilence(175.9, 176.1), true);
  assert.equal(scoreIntervalOverlapsSilence(199, 201), false);
  const short = scoreTimeline(2, { seed: 612 });
  assert.deepEqual(validateTimeline(short), { ok: true, errors: [] });
  assert.equal(short.slots.length, 1);
  assert.equal(short.slots[0].end, 2);
});

test('the film timeline is deterministic, complete and leaves only location sound in silent windows', () => {
  const a = scoreTimeline(350, { seed: 612, facts: { wave: true, farRespondent: 'oru', flagAction: 'raise' } });
  const b = scoreTimeline(350, { seed: 612, facts: { wave: true, farRespondent: 'oru', flagAction: 'raise' } });
  assert.deepEqual(a, b);
  const validation = validateTimeline(a);
  assert.deepEqual(validation, { ok: true, errors: [] });
  assert.equal(a.slots.length, 36);
  assert.ok(a.events.length > 100);
  assert.ok(a.meta.noteCount > 50);
  assert.ok(a.meta.sfxCount > 30);
  assert.equal(a.meta.ambienceCount, 36);

  let previous = -1;
  for (const event of a.events) {
    assert.ok(Number.isFinite(event.start) && Number.isFinite(event.end));
    assert.ok(event.start >= previous - 1e-9);
    previous = event.start;
    if (event.type === 'note') {
      assert.equal(event.category, 'score');
      assert.equal(scoreIntervalOverlapsSilence(event.start, event.end), false, event.id);
    }
  }

  for (const range of FILM_AUDIO_SILENCE_RANGES) {
    const overlapping = a.events.filter((event) => event.start < range.end && event.end > range.start);
    assert.ok(overlapping.some((event) => event.type === 'ambience'), `ambience stays alive in ${range.id}`);
    assert.ok(overlapping.some((event) => event.type === 'sfx'), `location effects stay alive in ${range.id}`);
    assert.equal(overlapping.some((event) => event.type === 'note'), false, `no score in ${range.id}`);
  }
  const drawerSounds = a.events.filter((event) => event.type === 'sfx' && event.start >= 155 && event.start < 166);
  assert.deepEqual(drawerSounds.map((event) => event.name), ['click', 'click', 'door']);
  const invariantLaugh = a.events.find((event) => event.type === 'sfx' && event.name === 'laugh');
  assert.ok(invariantLaugh);
  assert.equal(invariantLaugh.start, 189.8);
  assert.equal(invariantLaugh.caption, 'A soft two-note laugh sounds beyond the door.');
});

test('journey facts change only earned musical responses', () => {
  const replied = scoreTimeline(350, { seed: 612, facts: { wave: true, farRespondent: 'oru' } });
  const silent = scoreTimeline(350, { seed: 612, facts: { wave: false, farRespondent: 'none' } });
  const explicitAnswer = (timeline) => timeline.events.filter(
    (event) => event.type === 'note' && event.motif === 'answer' && event.start >= 289 && event.start < 296,
  );
  assert.ok(explicitAnswer(replied).length > 0);
  assert.equal(explicitAnswer(silent).length, 0);
  assert.ok(silent.events.some((event) => event.type === 'note' && event.motif === 'watch' && event.start >= 290 && event.start < 293));
  const rest = scoreTimeline(350, { seed: 612, facts: { flagAction: 'rest', waterPolicy: 'stillness' } });
  assert.ok(rest.events.some((event) => event.type === 'note' && event.motif === 'house' && event.start >= 337 && event.start < 339));
});

test('AudioEngine degrades cleanly outside a browser AudioContext', async () => {
  const engine = new AudioEngine({ seed: 612 });
  assert.equal(AudioEngine.isSupported(), false);
  assert.equal(await engine.unlock(), false);
  assert.equal(await engine.suspend(), false);
  assert.equal(await engine.resume(), false);
  assert.doesNotThrow(() => engine.setScene('ward').setWeather('downpour').setTimeFraction(0.9));
  assert.doesNotThrow(() => engine.setVolumes({ master: 0.8, music: 0.5, effects: 0.7, ambience: 0.6, voice: 0.9 }));
  assert.doesNotThrow(() => engine.startScore('watch'));
  assert.doesNotThrow(() => engine.stopScore());
  assert.throws(() => engine.startScore('not-a-motif'), /Unknown motif/);
  assert.equal(engine.sfx('bell'), false);
  assert.match(engine.getCaption().text, /bell/i);
  assert.equal(engine.getCaption().direction, 'left');
  await engine.dispose();
});

test('AudioEngine ducking ramps the menu gain down and back without touching volumes', async () => {
  const engine = new AudioEngine({ seed: 612 });
  // Safe before unlock: the level is remembered for _setupGraph.
  assert.equal(engine.duckLevel, 1);
  engine.duck();
  assert.equal(engine.duckLevel, 0.22);
  engine.unduck();
  assert.equal(engine.duckLevel, 1);

  // With a graph present the duck gain ramps linearly instead of jumping.
  const events = [];
  const param = {
    value: 1,
    cancelAndHoldAtTime(t) { events.push(['hold', t]); },
    linearRampToValueAtTime(v, t) { events.push(['ramp', v, t]); this.value = v; },
    setValueAtTime() {},
    cancelScheduledValues() {},
  };
  engine.context = { currentTime: 10 };
  engine._buses = { duck: { gain: param } };
  engine.duck(0.22, 0.25);
  assert.deepEqual(events.at(-1), ['ramp', 0.22, 10.25]);
  engine.unduck(0.35);
  assert.deepEqual(events.at(-1), ['ramp', 1, 10.35]);
  assert.equal(engine.duckLevel, 1);
  // Repeated duck calls never leave the mix stuck quiet.
  engine.duck();
  engine.duck();
  engine.unduck();
  assert.equal(engine.duckLevel, 1);

  // After dispose it is a harmless no-op.
  engine.context = null;
  engine._buses = null;
  await engine.dispose();
  assert.doesNotThrow(() => engine.duck());
  assert.doesNotThrow(() => engine.unduck());
});

test('Python offline renderer writes exact stereo PCM and is byte-deterministic', () => {
  const dir = mkdtempSync(join(tmpdir(), 'rain-audio-'));
  try {
    const wavA = join(dir, 'sample-a.wav');
    const wavB = join(dir, 'sample-b.wav');
    const manifest = join(dir, 'sample.json');
    const args = ['--out', wavA, '--duration', '2', '--seed', '612', '--manifest', manifest];
    const runA = spawnSync('python3', [PY_SCRIPT, ...args], { encoding: 'utf8', timeout: 30000 });
    assert.equal(runA.status, 0, runA.stderr || runA.stdout);
    const receipt = JSON.parse(runA.stdout.trim());
    assert.equal(receipt.ok, true);
    assert.equal(receipt.sampleFrames, 96000);
    assert.equal(receipt.sampleRate, 48000);
    const runB = spawnSync('python3', [PY_SCRIPT, '--out', wavB, '--duration', '2', '--seed', '612'], { encoding: 'utf8', timeout: 30000 });
    assert.equal(runB.status, 0, runB.stderr || runB.stdout);
    const bytes = readFileSync(wavA);
    assert.deepEqual(bytes, readFileSync(wavB));
    assert.equal(bytes.subarray(0, 4).toString('ascii'), 'RIFF');
    assert.equal(bytes.subarray(8, 12).toString('ascii'), 'WAVE');
    assert.equal(bytes.readUInt16LE(22), 2, 'stereo');
    assert.equal(bytes.readUInt32LE(24), 48000);
    assert.equal(bytes.readUInt16LE(34), 16);
    const dataBytes = bytes.readUInt32LE(40);
    assert.equal(dataBytes / 4, 96000, 'exact sample frames');
    assert.equal(bytes.length, 44 + dataBytes);
    const parsedManifest = JSON.parse(readFileSync(manifest, 'utf8'));
    assert.equal(parsedManifest.schema, 'rain-film-audio-render-v1');
    assert.equal(parsedManifest.sampleFrames, 96000);
    assert.equal(parsedManifest.channels, 2);
    assert.equal(parsedManifest.scoreEvents.length, 0, 'no score during the 0-2 second cold open');
    assert.ok(parsedManifest.sfxEvents.some((event) => event.name === 'flag'));
    assert.equal(parsedManifest.output.sha256.length, 64);
    assert.ok(parsedManifest.normalization.peakInt16 <= 29205);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});

test('Python default plan obeys the same 350-second silence and slot rules without rendering', () => {
  const code = `
import importlib.util, json, sys
spec = importlib.util.spec_from_file_location("synth", sys.argv[1])
m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
t = m.build_default_timeline(350.0, 612, {"wave": True, "farRespondent": "oru"})
assert len(t["slots"]) == 36
assert sum(s["end"] - s["start"] for s in t["slots"]) == 350.0
for e in t["events"]:
    if e["type"] == "note":
        assert not m.overlaps_silence(e["start"], e["end"]), e
for r in m.SILENCE_RANGES:
    assert any(e["type"] == "sfx" and e["start"] < r["end"] and e["end"] > r["start"] for e in t["events"]), r
assert any(e["type"] == "sfx" and e["name"] == "laugh" and e["start"] == 189.8 for e in t["events"])
print(json.dumps({"ok": True, "events": len(t["events"])}))
`;
  const run = spawnSync('python3', ['-c', code, PY_SCRIPT], { encoding: 'utf8', timeout: 30000 });
  assert.equal(run.status, 0, run.stderr || run.stdout);
  const result = JSON.parse(run.stdout.trim());
  assert.equal(result.ok, true);
  assert.ok(result.events > 80);
});

