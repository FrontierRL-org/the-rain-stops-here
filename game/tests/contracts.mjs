import assert from 'node:assert/strict';
import * as api from './rain-api.mjs';

assert.equal(api.signals(1090, 1092), 1);
assert.equal(api.signals(1092, 1094), 0);
assert.equal(api.minuteFrame(3601), 1);
assert.deepEqual(api.inspection({
  action: 'raise', clear: true, service: 'elevated', far: 'oru',
  learned: true, lens: true, practiced: true, visible: true,
}), { reply: 'oru', released: true });
assert.equal(api.voice({
  cue: 'drawer', event: 'IV4.drawer', actor: 'Sedge', present: true, inCut: true,
  decoded: true, frames: 72, approved: true, muted: false,
}), true);
assert.deepEqual(await api.waterRow({ cells: ['a', 'b', 'a'], water: 2, cancelled: false, repeated: false }), {
  remaining: 0, wet: ['a', 'b'],
});
assert.deepEqual(api.cell(-50.5), { cell: -2, offset: 49.5 });
assert.equal(await api.canResume({ status: 'resumable', revision: 4, tokenRevision: 4, run: 'a', tokenRun: 'a', lease: 'free' }), true);
console.log('production contracts: ok');
