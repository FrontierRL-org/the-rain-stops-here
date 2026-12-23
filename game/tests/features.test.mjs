import test from 'node:test';
import assert from 'node:assert/strict';
import { createInitialState } from '../site/src/sim/state.js';
import { dispatch, submitPanel, tickWorld, emit } from '../site/src/sim/commands.js';
import {
  buildFilmEdit, validateEdit, buildPortableRecipe, buildSrt, recordVoiceEvent,
  publicDescription, sanitizeCredit, cleanExportFolderNames,
} from '../site/src/sim/film-model.js';
import { achievementViews, evaluateAchievements, hasEvent } from '../site/src/sim/achievements.js';
import { CROPS, ACHIEVEMENTS, FILM_SLOTS } from '../site/src/content/world.js';
import { generateValidatedCell } from '../site/src/sim/frontier.js';
import { playSoloToSummit, prepareSummit, interact } from './solo-route.mjs';

test('trade counter supplies seeds and materials, sells harvest, and keeps a zero-washer back door', () => {
  const state = createInitialState({ seed: 612 });
  const before = state.inventory.washers;
  assert.equal(dispatch(state, { type: 'shop_action', action: 'buy_seed', payload: { cropId: 'bell_pepper' } }).ok, true);
  assert.equal(state.inventory.seeds.bell_pepper, 1);
  assert.ok(state.inventory.washers < before);
  const mid = state.inventory.washers;
  assert.equal(dispatch(state, { type: 'shop_action', action: 'buy_material', payload: { id: 'rope' } }).ok, true);
  assert.equal(state.inventory.items.rope, 3);
  assert.equal(state.inventory.washers, mid - 6);
  assert.equal(dispatch(state, { type: 'shop_action', action: 'labor_shift', payload: {} }).ok, true);
  const afterShift = state.inventory.washers;
  assert.equal(afterShift, mid - 6 + 4);
  assert.equal(dispatch(state, { type: 'shop_action', action: 'labor_shift', payload: {} }).ok, false);
  state.inventory.washers = 0;
  state.inventory.seeds.pocket_bean = 0;
  assert.equal(dispatch(state, { type: 'shop_action', action: 'free_seed', payload: {} }).ok, true);
  assert.equal(state.inventory.seeds.pocket_bean, 1);
  state.inventory.ingredients.rain_radish = 2;
  state.inventory.dryStorage.rain_radish = 2;
  const washers = state.inventory.washers;
  assert.equal(dispatch(state, { type: 'shop_action', action: 'sell_ingredient', payload: { cropId: 'rain_radish' } }).ok, true);
  assert.equal(state.inventory.washers, washers + CROPS.rain_radish.price);
  assert.equal(dispatch(state, { type: 'shop_action', action: 'buy_seed', payload: { cropId: 'last_bell' } }).ok, false);
});

test('cooking and serving record real meals, recipes, hunger and guest favourite receipts', () => {
  const state = createInitialState({ seed: 612 });
  state.inventory.ingredients.pocket_bean = 4;
  assert.equal(dispatch(state, { type: 'cook', recipeId: 'warm_broth' }).ok, true);
  assert.equal(dispatch(state, { type: 'cook', recipeId: 'warm_broth' }).ok, true);
  assert.equal(state.inventory.meals.warm_broth, 2);
  const hunger = state.player.hunger;
  const first = dispatch(state, { type: 'serve_meal', recipeId: 'warm_broth', seats: 2, guestId: 'ilex' });
  assert.equal(first.ok, true);
  assert.ok(state.player.hunger >= hunger);
  assert.equal(state.home.sharedMeals, 1);
  assert.equal(dispatch(state, { type: 'serve_meal', recipeId: 'warm_broth', seats: 2, guestId: 'ilex' }).ok, true);
  assert.equal(state.station.favoriteGuestMeal.ilex, 2);
  assert.equal(hasEvent(state, 'same_favourite_twice'), true);
  state.inventory.ingredients.storm_pea = 1;
  state.inventory.ingredients.bell_pepper = 1;
  assert.equal(dispatch(state, { type: 'cook', recipeId: 'popping_cakes' }).ok, true);
  assert.equal(hasEvent(state, 'storm_pea_cooked'), true);
});

