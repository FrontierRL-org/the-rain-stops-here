#!/usr/bin/env node
// Button audit for The Rain Stops Here: clicks every visible control on the
// title screen, the ticket desk and the in-play HUD / panels, and fails on any
// page/console error or any button that does nothing.
//
// Usage: LOCAL_BROWSER=/path/chrome node tools/button-audit.mjs
import { chromium } from 'playwright-core';
import { spawn } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { mkdir, writeFile } from 'node:fs/promises';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const OUT = resolve(root, 'proof/v3');
await mkdir(OUT, { recursive: true });
const CHROME = process.env.LOCAL_BROWSER
  || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const CHROME_ARGS = (process.env.LOCAL_BROWSER_ARGS
  || '--use-gl=angle --use-angle=gl-egl --ignore-gpu-blocklist --enable-gpu').split(' ').filter(Boolean);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const rows = [];
let errors = [];
function record(label, ok, detail = '') {
  rows.push({ label, ok, detail });
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? '  — ' + detail : ''}`);
}

async function startServer() {
  const server = spawn(process.execPath, [resolve(root, 'tools/serve.mjs'), '--port', '0'], {
    cwd: root, stdio: ['ignore', 'pipe', 'pipe'],
  });
  const origin = await new Promise((ok, bad) => {
    let text = '';
    const timer = setTimeout(() => bad(new Error('server did not start')), 8000);
    server.stdout.on('data', (c) => {
      text += c;
      const m = text.match(/http:\/\/127\.0\.0\.1:\d+\//);
      if (m) { clearTimeout(timer); ok(m[0].slice(0, -1)); }
    });
    server.on('exit', (code) => bad(new Error(`server exited ${code}: ${text}`)));
  });
  return { server, origin };
}

function attach(page) {
  page.on('pageerror', (e) => errors.push(`${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)); });
  page.on('requestfailed', (r) => errors.push('requestfailed ' + r.url()));
  page.on('request', (r) => {
    const u = r.url();
    if (!u.startsWith('http://127.0.0.1') && !u.startsWith('data:') && !u.startsWith('blob:')) errors.push('outbound ' + u);
  });
}

async function freshPlayPage(browser, origin) {
  for (let attempt = 1; attempt <= 4; attempt += 1) {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, serviceWorkers: 'block' });
    const page = await context.newPage();
    page.setDefaultTimeout(12000);
    attach(page);
    try {
      await page.goto(origin + '/', { waitUntil: 'domcontentloaded', timeout: 30000 });
      await page.waitForSelector('#loading', { state: 'hidden', timeout: 30000 });
      if (await page.locator('#boot-error').isVisible()) {
        const text = await page.locator('#boot-error').innerText();
        await context.close();
        if (/WebGL context/i.test(text) && attempt < 4) { console.log('(GPU flake, retry)'); await sleep(15000); continue; }
        throw new Error('boot error: ' + text);
      }
      return { context, page };
    } catch (error) {
      await context.close().catch(() => {});
      if (attempt === 4) throw error;
      await sleep(15000);
    }
  }
  throw new Error('could not boot');
}

async function summary(page) {
  return page.evaluate(() => {
    const a = window.__rainApp || {};
    const s = a.state;
    return {
      panelVisible: !document.getElementById('panel-layer')?.hidden,
      panelKind: a.panelKind || null,
      panelTitle: document.getElementById('panel-title')?.textContent || '',
      dialogue: !document.getElementById('dialogue-card')?.hidden,
      toastCount: document.querySelectorAll('#toast-stack .toast').length,
      toastText: [...document.querySelectorAll('#toast-stack .toast')].map((t) => t.textContent).join('|'),
      stateSig: s ? [
        Math.round(s.player.x * 10), Math.round(s.player.z * 10), Math.round(s.calendar.minute),
        s.calendar.day, s.station.cupTaken, s.plant.open, s.tools.selected,
        Math.round((s.player.energy || 0) * 10), s.story?.I?.cursor,
      ].join(',') : 'none',
    };
  });
}

async function cleanup(page) {
  // close dialogue(s)
  for (let i = 0; i < 3; i += 1) {
    if (!(await page.locator('#dialogue-card').isVisible().catch(() => false))) break;
    const cont = page.locator('#dialogue-continue');
    if (await cont.isVisible().catch(() => false)) await cont.click().catch(() => {});
    else await page.keyboard.press('Escape').catch(() => {});
    await page.waitForTimeout(120);
  }
  if (await page.locator('#film-layer').isVisible().catch(() => false)) {
    await page.locator('#film-close').click().catch(() => {});
    await page.waitForTimeout(120);
  }
  if (await page.locator('#panel-layer').isVisible().catch(() => false)) {
    await page.locator('#panel-close').click().catch(() => {});
    await page.waitForTimeout(120);
    if (await page.locator('#panel-layer').isVisible().catch(() => false)) {
      await page.keyboard.press('Escape');
      await page.waitForTimeout(120);
    }
  }
}

