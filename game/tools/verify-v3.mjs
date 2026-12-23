#!/usr/bin/env node
// Checks the v3 UI fixes in a real browser (title Settings, global settings,
// new-journey basic/advanced, memorials wording, captions, pause ducking).
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdir } from 'node:fs/promises';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const chrome = process.env.LOCAL_BROWSER;
const chromeArgs = (process.env.LOCAL_BROWSER_ARGS || '').split(' ').filter(Boolean);
const out = resolve(root, 'proof/v3');
await mkdir(out, { recursive: true });

const server = spawn(process.execPath, [resolve(root, 'tools/serve.mjs'), '--port', '0'], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
const origin = await new Promise((ok, fail) => {
  let t = '';
  server.stdout.on('data', (c) => { t += c; const m = t.match(/http:\/\/127\.0\.0\.1:\d+\//); if (m) ok(m[0].slice(0, -1)); });
  setTimeout(() => fail(new Error('no server')), 8000);
});

const errors = [];
const results = {};
let browser;
try {
  browser = await chromium.launch({ headless: true, executablePath: chrome, args: chromeArgs });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text().slice(0, 300)); });
  await page.goto(origin + '/', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#loading', { state: 'hidden', timeout: 30000 });

  // 1. Title Settings opens a real panel.
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.waitForTimeout(300);
  results.titleSettings = await page.evaluate(() => ({
    panelHidden: document.querySelector('#panel-layer').hidden,
    title: document.querySelector('#panel-title')?.textContent,
    hasTextSize: Boolean(document.querySelector('#set-text')),
    hasButtonLabels: Boolean(document.querySelector('[data-setting="showButtonLabels"]')),
  }));
  await page.screenshot({ path: resolve(out, '01-title-settings.png') });

  // 2. Button labels toggle is a global setting and persists after reload.
  await page.locator('[data-setting="showButtonLabels"]').uncheck();
  await page.waitForTimeout(400);
  results.afterToggleOff = await page.evaluate(() => document.body.classList.contains('hide-icon-labels'));
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#loading', { state: 'hidden', timeout: 30000 });
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.waitForTimeout(300);
  results.afterReload = await page.evaluate(() => ({
    checkbox: document.querySelector('[data-setting="showButtonLabels"]')?.checked,
    bodyClass: document.body.classList.contains('hide-icon-labels'),
  }));
  await page.locator('[data-setting="showButtonLabels"]').check();
  await page.waitForTimeout(400);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);

  // 3. Text size setting persists (global).
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.waitForTimeout(200);
  await page.locator('#set-text').evaluate((el) => { el.value = '1.4'; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); });
  await page.waitForTimeout(400);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(200);
  results.textScale = await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--text-scale'));
  // reset
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.waitForTimeout(200);
  await page.locator('#set-text').evaluate((el) => { el.value = '1'; el.dispatchEvent(new Event('input', { bubbles: true })); el.dispatchEvent(new Event('change', { bubbles: true })); });
  await page.waitForTimeout(300);
  await page.keyboard.press('Escape');

  // 4. Memorials wording hides the name before play.
  await page.getByRole('button', { name: 'Memorials' }).click();
  await page.waitForTimeout(300);
  results.memorials = await page.evaluate(() => ({
    text: document.querySelector('#panel-content')?.innerText || '',
    mentionsPurl: /purl/i.test(document.querySelector('#panel-content')?.innerText || ''),
  }));
  await page.screenshot({ path: resolve(out, '02-memorials.png') });
  await page.keyboard.press('Escape');

  // 5. New journey: basic view; advanced collapsed + remembered; no text/comfort fields.
  await page.getByRole('button', { name: 'New journey' }).click();
  await page.waitForTimeout(300);
  results.newJourneyBasic = await page.evaluate(() => ({
    hasAccess: Boolean(document.querySelector('#new-access')),
    hasComfort: Boolean(document.querySelector('#new-comfort')),
    hasSeed: Boolean(document.querySelector('#new-seed')),
    hasAdvancedToggle: Boolean(document.querySelector('.advanced-toggle')),
    modeCards: document.querySelectorAll('.mode-card').length,
  }));
  await page.screenshot({ path: resolve(out, '03-new-journey-basic.png') });
  await page.locator('.advanced-toggle').click();
  await page.waitForTimeout(250);
  results.newJourneyAdvanced = await page.evaluate(() => ({ hasSeed: Boolean(document.querySelector('#new-seed')), hasSlot: Boolean(document.querySelector('#new-slot')) }));
  await page.screenshot({ path: resolve(out, '04-new-journey-advanced.png') });
  await page.getByRole('button', { name: /Back to ticket desk/ }).click();
  await page.waitForTimeout(200);
  await page.getByRole('button', { name: 'New journey' }).click();
  await page.waitForTimeout(250);
  results.advancedRemembered = await page.evaluate(() => Boolean(document.querySelector('#new-seed')));
  // collapse again for the start
  await page.locator('.advanced-toggle').click();
  await page.waitForTimeout(200);

  // 6. Start and confirm captions + pause ducking.
  await page.getByRole('button', { name: 'Punch this ticket' }).click();
  await page.waitForFunction(() => window.__rainApp?.state?.player?.region === 'station', null, { timeout: 15000 });
  await page.waitForTimeout(600);
  results.inPlay = await page.evaluate(() => {
    const btn = document.getElementById('btn-journal');
    return {
      caption: btn ? getComputedStyle(btn, '::after').content : null,
      captions: [...document.querySelectorAll('.icon-btn')].map((b) => b.dataset.caption),
      duckLevelBefore: window.__rainApp.audio?.duckLevel,
    };
  });
  await page.screenshot({ path: resolve(out, '05-hud-captions.png') });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(500);
  results.pause = await page.evaluate(() => ({ duckLevel: window.__rainApp.audio?.duckLevel, panel: window.__rainApp.panelKind }));
  await page.screenshot({ path: resolve(out, '06-pause-duck.png') });
  await page.keyboard.press('Escape');
  await page.waitForTimeout(700);
  results.afterResume = await page.evaluate(() => ({ duckLevel: window.__rainApp.audio?.duckLevel, panel: window.__rainApp.panelKind }));

  // 7. Toggle captions off in-game via Settings journal tab and check class.
  await page.keyboard.press('KeyJ');
  await page.waitForTimeout(300);
  await page.locator('[data-journal-tab="settings"]').click();
  await page.waitForTimeout(300);
  await page.locator('[data-setting="showButtonLabels"]').uncheck();
  await page.waitForTimeout(300);
  results.captionsOff = await page.evaluate(() => document.body.classList.contains('hide-icon-labels'));
  await page.keyboard.press('Escape');

  console.log(JSON.stringify({ errors, results }, null, 2));
} finally {
  await browser?.close();
  server.kill('SIGTERM');
}
