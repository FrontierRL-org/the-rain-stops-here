import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialState } from '../site/src/sim/state.js';
import { dispatch, submitPanel, tickWorld } from '../site/src/sim/commands.js';
import { advanceInvariant } from '../site/src/sim/invariant.js';
import { buildFilmEdit, validateEdit, recordVoiceEvent } from '../site/src/sim/film-model.js';
import { inspection, endingInvitationStatus } from '../site/src/sim/story.js';

function interact(state, anchor, choice) {
  const result = dispatch(state, { type: 'interact', anchor, choice });
  return result;
}

function travel(state, region) {
  const result = dispatch(state, { type: 'travel', region });
  assert.equal(result.ok, true, `travel to ${region}: ${result.reason || ''}`);
}

function completeInvariant(state) {
  for (let i = 0; i < 60; i++) advanceInvariant(state, 60);
  assert.equal(state.invariant.completed, true);
  assert.equal(state.invariant.turnoverWitnessed, true);
  assert.ok(state.invariant.loops >= 1);
}

function playSoloToSummit({ seed = 612, createPavilion = true } = {}) {
  const state = createInitialState({ seed, mode: 'wanderer' });

  // First active minute: four active minutes reach the first 18:12 exactly.
  const signalEvents = tickWorld(state, 240).events;
  assert.ok(signalEvents.some((e) => e.type === 'signal'));
  assert.equal(state.calendar.signalPending, true);
  assert.equal(interact(state, 'flag', 'salute_observe').ok, true);
  assert.equal(state.story.I.cursor, 1);

  // Opening dependencies: cup stays put; gutter opens the persistent plant.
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

  // Ward: call bell, four-exit landing, stone exchange, familiar hand.
  travel(state, 'ward');
  assert.equal(interact(state, 'bell', 'bell_shutter').ok, true);
  assert.equal(interact(state, 'ledge', 'ledge_outdoor').ok, true);
  assert.equal(interact(state, 'stones', 'stones_exchange').ok, true);
  assert.equal(interact(state, 'liftDial', 'lift_align').ok, true);
  assert.equal(state.story.II.cursor, 3);
  assert.equal(state.story.I.cursor, 2);

  // Roof supper.
  travel(state, 'station');
  assert.equal(submitPanel(state, 'supper_choice', { choice: 'meal' }).ok, true);
  assert.equal(state.story.II.cursor, 4);

  // Canopy: prints, safe fence route, seasonal model, wait, report.
  travel(state, 'canopy');
  assert.equal(interact(state, 'prints', 'prints_match').ok, true);
  assert.equal(interact(state, 'fence', 'fence_ramp').ok, true);
  assert.equal(interact(state, 'winch', 'winch_seasonal').ok, true);
  assert.equal(interact(state, 'shelter', 'migration_wait').ok, true);
  assert.equal(state.migration.outcome, 'survived');
  assert.equal(interact(state, 'report', 'report_count').ok, true);
  assert.equal(state.story.III.cursor, 5);

  // Lungworks: mining, drawing, utilities, phase three, key, public service.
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

  // Salt: mosaic, echo, developed negative supplies the station clue.
  travel(state, 'salt');
  assert.equal(interact(state, 'mosaic', 'mosaic_solve').ok, true);
  assert.equal(interact(state, 'echo', 'echo_left').ok, false);
  assert.equal(interact(state, 'echo', 'echo_right').ok, true);
  assert.equal(interact(state, 'negative', 'negative_develop').ok, true);
  assert.ok(state.clues.drawings.includes('negative'));

  // Station: delayed contact, closed-gate cast, blink, gauge alignment, Invariant, vane.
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

  // Orchard: three casts, tuned bloom, two tests, drawers, disposition.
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

  // Engine: three pattern exchanges, clear lens, practice, gallery, model.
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
  for (const region of ['sound', 'northIce', 'southCoast']) {
    assert.ok(state.world.unlocked.includes(region));
  }
  assert.equal(submitPanel(state, 'model_open', { policy: 'sky' }).ok, true);

  // Finish any later-evening signal that passed during the 24-hour archive tick
  // without rewriting the first salute.
  if (state.calendar.signalPending) {
    const firstGesture = state.station.firstGesture;
    assert.equal(dispatch(state, { type: 'resolve_signal', action: 'observe' }).ok, true);
    assert.equal(state.station.firstGesture, firstGesture);
  }
  return state;
}

function prepareSummit(state, service = 'seasonal', witness = 'oru') {
  assert.equal(submitPanel(state, 'summit_open', { action: 'service', service }).ok, true);
  assert.equal(submitPanel(state, 'summit_open', { action: 'clearance', service }).ok, true);
  assert.equal(state.engine.inspectionClear, true);
  assert.equal(submitPanel(state, 'summit_open', { action: 'witness', witness }).ok, true);
  assert.equal(submitPanel(state, 'summit_open', { action: 'water', policy: 'sky' }).ok, true);
}

