'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {initial, choices, after, plan, verify} = require('./walk.cjs');

function walk(...actions) { return actions.reduce(after,initial()); }
const cases = [
  ['journal returns to play', ['journal','back'], {}],
  ['map returns to journal', ['journal','map','back'], {panel:'journal'}],
  ['preview is not equip', ['wheel','pick'], {panel:'wheel',preview:'pick'}],
  ['cancel discards preview', ['wheel','pick','back'], {}],
  ['rotation preserves focus', ['wheel','pick','rotate'], {panel:'wheel',preview:'pick'}],
  ['equip changes only tool', ['wheel','pick','equip'], {tool:'pick'}],
  ['reopening selects current', ['wheel','pick','equip','wheel'], {panel:'wheel',preview:'pick',tool:'pick'}],
  ['back preserves prior tool', ['wheel','pick','equip','wheel','can','back'], {tool:'pick'}],
  ['first pour debits one', ['pour'], {water:1,pours:1}],
  ['rotation cannot repeat a pour', ['pour','rotate','rotate'], {water:1,pours:1}],
  ['last charge is usable', ['pour','pour'], {water:0,pours:2}],
  ['journal cannot refund water', ['pour','journal','back'], {water:1,pours:1}]
];
for (const [name, actions, changed] of cases) test(name, ()=>
  assert.deepEqual(walk(...actions), {...initial(),...changed}));
for (const actions of [
  ['pour','pour','pour'], ['wheel','pour'], ['journal','pour'], ['journal','map','equip'],
  ['equip'], ['back'], ['wheel','pick','equip','pour'], ['delete'], ['wheel','wheel']
]) test('reject '+actions.join(' / '), ()=>assert.throws(()=>walk(...actions)));
for (const seed of [0,1,612,314159,0xffffffff]) {
  for (const touch of [true,false]) test('replay '+seed+' touch='+touch, ()=>{
    const path = plan(seed,240,touch);
    assert.deepEqual(path,plan(seed,240,touch));
    assert.deepEqual(path.slice(0,45),plan(seed,45,touch));
    let prev=initial();
    for (const {action,via,expected} of path) {
      assert.ok(choices(prev).includes(action));
      assert.equal(expected.water+expected.pours,2);
      assert.ok(expected.water>=0 && expected.water<=prev.water);
      if(touch) assert.ok(['tap','resize'].includes(via));
      prev=expected;
    }
  });
}
test('different seeds change the walk',()=>assert.notDeepEqual(plan(1,100,true),plan(2,100,true)));
test('test generator has no global random dependency',()=>{
  const prior=Math.random;
  try { Math.random=()=>{throw Error('unseeded')}; plan(612,64,false); }
  finally { Math.random=prior; }
});
for(const [seed,steps] of [[-1,10],[2**32,10],[0.5,10],[1,0],[1,5001],[NaN,2]]) {
  test('reject seed '+seed+' steps '+steps,()=>assert.throws(()=>plan(seed,steps,false)));
}
const good={kind:'game',ready:true,...initial(),duplicateCommands:0,pendingPointers:0,invalidNumbers:0};
test('accept complete state',()=>verify(good,initial(),'game'));
for (const [field,value] of Object.entries({
  kind:'fixture',ready:false, water:-1,pours:1,tool:'pick',preview:'can',panel:'map',
  duplicateCommands:1,pendingPointers:2,invalidNumbers:1
})) test('detect invalid '+field,()=>assert.throws(()=>verify({...good,[field]:value},initial(),'game')));
test('missing field is not a zero',()=>assert.throws(()=>verify({...good,invalidNumbers:undefined},initial(),'game')));