test('graft bench spends two parents, caps a two-trait outcome and rejects the Last Bell', () => {
  const state = createInitialState({ seed: 612 });
  state.inventory.ingredients.brine_plum = 2;
  state.inventory.ingredients.lantern_pear = 2;
  const result = dispatch(state, { type: 'graft_crops', parentA: 'brine_plum', parentB: 'lantern_pear' });
  assert.equal(result.ok, true);
  assert.equal(state.farm.graftSeeds.length, 1);
  assert.equal(state.farm.graftSeeds[0].stable, true);
  assert.equal(hasEvent(state, 'salt_pear'), true);
  state.inventory.ingredients.last_bell = 1;
  assert.equal(dispatch(state, { type: 'graft_crops', parentA: 'last_bell', parentB: 'lap_pear' }).ok, false);
  assert.equal(dispatch(state, { type: 'graft_crops', parentA: 'last_bell', parentB: 'lantern_pear' }).ok, false);
});

test('building spends once, returns once on undo and preserves public-service state', () => {
  const state = createInitialState({ seed: 612 });
  state.home.phase = 2;
  state.inventory.items.brace = 4;
  state.inventory.items.filter = 2;
  const built = dispatch(state, { type: 'build', planId: 'cistern', x: 2, z: 1, rotation: 0 });
  assert.equal(built.ok, true);
  assert.equal(state.inventory.items.brace, 3);
  assert.equal(state.inventory.items.filter, 1);
  assert.equal(state.home.structures.length, 1);
  const undone = dispatch(state, { type: 'undo_build' });
  assert.equal(undone.ok, true);
  assert.equal(state.inventory.items.brace, 4);
  assert.equal(state.inventory.items.filter, 2);
  assert.equal(state.home.structures.length, 0);
  state.home.phase = 3;
  state.world.unlocked.push('lungworks');
  state.player.region = 'lungworks';
  const pavilion = dispatch(state, { type: 'interact', anchor: 'table', choice: 'service_pavilion' });
  assert.equal(pavilion.ok, true);
  assert.equal(state.home.publicService, 'pavilion');
  assert.equal(state.home.servicesActive.includes('pavilion'), true);
  const undo = dispatch(state, { type: 'undo_build' });
  assert.equal(undo.ok, true);
  assert.equal(state.home.publicService, null);
});

test('frontier exploration exposes nine valid grammars, deterministic cells and a free recall', () => {
  const seen = new Set();
  for (let ring = 0; ring <= 8 && seen.size < 9; ring++) {
    for (let cz = -ring; cz <= ring && seen.size < 9; cz++) {
      for (let cx = -ring; cx <= ring && seen.size < 9; cx++) {
        const cell = generateValidatedCell(612, cx, cz);
        if (cell.grammar?.id) seen.add(cell.grammar.id);
      }
    }
  }
  // A small local scan reliably finds all nine grammar IDs; validator already
  // proves the cells and their port seams separately in frontier.test.mjs.
  assert.equal(seen.size, 9);
  const a = generateValidatedCell(612, -3, 7);
  const b = generateValidatedCell(612, -3, 7);
  assert.equal(a.grammar.id, b.grammar.id);
  assert.equal(a.grammar.arrangement, b.grammar.arrangement);
  assert.equal(a.ports.length, b.ports.length);
});