test('solo zero-resident route reaches a qualified Oru ending', () => {
  const state = playSoloToSummit();
  assert.equal(endingInvitationStatus(state).ready, true);
  prepareSummit(state, 'seasonal', 'oru');
  const begin = submitPanel(state, 'summit_open', { action: 'begin' });
  assert.equal(begin.ok, true, begin.reason);
  assert.equal(begin.finalEvening, true);
  assert.equal(state.player.region, 'station');
  const final = interact(state, 'flag', 'final_raise');
  assert.equal(final.ok, true, final.reason);
  assert.equal(state.engine.finalReply, 'oru');
  assert.equal(state.engine.finalReleased, true);
  assert.equal(state.engine.finalCommitted, true);
  assert.equal(state.story.I.cursor, 5);
  assert.equal(state.story.V.cursor, 5);
  assert.ok(state.achievements.run.includes('68'));
  assert.ok(state.achievements.run.includes('57'));
  assert.ok(state.achievements.run.includes('58'));
  const film = buildFilmEdit(state);
  assert.equal(validateEdit(film).ok, true);
  assert.equal(film.slots.length, 36);
  assert.equal(film.slots[0].startFrame, 0);
  assert.equal(film.slots.at(-1).endFrame, 8400);
  assert.equal(film.slots.find((s) => s.act === 'reply').evidence.reply, 'oru');
  assert.equal(film.slots.find((s) => s.act === 'latch').evidence.released, true);
});

test('friendly side-screen wave coexists with a red latch', () => {
  const state = playSoloToSummit();
  // Redirection to irrigation removes the clear lens; side screen still gives
  // Oru a sightline, but not qualified clearance.
  assert.equal(interact(state, 'lens', 'mode_irrigation').ok, true);
  assert.equal(interact(state, 'shutter', 'raise_screen').ok, true);
  assert.equal(state.engine.lensSet, false);
  assert.equal(state.engine.sideScreenRaised, true);
  prepareSummit(state, 'seasonal', 'oru');
  assert.equal(submitPanel(state, 'summit_open', { action: 'begin' }).ok, true);
  assert.equal(interact(state, 'flag', 'final_raise').ok, true);
  assert.equal(state.engine.finalReply, 'oru');
  assert.equal(state.engine.finalReleased, false);
  assert.equal(state.engine.trainMoved, false);
});

test('rest retires the watch without inventing a reply or a train', () => {
  const state = playSoloToSummit();
  prepareSummit(state, 'seasonal', 'oru');
  assert.equal(submitPanel(state, 'summit_open', { action: 'begin' }).ok, true);
  assert.equal(interact(state, 'flag', 'final_rest').ok, true);
  assert.equal(state.engine.finalReply, 'none');
  assert.equal(state.engine.finalReleased, false);
  assert.equal(state.engine.trainMoved, false);
  assert.ok(state.achievements.run.includes('67'));
  assert.equal(buildFilmEdit(state).slots.find((s) => s.act === 'reply').evidence.reply, 'none');
});

test('inspection matrix keeps friendly reply and clearance separate', () => {
  const base = {
    action: 'raise', clear: true, service: 'elevated', far: 'oru',
    learned: true, lens: true, practiced: true, visible: true,
  };
  assert.deepEqual(inspection(base), { reply: 'oru', released: true });
  assert.deepEqual(inspection({ ...base, service: 'ferry' }), { reply: 'oru', released: false });
  assert.deepEqual(inspection({ ...base, lens: false }), { reply: 'oru', released: false });
  assert.deepEqual(inspection({ ...base, practiced: false }), { reply: 'oru', released: false });
  assert.deepEqual(inspection({ ...base, clear: false }), { reply: 'oru', released: false });
  assert.deepEqual(inspection({ ...base, action: 'rest' }), { reply: 'none', released: false });
  assert.deepEqual(inspection({ ...base, far: 'graduate' }), { reply: 'graduate', released: true });
  assert.deepEqual(inspection({ ...base, action: 'pass', far: 'graduate' }), { reply: 'graduate', released: true });
});

test('voice takes are present, action-bound, bounded and revocable', () => {
  const state = createInitialState({ seed: 612 });
  state.clues.voiceEvents['IV4.drawer'] = { cueId: 'drawer', day: 1, minute: 1200, actor: 'Sedge' };
  const take = {
    takeId: 'take-drawer-01', speaker: 'Sedge', present: true, inCut: true,
    decoded: true, frames: 72, approved: true, muted: false,
  };
  assert.equal(recordVoiceEvent(state, 'drawer', take).ok, true);
  state.engine.finalCommitted = true;
  let edit = buildFilmEdit(state);
  assert.equal(edit.voiceCues.length, 1);
  assert.equal(edit.voiceCues[0].line, 'I kept thinking I had another drawer.');

  assert.equal(recordVoiceEvent(state, 'drawer', { ...take, approved: false }).ok, false);
  edit = buildFilmEdit(state);
  assert.equal(edit.voiceCues.length, 0);
  assert.equal(edit.duration, 350, 'Removing a take never changes the master length');

  assert.equal(recordVoiceEvent(state, 'drawer', { ...take, frames: 109 }).ok, false);
  assert.equal(recordVoiceEvent(state, 'drawer', { ...take, present: false }).ok, false);
  assert.equal(recordVoiceEvent(state, 'drawer', { ...take, speaker: 'Ilex' }).ok, false);
});

export { playSoloToSummit, prepareSummit, interact, travel };