async function probe(page, selector, label, opts = {}) {
  const loc = page.locator(selector).first();
  if (!(await loc.count()) || !(await loc.isVisible().catch(() => false))) {
    record(label, false, `not visible: ${selector}`);
    return false;
  }
  const before = await summary(page);
  const errBefore = errors.length;
  await loc.click({ timeout: 5000 }).catch((error) => errors.push(`${label}: click failed ${error.message}`));
  await page.waitForTimeout(opts.wait ?? 260);
  const after = await summary(page);
  const newErrors = errors.slice(errBefore);
  const changed = after.panelVisible !== before.panelVisible || after.panelKind !== before.panelKind
    || after.panelTitle !== before.panelTitle || after.dialogue !== before.dialogue
    || after.toastCount !== before.toastCount || after.toastText !== before.toastText
    || after.stateSig !== before.stateSig;
  const ok = newErrors.length === 0 && changed;
  record(label, ok, ok ? `→ panel=${after.panelKind || '-'} dialogue=${after.dialogue} toast=${after.toastCount}` : (newErrors[0] || 'no visible response'));
  if (!ok) console.log('      before=' + JSON.stringify(before) + '\n      after=' + JSON.stringify(after));
  if (opts.cleanup !== false && opts.cleanup !== undefined) await cleanup(page);
  return ok;
}

