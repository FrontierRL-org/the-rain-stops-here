import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialState } from '../site/src/sim/state.js';
import { signals, formatClock } from '../site/src/sim/clock.js';
import {
  applyRainToPlant, plantSeed, tickAgronomyMinute, harvestPlot, waterRow, applyWaterRow,
} from '../site/src/sim/agronomy.js';
import { tickWorld, dispatch, availableInteractions, primaryInteraction } from '../site/src/sim/commands.js';
import {
  invariantAt, advanceInvariant, minuteFrame, INVARIANT_TICKS_PER_LOOP,
} from '../site/src/sim/invariant.js';
import { cell } from '../site/src/sim/coordinates.js';
import {
  SaveStore, canResume, validateImport, exportState,
} from '../site/src/sim/persistence.js';

test('18:12 crossing is half-open at start, inclusive at end and handles skips', () => {
  assert.equal(signals(1090, 1091), 0);
  assert.equal(signals(1091, 1092), 1);
  assert.equal(signals(1090, 1093), 1);
  assert.equal(signals(1092, 1092), 0);
  assert.equal(signals(1092, 1094), 0);
  assert.equal(signals(1439, 1440), 0);
  assert.equal(signals(1092, 2532), 1);
  assert.equal(signals(1091, 2532), 2);
  assert.equal(signals(0, 4320), 3);
  assert.equal(formatClock(1092), '18:12');
});

test('opening spends exactly four active minutes before the first signal', () => {
  const state = createInitialState({ seed: 612 });
  const early = tickWorld(state, 239.5);
  assert.equal(early.events.some((e) => e.type === 'signal'), false);
  assert.ok(Math.abs(state.calendar.minute - 1091.833333333333) < 1e-9);
  const onTime = tickWorld(state, 0.5);
  assert.equal(onTime.events.some((e) => e.type === 'signal'), true);
  assert.equal(state.calendar.minute, 1092);
  assert.equal(state.calendar.signalPending, true);
  assert.equal(state.calendar.opening, false);
  const later = tickWorld(state, 0.01);
  assert.equal(later.events.some((e) => e.type === 'signal'), false);
});

test('Invariant sample phase is identical across 100 worlds and wraps analytically', () => {
  const frames = [0, 450, 900, 1584, 2268, 3599, 3600, 7199, 360000];
  for (const tick of frames) assert.equal(minuteFrame(tick), ((tick % 3600) + 3600) % 3600);
  const reference = frames.map((tick) => JSON.stringify(invariantAt(tick)));
  for (let seed = 0; seed < 100; seed++) {
    const state = createInitialState({ seed });
    const actual = frames.map((tick) => JSON.stringify(invariantAt(tick)));
    assert.deepEqual(actual, reference);
    assert.equal(state.invariant.phaseTicks, 0);
  }
  const a = createInitialState({ seed: 0 });
  const b = createInitialState({ seed: 999 });
  for (let i = 0; i < 100; i++) { advanceInvariant(a, 37); advanceInvariant(b, 37); }
  assert.deepEqual(a.invariant, b.invariant);
  assert.equal(a.invariant.completed, true);
  assert.equal(a.invariant.loops, 1);
  assert.equal(minuteFrame(a.invariant.phaseTicks), 100 % INVARIANT_TICKS_PER_LOOP);
});

test('one full Invariant turnover completes once and later loops emit one boundary receipt', () => {
  const state = createInitialState({ seed: 17 });
  const events = [];
  for (let i = 0; i < 60; i++) events.push(...advanceInvariant(state, 60));
  assert.equal(events.filter((e) => e.type === 'invariant-complete').length, 1);
  assert.equal(state.invariant.turnoverWitnessed, true);
  assert.equal(state.invariant.completed, true);
  const next = [];
  for (let i = 0; i < 60; i++) next.push(...advanceInvariant(state, 60));
  assert.equal(next.filter((e) => e.type === 'invariant-complete').length, 1);
  assert.equal(state.invariant.loops, 2);
  assert.equal(state.invariant.latchedLoops, 2);
});

