#!/usr/bin/env node
// Self-review screenshots at 1280x800 and 390x844 across the main states.
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdir } from 'node:fs/promises';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const chrome = process.env.LOCAL_BROWSER;
const chromeArgs = (process.env.LOCAL_BROWSER_ARGS || '').split(' ').filter(Boolean);
const out = resolve(root, 'proof/v5');
await mkdir(out, { recursive: true });
const server = spawn(process.execPath, [resolve(root, 'tools/serve.mjs'), '--port', '0'], { cwd: root, stdio: ['ignore', 'pipe', 'pipe'] });
const origin = await new Promise((ok) => { let t = ''; server.stdout.on('data', (c) => { t += c; const m = t.match(/http:\/\/127\.0\.0\.1:\d+\//); if (m) ok(m[0].slice(0, -1)); }); });
const browser = await chromium.launch({ headless: true, executablePath: chrome, args: chromeArgs });
const errors = [];
const shot = async (page, name) => page.screenshot({ path: resolve(out, name) });

try {
  // Desktop 1280x800
  const d = await browser.newContext({ viewport: { width: 1280, height: 800 } });
  const p = await d.newPage();
  p.on('pageerror', (e) => errors.push('d pageerror: ' + e.message));
  p.on('console', (m) => { if (m.type() === 'error') errors.push('d console: ' + m.text().slice(0, 200)); });
  await p.goto(origin + '/', { waitUntil: 'domcontentloaded' });
  await p.waitForSelector('#loading', { state: 'hidden', timeout: 30000 });
  await shot(p, 'd01-title.png');
  await p.getByRole('button', { name: 'New journey' }).click();
  await p.waitForTimeout(300);
  await shot(p, 'd02-new-journey.png');
  await p.locator('[data-new-start]').click();
  await p.waitForFunction(() => window.__rainApp?.state?.player?.region === 'station', null, { timeout: 15000 });
  await p.waitForTimeout(1000);
  await shot(p, 'd03-play-start.png');
  await p.keyboard.press('KeyE'); // take cup
  await p.waitForTimeout(500);
  await shot(p, 'd04-cup-dialogue.png');
  await p.keyboard.press('KeyE'); // close dialogue
  await p.waitForTimeout(300);
  await p.keyboard.down('KeyD'); await p.keyboard.down('KeyS');
  for (let i = 0; i < 40; i++) { await p.waitForTimeout(100); if (await p.evaluate(() => window.__rainApp.currentContext?.action === 'plant_pour_cup')) break; }
  await p.keyboard.up('KeyD'); await p.keyboard.up('KeyS');
  await p.keyboard.press('KeyE');
  await p.waitForTimeout(500);
  await shot(p, 'd05-plant-open.png');
  await p.keyboard.press('KeyE');
  await p.waitForTimeout(200);
  await p.keyboard.press('KeyJ'); await p.waitForTimeout(400);
  await shot(p, 'd06-journal-leads.png');
  await p.locator('[data-journal-tab="garden"]').click(); await p.waitForTimeout(300);
  await shot(p, 'd07-journal-garden.png');
  await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  await p.keyboard.press('KeyM'); await p.waitForTimeout(400);
  await shot(p, 'd08-map.png');
  await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  await p.keyboard.press('KeyQ'); await p.waitForTimeout(400);
  await shot(p, 'd09-wheel.png');
  await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  await p.keyboard.press('Escape'); await p.waitForTimeout(400);
  await shot(p, 'd10-pause.png');
  await p.keyboard.press('Escape'); await p.waitForTimeout(200);
  await d.close();

  // Phone 390x844
  const ph = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 });
  const m = await ph.newPage();
  m.on('pageerror', (e) => errors.push('m pageerror: ' + e.message));
  m.on('console', (x) => { if (x.type() === 'error') errors.push('m console: ' + x.text().slice(0, 200)); });
  await m.goto(origin + '/', { waitUntil: 'domcontentloaded' });
  await m.waitForSelector('#loading', { state: 'hidden', timeout: 30000 });
  await shot(m, 'm01-title.png');
  await m.getByRole('button', { name: 'New journey' }).tap();
  await m.waitForTimeout(300);
  await shot(m, 'm02-new-journey.png');
  await m.locator('[data-new-start]').tap();
  await m.waitForFunction(() => window.__rainApp?.state?.player?.region === 'station', null, { timeout: 15000 });
  await m.waitForTimeout(1000);
  await shot(m, 'm03-play-start.png');
  await m.locator('#btn-journal').tap(); await m.waitForTimeout(400);
  await shot(m, 'm04-journal.png');
  await m.keyboard.press('Escape'); await m.waitForTimeout(200);
  await m.locator('#btn-tool').tap(); await m.waitForTimeout(400);
  await shot(m, 'm05-wheel.png');
  await m.keyboard.press('Escape'); await m.waitForTimeout(200);
  await m.locator('#btn-pause').tap(); await m.waitForTimeout(400);
  await shot(m, 'm06-pause.png');
  await ph.close();
  console.log(JSON.stringify({ errors, out }, null, 2));
} finally {
  await browser.close();
  server.kill('SIGTERM');
}
