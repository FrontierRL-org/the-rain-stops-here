#!/usr/bin/env node
// Reproduce play-session errors: click title Settings (may throw), start a
// journey, then drive random keys and watch console/page errors and toasts.
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const chrome = process.env.LOCAL_BROWSER;
const chromeArgs = (process.env.LOCAL_BROWSER_ARGS || '').split(' ').filter(Boolean);
const seconds = Number(process.env.MONKEY_SECONDS || 30);
const server = spawn(process.execPath, [resolve(root, 'tools/serve.mjs'), '--port', '0'], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
const origin = await new Promise((ok, fail) => {
  let t = '';
  server.stdout.on('data', (c) => { t += c; const m = t.match(/http:\/\/127\.0\.0\.1:\d+\//); if (m) ok(m[0].slice(0, -1)); });
  setTimeout(() => fail(new Error('no server')), 8000);
});

const errors = [];
let browser;
try {
  browser = await chromium.launch({ headless: true, executablePath: chrome, args: chromeArgs });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', (e) => errors.push('PAGEERROR ' + e.message + '\n' + (e.stack || '').split('\n').slice(0, 4).join('\n')));
  page.on('console', (m) => { if (m.type() === 'error') errors.push('CONSOLE ' + m.text().slice(0, 500)); });
  await page.goto(origin + '/', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#loading', { state: 'hidden', timeout: 30000 });
  // 1. The reported title-screen Settings click.
  await page.getByRole('button', { name: 'Settings' }).click();
  await page.waitForTimeout(300);
  console.log('after title Settings:', JSON.stringify({ panelKind: await page.evaluate(() => window.__rainApp.panelKind), errorsBeforeStart: errors.length }));
  // Close whatever opened, then start a journey.
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'New journey' }).click();
  await page.waitForTimeout(200);
  if (process.env.NEW_COMFORT) await page.selectOption('#new-comfort', process.env.NEW_COMFORT);
  if (process.env.NEW_ACCESS) await page.selectOption('#new-access', process.env.NEW_ACCESS);
  await page.getByRole('button', { name: 'Punch this ticket' }).click();
  await page.waitForFunction(() => window.__rainApp?.state?.player?.region === 'station', null, { timeout: 15000 });
  await page.waitForTimeout(500);

  const keys = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyE', 'KeyQ', 'KeyC', 'KeyJ', 'KeyM', 'KeyF', 'Space'];
  const t0 = Date.now();
  while (Date.now() - t0 < seconds * 1000) {
    const k = keys[Math.floor(Math.random() * keys.length)];
    await page.keyboard.down(k);
    await page.waitForTimeout(120 + Math.random() * 260);
    await page.keyboard.up(k);
    if (Math.random() < 0.25) await page.keyboard.press('Escape');
    const toasts = await page.evaluate(() => [...document.querySelectorAll('#toast-stack .toast')].map((t) => t.textContent));
    if (toasts.some((t) => /snag/i.test(t))) { console.log('SNAG TOAST SEEN:', toasts); break; }
  }
  const toasts = await page.evaluate(() => [...document.querySelectorAll('#toast-stack .toast')].map((t) => t.textContent));
  console.log('toasts at end:', JSON.stringify(toasts));
  console.log('errors:', errors.length);
  for (const e of errors.slice(0, 6)) console.log('---\n' + e);
  await page.screenshot({ path: resolve(root, 'proof/monkey-end.png') });
} finally {
  await browser?.close();
  server.kill('SIGTERM');
}
