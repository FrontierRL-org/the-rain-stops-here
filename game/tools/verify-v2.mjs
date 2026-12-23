#!/usr/bin/env node
// Real-browser check for the v2 fixes (uses the GPU Chromium on spark-779e).
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdir } from 'node:fs/promises';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const chrome = process.env.LOCAL_BROWSER;
const chromeArgs = (process.env.LOCAL_BROWSER_ARGS || '').split(' ').filter(Boolean);
const out = resolve(root, 'proof/v2');
await mkdir(out, { recursive: true });

const server = spawn(process.execPath, [resolve(root, 'tools/serve.mjs'), '--port', '0'], {
  cwd: root, stdio: ['ignore', 'pipe', 'pipe'],
});
const origin = await new Promise((ok, fail) => {
  let text = '';
  server.stdout.on('data', (c) => { text += c; const m = text.match(/http:\/\/127\.0\.0\.1:\d+\//); if (m) ok(m[0].slice(0, -1)); });
  setTimeout(() => fail(new Error('server did not start')), 8000);
});

const errors = [];
const results = {};
let browser;
try {
  browser = await chromium.launch({ headless: true, executablePath: chrome, args: chromeArgs });

  // ---------------- Desktop 1440x900 ----------------
  const desk = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await desk.newPage();
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text()); });
  await page.goto(origin + '/', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#loading', { state: 'hidden', timeout: 30000 });
  await page.getByRole('button', { name: 'New journey' }).click();
  await page.locator('#new-seed').fill('612');
  await page.getByRole('button', { name: 'Punch this ticket' }).click();
  await page.waitForFunction(() => window.__rainApp?.state?.player?.region === 'station', null, { timeout: 15000 });
  await page.waitForTimeout(600);

  // kbd/label overlap at desktop
  results.desktopActionCluster = await page.evaluate(() => {
    const out = {};
    for (const id of ['btn-tool', 'btn-inspect', 'btn-evade']) {
      const b = document.getElementById(id);
      const small = b.querySelector('small');
      const kbd = b.querySelector('kbd');
      const r1 = small.getBoundingClientRect(), r2 = kbd.getBoundingClientRect();
      const overlap = !(r1.right <= r2.left || r2.right <= r1.left || r1.bottom <= r2.top || r2.bottom <= r1.top);
      out[id] = { label: small.textContent, overlap, label: [Math.round(r1.left), Math.round(r1.top), Math.round(r1.width), Math.round(r1.height)], kbd: [Math.round(r2.left), Math.round(r2.top), Math.round(r2.width), Math.round(r2.height)] };
    }
    return out;
  });
  await page.screenshot({ path: resolve(out, 'desktop-hud.png') });
  await page.locator('#action-cluster').screenshot({ path: resolve(out, 'desktop-action-cluster.png') });

  // cup flow: pick up -> "Carry the cup to the plant" disabled -> walk near plant -> pour
  const ctx0 = await page.evaluate(() => window.__rainApp.currentContext);
  results.cup = { startContext: ctx0?.label, startAction: ctx0?.action };
  await page.keyboard.press('KeyE'); // cup_pick dialogue opens
  await page.waitForTimeout(200);
  await page.keyboard.press('KeyE'); // closes the dialogue
  await page.waitForTimeout(200);
  const afterPick = await page.evaluate(() => ({ state: { cupTaken: window.__rainApp.state.station.cupTaken, carrying: window.__rainApp.state.player.carrying }, ctx: window.__rainApp.currentContext }));
  results.cup.afterPick = { cupTaken: afterPick.state.cupTaken, carrying: afterPick.state.carrying, label: afterPick.ctx?.label, action: afterPick.ctx?.action, enabled: afterPick.ctx?.enabled };

  // press E at the cup anchor: must NOT pour; must toast reason
  await page.keyboard.press('KeyE');
  await page.waitForTimeout(250);
  const plantState1 = await page.evaluate(() => ({ open: window.__rainApp.state.plant.open, cause: window.__rainApp.state.plant.firstCause, toast: [...document.querySelectorAll('#toast-stack .toast')].map((t) => t.textContent) }));
  results.cup.pressedAtCup = plantState1;
  await page.screenshot({ path: resolve(out, 'desktop-cup-disabled.png') });

  // walk with real keys toward the plant (D + S) until the context switches to the pour
  await page.keyboard.down('KeyD'); await page.keyboard.down('KeyS');
  let pourCtx = null;
  for (let i = 0; i < 60; i++) {
    await page.waitForTimeout(100);
    const c = await page.evaluate(() => ({ label: window.__rainApp.currentContext?.label, action: window.__rainApp.currentContext?.action, x: window.__rainApp.state.player.x, z: window.__rainApp.state.player.z }));
    if (c.action === 'plant_pour_cup') { pourCtx = c; break; }
  }
  await page.keyboard.up('KeyD'); await page.keyboard.up('KeyS');
  results.cup.afterWalking = pourCtx;
  await page.screenshot({ path: resolve(out, 'desktop-at-plant.png') });
  if (pourCtx) {
    await page.keyboard.press('KeyE');
    await page.waitForTimeout(300);
    results.cup.afterPour = await page.evaluate(() => ({ open: window.__rainApp.state.plant.open, cause: window.__rainApp.state.plant.firstCause, moisture: window.__rainApp.state.plots?.[0]?.moisture }));
  }
  await page.keyboard.press('KeyE'); // close dialogue if any

  // journal lead badges
  await page.keyboard.press('KeyJ');
  await page.waitForTimeout(400);
  results.journalBadges = await page.evaluate(() => [...document.querySelectorAll('.lead-thread-mark')].map((el) => ({ text: el.textContent, scrollW: el.scrollWidth, clientW: el.clientWidth })));
  await page.screenshot({ path: resolve(out, 'desktop-journal.png') });
  await page.keyboard.press('Escape');
  await desk.close();

  // ---------------- Phone 390x844 ----------------
  const phone = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const pp = await phone.newPage();
  pp.on('pageerror', (e) => errors.push('phone pageerror: ' + e.message));
  pp.on('console', (m) => { if (m.type() === 'error') errors.push('phone console: ' + m.text()); });
  await pp.goto(origin + '/', { waitUntil: 'domcontentloaded' });
  await pp.waitForSelector('#loading', { state: 'hidden', timeout: 30000 });
  await pp.getByRole('button', { name: 'New journey' }).tap();
  await pp.getByRole('button', { name: 'Punch this ticket' }).tap();
  await pp.waitForFunction(() => window.__rainApp?.state?.player?.region === 'station', null, { timeout: 15000 });
  await pp.waitForTimeout(600);
  results.phoneSizes = await pp.evaluate(() => {
    const ids = ['btn-journal', 'btn-map', 'btn-build', 'btn-pause', 'clock-pill', 'context-more', 'btn-tool', 'btn-inspect', 'btn-evade', 'btn-use'];
    const o = {};
    for (const id of ids) {
      const el = document.getElementById(id);
      if (!el) continue;
      const r = el.getBoundingClientRect();
      o[id] = [Math.round(r.width), Math.round(r.height), Math.round(r.left), Math.round(r.top)];
    }
    // any top-left / top-right overlap?
    const L = document.querySelector('.hud-top-left').getBoundingClientRect();
    const R = document.querySelector('.hud-top-right').getBoundingClientRect();
    const btns = [...document.querySelectorAll('.hud-buttons .icon-btn')].map((b) => b.getBoundingClientRect());
    const clock = document.getElementById('clock-pill').getBoundingClientRect();
    o.overlapClockVsButtons = btns.some((b) => !(clock.right <= b.left || b.right <= clock.left || clock.bottom <= b.top || b.bottom <= clock.top));
    o.overflow = document.documentElement.scrollWidth > innerWidth + 1;
    o.clockWidth = Math.round(clock.width);
    return o;
  });
  await pp.screenshot({ path: resolve(out, 'phone-hud.png') });

  // phone journal card widths
  await pp.locator('#btn-journal').tap();
  await pp.waitForTimeout(400);
  results.phoneJournal = await pp.evaluate(() => [...document.querySelectorAll('.lead-card')].slice(0, 3).map((c) => {
    const sm = c.querySelector('small'); const r = sm?.getBoundingClientRect();
    return { title: c.querySelector('strong')?.textContent, badge: c.querySelector('.lead-thread-mark')?.textContent, smallW: r ? Math.round(r.width) : null, smallH: r ? Math.round(r.height) : null };
  }));
  await pp.screenshot({ path: resolve(out, 'phone-journal.png') });
  await phone.close();

  // ---------------- Landscape 844x390 ----------------
  const land = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const lp = await land.newPage();
  await lp.goto(origin + '/', { waitUntil: 'domcontentloaded' });
  await lp.waitForSelector('#loading', { state: 'hidden', timeout: 30000 });
  await lp.getByRole('button', { name: 'New journey' }).tap();
  await lp.getByRole('button', { name: 'Punch this ticket' }).tap();
  await lp.waitForFunction(() => window.__rainApp?.state?.player?.region === 'station', null, { timeout: 15000 });
  await lp.waitForTimeout(600);
  results.landscapeSizes = await lp.evaluate(() => {
    const ids = ['btn-journal', 'btn-map', 'btn-build', 'btn-pause', 'context-more', 'btn-tool', 'btn-inspect', 'btn-evade', 'btn-use'];
    const o = {};
    for (const id of ids) { const el = document.getElementById(id); if (!el) continue; const r = el.getBoundingClientRect(); o[id] = [Math.round(r.width), Math.round(r.height)]; }
    o.overflow = document.documentElement.scrollWidth > innerWidth + 1;
    return o;
  });
  await lp.screenshot({ path: resolve(out, 'landscape-hud.png') });
  await land.close();

  console.log(JSON.stringify({ errors, results }, null, 2));
} finally {
  await browser?.close();
  server.kill('SIGTERM');
}
