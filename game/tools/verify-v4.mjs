#!/usr/bin/env node
// Checks for the four Star-E-R v3 play-pass issues (#199-#202).
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdir } from 'node:fs/promises';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const chrome = process.env.LOCAL_BROWSER;
const chromeArgs = (process.env.LOCAL_BROWSER_ARGS || '').split(' ').filter(Boolean);
const out = resolve(root, 'proof/v4');
await mkdir(out, { recursive: true });
const server = spawn(process.execPath, [resolve(root, 'tools/serve.mjs'), '--port', '0'], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
const origin = await new Promise((ok) => { let t = ''; server.stdout.on('data', (c) => { t += c; const m = t.match(/http:\/\/127\.0\.0\.1:\d+\//); if (m) ok(m[0].slice(0, -1)); }); });
const errors = [];
const results = {};
let browser;
try {
  browser = await chromium.launch({ headless: true, executablePath: chrome, args: chromeArgs });
  // Desktop 1280x800
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push('pageerror: ' + e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text().slice(0, 200)); });
  await page.goto(origin + '/', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#loading', { state: 'hidden', timeout: 30000 });
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.waitForTimeout(300);
  results.titleSettings = await page.evaluate(() => ({
    kicker: document.querySelector('#panel-kicker')?.textContent,
    footer: document.querySelector('#panel-footer')?.textContent?.trim(),
  }));
  await page.screenshot({ path: resolve(out, '01-title-settings.png') });
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'New journey' }).click();
  await page.locator('[data-new-start]').click();
  await page.waitForFunction(() => window.__rainApp?.state?.player?.region === 'station', null, { timeout: 15000 });
  await page.waitForTimeout(800);
  results.start = await page.evaluate(() => ({
    toasts: [...document.querySelectorAll('#toast-stack .toast')].map((t) => t.textContent),
    leadThread: document.querySelector('#lead-thread')?.textContent,
    leadHint: document.querySelector('#lead-hint')?.textContent,
  }));
  await page.screenshot({ path: resolve(out, '02-start-desktop.png') });
  // #200 idle primary action: move to an empty spot
  await page.evaluate(() => { const s = window.__rainApp.state; s.player.x = 12; s.player.z = 3; });
  await page.waitForTimeout(500);
  results.idle = await page.evaluate(() => ({
    kind: window.__rainApp.currentContext?.kind,
    label: window.__rainApp.currentContext?.label,
    primaryIdle: document.getElementById('context-primary').classList.contains('is-idle'),
    useIdle: document.getElementById('btn-use').classList.contains('is-idle'),
    primaryIdleData: document.getElementById('context-primary').dataset.idle,
    kbdDisplay: getComputedStyle(document.querySelector('#context-primary kbd')).display,
  }));
  await page.screenshot({ path: resolve(out, '03-idle-action.png') });
  await ctx.close();

  // Phone 390x844
  const ph = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const pp = await ph.newPage();
  pp.on('pageerror', (e) => errors.push('phone pageerror: ' + e.message));
  pp.on('console', (m) => { if (m.type() === 'error') errors.push('phone console: ' + m.text().slice(0, 200)); });
  await pp.goto(origin + '/', { waitUntil: 'domcontentloaded' });
  await pp.waitForSelector('#loading', { state: 'hidden', timeout: 30000 });
  await pp.getByRole('button', { name: 'New journey' }).tap();
  await pp.locator('[data-new-start]').tap();
  await pp.waitForFunction(() => window.__rainApp?.state?.player?.region === 'station', null, { timeout: 15000 });
  await pp.waitForTimeout(800);
  results.phone = await pp.evaluate(() => ({
    saveStampDisplay: getComputedStyle(document.getElementById('save-stamp')).display,
    leadChipDisplay: getComputedStyle(document.getElementById('lead-chip')).display,
    toasts: [...document.querySelectorAll('#toast-stack .toast')].map((t) => t.textContent),
  }));
  await pp.screenshot({ path: resolve(out, '04-phone-start.png') });
  await ph.close();
  console.log(JSON.stringify({ errors, results }, null, 2));
} finally {
  await browser?.close();
  server.kill('SIGTERM');
}
