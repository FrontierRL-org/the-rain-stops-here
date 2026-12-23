#!/usr/bin/env node
// Check diagonal movement, sprint, foot animation and frame time when blocked.
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const chrome = process.env.LOCAL_BROWSER;
const chromeArgs = (process.env.LOCAL_BROWSER_ARGS || '').split(' ').filter(Boolean);
const server = spawn(process.execPath, [resolve(root, 'tools/serve.mjs'), '--port', '0'], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
const origin = await new Promise((ok) => {
  let t = '';
  server.stdout.on('data', (c) => { t += c; const m = t.match(/http:\/\/127\.0\.0\.1:\d+\//); if (m) ok(m[0].slice(0, -1)); });
});
const browser = await chromium.launch({ headless: true, executablePath: chrome, args: chromeArgs });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on('pageerror', (e) => errors.push(e.message));
await page.goto(origin + '/', { waitUntil: 'domcontentloaded' });
await page.waitForSelector('#loading', { state: 'hidden', timeout: 30000 });
await page.getByRole('button', { name: 'New journey' }).click();
await page.getByRole('button', { name: 'Punch this ticket' }).click();
await page.waitForFunction(() => window.__rainApp?.state?.player?.region === 'station', null, { timeout: 15000 });
await page.waitForTimeout(500);

const pos = () => page.evaluate(() => ({ x: window.__rainApp.state.player.x, z: window.__rainApp.state.player.z, yaw: window.__rainApp.state.player.yaw }));
const feet = () => page.evaluate(() => {
  const rig = window.__rainApp.renderer.purl?.userData?.rig;
  return rig ? { L: rig.footL.pivot.rotation.x, R: rig.footR.pivot.rotation.x, bobY: rig.body.position.y } : null;
});
const fps = (ms) => page.evaluate((dur) => new Promise((ok) => {
  const t = []; let last = performance.now(); const end = last + dur;
  const tick = (now) => { t.push(now - last); last = now; if (now < end) requestAnimationFrame(tick); else ok({ frames: t.length, avg: t.reduce((a, b) => a + b, 0) / t.length, max: Math.max(...t) }); };
  requestAnimationFrame(tick);
}), ms);

const out = {};
// diagonal: hold D + S (east + south) for 700ms
let a = await pos();
await page.keyboard.down('KeyD'); await page.keyboard.down('KeyS');
const feetSamples = [];
for (let i = 0; i < 6; i++) { await page.waitForTimeout(120); feetSamples.push(await feet()); }
await page.keyboard.up('KeyD'); await page.keyboard.up('KeyS');
let b = await pos();
out.diagonal = { from: [a.x, a.z], to: [b.x, b.z], dx: b.x - a.x, dz: b.z - a.z, feet: feetSamples.map((f) => f && Number(f.L.toFixed(3))) };

// straight walk speed
await page.waitForTimeout(300);
await page.evaluate(() => { const s = window.__rainApp.state; s.player.x = 0.2; s.player.z = 2.25; });
await page.waitForTimeout(100);
a = await pos();
await page.keyboard.down('KeyD'); await page.waitForTimeout(700); await page.keyboard.up('KeyD');
b = await pos();
out.walkSpeed = Math.hypot(b.x - a.x, b.z - a.z) / 0.7;

// sprint: Shift + D
await page.waitForTimeout(200);
await page.evaluate(() => { const s = window.__rainApp.state; s.player.x = 0.2; s.player.z = 2.25; });
await page.waitForTimeout(100);
a = await pos();
await page.keyboard.down('ShiftLeft'); await page.keyboard.down('KeyD');
await page.waitForTimeout(700);
await page.keyboard.up('KeyD'); await page.keyboard.up('ShiftLeft');
b = await pos();
out.sprintSpeed = Math.hypot(b.x - a.x, b.z - a.z) / 0.7;

// after clicking a HUD button, keyboard movement must still work
await page.evaluate(() => { const s = window.__rainApp.state; s.player.x = 0.2; s.player.z = 2.25; });
await page.locator('#context-primary').click();
await page.waitForTimeout(200);
// close any dialogue that the take-cup click opened
const dialogueOpen = await page.evaluate(() => !document.querySelector('#dialogue-card').hidden);
if (dialogueOpen) await page.locator('#dialogue-continue').click();
await page.waitForTimeout(200);
await page.evaluate(() => { const s = window.__rainApp.state; s.player.x = 0.2; s.player.z = 2.25; });
a = await pos();
await page.keyboard.down('KeyW'); await page.keyboard.down('KeyD');
await page.waitForTimeout(600);
await page.keyboard.up('KeyW'); await page.keyboard.up('KeyD');
b = await pos();
out.afterButtonClick = { dx: b.x - a.x, dz: b.z - a.z, dialogueWasOpen: dialogueOpen };

// run into something: from start head west (A) toward the flag/bench until blocked
await page.waitForTimeout(300);
const before = await fps(1000);
await page.keyboard.down('KeyA');
await page.waitForTimeout(1200); // hit the collider and keep pushing
const pushing = await fps(1500);
await page.keyboard.up('KeyA');
const after = await fps(800);
out.fps = { before, pushing, after };
const st = await pos();
out.blockedAt = [st.x, st.z];

console.log(JSON.stringify({ out, errors }, null, 2));
await browser.close();
server.kill('SIGTERM');