async function main() {
  const { server, origin } = await startServer();
  let browser;
  try {
    browser = await chromium.launch({ headless: true, executablePath: CHROME, args: CHROME_ARGS });

    // ---------------- A. Title screen ----------------
    const { context, page } = await freshPlayPage(browser, origin);
    errors = [];
    record('title screen is shown', await page.locator('#title-screen').isVisible());
    await probe(page, '#btn-title-settings', 'title: Settings opens a panel', { cleanup: true });
    await probe(page, '#btn-memorials', 'title: Memorials opens a panel', { cleanup: true });
    await probe(page, '#btn-title-film', 'title: Film room opens a panel', { cleanup: true });
    await probe(page, '#btn-new', 'title: New journey opens the ticket desk', { cleanup: false });

    // ---------------- B. Ticket desk ----------------
    const modes = await page.locator('[data-new-mode]').evaluateAll((els) => els.map((e) => e.dataset.newMode));
    record('ticket desk lists the five tickets', modes.length >= 5, modes.join(','));
    // reading settings are global (Settings), not part of the ticket desk
    const legacySelects = await page.locator('#new-access, #new-comfort').count();
    record('ticket desk no longer carries text size / comfort (they live in Settings)', legacySelects === 0, `${legacySelects} legacy selects`);
    // advanced options fold: collapsed by default, opens, remembers for the next visit
    const advToggle = page.locator('[data-panel-action="toggle-advanced"]');
    if (await advToggle.count()) {
      const hiddenFirst = !(await page.locator('#new-seed').isVisible().catch(() => false));
      await advToggle.click();
      await page.waitForTimeout(200);
      const shown = await page.locator('#new-seed').isVisible().catch(() => false);
      const openFlag = await page.evaluate(() => window.__rainApp.newJourneyAdvancedOpen === true);
      await page.waitForTimeout(400); // let the profile save land
      await page.locator('#panel-close').click();
      await page.waitForTimeout(150);
      await page.locator('#btn-new').click();
      await page.waitForSelector('#panel-layer:not([hidden])');
      await page.waitForTimeout(200);
      const remembered = await page.locator('#new-seed').isVisible().catch(() => false);
      await page.locator('[data-panel-action="toggle-advanced"]').click();
      await page.waitForTimeout(150);
      const hiddenAfter = !(await page.locator('#new-seed').isVisible().catch(() => false));
      record('ticket desk: advanced options start folded, open, and remember the choice',
        hiddenFirst && shown && openFlag && remembered && hiddenAfter,
        `hiddenFirst=${hiddenFirst} shown=${shown} remembered=${remembered} hiddenAfter=${hiddenAfter}`);
    } else record('ticket desk: advanced options toggle exists', false, 'no toggle-advanced button');
    for (const mode of modes) {
      const sel = `[data-new-mode="${mode}"]`;
      if (!(await page.locator(sel).count())) continue;
      const err0 = errors.length;
      await page.locator(sel).click();
      await page.waitForTimeout(120);
      const selected = await page.evaluate(() => window.__rainApp.newJourneyDraft?.mode);
      record(`ticket desk: select ${mode}`, selected === mode && errors.length === err0, `draft=${selected}`);
    }
    // back to wanderer and punch the ticket
    await page.locator('[data-new-mode="wanderer"]').click();
    await page.waitForTimeout(100);
    const errStart = errors.length;
    await page.locator('[data-new-start]').click();
    await page.waitForFunction(() => window.__rainApp?.state?.player?.region === 'station', null, { timeout: 20000 });
    await page.waitForTimeout(500);
    record('ticket desk: Punch this ticket starts the station', errors.length === errStart,
      await page.evaluate(() => `region=${window.__rainApp.state.player.region}`));

    // ---------------- C. In-play HUD ----------------
    await probe(page, '#btn-journal', 'HUD: journal button opens the journal', { cleanup: true });
    await probe(page, '#btn-map', 'HUD: map button opens the map', { cleanup: true });
    await probe(page, '#btn-build', 'HUD: build button opens building plans', { cleanup: true });
    await probe(page, '#btn-pause', 'HUD: pause button opens pause', { cleanup: true });
    await probe(page, '#btn-tool', 'HUD: tools button opens the tool wheel', { cleanup: true });
    await probe(page, '#btn-inspect', 'HUD: inspect button opens the action sheet', { cleanup: true });
    await probe(page, '#context-more', 'HUD: more-actions dot opens the action sheet', { cleanup: true });
    await probe(page, '#clock-pill', 'HUD: clock opens the journal', { cleanup: true });
    await probe(page, '#lead-chip', 'HUD: lead chip opens the journal', { cleanup: true });
    await probe(page, '#context-primary', 'HUD: context button takes the cup', { cleanup: true });
    await probe(page, '#btn-use', 'HUD: big use button responds after taking the cup', { cleanup: true });
    await probe(page, '#btn-evade', 'HUD: evade button spends energy and dodges');

    // ---------------- D. Journal tabs ----------------
    await page.locator('#btn-journal').click();
    await page.waitForSelector('#panel-layer:not([hidden])');
    const tabs = await page.locator('[data-journal-tab]').evaluateAll((els) => els.map((e) => e.dataset.journalTab));
    for (const id of tabs) {
      const err0 = errors.length;
      await page.locator(`[data-journal-tab="${id}"]`).click();
      await page.waitForTimeout(150);
      const title = await page.locator('#panel-title').innerText();
      const len = (await page.locator('#panel-content').innerText()).length;
      record(`journal tab: ${id}`, errors.length === err0 && len > 20, `"${title}" (${len} chars)`);
    }
    // settings tab: toggle high contrast and back
    await page.locator('[data-journal-tab="settings"]').click();
    await page.waitForTimeout(150);
    const hasToggle = await page.locator('input[data-setting="highContrast"]').count();
    if (hasToggle) {
      const before = await page.evaluate(() => window.__rainApp.state.settings.highContrast);
      await page.locator('input[data-setting="highContrast"]').click();
      await page.waitForTimeout(120);
      const after = await page.evaluate(() => window.__rainApp.state.settings.highContrast);
      await page.locator('input[data-setting="highContrast"]').click();
      await page.waitForTimeout(120);
      record('journal settings: high contrast toggles', after !== before, `${before} -> ${after}`);
    }
    if (await page.locator('input[data-setting="showButtonLabels"]').count()) {
      const labelsBefore = await page.evaluate(() => getComputedStyle(document.getElementById('btn-journal'), '::after').content);
      await page.locator('input[data-setting="showButtonLabels"]').click();
      await page.waitForTimeout(120);
      const hiddenClass = await page.evaluate(() => document.body.classList.contains('hide-icon-labels'));
      await page.locator('input[data-setting="showButtonLabels"]').click();
      await page.waitForTimeout(120);
      record('journal settings: button labels setting hides the HUD captions',
        /Journal/i.test(labelsBefore) && hiddenClass, `caption=${labelsBefore}`);
    }
    // journal map tab → map → back
    if (await page.locator('[data-qa="map"]').count()) {
      const err0 = errors.length;
      await page.locator('[data-qa="map"]').click();
      await page.waitForTimeout(200);
      const kind = await page.evaluate(() => window.__rainApp.panelKind);
      const back = page.locator('[data-panel-action="map-back"]');
      let backOk = false;
      if (await back.count()) {
        await back.first().click();
        await page.waitForTimeout(150);
        backOk = (await page.evaluate(() => window.__rainApp.panelKind)) === 'journal';
      }
      record('journal: map tab opens the map and its back button returns', errors.length === err0 && kind === 'map' && backOk, `kind=${kind}`);
    }
    // footer close
    const footerClose = page.locator('#panel-footer [data-panel-action="close"]').first();
    if (await footerClose.count()) {
      await footerClose.click();
      await page.waitForTimeout(150);
      record('journal: footer close returns to play', await page.evaluate(() => document.getElementById('panel-layer').hidden === true));
    } else await cleanup(page);

    // ---------------- E. Map / wheel deeper ----------------
    await page.keyboard.press('KeyM');
    await page.waitForSelector('#panel-layer:not([hidden])');
    const nodeCount = await page.locator('.map-node').count();
    if (nodeCount) {
      const err0 = errors.length;
      await page.locator('.map-node').nth(Math.min(1, nodeCount - 1)).click();
      await page.waitForTimeout(120);
      record('map: region node selection responds', errors.length === err0, `${nodeCount} nodes`);
    } else record('map: region nodes present', false, 'none');
    await cleanup(page);

    await page.keyboard.press('KeyQ');
    await page.waitForSelector('#panel-layer:not([hidden])');
    const ownedTool = await page.evaluate(() => {
      const own = window.__rainApp.state.tools.owned || [];
      return own.find((t) => t !== 'can') || own[0] || 'can';
    });
    const toolBtn = page.locator(`[data-wheel-tool="${ownedTool}"]`);
    if (await toolBtn.count()) {
      await toolBtn.click();
      await page.waitForTimeout(100);
      const preview = await page.evaluate(() => window.__rainApp.wheelPreview);
      await page.locator('[data-wheel-equip]').first().click();
      await page.waitForTimeout(200);
      const tool = await page.evaluate(() => window.__rainApp.state.tools.selected);
      record(`tool wheel: preview ${ownedTool} then equip changes the tool`, preview === ownedTool && tool === ownedTool, `preview=${preview} tool=${tool}`);
      await page.keyboard.press('KeyQ');
      await page.waitForSelector('#panel-layer:not([hidden])');
      await page.locator('[data-wheel-tool="can"]').click();
      await page.waitForTimeout(80);
      await page.locator('[data-wheel-equip]').first().click();
      await page.waitForTimeout(150);
    } else await cleanup(page);

    await page.keyboard.press('Escape');
    await page.waitForSelector('#panel-layer:not([hidden])');
    const resume = page.locator('#panel-footer [data-panel-action="close"]');
    if (await resume.count()) {
      await resume.first().click();
      await page.waitForTimeout(150);
      record('pause: Resume play closes the panel', await page.evaluate(() => document.getElementById('panel-layer').hidden === true));
    } else await cleanup(page);

    // ---------------- F. Signal button ----------------
    await page.evaluate(() => window.__rain.simulate(245));
    await page.waitForTimeout(300);
    if (await page.locator('#signal-banner').isVisible().catch(() => false)) {
      await page.locator('#signal-resolve').click();
      await page.waitForSelector('#dialogue-card:not([hidden])', { timeout: 5000 });
      const buttons = await page.locator('#dialogue-choices button').count();
      record('signal banner: Go to the flag opens the three choices', buttons === 3, `${buttons} choices`);
      await page.locator('#dialogue-choices button').first().click();
      await page.waitForTimeout(300);
      await cleanup(page);
      const done = await page.evaluate(() => window.__rainApp.state.station.firstEveningResolved === true);
      record('signal: Raise the flag resolves the evening', done);
    } else record('signal banner: appears after 18:12', false, 'banner hidden');

    await context.close();
  } finally {
    await browser?.close();
    server.kill('SIGTERM');
  }

  const uniqErrors = [...new Set(errors)];
  const failed = rows.filter((r) => !r.ok);
  const report = { ok: failed.length === 0 && uniqErrors.length === 0, rows, errors: uniqErrors };
  await writeFile(resolve(OUT, 'button-audit-report.json'), JSON.stringify(report, null, 2));
  console.log(`\nbuttons: ${rows.filter((r) => r.ok).length}/${rows.length} pass · errors: ${uniqErrors.length}`);
  if (uniqErrors.length) console.log('errors:\n' + uniqErrors.slice(0, 8).join('\n'));
  process.exitCode = report.ok ? 0 : 1;
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