test('first water cause is immutable through cup, gutter, clone and later pours', () => {
  for (const first of ['cup', 'gutter']) {
    const state = createInitialState({ seed: 612 });
    const firstResult = applyRainToPlant(state, first);
    assert.equal(firstResult.first, true);
    assert.equal(state.plant.firstCause, first);
    assert.equal(state.plant.day, 1);
    const second = applyRainToPlant(state, first === 'cup' ? 'gutter' : 'cup');
    assert.equal(second.first, false);
    assert.equal(state.plant.firstCause, first);
    assert.equal(state.plant.day, 1);
    const copy = structuredClone(state);
    applyRainToPlant(copy, 'gutter');
    assert.equal(copy.plant.firstCause, first);
    assert.equal(copy.plant.id, state.plant.id);
  }
});

test('the cup must be carried to the six-handed plant before it can be poured', () => {
  const state = createInitialState({ seed: 612 });
  assert.equal(dispatch(state, { type: 'interact', anchor: 'cup', choice: 'cup_pick' }).ok, true);
  const atCup = availableInteractions(state, 'station', 'cup');
  const carry = atCup.find((o) => o.id === 'cup_plant');
  assert.ok(carry, 'cup anchor still explains the next step');
  assert.equal(carry.enabled, false, 'pouring at the cup anchor is not allowed');
  const atPlant = primaryInteraction(state, 'station', 'plant');
  assert.equal(atPlant.id, 'plant_pour_cup');
  assert.equal(atPlant.enabled, true);
  assert.equal(dispatch(state, { type: 'interact', anchor: 'plant', choice: 'plant_pour_cup' }).ok, true);
  assert.equal(state.plant.open, true);
  assert.equal(state.plant.firstCause, 'cup');
});

test('garden formula grows, clamps moisture and harvests a ripe crop', () => {
  const state = createInitialState({ seed: 612 });
  state.calendar.opening = false;
  state.weather = { id: 'clear', name: 'Dry', rain: 0, intensity: 0, wind: 0.1, warningUntil: 0 };
  const planted = plantSeed(state, 'plot.station.1', 'rain_radish');
  assert.equal(planted.ok, true);
  const plot = state.plots[0];
  for (let minute = 0; minute < 36 * 60 && plot.plant.growth < 1; minute++) {
    plot.moisture = 0.80;
    const before = plot.moisture;
    tickAgronomyMinute(state);
    assert.ok(Number.isFinite(plot.moisture));
    assert.ok(plot.moisture >= 0 && plot.moisture <= 1);
    assert.ok(Math.abs(plot.moisture - before) < 0.01);
  }
  assert.ok(plot.plant.growth > 0.97, `growth ${plot.plant.growth}`);
  const harvest = harvestPlot(state, plot.id);
  assert.equal(harvest.ok, true);
  assert.ok(harvest.yield >= 2);
  assert.equal(harvest.cropId, 'rain_radish');
  assert.ok((state.inventory.ingredients.rain_radish || 0) >= 2);
});

test('gifted pocket beans ripen by the two-hour or four-active-minute exception', () => {
  const state = createInitialState({ seed: 612 });
  state.calendar.opening = false;
  state.calendar.minute = 16 * 60;
  state.weather = { id: 'clear', name: 'Dry', rain: 0.035, intensity: 0.3, wind: 0.1, warningUntil: 0 };
  assert.equal(plantSeed(state, 'plot.station.1', 'pocket_bean').ok, true);
  const plant = state.plots[0].plant;
  assert.equal(plant.gift, true);
  let elapsed = 0;
  while (elapsed < 240 && plant.growth < 1) {
    state.plots[0].moisture = 0.55;
    tickWorld(state, 0.25);
    elapsed += 0.25;
  }
  assert.ok(plant.growth >= 1, 'gift bean ripened');
});

