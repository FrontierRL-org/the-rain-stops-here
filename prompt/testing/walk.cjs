'use strict';
const assert = require('node:assert/strict');

// This models the visible test scenario only. The browser drives the real controls.
const initial = () => ({ panel: 'world', tool: 'can', preview: null, water: 2, pours: 0 });
function choices(s) {
  const actions = {
    world: ['journal', 'wheel', ...(s.water && s.tool === 'can' ? ['pour'] : [])],
    journal: ['map', 'back'], map: ['back'],
    wheel: ['pick', 'can', 'equip', 'back']
  }[s.panel];
  if (!actions) throw Error('Unknown panel ' + s.panel);
  return [...actions, 'rotate'];
}
function after(s, action) {
  assert.ok(choices(s).includes(action), 'Unexpected action ' + action + ' in ' + s.panel);
  const next = { ...s };
  switch (action) {
    case 'wheel': next.panel = 'wheel'; next.preview = s.tool; break;
    case 'journal': case 'map': next.panel = action; break;
    case 'back': next.panel = s.panel === 'map' ? 'journal' : 'world'; next.preview = null; break;
    case 'pick': case 'can': next.preview = action; break;
    case 'equip': next.tool = s.preview; next.preview = null; next.panel = 'world'; break;
    case 'pour': next.water--; next.pours++; break;
  }
  return next;
}
function plan(seed, steps, touch) {
  assert.ok(Number.isInteger(seed) && seed >= 0 && seed <= 0xffffffff);
  assert.ok(Number.isInteger(steps) && steps >= 1 && steps <= 5000);
  const choose = options => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return options[Math.floor((seed / 4294967296) * options.length)];
  };
  const script = ['wheel','pick','rotate','back','journal','map','back','back',
                  'pour','wheel','pick','equip','wheel','can','equip'];
  let expected = initial();
  return Array.from({ length: steps }, (_, index) => {
    const action = script[index] ?? choose(choices(expected));
    const via = action === 'rotate' ? 'resize' : touch ? 'tap'
      : action === 'back' ? choose(['click','escape']) : choose(['click','enter']);
    expected = after(expected, action);
    return { action, via, expected };
  });
}
function verify(observed, expected, kind) {
  assert.equal(observed?.kind, kind, 'Wrong target. Fixture evidence never verifies a game.');
  assert.equal(observed.ready, true);
  for (const [key, value] of Object.entries(expected)) {
    assert.equal(observed[key], value, 'Unexpected ' + key);
  }
  assert.equal(observed.water + observed.pours, 2, 'Water ledger');
  assert.equal(observed.duplicateCommands, 0, 'Duplicate command');
  assert.equal(observed.pendingPointers, 0, 'Leaked input capture');
  assert.equal(observed.invalidNumbers, 0, 'Invalid simulation values');
}
module.exports = { initial, choices, after, plan, verify };