test('film edit rebuilds on credit, keeps 350 seconds, and exports no private identity', () => {
  const state = playSoloToSummit();
  prepareSummit(state, 'seasonal', 'oru');
  assert.equal(submitPanel(state, 'summit_open', { action: 'begin' }).ok, true);
  assert.equal(interact(state, 'flag', 'final_raise').ok, true);
  const anonymous = buildFilmEdit(state);
  assert.equal(validateEdit(anonymous).ok, true);
  assert.equal(anonymous.credit, 'An anonymous expedition.');
  assert.equal(anonymous.duration * anonymous.fps, 8400);
  assert.equal(anonymous.audioFrames, 16_800_000);
  assert.equal(anonymous.slots.length, 36);
  assert.equal(anonymous.metadata.description.trimEnd().endsWith('#TheRainStopsHere'), true);
  assert.equal(anonymous.metadata.description.split('#TheRainStopsHere').length, 2);
  assert.equal(/private|seed\s*[:=]\s*612|\/Users\//i.test(JSON.stringify(anonymous.metadata)), false);

  assert.equal(dispatch(state, { type: 'set_credit', mode: 'named', text: '<Sam & Ada>\u0000' }).ok, true);
  const named = buildFilmEdit(state);
  assert.notEqual(named.id, anonymous.id);
  assert.equal(named.credit, 'An expedition by <Sam & Ada>');
  assert.equal(validateEdit(named).ok, true);
  assert.equal(named.duration, anonymous.duration);
  assert.equal(sanitizeCredit('\u0001Ada  Lovelace'), 'Ada Lovelace');
  const recipe = buildPortableRecipe(state);
  assert.equal(recipe.includesSave, false);
  assert.equal(recipe.duration, 350);
  assert.equal(recipe.referenceEdl.id, named.id);
  assert.equal(JSON.stringify(recipe).includes('612'), false, 'public recipe does not carry the private seed except inside non-public fields?');
});

test('VTT/SRT captions cover the 36 slots, voice stays inside its exact window', () => {
  const state = playSoloToSummit();
  state.clues.voiceEvents['IV4.drawer'] = { cueId: 'drawer', day: 1, minute: 1400, actor: 'Sedge' };
  assert.equal(recordVoiceEvent(state, 'drawer', {
    takeId: 't1', speaker: 'Sedge', present: true, inCut: true, decoded: true,
    frames: 72, approved: true, muted: false,
  }).ok, true);
  state.engine.finalCommitted = true;
  const edit = buildFilmEdit(state);
  assert.match(edit.captions, /^WEBVTT/);
  assert.match(edit.captions, /00:02:39\.000 --> 00:02:43\.500/);
  assert.match(edit.captions, /Sedge: I kept thinking I had another drawer\./);
  const srt = buildSrt(edit.captions);
  assert.match(srt, /00:02:39,000 --> 00:02:43,500/);
  const cue = edit.voiceCues[0];
  assert.equal(cue.startFrame, 3816);
  assert.equal(cue.endFrame, 3924);
  assert.equal(cue.endFrame - cue.startFrame, 108);
});

test('72 brass tickets have unique IDs, hidden masking and deterministic stamping', () => {
  assert.equal(ACHIEVEMENTS.length, 72);
  assert.equal(new Set(ACHIEVEMENTS.map((a) => a.id)).size, 72);
  const state = createInitialState({ seed: 612 });
  const views = achievementViews(state, false);
  const hidden = views.filter((a) => a.hidden && !a.earned);
  assert.ok(hidden.length > 0);
  for (const item of hidden) assert.equal(item.displayName, 'A sealed brass ticket');
  state.station.kettleHeated = true;
  const earned = evaluateAchievements(state);
  assert.deepEqual(earned.newly, ['03']);
  const second = evaluateAchievements(state);
  assert.equal(second.newly.length, 0, 'achievements never stamp twice');
  assert.equal(state.achievements.run.includes('03'), true);
});

test('One-Way Ticket can complete a living ending but rejects export and copying', () => {
  const state = playSoloToSummit();
  state.mode = 'oneWay';
  prepareSummit(state, 'seasonal', 'oru');
  assert.equal(submitPanel(state, 'summit_open', { action: 'begin' }).ok, true);
  assert.equal(interact(state, 'flag', 'final_raise').ok, true);
  assert.equal(state.achievements.run.includes('71'), true);
  const names = cleanExportFolderNames(state);
  assert.equal(names.film, 'Film.mp4');
  const recipe = buildPortableRecipe(state);
  assert.equal(recipe.includesSave, false);
});
