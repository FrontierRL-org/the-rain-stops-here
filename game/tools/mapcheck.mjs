#!/usr/bin/env node
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const chrome = process.env.LOCAL_BROWSER;
const chromeArgs = (process.env.LOCAL_BROWSER_ARGS || '').split(' ').filter(Boolean);
const server = spawn(process.execPath, [resolve(root, 'tools/serve.mjs'), '--port', '0'], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
const origin = await new Promise((ok) => { let t = ''; server.stdout.on('data', (c) => { t += c; const m = t.match(/http:\/\/127\.0\.0\.1:\d+\//); if (m) ok(m[0].slice(0, -1)); }); });
const browser = await chromium.launch({ headless: true, executablePath: chrome, args: chromeArgs });
for (const vp of [{ width: 1280, height: 800 }, { width: 1440, height: 900 }]) {
  const ctx = await browser.newContext({ viewport: vp });
  const p = await ctx.newPage();
  await p.goto(origin + '/?qa=station&seed=612', { waitUntil: 'domcontentloaded' });
  await p.waitForSelector('#loading', { state: 'hidden', timeout: 30000 });
  await p.keyboard.press('KeyM');
  await p.waitForTimeout(500);
  const res = await p.evaluate(() => {
    const b = document.querySelector('.map-board').getBoundingClientRect();
    const nodes = [...document.querySelectorAll('.map-node')].map((n) => {
      const r = n.getBoundingClientRect();
      return { text: n.querySelector('strong')?.textContent, top: Math.round(r.top - b.top), bottom: Math.round(r.bottom - b.top), left: Math.round(r.left - b.left), right: Math.round(r.right - b.left) };
    });
    return { board: { w: Math.round(b.width), h: Math.round(b.height) }, nodes };
  });
  console.log(vp.width + 'x' + vp.height, JSON.stringify(res));
  await ctx.close();
}
await browser.close(); server.kill('SIGTERM');
