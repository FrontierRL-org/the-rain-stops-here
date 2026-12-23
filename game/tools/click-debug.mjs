#!/usr/bin/env node
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const chrome = process.env.LOCAL_BROWSER;
const chromeArgs = (process.env.LOCAL_BROWSER_ARGS || '').split(' ').filter(Boolean);
const server = spawn(process.execPath, [resolve(root, 'tools/serve.mjs'), '--port', '0'], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
const origin = await new Promise((ok) => { let t = ''; server.stdout.on('data', (c) => { t += c; const m = t.match(/http:\/\/127\.0\.0\.1:\d+\//); if (m) ok(m[0].slice(0, -1)); }); });
const browser = await chromium.launch({ headless: true, executablePath: chrome, args: chromeArgs });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
await page.goto(origin + '/', { waitUntil: 'domcontentloaded' });
await page.waitForSelector('#loading', { state: 'hidden', timeout: 30000 });
await page.getByRole('button', { name: 'New journey' }).click();
await page.locator('[data-new-start]').click();
await page.waitForFunction(() => window.__rainApp?.state?.player?.region === 'station', null, { timeout: 15000 });
await page.waitForTimeout(400);
await page.keyboard.press('KeyE');
await page.waitForTimeout(300);
// close dialogue
await page.evaluate(() => window.__rainApp.ui.isDialogueOpen() && window.__rainApp.ui.closeDialogue());
await page.keyboard.down('KeyD'); await page.keyboard.down('KeyS');
for (let i = 0; i < 45; i++) { await page.waitForTimeout(100); if (await page.evaluate(() => window.__rainApp.currentContext?.action === 'plant_pour_cup')) break; }
await page.keyboard.up('KeyD'); await page.keyboard.up('KeyS');
await page.keyboard.press('KeyE');
await page.waitForFunction(() => window.__rainApp.state.plant.open === true, null, { timeout: 5000 });
await page.waitForTimeout(200);
await page.evaluate(() => window.__rainApp.ui.isDialogueOpen() && window.__rainApp.ui.closeDialogue());
await page.waitForTimeout(300);

const target = await page.evaluate(() => {
  const app = window.__rainApp; const st = app.state; const world = app.renderer.world;
  const anchors = Object.values(app.renderer.anchors || {});
  let best = null;
  for (let dx = -5; dx <= 5; dx += 0.5) for (let dz = -5; dz <= 5; dz += 0.5) {
    const d0 = Math.hypot(dx, dz);
    if (d0 < 1.5 || d0 > 4.5) continue;
    const x = st.player.x + dx, z = st.player.z + dz;
    if (!world.isWalkable(x, z, st)) continue;
    if (anchors.some((a) => Math.hypot(x - a.x, z - a.z) <= (a.radius || 2) + 0.4)) continue;
    const p = app.renderer.project({ x, y: 0, z });
    if (p.x < 30 || p.y < 30 || p.x > innerWidth - 30 || p.y > innerHeight - 30) continue;
    const back = app.renderer.pickGround(p.x, p.y);
    const err = back ? Math.hypot(back.x - x, back.z - z) : 999;
    if (err < 1.0 && (!best || err < best.err)) best = { x, z, sx: p.x, sy: p.y, err };
  }
  return best;
});
console.log('target', target);
const before = await page.evaluate(() => ({ x: window.__rainApp.state.player.x, z: window.__rainApp.state.player.z }));
await page.mouse.click(target.sx, target.sy);
await page.waitForTimeout(150);
const afterClick = await page.evaluate(() => ({
  moveTarget: window.__rainApp.moveTarget, keys: [...window.__rainApp.keys], dialogue: window.__rainApp.ui.isDialogueOpen(),
  panel: window.__rainApp.panelKind, ctx: window.__rainApp.currentContext, pending: [...window.__rainApp.pendingPointers],
  x: window.__rainApp.state.player.x, z: window.__rainApp.state.player.z,
}));
await page.waitForTimeout(1300);
const after = await page.evaluate(() => ({ x: window.__rainApp.state.player.x, z: window.__rainApp.state.player.z, moveTarget: window.__rainApp.moveTarget }));
console.log('before', before, 'afterClick', afterClick, 'after', after, 'moved', Math.hypot(after.x - before.x, after.z - before.z));
await browser.close(); server.kill('SIGTERM');
