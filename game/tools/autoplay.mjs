#!/usr/bin/env node
// Human-like autoplay for The Rain Stops Here.
// Boots the real game in GPU Chromium, plays the opening with keyboard + mouse
// (and one touch pass), opens every panel, reaches the 18:12 signal, sleeps,
// visits the Ward, and fails on console/page errors or frame-error toast spam.
//
// Usage:
//   LOCAL_BROWSER=/path/chrome node tools/autoplay.mjs
//   (LOCAL_BROWSER_ARGS overrides the default Linux GPU flags)
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdir, writeFile } from 'node:fs/promises';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = resolve(root, 'proof/v3');
await mkdir(OUT, { recursive: true });
const CHROME = process.env.LOCAL_BROWSER
  || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const CHROME_ARGS = (process.env.LOCAL_BROWSER_ARGS
  || '--use-gl=angle --use-angle=gl-egl --ignore-gpu-blocklist --enable-gpu').split(' ').filter(Boolean);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const steps = [];
const errors = [];
const toasts = [];
const shots = [];
function step(name, ok, detail = '') {
  steps.push({ name, ok: Boolean(ok), detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`);
  return Boolean(ok);
}
function fail(msg) { errors.push(msg); }

async function startServer() {
  const server = spawn(process.execPath, [resolve(root, 'tools/serve.mjs'), '--port', '0'], {
    cwd: root, stdio: ['ignore', 'pipe', 'pipe'],
  });
  const origin = await new Promise((ok, bad) => {
    let text = '';
    const timer = setTimeout(() => bad(new Error('server did not start')), 8000);
    server.stdout.on('data', (c) => {
      text += c;
      const m = text.match(/http:\/\/127\.0\.0\.1:\d+\//);
      if (m) { clearTimeout(timer); ok(m[0].slice(0, -1)); }
    });
    server.on('exit', (code) => bad(new Error(`server exited ${code}: ${text}`)));
  });
  return { server, origin };
}

function hook(page) {
  page.on('pageerror', (e) => fail(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') fail(`console: ${m.text().slice(0, 400)}`); });
  page.on('requestfailed', (r) => fail(`requestfailed: ${r.url()}`));
  page.on('request', (r) => {
    const u = r.url();
    if (!u.startsWith('http://127.0.0.1') && !u.startsWith('data:') && !u.startsWith('blob:')) fail(`outbound request: ${u}`);
  });
}

async function newGamePage(browser, { width = 1440, height = 900, touch = false } = {}) {
  const context = await browser.newContext({
    viewport: { width, height },
    hasTouch: touch, isMobile: touch, deviceScaleFactor: touch ? 2 : 1,
    serviceWorkers: 'block',
  });
  await context.addInitScript(() => {
    window.__qaToasts = [];
    document.addEventListener('DOMContentLoaded', () => {
      const found = document.getElementById('toast-stack');
      if (!found) return;
      new MutationObserver((muts) => {
        for (const m of muts) for (const n of m.addedNodes) {
          if (n.nodeType === 1) window.__qaToasts.push(n.textContent || '');
        }
      }).observe(found, { childList: true });
    });
  });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  hook(page);
  return { context, page };
}

async function gotoTitles(page, origin) {
  await page.goto(origin + '/', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForSelector('#loading', { state: 'hidden', timeout: 30000 });
  if (await page.locator('#boot-error').isVisible()) {
    const text = await page.locator('#boot-error').innerText();
    throw Object.assign(new Error('boot-error: ' + text), { gpuFlake: /WebGL context/i.test(text) });
  }
  await page.waitForSelector('#title-screen:not([hidden])', { timeout: 30000 });
}

async function bootWithRetry(browser, origin, opts) {
  let last;
  for (let attempt = 1; attempt <= 4; attempt += 1) {
    const { context, page } = await newGamePage(browser, opts);
    try {
      await gotoTitles(page, origin);
      return { context, page };
    } catch (error) {
      last = error;
      await context.close().catch(() => {});
      if (!error.gpuFlake || attempt === 4) throw error;
      console.log(`(GPU context flake on attempt ${attempt}; waiting 15 s and retrying)`);
      await sleep(15000);
    }
  }
  throw last;
}

const snap = async (page, name) => {
  const path = resolve(OUT, name);
  await page.screenshot({ path });
  shots.push(name);
  return path;
};
const readState = (page) => page.evaluate(() => {
  const a = window.__rainApp;
  const s = a?.state;
  if (!s) return null;
  return {
    x: s.player.x, z: s.player.z, region: s.player.region, carrying: s.player.carrying,
    minute: s.calendar.minute, day: s.calendar.day, water: s.player.water,
    cupTaken: s.station.cupTaken, plantOpen: s.plant.open, firstCause: s.plant.firstCause,
    signalPending: s.calendar.signalPending, firstEvening: s.station.firstEveningResolved,
    storyI: s.story?.I?.cursor, panelKind: a.panelKind, ctx: a.currentContext?.action || null,
    ctxLabel: a.currentContext?.label || null, tool: s.tools.selected,
  };
});

async function closeDialogueIfAny(page) {
  const open = await page.locator('#dialogue-card').isVisible().catch(() => false);
  if (!open) return false;
  const cont = page.locator('#dialogue-continue');
  if (await cont.isVisible().catch(() => false)) await cont.click();
  else await page.keyboard.press('KeyE');
  await page.waitForTimeout(150);
  return true;
}

async function main() {
  const { server, origin } = await startServer();
  let browser;
  try {
    browser = await chromium.launch({ headless: true, executablePath: CHROME, args: CHROME_ARGS });
    // ---------------- Desktop pass ----------------
    const { context, page } = await bootWithRetry(browser, origin, { width: 1440, height: 900 });
    await snap(page, '01-title.png');

    await page.getByRole('button', { name: 'New journey' }).click();
    await page.waitForSelector('#panel-layer:not([hidden])');
    if (await page.locator('[data-new-mode="wanderer"]').count()) {
      await page.locator('[data-new-mode="wanderer"]').click();
    }
    const seed = page.locator('#new-seed');
    if (await seed.isVisible().catch(() => false)) await seed.fill('612');
    await snap(page, '02-new-journey.png');
    await page.locator('[data-new-start]').click();
    await page.waitForFunction(() => window.__rainApp?.state?.player?.region === 'station', null, { timeout: 25000 });
    await page.waitForTimeout(600);
    await snap(page, '03-play-start.png');
    let s = await readState(page);
    step('new journey starts at the station', s && s.region === 'station', `x=${s?.x?.toFixed(2)} z=${s?.z?.toFixed(2)} minute=${Math.round(s?.minute)}`);
    step('start context offers the cracked cup', s.ctx === 'cup_pick', `${s.ctx} — ${s.ctxLabel}`);

    // Take the cup with real E.
    await page.keyboard.press('KeyE');
    await page.waitForFunction(() => window.__rainApp.state.station.cupTaken === true, null, { timeout: 5000 });
    await page.waitForTimeout(200);
    await closeDialogueIfAny(page);
    s = await readState(page);
    step('E takes the cup', s.cupTaken === true && s.carrying === 'cup', `carrying=${s.carrying} ctx=${s.ctxLabel}`);

    // Walk to the six-handed plant with real keys (D + S), then pour with E.
    await page.keyboard.down('KeyD');
    await page.keyboard.down('KeyS');
    let pourReady = false;
    for (let i = 0; i < 45; i += 1) {
      await page.waitForTimeout(100);
      if (await page.evaluate(() => window.__rainApp.currentContext?.action) === 'plant_pour_cup') { pourReady = true; break; }
    }
    await page.keyboard.up('KeyD');
    await page.keyboard.up('KeyS');
    s = await readState(page);
    step('walking to the plant offers the pour', pourReady, `ctx=${s.ctx} at x=${s.x.toFixed(2)} z=${s.z.toFixed(2)}`);
    await snap(page, '04-at-plant.png');
    if (pourReady) {
      await page.keyboard.press('KeyE');
      await page.waitForFunction(() => window.__rainApp.state.plant.open === true, null, { timeout: 5000 });
      await page.waitForTimeout(200);
      await closeDialogueIfAny(page);
      s = await readState(page);
      step('E pours the cup; the plant opens and remembers the cup', s.plantOpen === true && s.firstCause === 'cup', `firstCause=${s.firstCause}`);
    } else fail('could not reach the plant with keyboard');
    await snap(page, '05-plant-open.png');

    // Mouse click-to-walk on the canvas.
    const before = await readState(page);
    const target = await page.evaluate(() => {
      const app = window.__rainApp;
      const st = app.state;
      const world = app.renderer.world;
      const anchors = Object.values(app.renderer.anchors || {});
      let best = null;
      for (let dx = -5; dx <= 5; dx += 0.5) {
        for (let dz = -5; dz <= 5; dz += 0.5) {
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
      }
      return best;
    });
    let mouseMoved = false;
    if (target) {
      await page.mouse.click(target.sx, target.sy);
      await page.waitForTimeout(1400);
      const after = await readState(page);
      mouseMoved = Math.hypot(after.x - before.x, after.z - before.z) > 0.35;
      step('mouse click on the ground walks Purl there', mouseMoved,
        `moved ${Math.hypot(after.x - before.x, after.z - before.z).toFixed(2)} m`);
    } else {
      step('mouse click on the ground walks Purl there', false, 'no clear walkable screen point found');
    }

    // Panels with real keys: journal tabs, map, wheel, pause.
    await page.keyboard.press('KeyJ');
    await page.waitForSelector('#panel-layer:not([hidden])');
    const tabIds = await page.locator('[data-journal-tab]').evaluateAll((els) => els.map((e) => e.dataset.journalTab));
    let tabsOk = tabIds.length >= 6;
    const tabTitles = [];
    for (const id of tabIds) {
      await page.locator(`[data-journal-tab="${id}"]`).click();
      await page.waitForTimeout(140);
      const title = await page.locator('#panel-title').innerText();
      tabTitles.push(`${id}:${title}`);
    }
    step('every journal tab renders', tabsOk && tabTitles.length === tabIds.length, tabTitles.join(' | '));
    await snap(page, '06-journal.png');
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.getElementById('panel-layer').hidden === true, null, { timeout: 4000 });

    await page.keyboard.press('KeyM');
    await page.waitForSelector('#panel-layer:not([hidden])');
    const mapTitle = await page.locator('#panel-title').innerText();
    await page.locator('.map-node').first().click({ timeout: 4000 }).catch(() => {});
    await page.waitForTimeout(120);
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.getElementById('panel-layer').hidden === true, null, { timeout: 4000 });
    step('map opens from M and closes', /paths meet/i.test(mapTitle), mapTitle);

    await page.keyboard.press('KeyQ');
    await page.waitForSelector('#panel-layer:not([hidden])');
    const wheelTitle = await page.locator('#panel-title').innerText();
    if (await page.locator('[data-wheel-tool="can"]').count()) await page.locator('[data-wheel-tool="can"]').click();
    await page.waitForTimeout(80);
    if (await page.locator('[data-wheel-equip]').count()) await page.locator('[data-wheel-equip]').first().click();
    await page.waitForTimeout(200);
    const wheelClosed = await page.evaluate(() => document.getElementById('panel-layer').hidden === true && !window.__rainApp.panelKind);
    step('tool wheel opens, previews and equips', /shape|tool/i.test(wheelTitle) && wheelClosed, wheelTitle);

    await page.keyboard.press('Escape');
    await page.waitForSelector('#panel-layer:not([hidden])');
    const pauseTitle = await page.locator('#panel-title').innerText();
    await snap(page, '07-pause.png');
    await page.keyboard.press('Escape');
    await page.waitForFunction(() => document.getElementById('panel-layer').hidden === true, null, { timeout: 4000 });
    step('pause opens on Esc and closes', Boolean(pauseTitle), pauseTitle);

    // 18:12 signal: advance the opening clock, use the banner and the dialogue.
    await page.evaluate(() => window.__rain.simulate(245));
    await page.waitForTimeout(400);
    s = await readState(page);
    const bannerVisible = await page.locator('#signal-banner').isVisible().catch(() => false);
    step('18:12 signal banner appears', s.signalPending === true && bannerVisible, `minute=${Math.round(s.minute)} banner=${bannerVisible}`);
    await snap(page, '08-signal.png');
    if (bannerVisible) {
      await page.locator('#signal-resolve').click();
      await page.waitForSelector('#dialogue-card:not([hidden])', { timeout: 5000 });
      await snap(page, '09-signal-prompt.png');
      const raise = page.locator('#dialogue-choices button').filter({ hasText: 'Raise the flag' }).first();
      await raise.click();
      await page.waitForTimeout(400);
      await closeDialogueIfAny(page);
      s = await readState(page);
      step('raising the flag resolves the first evening', s.firstEvening === true && (s.storyI || 0) >= 1, `storyI=${s.storyI}`);
    }

    // Walk Purl to the shelter anchor (the opening walk is long), then Rest until
    // morning through the real Inspect action list.
    const shelter = await page.evaluate(() => {
      const a = window.__rainApp.renderer.anchor('station', 'shelter');
      return a ? { x: a.x, z: a.z } : null;
    });
    if (shelter) {
      await page.evaluate(({ x, z }) => window.__rain.command({ type: 'move', x, z }), shelter);
      await page.waitForTimeout(400);
      await page.locator('#btn-inspect').click();
      await page.waitForSelector('#dialogue-card:not([hidden])', { timeout: 5000 });
      const rest = page.locator('#dialogue-choices button').filter({ hasText: /Rest until morning/i }).first();
      if (await rest.count()) {
        await rest.click();
        await page.waitForTimeout(400);
        await closeDialogueIfAny(page);
        await page.waitForTimeout(300);
        s = await readState(page);
        step('rest until morning reaches the next day', s && s.day >= 2, `day=${s?.day} minute=${Math.round(s?.minute || 0)}`);
      } else {
        const choices = await page.locator('#dialogue-choices button').allInnerTexts();
        step('rest until morning reaches the next day', false, 'no Rest choice: ' + choices.join(' / ').slice(0, 160));
        await closeDialogueIfAny(page);
      }
      await snap(page, '10-morning.png');
    } else {
      step('rest until morning reaches the next day', false, 'no shelter anchor');
    }

    // Ward smoke via the game's own debug travel (walking route needs the kettle).
    await page.evaluate(() => window.__rain.goto('ward'));
    await page.waitForTimeout(700);
    s = await readState(page);
    step('Ward loads in the same running page', s.region === 'ward', `region=${s.region}`);
    await snap(page, '11-ward.png');

    // Frame timing over ~2 s.
    const fps = await page.evaluate(() => new Promise((done) => {
      const gaps = []; let last = performance.now();
      function tick(now) {
        gaps.push(now - last); last = now;
        if (gaps.length < 120) requestAnimationFrame(tick);
        else {
          gaps.sort((a, b) => a - b);
          done({ avgMs: gaps.reduce((a, b) => a + b, 0) / gaps.length, p95: gaps[Math.floor(gaps.length * 0.95)] });
        }
      }
      requestAnimationFrame(tick);
    }));
    console.log('frame timing:', JSON.stringify(fps));

    toasts.push(...await page.evaluate(() => window.__qaToasts || []));
    await context.close();

    // ---------------- Phone touch pass ----------------
    const phone = await bootWithRetry(browser, origin, { width: 390, height: 844, touch: true });
    const pp = phone.page;
    await snap(pp, '12-phone-title.png');
    await pp.getByRole('button', { name: 'New journey' }).tap();
    await pp.waitForSelector('#panel-layer:not([hidden])');
    await snap(pp, '13-phone-new-journey.png');
    await pp.locator('[data-new-start]').tap();
    await pp.waitForFunction(() => window.__rainApp?.state?.player?.region === 'station', null, { timeout: 25000 });
    await pp.waitForTimeout(500);
    await snap(pp, '14-phone-play.png');
    const pstate = await pp.evaluate(() => ({
      w: document.documentElement.scrollWidth, iw: innerWidth,
      ctx: window.__rainApp.currentContext?.action,
    }));
    step('phone portrait loads without horizontal overflow', pstate.w <= pstate.iw + 1, `scrollW=${pstate.w} innerW=${pstate.iw}`);
    if (pstate.ctx === 'cup_pick') {
      await pp.locator('#context-primary').tap();
      await pp.waitForFunction(() => window.__rainApp.state.station.cupTaken === true, null, { timeout: 5000 });
      await pp.waitForTimeout(200);
      if (await pp.locator('#dialogue-continue').isVisible().catch(() => false)) await pp.locator('#dialogue-continue').tap();
      await pp.waitForTimeout(200);
      const ps = await readState(pp);
      step('phone: tap the primary button takes the cup', ps.cupTaken === true, `carrying=${ps.carrying}`);
      await snap(pp, '15-phone-cup.png');
    } else fail('phone start context was not cup_pick: ' + pstate.ctx);
    toasts.push(...await pp.evaluate(() => window.__qaToasts || []));
    await phone.context.close();
  } finally {
    await browser?.close();
    server.kill('SIGTERM');
  }

  const snagToasts = toasts.filter((t) => /snag in the frame/i.test(t));
  if (snagToasts.length) fail(`frame-error toasts: ${snagToasts.length} (${snagToasts[0]})`);
  const failedSteps = steps.filter((st) => !st.ok);
  const report = { ok: failedSteps.length === 0 && errors.length === 0, steps, errors: [...new Set(errors)], toasts, shots };
  await writeFile(resolve(OUT, 'autoplay-report.json'), JSON.stringify(report, null, 2));
  console.log(`\nsteps: ${steps.filter((x) => x.ok).length}/${steps.length} pass · errors: ${report.errors.length} · toasts: ${toasts.length} · shots: ${shots.length}`);
  if (report.errors.length) console.log('ERRORS:\n' + report.errors.slice(0, 10).join('\n'));
  process.exitCode = report.ok ? 0 : 1;
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