test('water rows are affordable, deduplicated, cancel-safe and idempotent', async () => {
  assert.deepEqual(await waterRow({ cells: ['a', 'b'], water: 2, cancelled: true, repeated: false }), { remaining: 2, wet: [] });
  assert.deepEqual(await waterRow({ cells: ['a', 'b', 'c'], water: 2, cancelled: false, repeated: false }), { remaining: 0, wet: ['a', 'b'] });
  assert.deepEqual(await waterRow({ cells: ['a', 'b', 'a'], water: 2, cancelled: false, repeated: false }), { remaining: 0, wet: ['a', 'b'] });
  assert.deepEqual(await waterRow({ cells: ['a'], water: 0, cancelled: false, repeated: false }), { remaining: 0, wet: [] });
  const state = createInitialState({ seed: 612 });
  const before = state.player.water;
  const first = applyWaterRow(state, ['plot.station.1', 'plot.station.2', 'plot.station.1'], 'row-1');
  assert.deepEqual(first.wet, ['plot.station.1', 'plot.station.2']);
  assert.equal(state.player.water, before - 2);
  const replay = applyWaterRow(state, ['plot.station.3'], 'row-1');
  assert.deepEqual(replay, first);
  assert.equal(state.player.water, before - 2);
  dispatch(state, { type: 'water_row', cells: ['plot.station.1'], commandId: 'row-1' });
  assert.equal(state.commandCounters.duplicateCommands, 1);
});

test('negative and distant coordinates use floor cell division', () => {
  for (const [position, expected] of [
    [-50.5, { cell: -2, offset: 49.5 }], [-50, { cell: -1, offset: 0 }],
    [-0.625, { cell: -1, offset: 49.375 }], [0, { cell: 0, offset: 0 }],
    [49.375, { cell: 0, offset: 49.375 }], [50, { cell: 1, offset: 0 }],
    [5000150, { cell: 100003, offset: 0 }],
  ]) assert.deepEqual(cell(position), expected);
  assert.throws(() => cell(NaN), /finite/);
});

test('SaveStore enforces revision, lease, continuation and memorial rules', async () => {
  const memory = { slots: new Map(), profile: {}, recovery: new Map() };
  const a = await new SaveStore({ owner: 'tab-a', memory }).open();
  const b = await new SaveStore({ owner: 'tab-b', memory }).open();
  const state = createInitialState({ seed: 612, slotId: 'slot-a' });
  await a.create(state);
  await a.commit(state, { expectedRevision: 0, owner: 'tab-a' });
  assert.equal(state.revision, 1);
  await assert.rejects(() => b.commit(state, { expectedRevision: 0, owner: 'tab-b' }), /Stale/);
  const head = await b.getSlot('slot-a');
  await assert.rejects(() => b.commit(head.state, { expectedRevision: 1, owner: 'tab-b' }), /Another tab/);
  await a.markResumable(state);
  assert.equal(state.status, 'resumable');
  const resumed = await b.resume('slot-a', 'tab-b');
  assert.equal(resumed.status, 'active');
  await assert.rejects(() => a.resume('slot-a', 'tab-a'), /already been used/);
  await b.markMemorial('slot-a', head.state);
  assert.equal((await b.getSlot('slot-a')).status, 'memorial');
  await assert.rejects(() => a.resume('slot-a', 'tab-a'), /memorial|continuation/i);
  assert.equal(canResume({ status: 'resumable', revision: 4, tokenRevision: 4, run: 'a', tokenRun: 'a', lease: 'free' }), true);
  assert.equal(canResume({ status: 'resumable', revision: 4, tokenRevision: 3, run: 'a', tokenRun: 'a', lease: 'free' }), false);
  assert.equal(canResume({ status: 'memorial', revision: 4, tokenRevision: 4, run: 'a', tokenRun: 'a', lease: 'free' }), false);
});

test('imports validate bounds, finite numbers and reject One-Way copies', () => {
  const ordinary = createInitialState({ seed: 612 });
  const exported = JSON.parse(exportState(ordinary));
  assert.equal(validateImport(exported).ok, true);
  const oneWay = createInitialState({ seed: 612, mode: 'oneWay' });
  assert.equal(validateImport({ state: oneWay }).ok, false);
  const corrupt = structuredClone(ordinary);
  corrupt.player.health = Number.NaN;
  assert.equal(validateImport({ state: corrupt }).ok, false);
  corrupt.player.health = 6;
  corrupt.calendar.minute = 9999;
  assert.equal(validateImport({ state: corrupt }).ok, false);
  assert.equal(validateImport('{not json').ok, false);
});
