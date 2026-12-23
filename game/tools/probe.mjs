#!/usr/bin/env node
// Quick real-browser probe: boots the local server, opens the station, prints
// the visible state and any console/page errors, and saves a screenshot.
// Usage: LOCAL_BROWSER=/path/chrome node tools/probe.mjs [out.png] [width] [height]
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
const out = resolve(process.argv[2] || 'proof/probe.png');
const width = Number(process.argv[3] || 1440);
const height = Number(process.argv[4] || 900);
await mkdir(dirname(out), { recursive: true });

const server = spawn(process.execPath, [resolve(root, 'tools/serve.mjs'), '--port', '0'], {
  cwd: root, stdio: ['ignore', 'pipe', 'pipe'],
});
const origin = await new Promise((ok, fail) => {
  const timer = setTimeout(() => fail(new Error('server did not start')), 8000);
  let text = '';
  server.stdout.on('data', (c) => {
    text += c;
    const m = text.match(/http:\/\/127\.0\.0\.1:\d+\//);
    if (m) { clearTimeout(timer); ok(m[0].slice(0, -1)); }
  });
  server.on('exit', (code) => fail(new Error(`server exited ${code}: ${text}`)));
});

const errors = [];
let browser;
try {
  browser = await chromium.launch({ headless: true, executablePath: chrome, args: chromeArgs });
  const page = await browser.newPage({ viewport: { width, height } });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
  page.on('requestfailed', (r) => errors.push(`requestfailed: ${r.url()}`));
  await page.goto(origin + '/', { waitUntil: 'domcontentloaded', timeout: 30000 });
  try {
    await page.waitForSelector('#loading', { state: 'hidden', timeout: 30000 });
  } catch {
    errors.push('loading never hid: ' + await page.locator('#loading-text').innerText().catch(() => '?'));
  }
  await page.waitForTimeout(500);
  const stats = await page.evaluate(() => ({
    title: document.title,
    loadingHidden: document.querySelector('#loading')?.hidden,
    titleHidden: document.querySelector('#title-screen')?.hidden,
    visibleButtons: [...document.querySelectorAll('button')].filter((b) => b.offsetParent !== null).map((b) => b.textContent.trim().slice(0, 40)),
    webgl: (() => { const c = document.createElement('canvas'); const g = c.getContext('webgl2'); if (!g) return null; const e = g.getExtension('WEBGL_debug_renderer_info'); return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER); })(),
    hasApp: typeof window.__rainApp,
  }));
  await page.screenshot({ path: out });
  console.log(JSON.stringify({ origin, stats, errors: errors.slice(0, 12) }, null, 2));
} finally {
  await browser?.close();
  server.kill('SIGTERM');
}
