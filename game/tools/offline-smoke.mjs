#!/usr/bin/env node
import { chromium } from 'playwright-core';
import { resolve, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { mkdir, writeFile } from 'node:fs/promises';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const html = resolve(root, 'dist/The-Rain-Stops-Here.html');
const fileUrl = pathToFileURL(html).href;
const chrome = process.env.LOCAL_BROWSER || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const chromeArgs = process.env.LOCAL_BROWSER_ARGS
  ? process.env.LOCAL_BROWSER_ARGS.split(' ').filter(Boolean)
  : ['--use-angle=metal', '--enable-webgl'];
const proof = resolve(root, 'proof');
await mkdir(proof, { recursive: true });

const browser = await chromium.launch({
  headless: true, executablePath: chrome,
  args: [...chromeArgs, '--allow-file-access-from-files'],
});
const errors = [];
const outbound = [];
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.on('pageerror', (error) => errors.push(`page: ${error.message}`));
  page.on('console', (message) => { if (message.type() === 'error') errors.push(`console: ${message.text()}`); });
  page.on('request', (request) => {
    const url = request.url();
    if (!url.startsWith('file:') && !url.startsWith('data:') && !url.startsWith('blob:')) outbound.push(url);
  });

  await page.goto(fileUrl, { waitUntil: 'load' });
  await page.waitForSelector('#loading', { state: 'hidden', timeout: 20000 });
  await page.getByRole('button', { name: 'New journey' }).click();
  await page.getByRole('button', { name: 'Punch this ticket' }).click();
  await page.waitForFunction(() => Boolean(window.__rainApp?.state), null, { timeout: 15000 });
  await page.waitForFunction(() => {
    const node = document.getElementById('save-stamp');
    return node?.classList.contains('saved');
  }, null, { timeout: 10000 });
  await page.waitForTimeout(300);

  const first = await page.evaluate(() => ({
    drawn: document.getElementById('world')?.dataset.drawn || null,
    hud: !document.getElementById('hud')?.hidden,
    save: document.getElementById('save-stamp')?.textContent?.trim() || null,
    region: window.__rainApp.state.player.region,
  }));
  await page.screenshot({ path: resolve(proof, 'offline-single.png') });

  await page.reload({ waitUntil: 'load' });
  await page.waitForSelector('#loading', { state: 'hidden', timeout: 20000 });
  const continueButton = page.getByRole('button', { name: /Continue/i }).first();
  if (!(await continueButton.isVisible())) throw new Error('Continue did not appear after offline reload.');
  await continueButton.click();
  await page.waitForFunction(() => Boolean(window.__rainApp?.state), null, { timeout: 15000 });
  await page.waitForTimeout(400);
  const continued = await page.evaluate(() => ({
    region: window.__rainApp.state.player.region,
    water: window.__rainApp.state.player.water,
    drawn: document.getElementById('world')?.dataset.drawn || null,
  }));

  if (first.drawn !== 'yes' || !first.hud) throw new Error('Offline single file did not reach a drawn HUD frame.');
  if (errors.length) throw new Error(errors.join('\n'));
  if (outbound.length) throw new Error(`Offline file requested external URLs: ${outbound.join(', ')}`);
  if (continued.drawn !== 'yes') throw new Error('Continued offline world did not redraw.');

  const report = {
    ok: true,
    url: fileUrl,
    first,
    continueAfterReload: true,
    continued,
    errors,
    outbound,
  };
  await writeFile(resolve(proof, 'offline-test.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
} finally {
  await browser.close();
}
