import assert from 'node:assert/strict';
import { createInitialState } from '../site/src/sim/state.js';
import { dispatch, submitPanel, tickWorld } from '../site/src/sim/commands.js';
import { advanceInvariant } from '../site/src/sim/invariant.js';

export function interact(state, anchor, choice) {
  return dispatch(state, { type: 'interact', anchor, choice });
}

export function travel(state, region) {
  const result = dispatch(state, { type: 'travel', region });
  assert.equal(result.ok, true, `travel to ${region}: ${result.reason || ''}`);
}

export function completeInvariant(state) {
  for (let i = 0; i < 60; i++) advanceInvariant(state, 60);
  assert.equal(state.invariant.completed, true);
  assert.equal(state.invariant.turnoverWitnessed, true);
  assert.ok(state.invariant.loops >= 1);
}

export function playSoloToSummit({ seed = 612, createPavilion = true } = {}) {
  const state = createInitialState({ seed, mode: 'wanderer' });
  const signalEvents = tickWorld(state, 240).events;
  assert.ok(signalEvents.some((e) => e.type === 'signal'));
  assert.equal(state.calendar.signalPending, true);
  assert.equal(interact(state, 'flag', 'salute_observe').ok, true);
  assert.equal(state.story.I.cursor, 1);

  assert.equal(interact(state, 'gutter', 'gutter_clear').ok, true);
  assert.equal(state.plant.firstCause, 'gutter');
  assert.equal(state.plant.open, true);
  assert.equal(interact(state, 'drawer', 'drawer_open').ok, true);
  assert.equal(dispatch(state, { type: 'plant_seed', plotId: 'plot.station.1', cropId: 'pocket_bean' }).ok, true);
  assert.equal(dispatch(state, { type: 'plant_seed', plotId: 'plot.station.2', cropId: 'pocket_bean' }).ok, true);
  assert.equal(interact(state, 'kettle', 'kettle_pipe').ok, true);
  assert.equal(interact(state, 'kettle', 'kettle_heat').ok, true);
  assert.equal(interact(state, 'greenhouse', 'pane_greenhouse').ok, true);
  assert.equal(submitPanel(state, 'kettle_meal', {}).ok, true);
  assert.equal(state.home.phase, 2);

  travel(state, 'ward');
  assert.equal(interact(state, 'bell', 'bell_shutter').ok, true);
  assert.equal(interact(state, 'ledge', 'ledge_outdoor').ok, true);
  assert.equal(interact(state, 'stones', 'stones_exchange').ok, true);
  assert.equal(interact(state, 'liftDial', 'lift_align').ok, true);
  assert.equal(state.story.II.cursor, 3);
  assert.equal(state.story.I.cursor, 2);

  travel(state, 'station');
  assert.equal(submitPanel(state, 'supper_choice', { choice: 'meal' }).ok, true);
  assert.equal(state.story.II.cursor, 4);

  travel(state, 'canopy');
  assert.equal(interact(state, 'prints', 'prints_match').ok, true);
  assert.equal(interact(state, 'fence', 'fence_ramp').ok, true);
  assert.equal(interact(state, 'winch', 'winch_seasonal').ok, true);
  assert.equal(interact(state, 'shelter', 'migration_wait').ok, true);
  assert.equal(state.migration.outcome, 'survived');
  assert.equal(interact(state, 'report', 'report_count').ok, true);
  assert.equal(state.story.III.cursor, 5);

  travel(state, 'lungworks');
  assert.equal(interact(state, 'mine', 'mine_borrow').ok, true);
  for (let i = 0; i < 8 && !state.lungworks.oreFractured; i++) {
    const result = interact(state, 'mine', 'mine_strike');
    if (!result.ok) tickWorld(state, 7);
  }
  assert.equal(state.lungworks.oreFractured, true);
  assert.equal(interact(state, 'rubbing', 'take_rubbing').ok, true);
  for (const choice of ['vent_cycle_a', 'vent_cycle_b', 'vent_cycle_c']) {
    assert.equal(interact(state, 'vent', choice).ok, true);
  }
  assert.equal(state.home.utilities.heat, true);
  assert.equal(interact(state, 'drum', 'drum_recover').ok, true);
  assert.equal(state.home.phase, 3);
  assert.equal(interact(state, 'table', 'table_recover').ok, true);
  assert.equal(interact(state, 'table', 'entry_shared').ok, true);
  assert.equal(state.story.II.cursor, 5);
  if (createPavilion) {
    assert.equal(interact(state, 'table', 'service_pavilion').ok, true);
    assert.equal(state.home.publicService, 'pavilion');
  }

  travel(state, 'salt');
  assert.equal(interact(state, 'mosaic', 'mosaic_solve').ok, true);
  assert.equal(interact(state, 'echo', 'echo_left').ok, false);
  assert.equal(interact(state, 'echo', 'echo_right').ok, true);
  assert.equal(interact(state, 'negative', 'negative_develop').ok, true);
  assert.ok(state.clues.drawings.includes('negative'));

  travel(state, 'station');
  assert.equal(submitPanel(state, 'bench_delay', { delay: 1, mode: 'cord', snag: true }).ok, true);
  assert.equal(state.story.I.cursor, 3);
  assert.equal(submitPanel(state, 'cast_examine', { uniformChoice: 'hang' }).ok, true);
  assert.equal(state.story.I.cursor, 4);
  assert.equal(interact(state, 'kitchenLamp', 'lamp_compare').ok, true);
  assert.equal(state.story.V.cursor, 1);
  assert.equal(submitPanel(state, 'gauge_align', { straight: true, curling: true }).ok, true);
  completeInvariant(state);
  assert.equal(interact(state, 'calibration', 'vane_tune').ok, true);
  assert.equal(state.story.V.cursor, 2);
  assert.equal(state.clues.calibration.tuned, true);

  travel(state, 'orchard');
  for (let i = 0; i < 3; i++) assert.equal(interact(state, 'casts', 'casts_fit').ok, true);
  assert.equal(state.story.IV.cursor, 1);
  assert.equal(submitPanel(state, 'tuner_open', {
    damper: 'ceramic-mid', filtered: true, shutterClosed: true, pitch: 0.53,
  }).ok, true);
  assert.equal(state.story.IV.cursor, 2);
  assert.equal(interact(state, 'bench', 'field_brush').ok, true);
  assert.equal(interact(state, 'bench', 'field_slide').ok, true);
  assert.equal(state.story.IV.cursor, 3);
  assert.equal(interact(state, 'drawers', 'drawer_open_archive').ok, true);
  assert.equal(interact(state, 'drawers', 'drawer_open_archive').ok, true);
  assert.equal(state.story.IV.cursor, 4);
  assert.equal(interact(state, 'stand', 'bulb_press').ok, true);
  assert.equal(state.story.IV.cursor, 5);

  travel(state, 'engine');
  const patterns = [[0.55, 0.28, 0.82], [0.72, 0.32, 0.94], [0.55, 0.28, 0.82]];
  for (const intervals of patterns) {
    assert.equal(submitPanel(state, 'oru_pulse', { intervals, repeated: true }).ok, true);
  }
  assert.equal(state.story.V.cursor, 3);
  assert.equal(state.clues.oruLearned, true);
  assert.equal(interact(state, 'lens', 'mode_lens').ok, true);
  assert.equal(interact(state, 'lens', 'practice_lens').ok, true);
  assert.equal(state.engine.oruPractice, true);
  assert.equal(interact(state, 'chair', 'gallery_lens').ok, true);
  assert.equal(state.story.V.cursor, 4);
  for (const region of ['sound', 'northIce', 'southCoast']) assert.ok(state.world.unlocked.includes(region));
  assert.equal(submitPanel(state, 'model_open', { policy: 'sky' }).ok, true);

  if (state.calendar.signalPending) {
    const firstGesture = state.station.firstGesture;
    assert.equal(dispatch(state, { type: 'resolve_signal', action: 'observe' }).ok, true);
    assert.equal(state.station.firstGesture, firstGesture);
  }
  return state;
}

export function prepareSummit(state, service = 'seasonal', witness = 'oru') {
  assert.equal(submitPanel(state, 'summit_open', { action: 'service', service }).ok, true);
  assert.equal(submitPanel(state, 'summit_open', { action: 'clearance', service }).ok, true);
  assert.equal(state.engine.inspectionClear, true);
  assert.equal(submitPanel(state, 'summit_open', { action: 'witness', witness }).ok, true);
  assert.equal(submitPanel(state, 'summit_open', { action: 'water', policy: 'sky' }).ok, true);
}
