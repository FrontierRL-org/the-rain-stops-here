'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const load = file=>readFileSync(join(__dirname,'..',file),'utf8');
const prompt = load('PROMPT.md');
const guide = load('AGENTS.md');
const cues = JSON.parse(load('voice/cues.json'));
const assembly = prompt.split("### The 350-second assembly")[1].split("### Editorial review")[0];
const shots = [...assembly.matchAll(/^- (\d{3})–(\d{3}) • (.+)$/gm)]
  .map(([,a,b,shot])=>({start:Number(a),end:Number(b),shot}));
test('guide covers every chapter',()=>{
  const ids=[...prompt.matchAll(/^## (\d\dA?) \/ /gm)].map(m=>m[1]);
  assert.equal(ids.length,22);
  for (const id of ids) assert.ok(guide.includes('**'+id+'**'),id);
});
test('images have unique IDs and real paths',()=>{
  const paths=[...prompt.matchAll(/!\[.*?\]\((references\/.+?\.png)\)/g)].map(x=>x[1]);
  const ids=paths.map(s=>Number(s.split('/').at(-1).slice(0,2)));
  assert.deepEqual(ids.sort((a,b)=>a-b),Array.from({length:20},(_,i)=>i+1));
  for(const asset of paths) {
    const bytes=readFileSync(join(__dirname,'..',asset));
    assert.equal(bytes.toString('ascii',1,4),'PNG');
    assert.ok(bytes.readUInt32BE(16)>700 && bytes.readUInt32BE(20)>600);
  }
});
test('no gaps or duplicate frames at cut points',()=>{
  assert.equal(shots.length,36);
  let frame=0;
  for (const {start,end} of shots) {
    assert.equal(start*24,frame);
    assert.ok(end>start);
    frame=end*24;
  }
  assert.equal(frame,8400);
});
for (const fps of [24,30,60]) test('48 kHz master sync at '+fps+' fps',()=>{
  let samples=0;
  for (const {start,end} of shots) samples+=(end-start)*fps*(48000/fps);
  assert.equal(samples,16800000);
});
test('each recording has a stable ID and its own performance window',()=>{
  assert.equal(cues.length,4);
  assert.equal(new Set(cues.map(c=>c.id)).size,4);
  for(let i=1;i<cues.length;i++) assert.ok(cues[i-1].outFrame<=cues[i].inFrame);
});
for (const cue of cues) {
  test(cue.id+' fits a single authorized shot',()=>{
    const {inFrame:a,outFrame:b}=cue;
    assert.ok(Number.isInteger(a) && Number.isInteger(b) && b>a);
    const shot=shots.find(s=>s.start*24<=a && b<=s.end*24);
    assert.equal(shot.start,({pipe:38,today:49,shells:90,drawer:155})[cue.id]);
  });
  test(cue.id+' has a speaking witness and source line',()=>{
    assert.ok(['Ilex','Sedge','Rill'].includes(cue.actor));
    assert.ok(prompt.includes(cue.text));
    assert.ok(prompt.includes(cue.event));
    assert.ok(cue.direction.length>10);
  });
  test(cue.id+' has no implied recording rights',()=>{
    assert.equal(cue.exportApproved,false);
    assert.equal(cue.file,null);
    assert.equal(cue.credit,null);
  });
}
test('four active minutes from opening until the first salute',()=>{
  const opening=prompt.match(/Start (\d+):(\d+)\. Give exactly (\d+) minutes of free play to the first (\d+):(\d+)/);
  const [,h,m,budget,h2,m2]=opening.map(Number);
  assert.equal(((h2-h)*60+(m2-m))*3,budget*60);
});
