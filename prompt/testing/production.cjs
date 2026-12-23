'use strict';
// Run only in --game mode. The future game provides a thin adapter to production logic.
const { test, before } = require('node:test');
const assert = require('node:assert/strict');
const { pathToFileURL } = require('node:url');
let api;
before(async () => {
  api = await import(pathToFileURL(process.env.RAIN_API).href);
  for (const name of ['signals','minuteFrame','inspection','voice','waterRow','cell','canResume']) {
    assert.equal(typeof api[name],'function','Missing production binding '+name);
  }
});

for (const [from,to,count] of [
  [1090,1091,0], [1091,1092,1], [1090,1093,1], [1092,1092,0], [1092,1094,0],
  [1439,1440,0], [1092,2532,1], [1091,2532,2], [0,4320,3]
]) test('signal count '+from+' to '+to,()=>assert.equal(api.signals(from,to),count));
for (const [tick,frame] of [[0,0],[1,1],[450,450],[1584,1584],[2268,2268],[3599,3599],
                            [3600,0],[3601,1],[7199,3599],[360000,0]]) {
  test('chamber sample '+tick,()=>assert.equal(api.minuteFrame(tick),frame));
}

const opening = { action:'raise', clear:true, service:'elevated', far:'oru',
  learned:true, lens:true, practiced:true, visible:true };
for (const [name,change,reply,released] of [
  ['qualified witness',{},'oru',true],
  ['seasonal gate',{service:'seasonal'},'oru',true],
  ['closed with a friend',{service:'ferry'},'oru',false],
  ['skipped practice',{practiced:false},'oru',false],
  ['only the side screen',{lens:false},'oru',false],
  ['blocked after a water change',{clear:false},'oru',false],
  ['retire without signal',{action:'rest'},'none',false],
  ['never taught',{learned:false},'none',false],
  ['screen down and irrigation',{visible:false,lens:false},'none',false],
  ['actual far graduate',{far:'graduate'},'graduate',true],
  ['separate graduates',{action:'pass',far:'graduate'},'graduate',true],
  ['closed with nobody',{service:'ferry',far:'none',learned:false},'none',false]
]) test('inspection '+name,()=>{
  const actual=api.inspection({...opening,...change});
  assert.equal(actual.reply,reply);
  assert.equal(actual.released,released);
});

const voice = {cue:'drawer',event:'IV4.drawer',actor:'Sedge',present:true,inCut:true,
  decoded:true,frames:72,approved:true,muted:false};
for (const [name,change,allowed] of [
  ['verified',{},true],['exact fit',{frames:108},true],['overlong',{frames:109},false],
  ['no performance',{decoded:false},false],['not present',{present:false},false],
  ['action excluded',{inCut:false},false],['wrong event',{event:'III1.shells'},false],
  ['wrong actor',{actor:'Ilex'},false],['revoked',{approved:false},false],
  ['muted',{muted:true},false],['empty',{frames:0},false]
]) test('shared dialogue '+name,()=>assert.equal(api.voice({...voice,...change}),allowed));

for (const [name,cells,water,cancelled,repeated,wet] of [
  ['cancel',['a','b'],2,true,false,[]],
  ['empty reservoir',['a'],0,false,false,[]],
  ['empty row',[],2,false,false,[]],
  ['affordable prefix',['a','b','c'],2,false,false,['a','b']],
  ['one square',['c'],2,false,false,['c']],
  ['backtrack',['a','b','a'],2,false,false,['a','b']],
  ['same command twice',['a'],2,false,true,['a']]
]) test('bed '+name,async()=>{
  const state=await api.waterRow({cells,water,cancelled,repeated});
  assert.equal(state.remaining,water-wet.length);
  assert.deepEqual(state.wet,wet);
});

for(const [position,cell,offset] of [[-50.5,-2,49.5],[-50,-1,0],[-.625,-1,49.375],
  [0,0,0],[49.375,0,49.375],[50,1,0],[5000150,100003,0]]) {
  test('world coordinate '+position,()=>assert.deepEqual(api.cell(position),{cell,offset}));
}
const save={status:'resumable',revision:4,tokenRevision:4,run:'a',tokenRun:'a',lease:'free'};
for(const [name,change,allowed] of [
  ['current',{},true],['already consumed',{tokenRevision:3},false],
  ['future revision',{tokenRevision:5},false],['another journey',{tokenRun:'b'},false],
  ['other live owner',{lease:'other'},false],['terminal',{status:'memorial'},false]
]) test('One-Way continuation '+name,async()=>assert.equal(await api.canResume({...save,...change}),allowed));
