#!/usr/bin/env node
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const out = resolve(root, 'proof/tour');
const chrome = process.env.LOCAL_BROWSER || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
await mkdir(out, { recursive: true });

const server = spawn(process.execPath, [resolve(root, 'tools/serve.mjs'), '--port', '0'], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
const origin = await new Promise((resolveUrl, reject) => {
  const timer = setTimeout(() => reject(new Error('Server did not start.')), 8000);
  let text = '';
  server.stdout.on('data', (c) => {
    text += c;
    const m = text.match(/http:\/\/127\.0\.0\.1:\d+\//);
    if (m) { clearTimeout(timer); resolveUrl(m[0].slice(0, -1)); }
  });
});

let browser;
const errors = [];
const captures = [];
try {
  browser = await chromium.launch({ headless: true, executablePath: chrome, args: ['--use-angle=metal', '--enable-webgl'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`${origin}/`, { waitUntil: 'networkidle' });
  await page.waitForSelector('#loading', { state: 'hidden', timeout: 15000 });
  await page.screenshot({ path: resolve(out, '01-title-1440.png') });
  captures.push('01-title-1440.png');
  await page.getByRole('button', { name: 'New journey' }).click();
  await page.getByRole('button', { name: 'Punch this ticket' }).click();
  await page.waitForFunction(() => Boolean(window.__rainApp?.state), null, { timeout: 15000 });
  await page.waitForTimeout(1000);
  await page.screenshot({ path: resolve(out, '02-station-1440.png') });
  captures.push('02-station-1440.png');
  await page.keyboard.press('KeyJ');
  await page.waitForTimeout(300);
  await page.screenshot({ path: resolve(out, '03-journal-1440.png') });
  captures.push('03-journal-1440.png');
  await page.keyboard.press('Escape');
  await page.keyboard.press('KeyQ');
  await page.waitForTimeout(250);
  await page.screenshot({ path: resolve(out, '04-wheel-1440.png') });
  captures.push('04-wheel-1440.png');
  await page.keyboard.press('Escape');
  for (const region of ['ward', 'canopy', 'lungworks', 'salt', 'orchard', 'engine', 'sound', 'northIce', 'southCoast']) {
    await page.evaluate((r) => window.__rain.goto(r), region);
    await page.waitForTimeout(650);
    // Fast travel deliberately posts a toast. Clear the transient notice so
    // each district capture shows the world and HUD rather than stacked travel
    // confirmations from earlier loop iterations.
    await page.evaluate(() => document.getElementById('toast-stack')?.replaceChildren());
    const name = `region-${region}-1440.png`;
    await page.screenshot({ path: resolve(out, name) });
    captures.push(name);
  }
  await page.evaluate(async () => {
    await window.__rain.goto('station');
    const app = window.__rainApp;
    app.state.invariant.phaseTicks = Math.round(26.45 * 60);
    app.enterInvariant({ resume: true });
  });
  await page.waitForTimeout(450);
  await page.screenshot({ path: resolve(out, 'invariant-bird-1440.png') });
  captures.push('invariant-bird-1440.png');
  await page.evaluate(() => window.__rainApp.leaveInvariant());

  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(500);
  await page.screenshot({ path: resolve(out, 'mobile-station-390.png') });
  captures.push('mobile-station-390.png');
  await page.keyboard.press('KeyQ');
  await page.waitForTimeout(250);
  await page.screenshot({ path: resolve(out, 'mobile-wheel-390.png') });
  captures.push('mobile-wheel-390.png');
  await page.keyboard.press('Escape');
  await writeFile(resolve(out, 'capture-report.json'), JSON.stringify({ ok: errors.length === 0, captures, errors }, null, 2));
  if (errors.length) throw new Error(errors.join('\n'));
  console.log(JSON.stringify({ ok: true, out, captures: captures.length, errors: 0 }, null, 2));
} finally {
  await browser?.close();
  server.kill('SIGTERM');
}
