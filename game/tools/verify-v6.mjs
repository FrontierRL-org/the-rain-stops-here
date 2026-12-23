#!/usr/bin/env node
// Checks for the three v6 fixes (#212–#214) on desktop and a 390x844 touch phone.
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdir, writeFile } from 'node:fs/promises';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const chrome = process.env.LOCAL_BROWSER
  || '/home/sam/frl-codex-seats/front_games_rain/scratch/webgl/browsers/chromium-1260/chrome-linux-arm64/chrome';
const chromeArgs = (process.env.LOCAL_BROWSER_ARGS
  || '--use-gl=angle --use-angle=gl-egl --ignore-gpu-blocklist --enable-gpu').split(' ').filter(Boolean);
const out = resolve(root, 'proof/v6');
await mkdir(out, { recursive: true });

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

const errors = [];
let browser;
const checks = [];
function check(name, ok, detail = '') {
  checks.push({ name, ok: Boolean(ok), detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? '  — ' + detail : ''}`);
}

function attach(page, tag) {
  page.on('pageerror', (e) => errors.push(`${tag} pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`${tag} console: ${m.text().slice(0, 240)}`); });
}

async function boot(browser, { width, height, touch = false }) {
  const context = await browser.newContext({
    viewport: { width, height }, hasTouch: touch, isMobile: touch, deviceScaleFactor: touch ? 2 : 1,
    serviceWorkers: 'block',
  });
  const page = await context.newPage();
  page.setDefaultTimeout(15000);
  attach(page, touch ? 'phone' : 'desktop');
  await page.goto(origin + '/', { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForSelector('#loading', { state: 'hidden', timeout: 30000 });
  if (await page.locator('#boot-error').isVisible().catch(() => false)) {
    throw new Error('boot-error: ' + await page.locator('#boot-error').innerText());
  }
  await page.waitForSelector('#title-screen:not([hidden])', { timeout: 30000 });
  return { context, page };
}

async function startJourney(page, touch = false) {
  const click = (locator) => (touch ? locator.tap() : locator.click());
  await click(page.getByRole('button', { name: 'New journey' }));
  await page.waitForSelector('#panel-layer:not([hidden])');
  await click(page.locator('[data-new-start]'));
  await page.waitForFunction(() => window.__rainApp?.state?.player?.region === 'station', null, { timeout: 25000 });
  await page.waitForTimeout(500);
}

async function toastInfo(page) {
  return page.evaluate(() => {
    const stack = document.getElementById('toast-stack');
    const panel = document.getElementById('panel-layer');
    const card = document.getElementById('panel-card');
    const toast = [...(stack?.querySelectorAll('.toast') || [])].at(-1);
    if (!toast) return null;
    const rect = toast.getBoundingClientRect();
    const panelRect = card.getBoundingClientRect();
    return {
      text: toast.innerText.trim(),
      stackParentId: stack.parentElement?.id || '',
      stackZ: Number(getComputedStyle(stack).zIndex) || 0,
      panelZ: Number(getComputedStyle(panel).zIndex) || 0,
      display: getComputedStyle(toast).display,
      opacity: Number(getComputedStyle(toast).opacity),
      rect: { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right },
      panelTop: panelRect.top,
      inViewport: rect.top >= 0 && rect.left >= 0 && rect.bottom <= innerHeight && rect.right <= innerWidth,
    };
  });
}

async function visibleKbd(page) {
  return page.evaluate(() => [...document.querySelectorAll('kbd')].filter((el) => {
    const cs = getComputedStyle(el);
    const r = el.getBoundingClientRect();
    return cs.display !== 'none' && cs.visibility !== 'hidden' && r.width > 0 && r.height > 0;
  }).map((el) => el.textContent.trim()));
}

try {
  browser = await chromium.launch({ headless: true, executablePath: chrome, args: chromeArgs });

  // ---------- Desktop 1280x800 ----------
  const d = await boot(browser, { width: 1280, height: 800 });
  const dp = d.page;
  await startJourney(dp);
  await dp.locator('#btn-pause').click();
  await dp.waitForSelector('#panel-layer:not([hidden])');
  await dp.waitForTimeout(200);
  const desktopPause = await dp.evaluate(() => ({
    touchClass: document.body.classList.contains('touch'),
    heading: [...document.querySelectorAll('#panel-content h3')].map((h) => h.innerText).join('|'),
    next: document.querySelector('#panel-content .sketch-card')?.innerText || '',
    kbdRowDisplay: (() => { const el = document.querySelector('#panel-content .kbd-row'); return el ? getComputedStyle(el).display : 'missing'; })(),
  }));
  check('desktop keeps keyboard guide in Pause', !desktopPause.touchClass && desktopPause.heading.includes('Keys & touch') && desktopPause.kbdRowDisplay !== 'none' && /W A S D|WASD/.test(desktopPause.next), JSON.stringify(desktopPause));

  await dp.locator('[data-panel-action="save-now"]').click();
  await dp.waitForFunction(() => document.querySelector('[data-panel-action="save-now"]')?.textContent?.includes('Saved'), null, { timeout: 5000 });
  await dp.waitForTimeout(260);
  const dToast = await toastInfo(dp);
  check('desktop Save now shows confirmation above pause',
    dToast && dToast.text.includes('Ticket stamped locally') && dToast.stackParentId === 'app'
      && dToast.stackZ > dToast.panelZ && dToast.inViewport && dToast.display !== 'none' && dToast.opacity > 0.5,
    JSON.stringify(dToast));
  check('desktop Save now button changes to Saved', (await dp.locator('[data-panel-action="save-now"]').innerText()).includes('Saved'));
  await dp.screenshot({ path: resolve(out, 'desktop-pause-saved.jpg'), type: 'jpeg', quality: 80 });
  await d.context.close();

  // ---------- Phone 390x844 touch ----------
  const p = await boot(browser, { width: 390, height: 844, touch: true });
  const pp = p.page;
  await startJourney(pp, true);
  await pp.locator('#btn-pause').tap();
  await pp.waitForSelector('#panel-layer:not([hidden])');
  await pp.waitForTimeout(200);
  const phonePause = await pp.evaluate(() => ({
    touchClass: document.body.classList.contains('touch'),
    heading: [...document.querySelectorAll('#panel-content h3')].map((h) => h.innerText).join('|'),
    next: document.querySelector('#panel-content .sketch-card')?.innerText || '',
    kbdRows: [...document.querySelectorAll('#panel-content .kbd-row')].filter((el) => getComputedStyle(el).display !== 'none').length,
    pauseCopy: document.querySelector('#panel-content')?.innerText || '',
  }));
  const phoneKbdPause = await visibleKbd(pp);
  check('phone Pause has touch-only NEXT card', phonePause.touchClass && phonePause.heading.includes('Touch controls') && !/W A S D|WASD|Shift/.test(phonePause.next) && /Drag the ring|tap/i.test(phonePause.next), JSON.stringify({ heading: phonePause.heading, next: phonePause.next }));
  check('phone Pause hides keyboard guide and every kbd badge', phonePause.kbdRows === 0 && phoneKbdPause.length === 0 && !/Esc|Escape|Shift/.test(phonePause.pauseCopy), JSON.stringify({ kbdRows: phonePause.kbdRows, visibleKbd: phoneKbdPause }));

  await pp.locator('[data-panel-action="save-now"]').tap();
  await pp.waitForFunction(() => document.querySelector('[data-panel-action="save-now"]')?.textContent?.includes('Saved'), null, { timeout: 5000 });
  await pp.waitForTimeout(260);
  const pToast = await toastInfo(pp);
  check('phone Save now shows confirmation above pause',
    pToast && pToast.text.includes('Ticket stamped locally') && pToast.stackParentId === 'app'
      && pToast.stackZ > pToast.panelZ && pToast.inViewport && pToast.display !== 'none' && pToast.opacity > 0.5
      && pToast.rect.bottom <= pToast.panelTop,
    JSON.stringify(pToast));
  await pp.screenshot({ path: resolve(out, 'phone-pause-saved.jpg'), type: 'jpeg', quality: 80 });
  await pp.locator('[data-panel-action="close"]').tap();
  await pp.waitForSelector('#panel-layer', { state: 'hidden' });

  // Tool wheel: no E/Esc key badges on touch.
  await pp.locator('#btn-tool').tap();
  await pp.waitForSelector('#panel-layer:not([hidden])');
  await pp.waitForTimeout(150);
  const wheel = await pp.evaluate(() => ({
    kbdVisible: [...document.querySelectorAll('#panel-layer kbd')].filter((el) => {
      const r = el.getBoundingClientRect();
      return getComputedStyle(el).display !== 'none' && r.width > 0 && r.height > 0;
    }).map((el) => el.textContent.trim()),
    footer: document.querySelector('#panel-footer')?.innerText || '',
  }));
  check('phone tool wheel has no keyboard labels', wheel.kbdVisible.length === 0 && !/Esc/.test(wheel.footer) && /\bE\b/.test(wheel.footer) === false, JSON.stringify(wheel));
  await pp.screenshot({ path: resolve(out, 'phone-wheel.jpg'), type: 'jpeg', quality: 80 });
  await pp.locator('#panel-close').tap();
  await pp.waitForSelector('#panel-layer', { state: 'hidden' });

  // Cup dialogue Continue: no E badge on touch.
  await pp.locator('#btn-use').tap();
  await pp.waitForSelector('#dialogue-card:not([hidden])');
  await pp.waitForTimeout(150);
  const dialogue = await pp.evaluate(() => {
    const b = document.getElementById('dialogue-continue');
    const k = b.querySelector('kbd');
    return {
      innerText: b.innerText.trim(),
      kbdDisplay: k ? getComputedStyle(k).display : 'missing',
      kbdRect: k ? k.getBoundingClientRect().width : -1,
    };
  });
  check('phone dialogue Continue hides its E badge', dialogue.innerText === 'Continue' && dialogue.kbdDisplay === 'none' && dialogue.kbdRect === 0, JSON.stringify(dialogue));
  await pp.locator('#dialogue-continue').tap();
  await pp.waitForSelector('#dialogue-card', { state: 'hidden' });

  // #214: scroll journal tabs to the far right, close, open Build -> Home & plans centered.
  await pp.locator('#btn-journal').tap();
  await pp.waitForSelector('#panel-layer:not([hidden])');
  await pp.waitForTimeout(150);
  const scrolled = await pp.evaluate(() => {
    const tabs = document.getElementById('panel-tabs');
    tabs.scrollLeft = tabs.scrollWidth;
    return { left: tabs.scrollLeft, max: tabs.scrollWidth - tabs.clientWidth };
  });
  await pp.waitForTimeout(120);
  await pp.locator('#panel-close').tap();
  await pp.waitForSelector('#panel-layer', { state: 'hidden' });
  await pp.locator('#btn-build').tap();
  await pp.waitForFunction(() => document.getElementById('panel-title')?.textContent === 'A house made of choices', null, { timeout: 5000 });
  await pp.waitForTimeout(200);
  const tabsAfterBuild = await pp.evaluate(() => {
    const tabs = document.getElementById('panel-tabs');
    const active = tabs.querySelector('[aria-selected="true"]');
    const tr = tabs.getBoundingClientRect();
    const ar = active?.getBoundingClientRect();
    const visible = [...tabs.querySelectorAll('[aria-selected]')].filter((el) => {
      const r = el.getBoundingClientRect();
      return r.right > tr.left && r.left < tr.right;
    }).map((el) => el.textContent.trim());
    return {
      active: active?.textContent.trim(),
      scrollLeft: tabs.scrollLeft,
      max: tabs.scrollWidth - tabs.clientWidth,
      tabsLeft: tr.left, tabsRight: tr.right,
      activeLeft: ar?.left, activeRight: ar?.right,
      fullyVisible: Boolean(ar && ar.left >= tr.left - 1 && ar.right <= tr.right + 1),
      centeredError: ar ? Math.abs((ar.left + ar.right) / 2 - (tr.left + tr.right) / 2) : null,
      visible,
    };
  });
  check('phone Build centers the active Home & plans tab',
    tabsAfterBuild.active === 'Home & plans' && tabsAfterBuild.fullyVisible && tabsAfterBuild.visible.includes('Home & plans')
      && tabsAfterBuild.centeredError !== null && tabsAfterBuild.centeredError < 20,
    JSON.stringify({ before: scrolled, after: tabsAfterBuild }));
  await pp.screenshot({ path: resolve(out, 'phone-build-tabs.jpg'), type: 'jpeg', quality: 80 });

  // Settings keeps its key row hidden too.
  await pp.locator('[data-journal-tab="settings"]').click();
  await pp.waitForFunction(() => document.getElementById('panel-title')?.textContent === 'How the valley meets you');
  await pp.waitForTimeout(150);
  const settingsKbd = await visibleKbd(pp);
  check('phone Settings hides shortcut row', settingsKbd.length === 0, JSON.stringify(settingsKbd));
  await pp.locator('#panel-close').tap();
  await pp.waitForSelector('#panel-layer', { state: 'hidden' });

  // Bonus audit: build-mode HUD/toast copy is touch-neutral too.
  await pp.evaluate(() => {
    const a = window.__rainApp;
    a.state.home.phase = 2;
    document.getElementById('toast-stack').replaceChildren();
    a.openBuild();
  });
  await pp.waitForSelector('#panel-layer:not([hidden])');
  await pp.locator('[data-plan]:not([disabled])').first().click();
  await pp.waitForSelector('[data-build-action="begin"]');
  await pp.waitForTimeout(100);
  await pp.locator('[data-build-action="begin"]').click();
  await pp.waitForSelector('#panel-layer', { state: 'hidden' });
  await pp.waitForTimeout(200);
  const buildMode = await pp.evaluate(() => ({
    context: window.__rainApp.currentContext?.label || '',
    toast: [...document.querySelectorAll('#toast-stack .toast')].at(-1)?.innerText || '',
    inspectLabel: document.querySelector('#btn-inspect small')?.textContent || '',
    evadeLabel: document.querySelector('#btn-evade small')?.textContent || '',
    contextMoreHidden: document.getElementById('context-more')?.hidden === true,
    rotation: window.__rainApp.buildMode?.rotation ?? null,
    visibleKbd: [...document.querySelectorAll('kbd')].filter((el) => {
      const r = el.getBoundingClientRect();
      return getComputedStyle(el).display !== 'none' && r.width > 0 && r.height > 0;
    }).map((el) => el.textContent.trim()),
  }));
  check('phone build mode has Rotate and Cancel controls and no key wording',
    buildMode.inspectLabel === 'Rotate' && buildMode.evadeLabel === 'Cancel' && buildMode.contextMoreHidden
      && !/R rotate|R rotates|Esc|\bE\b/.test(buildMode.context) && !/R rotate|R rotates|Esc|\bE\b/.test(buildMode.toast)
      && buildMode.visibleKbd.length === 0,
    JSON.stringify(buildMode));
  await pp.screenshot({ path: resolve(out, 'phone-build-mode.jpg'), type: 'jpeg', quality: 80 });
  await pp.locator('#btn-inspect').tap();
  await pp.waitForTimeout(120);
  const rotated = await pp.evaluate(() => window.__rainApp.buildMode?.rotation ?? null);
  check('phone Rotate button turns the building ghost', rotated !== null && Math.abs(rotated - Math.PI / 2) < 0.01, `rotation=${rotated}`);
  await pp.locator('#btn-evade').tap();
  await pp.waitForTimeout(150);
  const afterCancel = await pp.evaluate(() => ({
    buildMode: Boolean(window.__rainApp.buildMode),
    inspectLabel: document.querySelector('#btn-inspect small')?.textContent || '',
    evadeLabel: document.querySelector('#btn-evade small')?.textContent || '',
    contextMoreHidden: document.getElementById('context-more')?.hidden === true,
  }));
  check('phone Cancel button exits build mode and restores actions',
    !afterCancel.buildMode && afterCancel.inspectLabel === 'Inspect' && afterCancel.evadeLabel === 'Evade' && !afterCancel.contextMoreHidden,
    JSON.stringify(afterCancel));
  await p.context.close();

  check('no console or page errors', errors.length === 0, JSON.stringify(errors));
  const report = { checks, errors, out, at: new Date().toISOString() };
  await writeFile(resolve(out, 'report.json'), JSON.stringify(report, null, 2));
  const failed = checks.filter((c) => !c.ok);
  console.log(`\n${checks.length - failed.length}/${checks.length} checks passed`);
  if (failed.length) process.exitCode = 1;
} finally {
  await browser?.close().catch(() => {});
  server.kill('SIGTERM');
}
