#!/usr/bin/env node
// Replays the smoke.mjs sequence with step-by-step diagnostics.
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const chrome = process.env.LOCAL_BROWSER;
const chromeArgs = (process.env.LOCAL_BROWSER_ARGS || '').split(' ').filter(Boolean);
const server = spawn(process.execPath, [resolve(root, 'tools/serve.mjs'), '--port', '0'], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
const origin = await new Promise((ok, fail) => {
  let text = '';
  server.stdout.on('data', (c) => { text += c; const m = text.match(/http:\/\/127\.0\.0\.1:\d+\//); if (m) ok(m[0].slice(0, -1)); });
  setTimeout(() => fail(new Error('no server url')), 8000);
});
const browser = await chromium.launch({ headless: true, executablePath: chrome, args: chromeArgs });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('console', (m) => console.log('CONSOLE', m.type(), m.text().slice(0, 300)));
page.on('pageerror', (e) => console.log('PAGEERROR', e.message));
const t0 = Date.now();
const stamp = (label) => console.log(`[${((Date.now() - t0) / 1000).toFixed(1)}s]`, label);
await page.goto(origin + '/', { waitUntil: 'networkidle' });
stamp('networkidle reached');
try {
  await page.waitForSelector('#loading', { state: 'hidden', timeout: 15000 });
  stamp('loading hidden');
} catch (e) { stamp('loading wait failed: ' + e.message); }
for (let i = 0; i < 8; i++) {
  const info = await page.evaluate(() => {
    const L = document.querySelector('#loading');
    const T = document.querySelector('#title-screen');
    return {
      loading: L ? { hidden: L.hidden, display: getComputedStyle(L).display, cls: L.className } : null,
      title: T ? { hidden: T.hidden, display: getComputedStyle(T).display } : null,
      hasApp: typeof window.__rainApp,
      hasState: Boolean(window.__rainApp?.state),
      view: window.__rainApp?.view,
      loadingText: document.querySelector('#loading-text')?.textContent,
      buttons: [...document.querySelectorAll('button')].filter((b) => b.offsetParent !== null).map((b) => b.textContent.trim().slice(0, 30)),
    };
  });
  stamp(JSON.stringify(info));
  if (info.buttons.includes('New journey')) break;
  await page.waitForTimeout(1000);
}
await page.screenshot({ path: resolve(root, 'proof/probe2.png') });
await browser.close();
server.kill('SIGTERM');
