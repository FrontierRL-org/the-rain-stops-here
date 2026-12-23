#!/usr/bin/env node
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdir } from 'node:fs/promises';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const chrome = process.env.LOCAL_BROWSER || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const chromeArgs = process.env.LOCAL_BROWSER_ARGS
  ? process.env.LOCAL_BROWSER_ARGS.split(' ').filter(Boolean)
  : ['--use-angle=metal', '--enable-webgl'];
const proof = resolve(root, 'proof');
await mkdir(proof, { recursive: true });

const server = spawn(process.execPath, [resolve(root, 'tools/serve.mjs'), '--port', '0'], {
  cwd: root, stdio: ['ignore', 'pipe', 'pipe'],
});
const origin = await new Promise((resolveUrl, reject) => {
  const timer = setTimeout(() => reject(new Error('Server did not print its URL.')), 8000);
  let text = '';
  server.stdout.on('data', (chunk) => {
    text += chunk;
    const match = text.match(/http:\/\/127\.0\.0\.1:\d+\//);
    if (match) { clearTimeout(timer); resolveUrl(match[0].slice(0, -1)); }
  });
  server.on('exit', (code) => reject(new Error(`Server exited early (${code}): ${text}`)));
});

let browser;
const errors = [];
const outbound = [];
try {
  browser = await chromium.launch({
    headless: true, executablePath: chrome,
    args: chromeArgs,
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', (e) => errors.push(`page: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
  page.on('request', (r) => {
    if (!r.url().startsWith(origin) && !r.url().startsWith('data:') && !r.url().startsWith('blob:')) outbound.push(r.url());
  });
  await page.goto(`${origin}/`, { waitUntil: 'networkidle' });
  await page.waitForSelector('#loading', { state: 'hidden', timeout: 15000 });
  await page.getByRole('button', { name: 'New journey' }).click();
  await page.getByRole('button', { name: 'Punch this ticket' }).click();
  await page.waitForFunction(() => window.__rainApp?.state?.player?.region === 'station', null, { timeout: 15000 });
  await page.waitForTimeout(1200);
  const drawn = await page.locator('#world').getAttribute('data-drawn');
  const hud = await page.locator('#hud').isVisible();
  const state = await page.evaluate(() => ({
    seed: window.__rainApp.state.seed,
    day: window.__rainApp.state.calendar.day,
    minute: window.__rainApp.state.calendar.minute,
    region: window.__rainApp.state.player.region,
    water: window.__rainApp.state.player.water,
  }));
  await page.screenshot({ path: resolve(proof, 'smoke-station.png') });
  if (errors.length) throw new Error(errors.join('\n'));
  if (outbound.length) throw new Error(`Unexpected outbound requests: ${outbound.join(', ')}`);
  if (!hud || drawn !== 'yes') throw new Error('The station did not reach a drawn, controllable frame.');
  console.log(JSON.stringify({ ok: true, origin, chrome, drawn, hud, state, errors: 0, outbound: 0 }, null, 2));
} finally {
  await browser?.close();
  server.kill('SIGTERM');
}
