#!/usr/bin/env node
/**
 * Reproducible UI-fit and responsive audit for The Rain Stops Here.
 *
 * Usage:
 *   node tools/audit-ui.mjs
 *   node tools/audit-ui.mjs --url http://127.0.0.1:4312/ --out proof/ui-audit
 *   CHROME_PATH="/path/to/Chrome" node tools/audit-ui.mjs --headed
 *
 * The script uses the installed playwright-core package and local Chrome. It
 * never installs anything and never edits game source. For every state and
 * viewport it saves a screenshot, checks DOM fit/overflow/overlap invariants,
 * and captures the bottom of scrollable panels as an additional state.
 */

import { chromium } from 'playwright-core';
import fs from 'node:fs/promises';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import process from 'node:process';

const ROOT = process.cwd();
const args = parseArgs(process.argv.slice(2));
const BASE_URL = normalizeUrl(args.url || process.env.RAIN_AUDIT_URL || 'http://127.0.0.1:4312/');
const OUT_DIR = path.resolve(ROOT, args.out || 'proof/ui-audit');
const REPORT_PATH = path.resolve(ROOT, 'proof/ui-audit.json');
const HEADED = Boolean(args.headed);
const CHROME = process.env.CHROME_PATH || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';

const VIEWPORTS = [
  { id: 'desktop', width: 1440, height: 900, touch: false },
  { id: 'portrait', width: 390, height: 844, touch: true },
  { id: 'landscape', width: 844, height: 390, touch: true },
];

const STATES = [
  'world',
  'world_signal',
  'world_migration',
  'world_signal_migration',
  'world_toast',
  'wheel',
  'journal_leads',
  'journal_garden',
  'journal_home',
  'journal_recipes',
  'journal_field',
  'journal_tickets',
  'journal_film',
  'journal_settings',
  'map_journal',
  'map_standalone',
  'frontier',
  'shop_seeds',
  'shop_materials',
  'shop_sell',
  'shop_labor',
  'build_list',
  'build_selected',
  'small_stories',
  'pause',
  'special_bench',
  'special_gauge',
  'special_cast',
  'special_supper',
  'special_tuner',
  'special_model',
  'special_summit',
  'special_oru_1',
  'special_oru_2',
  'new_journey',
  'new_journey_oneway',
  'new_journey_custom',
  'memorials',
  'film_controls',
  'film_credit_side',
  'film_export_side',
  'dialogue_choices',
  'dialogue_long',
];

function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--headed') out.headed = true;
    else if (a === '--url') out.url = argv[++i];
    else if (a === '--out') out.out = argv[++i];
    else if (a === '--help' || a === '-h') {
      console.log('Usage: node tools/audit-ui.mjs [--url URL] [--out DIR] [--headed]');
      process.exit(0);
    }
  }
  return out;
}

function normalizeUrl(value) {
  const u = new URL(value);
  if (!u.pathname.endsWith('/')) u.pathname += '/';
  return u.href;
}

function auditUrl() {
  const u = new URL(BASE_URL);
  u.searchParams.set('qa', 'station');
  u.searchParams.set('seed', '612');
  return u.href;
}

function safeName(value) {
  return String(value).replace(/[^a-z0-9_-]+/gi, '-').replace(/^-+|-+$/g, '');
}

function issueSeverity(type) {
  if (type === 'console-error' || type === 'page-error' || type === 'request-failed') return 'critical';
  if ([
    'offscreen-control', 'clipped-control-x', 'clipped-control-y', 'text-clipped',
    'svg-content-clipped', 'button-overlap', 'hud-overlap', 'film-overlap',
    'panel-section-overlap', 'dialogue-clipped', 'dialogue-overflow',
    'panel-horizontal-overflow', 'map-graphic-missing', 'map-graphic-collapsed',
  ].includes(type)) return 'high';
  return 'medium';
}

async function main() {
  await fs.mkdir(OUT_DIR, { recursive: true });
  await fs.mkdir(path.dirname(REPORT_PATH), { recursive: true });

  // Replace only this audit's generated screenshots/contact sheets.
  for (const file of await fs.readdir(OUT_DIR)) {
    if (/\.png$/i.test(file) || /^contact-.*\.jpe?g$/i.test(file) || /^\.contact-.*\.html$/i.test(file)) {
      await fs.unlink(path.join(OUT_DIR, file));
    }
  }

  const startedAt = new Date().toISOString();
  const captures = [];
  const observations = [];
  const runtimeErrors = [];
  const notes = [];
  let contactSheets = [];
  let browser;

  try {
    browser = await chromium.launch({
      headless: !HEADED,
      executablePath: CHROME,
      args: process.env.LOCAL_BROWSER_ARGS
        ? process.env.LOCAL_BROWSER_ARGS.split(' ').filter(Boolean)
        : [
          '--use-angle=metal',
          '--enable-webgl',
          '--ignore-gpu-blocklist',
          '--autoplay-policy=no-user-gesture-required',
        ],
    });

    const version = browser.version();
    for (const vp of VIEWPORTS) {
      const context = await browser.newContext({
        viewport: { width: vp.width, height: vp.height },
        screen: { width: vp.width, height: vp.height },
        deviceScaleFactor: 1,
        isMobile: vp.touch,
        hasTouch: vp.touch,
      });
      const page = await context.newPage();
      await page.emulateMedia({ reducedMotion: 'reduce', colorScheme: 'dark' });
      let currentState = 'load';

      const attachError = (kind, payload) => {
        runtimeErrors.push({
          viewport: vp.id,
          state: currentState,
          type: kind,
          text: payload,
        });
      };
      page.on('pageerror', (err) => attachError('page-error', err.stack || err.message || String(err)));
      page.on('console', (msg) => {
        if (msg.type() === 'error') attachError('console-error', msg.text());
      });
      page.on('requestfailed', (req) => {
        const failure = req.failure();
        attachError('request-failed', `${req.method()} ${req.url()} — ${failure?.errorText || 'failed'}`);
      });

      await page.goto(auditUrl(), { waitUntil: 'domcontentloaded', timeout: 45_000 });
      await page.waitForFunction(
        () => window.__rainApp?.view === 'play'
          && document.querySelector('#loading')?.hidden === true,
        null,
        { timeout: 45_000 },
      );
      await page.waitForTimeout(700);
      await installAuditHelpers(page);

      for (const state of STATES) {
        currentState = state;
        const applied = await page.evaluate((name) => window.__uiAudit.apply(name), state);
        if (!applied?.ok) {
          runtimeErrors.push({
            viewport: vp.id, state, type: 'audit-setup', text: applied?.error || 'state did not apply',
          });
          continue;
        }
        await settle(page);
        const file = path.join(OUT_DIR, `${vp.id}__${safeName(state)}.png`);
        await page.screenshot({ path: file, animations: 'disabled' });
        captures.push({ viewport: vp.id, state, file: path.relative(ROOT, file), kind: 'top' });
        const obs = await page.evaluate(({ name, vpMeta }) => window.__uiAudit.collect(name, vpMeta), {
          name: state,
          vpMeta: vp,
        });
        observations.push(obs);

        const scroll = await page.evaluate(() => window.__uiAudit.scrollAuditTargetToBottom());
        if (scroll?.scrolled) {
          const bottomState = `${state}__bottom`;
          currentState = bottomState;
          await settle(page);
          const bottomFile = path.join(OUT_DIR, `${vp.id}__${safeName(bottomState)}.png`);
          await page.screenshot({ path: bottomFile, animations: 'disabled' });
          captures.push({
            viewport: vp.id, state: bottomState, file: path.relative(ROOT, bottomFile), kind: 'bottom',
          });
          const bottomObs = await page.evaluate(({ name, vpMeta }) => window.__uiAudit.collect(name, vpMeta), {
            name: bottomState,
            vpMeta: vp,
          });
          observations.push(bottomObs);
        }
      }

      await context.close();
      console.log(`[audit] ${vp.id}: ${STATES.length} states complete`);
    }

    contactSheets = await generateContactSheets(browser, captures, OUT_DIR);

    for (const err of runtimeErrors) {
      const type = err.type === 'audit-setup' ? 'audit-setup' : err.type;
      observations.push({
        viewport: err.viewport,
        state: err.state,
        issues: [{
          type,
          severity: type === 'audit-setup' ? 'high' : issueSeverity(type),
          selector: 'window',
          detail: err.text,
        }],
        summary: { issues: 1 },
      });
    }

    const issues = dedupeIssues(observations.flatMap((o) => (o.issues || []).map((issue) => ({
      viewport: o.viewport,
      state: o.state,
      ...issue,
      severity: issue.severity || issueSeverity(issue.type),
    }))));
    for (const issue of issues) {
      issue.screenshot = captures.find((c) => c.viewport === issue.viewport && c.state === issue.state)?.file || null;
    }
    const byViewport = Object.fromEntries(VIEWPORTS.map((vp) => [
      vp.id,
      {
        states: new Set(observations.filter((o) => o.viewport === vp.id).map((o) => o.state)).size,
        captures: captures.filter((c) => c.viewport === vp.id).length,
        issues: issues.filter((i) => i.viewport === vp.id).length,
        critical: issues.filter((i) => i.viewport === vp.id && i.severity === 'critical').length,
        high: issues.filter((i) => i.viewport === vp.id && i.severity === 'high').length,
        medium: issues.filter((i) => i.viewport === vp.id && i.severity === 'medium').length,
      },
    ]));
    const byType = {};
    for (const issue of issues) byType[issue.type] = (byType[issue.type] || 0) + 1;
    const byState = {};
    for (const issue of issues) byState[issue.state] = (byState[issue.state] || 0) + 1;

    const report = {
      schema: 'the-rain-stops-here-ui-audit/1',
      generatedAt: startedAt,
      completedAt: new Date().toISOString(),
      url: auditUrl(),
      browser: { name: 'Google Chrome', version, executable: CHROME, headed: HEADED },
      method: {
        viewports: VIEWPORTS,
        states: STATES,
        scrollBottomCaptures: true,
        screenshotScale: 1,
        motion: 'reduced-motion media + settings',
        notes: [
          'Geometry checks run on top and bottom scroll positions for every scrollable panel.',
          'Controls below a real overflow-y scroll container are treated as reachable, not offscreen.',
          'Horizontal tab strips may scroll by design; tab overflow is recorded as a metric, not an issue.',
          'Screenshots are retained for visual review; DOM results alone are not treated as acceptance.',
        ],
      },
      summary: {
        viewports: VIEWPORTS.length,
        statesPerViewport: STATES.length,
        observations: observations.length,
        captures: captures.length,
        issues: issues.length,
        critical: issues.filter((i) => i.severity === 'critical').length,
        high: issues.filter((i) => i.severity === 'high').length,
        medium: issues.filter((i) => i.severity === 'medium').length,
        runtimeErrors: runtimeErrors.length,
        byViewport,
        byType,
        byState,
      },
      captures,
      contactSheets,
      observations,
      issues,
      notes,
    };
    await fs.writeFile(REPORT_PATH, `${JSON.stringify(report, null, 2)}\n`);

    console.log(`[audit] ${captures.length} screenshots, ${observations.length} observations, ${issues.length} issues`);
    console.log(`[audit] report: ${path.relative(ROOT, REPORT_PATH)}`);
    for (const vp of VIEWPORTS) {
      const s = byViewport[vp.id];
      console.log(`[audit] ${vp.id}: ${s.issues} issues (${s.critical} critical, ${s.high} high, ${s.medium} medium)`);
    }
    if (runtimeErrors.length) {
      console.log('[audit] runtime errors:');
      for (const e of runtimeErrors.slice(0, 20)) {
        console.log(`  ${e.viewport}/${e.state}: ${e.type}: ${String(e.text).split('\n')[0]}`);
      }
    }
  } finally {
    await browser?.close();
  }
}

async function settle(page) {
  await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  await page.waitForTimeout(55);
}

async function generateContactSheets(browser, captures, outDir) {
  const sheets = [];
  const specs = {
    desktop: { cols: 3, width: 1290, imgH: 263 },
    portrait: { cols: 5, width: 800, imgH: 325 },
    landscape: { cols: 4, width: 1240, imgH: 139 },
  };
  for (const vp of VIEWPORTS) {
    const list = captures.filter((c) => c.viewport === vp.id);
    const spec = specs[vp.id];
    const perSheet = spec.cols * 3;
    for (let start = 0, sheetNo = 1; start < list.length; start += perSheet, sheetNo++) {
      const chunk = list.slice(start, start + perSheet);
      const cells = chunk.map((c) => {
        const abs = path.resolve(ROOT, c.file);
        return `<figure><figcaption>${escapeHtml(c.state)}</figcaption><img src="${pathToFileURL(abs).href}" alt="${escapeHtml(c.state)}"></figure>`;
      }).join('');
      const html = `<!doctype html><meta charset="utf-8"><style>
        *{box-sizing:border-box}html,body{margin:0;background:#181b26;color:#f0dfba;font:12px/1.25 -apple-system,BlinkMacSystemFont,sans-serif}
        main{width:${spec.width}px;padding:10px;display:grid;grid-template-columns:repeat(${spec.cols},minmax(0,1fr));gap:10px}
        figure{margin:0;min-width:0}figcaption{height:30px;overflow:hidden;white-space:nowrap;text-overflow:ellipsis;color:#f0dfba;padding:3px 2px}
        img{display:block;width:100%;height:${spec.imgH}px;object-fit:contain;object-position:center top;background:#0d0f17;border:1px solid #35394a}
      </style><main>${cells}</main>`;
      const tag = `${vp.id}-${String(sheetNo).padStart(2, '0')}`;
      const tmp = path.join(outDir, `.contact-${tag}.html`);
      const dest = path.join(outDir, `contact-${tag}.jpg`);
      await fs.writeFile(tmp, html);
      const page = await browser.newPage({ viewport: { width: spec.width, height: 700 }, deviceScaleFactor: 1 });
      try {
        await page.goto(pathToFileURL(tmp).href, { waitUntil: 'load' });
        await page.waitForFunction(
          () => [...document.images].every((img) => img.complete && img.naturalWidth > 0),
          null,
          { timeout: 20_000 },
        );
        await page.screenshot({ path: dest, fullPage: true, type: 'jpeg', quality: 88 });
      } finally {
        await page.close();
        await fs.unlink(tmp).catch(() => {});
      }
      sheets.push({
        viewport: vp.id,
        index: sheetNo,
        file: path.relative(ROOT, dest),
        states: chunk.map((c) => c.state),
      });
    }
  }
  return sheets;
}

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  }[c]));
}

function dedupeIssues(list) {
  const seen = new Set();
  const out = [];
  for (const issue of list) {
    const key = [issue.viewport, issue.state, issue.type, issue.selector, issue.detail].join('|');
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(issue);
  }
  return out;
}

async function installAuditHelpers(page) {
  await page.evaluate(async () => {
    const world = await import('/src/content/world.js');
    const { CROPS, RECIPES, BUILDINGS, SHOP_MATERIALS, REGIONS, TOOLS } = world;
    const app = window.__rainApp;
    const ui = app.ui;

    const cssEscape = (value) => {
      if (window.CSS?.escape) return window.CSS.escape(value);
      return String(value).replace(/["\\]/g, '\\$&');
    };

    const cssPath = (el) => {
      if (!el || el.nodeType !== 1) return '';
      if (el.id) return `#${cssEscape(el.id)}`;
      if (el.dataset) {
        for (const [k, v] of Object.entries(el.dataset)) {
          if (['journalTab', 'shopTab', 'plan', 'wheelTool', 'summit', 'special', 'specialChoice', 'qa'].includes(k) && v !== undefined) {
            const attr = k.replace(/[A-Z]/g, (m) => `-${m.toLowerCase()}`);
            return `${el.tagName.toLowerCase()}[data-${attr}="${cssEscape(v)}"]`;
          }
        }
      }
      const parts = [];
      let cur = el;
      let depth = 0;
      while (cur && cur !== document.body && cur.nodeType === 1 && depth < 5) {
        let part = cur.tagName.toLowerCase();
        if (cur.id) {
          part += `#${cssEscape(cur.id)}`;
          parts.unshift(part);
          break;
        }
        const classes = [...cur.classList].filter((c) => !/^(out|lit|saving|saved|selected|previewed|current|active|open)$/.test(c)).slice(0, 2);
        if (classes.length) part += `.${classes.map(cssEscape).join('.')}`;
        const parent = cur.parentElement;
        if (parent) {
          const siblings = [...parent.children].filter((n) => n.tagName === cur.tagName);
          if (siblings.length > 1) part += `:nth-of-type(${siblings.indexOf(cur) + 1})`;
        }
        parts.unshift(part);
        cur = cur.parentElement;
        depth++;
      }
      return parts.join(' > ');
    };

    const rectObj = (r) => ({
      x: round(r.x), y: round(r.y), width: round(r.width), height: round(r.height),
      right: round(r.right), bottom: round(r.bottom),
    });
    const round = (n) => Math.round(Number(n) * 10) / 10;

    const cssVisible = (el) => {
      if (!el || !el.isConnected) return false;
      if (el.closest('[hidden]')) return false;
      const s = getComputedStyle(el);
      if (s.display === 'none' || s.visibility === 'hidden' || s.visibility === 'collapse') return false;
      if (Number(s.opacity) === 0) return false;
      return true;
    };

    const intersectsViewport = (r, pad = 0) =>
      r.right > -pad && r.bottom > -pad && r.left < innerWidth + pad && r.top < innerHeight + pad
      && r.width > 0.25 && r.height > 0.25;

    const visibleClipRect = (el) => {
      const r = el.getBoundingClientRect();
      let left = Math.max(0, r.left);
      let top = Math.max(0, r.top);
      let right = Math.min(innerWidth, r.right);
      let bottom = Math.min(innerHeight, r.bottom);
      let p = el.parentElement;
      while (p && p !== document.documentElement) {
        const s = getComputedStyle(p);
        const clipsX = ['hidden', 'clip', 'auto', 'scroll'].includes(s.overflowX);
        const clipsY = ['hidden', 'clip', 'auto', 'scroll'].includes(s.overflowY);
        if (clipsX || clipsY) {
          const pr = p.getBoundingClientRect();
          const bl = pr.left + p.clientLeft;
          const bt = pr.top + p.clientTop;
          const br = bl + p.clientWidth;
          const bb = bt + p.clientHeight;
          if (clipsX) { left = Math.max(left, bl); right = Math.min(right, br); }
          if (clipsY) { top = Math.max(top, bt); bottom = Math.min(bottom, bb); }
        }
        p = p.parentElement;
      }
      return {
        left, top, right, bottom,
        width: Math.max(0, right - left),
        height: Math.max(0, bottom - top),
        area: Math.max(0, right - left) * Math.max(0, bottom - top),
      };
    };

    const intersectArea = (a, b) => {
      const w = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
      const h = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
      return { w, h, area: w * h };
    };

    const overflowAxis = (s, axis) => axis === 'x' ? s.overflowX : s.overflowY;
    const isScrollableAxis = (el, axis) => {
      if (!el) return false;
      const s = getComputedStyle(el);
      const o = overflowAxis(s, axis);
      return ['auto', 'scroll'].includes(o)
        && (axis === 'x' ? el.scrollWidth > el.clientWidth + 2 : el.scrollHeight > el.clientHeight + 2);
    };
    const scrollableAncestor = (el, axis) => {
      let p = el.parentElement;
      while (p && p !== document.documentElement) {
        if (isScrollableAxis(p, axis)) return p;
        p = p.parentElement;
      }
      return null;
    };

    const unionTextRect = (el) => {
      let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
      for (const node of el.childNodes) {
        if (node.nodeType !== Node.TEXT_NODE || !node.textContent.trim()) continue;
        const range = document.createRange();
        range.selectNodeContents(node);
        for (const r of range.getClientRects()) {
          if (r.width < 0.25 || r.height < 0.25) continue;
          left = Math.min(left, r.left); top = Math.min(top, r.top);
          right = Math.max(right, r.right); bottom = Math.max(bottom, r.bottom);
        }
      }
      if (!Number.isFinite(left)) return null;
      return { left, top, right, bottom, width: right - left, height: bottom - top };
    };

    const nonWhitespaceText = (el) => String(el?.innerText || el?.textContent || '').replace(/\s+/g, ' ').trim();

    const baseState = () => {
      if (app.filmOpen) app.closeFilm();
      if (ui.dialogue) ui.closeDialogue(null);
      app.buildMode = null;
      app.renderer?.setPlanGhost?.(null);
      app.panelKind = null;
      app.panelParent = null;
      app.mapParent = null;
      app.mapSelection = null;
      app.wheelPreview = null;
      app.buildPlan = null;
      app.specialPanel = null;
      app.journalTab = 'leads';
      app.shopTab = 'seeds';
      app.pulseTaps = [];
      app.pulsePattern = null;
      app.pulsePhase = 1;
      ui.closePanel();
      ui.showHUD(true);
      ui.hideTitle();
      ui.el['toast-stack'].innerHTML = '';
      app.view = 'play';
      const s = app.state;
      if (app.lastRegion && app.lastRegion !== 'station') {
        app.loadRegionVisual('station');
        ui.el['toast-stack'].innerHTML = '';
      }
      s.settings.textScale = 1;
      s.settings.reducedMotion = true;
      s.settings.reducedFlashes = true;
      s.settings.highContrast = false;
      s.settings.captions = true;
      s.settings.soundDescriptions = true;
      s.settings.touchControls = true;
      s.settings.handedness = 'right';
      s.calendar.signalPending = false;
      s.migration.active = false;
      s.migration.progress = 0;
      s.player.region = 'station';
      s.player.x = 5.78;
      s.player.z = 3.22;
      app.lastRegion = 'station';
      s.home.phase = 3;
      s.world.unlocked = Object.keys(REGIONS);
      s.world.visited = Object.keys(REGIONS);
      s.tools.owned = TOOLS.map((t) => t.id);
      s.tools.discovered = TOOLS.map((t) => t.id);
      s.inventory.washers = 96;
      s.inventory.tank.charge = Math.max(40, Number(s.inventory.tank.charge) || 0);
      s.inventory.tank.capacity = Math.max(48, Number(s.inventory.tank.capacity) || 48);
      s.inventory.selectedSeed = 'pocket_bean';
      s.inventory.seeds = Object.fromEntries(Object.keys(CROPS).map((id, i) => [id, 2 + (i % 4)]));
      const ingredientIds = Object.keys(CROPS).filter((id) => id !== 'last_bell');
      s.inventory.ingredients = Object.fromEntries(ingredientIds.map((id, i) => [id, 3 + (i % 4)]));
      s.inventory.meals = Object.fromEntries(Object.keys(RECIPES).map((id, i) => [id, 1 + (i % 2)]));
      s.inventory.items = Object.fromEntries(Object.keys(SHOP_MATERIALS).map((id, i) => [id, 1 + (i % 5)]));
      s.plots.forEach((p) => { p.unlocked = true; });
      s.achievements.spoilers = false;
      s.engine.finalCommitted = true;
      s.engine.waterPolicy = 'sky';
      s.engine.service = 'seasonal';
      s.engine.witness = 'oru';
      s.engine.inspectionClear = true;
      s.frontier.cursor = { cx: 0, cz: 0 };
      s.frontier.cells = s.frontier.cells || { '0,0': { grammar: 'crossing', arrangement: 1, ring: 0 } };
      s.frontier.bestRing = Math.max(3, s.frontier.bestRing || 0);
      s.smallStories.nicknames = [{ id: 'unnamed_fruit', name: 'Sunlantern' }];
      s.film.credit = { mode: 'anonymous', text: '' };
      ui.updateHud(s, app.currentContext);
      ui.el['dialogue-card'].hidden = true;
      ui.el['panel-layer'].hidden = true;
      ui.el['film-layer'].hidden = true;
      ui.el['film-side'].hidden = true;
      ui.el['toast-stack'].innerHTML = '';
      document.body.classList.toggle('reduced-motion', true);
      document.body.classList.toggle('high-contrast', false);
      document.body.classList.toggle('left-handed', false);
      document.documentElement.style.setProperty('--text-scale', '1');
    };

    const openFilmAt = async (side = null) => {
      app.openFilm({ returnView: 'play' });
      app.filmPlaying = false;
      app.filmTime = 35;
      app.filmStage?.renderAt(35);
      app.updateFilmUi();
      if (side) await app.openFilmSide(side);
    };

    const showDialogue = (long = false) => {
      const dialogue = long
        ? {
            speaker: 'Ilex, keeper of the warm ledger, at the east pressure hatch',
            text: 'One end, please. The pipe has other ideas about gravity, and I would prefer not to learn them from underneath it. Hold this where the light used to be while I count the turns and pretend the roof is not making that noise.',
            choices: [
              { id: 'steady', label: 'Take the long end and brace both feet', detail: 'Hold it steady while Ilex seats the glazed coupling and checks the pressure mark.' },
              { id: 'chair', label: 'Fetch the little wooden brace from the kettle shelf', detail: 'Wedge the pipe in the groove so both sets of hands can stay free.' },
              { id: 'knock', label: 'Knock twice on the hatch before answering', detail: 'Let the muffled knock travel through the pipe before opening the outer drawer.' },
              { id: 'later', label: 'Ask what went wrong with the old fitting', detail: 'Step back from the steam and let Ilex explain the missing third handle.' },
            ],
          }
        : {
            speaker: 'Ilex',
            text: 'One end, please. The pipe has other ideas about gravity.',
            choices: [
              { id: 'help', label: 'Take the other end', detail: 'Hold it steady while Ilex seats the coupling.' },
              { id: 'ask', label: 'Ask what went wrong', detail: 'Let them catch their breath first.' },
            ],
          };
      void ui.showDialogue(dialogue);
    };

    window.__uiAudit = {
      async apply(name) {
        try {
          baseState();
          const s = app.state;
          if (name === 'world') {
            // Base HUD.
          } else if (name === 'world_signal') {
            s.calendar.signalPending = true;
            ui.updateHud(s, app.currentContext);
          } else if (name === 'world_migration') {
            s.migration.active = true;
            s.migration.progress = 31;
            s.migration.duration = 60;
            app.loadRegionVisual('canopy');
            s.migration.active = true;
            s.migration.progress = 31;
            s.migration.duration = 60;
            ui.updateHud(s, app.currentContext);
            ui.el['toast-stack'].innerHTML = '';
          } else if (name === 'world_signal_migration') {
            s.calendar.signalPending = true;
            app.loadRegionVisual('canopy');
            s.migration.active = true;
            s.migration.progress = 31;
            s.migration.duration = 60;
            ui.updateHud(s, app.currentContext);
            ui.el['toast-stack'].innerHTML = '';
          } else if (name === 'world_toast') {
            ui.toast('Brass ticket 47 • Further Inland — a lasting mark, never a quest popup.', 'achievement', 60_000);
          } else if (name === 'wheel') {
            app.openToolWheel();
          } else if (name.startsWith('journal_')) {
            app.openJournal(name.slice('journal_'.length));
          } else if (name === 'map_journal') {
            app.openJournal('leads');
            app.panelAction('open-map');
          } else if (name === 'map_standalone') {
            app.openMap(null);
          } else if (name === 'frontier') {
            app.openFrontier();
          } else if (name.startsWith('shop_')) {
            app.openShop(name.slice('shop_'.length));
          } else if (name === 'build_list') {
            app.openBuild();
          } else if (name === 'build_selected') {
            app.openBuild();
            const first = document.querySelector('#panel-content [data-plan]:not([disabled])');
            if (!first) throw new Error('No enabled building plan found');
            first.click();
          } else if (name === 'small_stories') {
            app.openSmallStories();
          } else if (name === 'pause') {
            app.openPause();
          } else if (name.startsWith('special_')) {
            const map = {
              special_bench: ['bench_open', {}],
              special_gauge: ['gauge_align', {}],
              special_cast: ['cast_examine', {}],
              special_supper: ['supper_begin', {}],
              special_tuner: ['tuner_open', {}],
              special_model: ['model_open', {}],
              special_summit: ['summit_open', {}],
              special_oru_1: ['oru_pulse', {}],
              special_oru_2: ['oru_complete', { repeatPanel: true }],
            };
            const entry = map[name];
            if (!entry) throw new Error(`Unknown special state ${name}`);
            if (name === 'special_oru_2') {
              app.pulsePattern = [0.55, 0.28, 0.82];
              app.pulseTaps = [0, 1, 2];
            }
            app.openSpecialPanel(entry[0], entry[1]);
          } else if (name === 'new_journey') {
            app.openNewJourney();
          } else if (name === 'new_journey_oneway') {
            app.openNewJourney();
            app.updateNewJourneyDraft({ mode: 'oneWay' });
          } else if (name === 'new_journey_custom') {
            app.openNewJourney();
            app.updateNewJourneyDraft({ mode: 'custom' });
          } else if (name === 'memorials') {
            await app.openMemorials();
          } else if (name === 'film_controls') {
            await openFilmAt(null);
          } else if (name === 'film_credit_side') {
            await openFilmAt('credit');
          } else if (name === 'film_export_side') {
            await openFilmAt('export');
          } else if (name === 'dialogue_choices') {
            showDialogue(false);
          } else if (name === 'dialogue_long') {
            showDialogue(true);
          } else {
            throw new Error(`Unknown audit state ${name}`);
          }
          return { ok: true };
        } catch (error) {
          return { ok: false, error: error.stack || error.message || String(error) };
        }
      },

      collect(stateName, vpMeta) {
        const issues = [];
        const seen = new Map();
        const add = (type, el, detail, extra = {}) => {
          const selector = typeof el === 'string' ? el : cssPath(el);
          const key = `${type}|${selector}|${detail}`;
          if (seen.has(key)) return;
          seen.set(key, true);
          issues.push({
            type,
            severity: extra.severity || null,
            selector,
            text: typeof el === 'string' ? '' : nonWhitespaceText(el).slice(0, 180),
            detail,
            rect: extra.rect || (el && el.getBoundingClientRect ? rectObj(el.getBoundingClientRect()) : null),
            container: extra.container ? cssPath(extra.container) : null,
            containerRect: extra.containerRect || null,
          });
        };

        const filmVisible = !ui.el['film-layer'].hidden;
        const panelVisible = !ui.el['panel-layer'].hidden;
        const dialogueVisible = !ui.el['dialogue-card'].hidden;
        const scope = filmVisible
          ? ui.el['film-layer']
          : panelVisible
            ? ui.el['panel-layer']
            : dialogueVisible
              ? ui.el['dialogue-card']
              : ui.el.hud;
        const scopeName = filmVisible ? 'film' : panelVisible ? 'panel' : dialogueVisible ? 'dialogue' : 'hud';

        // Document / viewport horizontal overflow.
        const docOverflowX = Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - innerWidth;
        if (docOverflowX > 1) {
          add('document-horizontal-overflow', 'html', `${round(docOverflowX)}px beyond ${innerWidth}px viewport`, {
            containerRect: { width: innerWidth, height: innerHeight },
          });
        }

        // Active scope itself should remain in the viewport (scrolling inner content is allowed).
        const scopeRect = scope.getBoundingClientRect();
        if (!filmVisible) {
          const scopeOutside = scopeRect.left < -1 || scopeRect.top < -1
            || scopeRect.right > innerWidth + 1 || scopeRect.bottom > innerHeight + 1;
          if (scopeOutside && (panelVisible || dialogueVisible)) {
            add('layer-offscreen', scope, `active ${scopeName} extends outside viewport`, { rect: rectObj(scopeRect) });
          }
        }

        // Semantic fixed-layout sections must stay stacked rather than overlap.
        if (panelVisible) {
          const sections = ['#panel-header', '#panel-tabs', '#panel-content', '#panel-footer']
            .map((sel) => document.querySelector(sel))
            .filter((el) => el && cssVisible(el) && el.getBoundingClientRect().height > 0.5);
          for (let i = 0; i < sections.length; i++) {
            for (let j = i + 1; j < sections.length; j++) {
              const a = sections[i], b = sections[j];
              const ra = a.getBoundingClientRect(), rb = b.getBoundingClientRect();
              const hit = intersectArea(ra, rb);
              if (hit.w > 2 && hit.h > 2 && hit.area > 20) {
                add('panel-section-overlap', b, `overlaps ${cssPath(a)} by ${round(hit.w)}×${round(hit.h)}px`, {
                  container: a, containerRect: rectObj(ra), rect: rectObj(rb),
                });
              }
            }
          }
        }

        // The panel content is a vertical scroller; a wider scrollWidth means a
        // table/card forced hidden horizontal scrolling on a narrow viewport.
        if (panelVisible) {
          const pc = document.querySelector('#panel-content');
          if (pc && cssVisible(pc) && pc.scrollWidth > pc.clientWidth + 4) {
            add('panel-horizontal-overflow', pc, `panel content needs ${pc.scrollWidth}px horizontally inside ${pc.clientWidth}px`, {
              rect: rectObj(pc.getBoundingClientRect()),
            });
          }
        }

        // Dialogue cards use a viewport max-height. If content is taller, the
        // later choices must remain reachable, so surface the overflow.
        if (dialogueVisible) {
          const dc = ui.el['dialogue-card'];
          const dr = dc.getBoundingClientRect();
          if (dc.scrollHeight > dc.clientHeight + 2) {
            add('dialogue-overflow', dc, `dialogue content needs ${dc.scrollHeight}px inside ${dc.clientHeight}px and has no scroll region`, {
              rect: rectObj(dr),
            });
          }
        }

        // Visible controls and symbols inside the active scope.
        const controls = [...scope.querySelectorAll(
          'button, a[href], input:not([type="hidden"]), select, textarea, [role="button"], [role="tab"], [tabindex]:not([tabindex="-1"])',
        )].filter(cssVisible);

        const scratch = document.createElement('div');
        const overlaps = [];
        const screenControls = [];
        let offscreenCount = 0;
        let scrollReachableCount = 0;

        for (const el of controls) {
          const r = el.getBoundingClientRect();
          const s = getComputedStyle(el);
          const tag = el.tagName.toLowerCase();
          const id = el.id || '';
          const text = nonWhitespaceText(el).slice(0, 70);
          const disabled = Boolean(el.disabled || el.getAttribute('aria-disabled') === 'true');
          const smallControl = r.width < 0.75 || r.height < 0.75;
          if (smallControl) {
            add('zero-size-control', el, `control box is ${round(r.width)}×${round(r.height)}px`, { rect: rectObj(r) });
          }

          const leftOut = r.left < -1;
          const rightOut = r.right > innerWidth + 1;
          const topOut = r.top < -1;
          const bottomOut = r.bottom > innerHeight + 1;
          const xOut = leftOut || rightOut;
          const yOut = topOut || bottomOut;
          if (!disabled && !smallControl && (xOut || yOut)) {
            const xScroll = xOut ? scrollableAncestor(el, 'x') : null;
            const yScroll = yOut ? scrollableAncestor(el, 'y') : null;
            const reachableX = !xOut || Boolean(xScroll);
            const reachableY = !yOut || Boolean(yScroll);
            if (!(reachableX && reachableY)) {
              offscreenCount++;
              add('offscreen-control', el, `control extends outside ${innerWidth}×${innerHeight} viewport (${rectSummary(r)})`, {
                rect: rectObj(r),
              });
            } else {
              scrollReachableCount++;
            }
          }

          if (intersectsViewport(r) && !smallControl) {
            const clipped = visibleClipRect(el);
            if (clipped.width > 2 && clipped.height > 2) {
              screenControls.push({ el, r: clipped, tag, id, text, disabled });
            }
          }
        }

        // Overlap visible controls with one another.
        for (let i = 0; i < screenControls.length; i++) {
          const A = screenControls[i];
          for (let j = i + 1; j < screenControls.length; j++) {
            const B = screenControls[j];
            if (A.el.contains(B.el) || B.el.contains(A.el)) continue;
            const hit = intersectArea(A.r, B.r);
            if (hit.w <= 2 || hit.h <= 2 || hit.area <= 16) continue;
            const minArea = Math.max(1, Math.min(A.r.width * A.r.height, B.r.width * B.r.height));
            const ratio = hit.area / minArea;
            if (ratio < 0.16) continue;
            const key = [cssPath(A.el), cssPath(B.el)].sort().join('||');
            if (overlaps.includes(key)) continue;
            overlaps.push(key);
            add('button-overlap', B.el, `overlaps ${cssPath(A.el)} by ${round(hit.w)}×${round(hit.h)}px (${Math.round(ratio * 100)}% of smaller control)`, {
              container: A.el, containerRect: rectObj(A.r), rect: rectObj(B.r),
            });
          }
        }

        // World-HUD group collisions. These are intentionally fixed-position overlays.
        if (!panelVisible && !filmVisible && !dialogueVisible) {
          const groupSelectors = [
            '.hud-top-left', '.hud-top-right', '.signal-banner', '.migration-banner',
            '.context-area', '.action-cluster', '.touch-stick', '.dialogue-card',
          ];
          const groups = groupSelectors
            .map((sel) => ({ sel, el: document.querySelector(sel) }))
            .filter(({ el }) => el && cssVisible(el) && intersectsViewport(el.getBoundingClientRect()));
          for (let i = 0; i < groups.length; i++) {
            for (let j = i + 1; j < groups.length; j++) {
              const A = groups[i], B = groups[j];
              if (A.el.contains(B.el) || B.el.contains(A.el)) continue;
              const ra = A.el.getBoundingClientRect(), rb = B.el.getBoundingClientRect();
              const hit = intersectArea(ra, rb);
              if (hit.w > 2 && hit.h > 2 && hit.area > 20) {
                add('hud-overlap', B.el, `${A.sel} overlaps ${B.sel} by ${round(hit.w)}×${round(hit.h)}px`, {
                  container: A.el, containerRect: rectObj(ra), rect: rectObj(rb),
                });
              }
            }
          }
        }

        // Film fixed controls must not cover one another.
        if (filmVisible) {
          const filmGroups = [
            '.film-top', '.film-controls', '.film-side', '.film-caption',
          ].map((sel) => ({ sel, el: document.querySelector(sel) }))
            .filter(({ sel, el }) => el && cssVisible(el) && intersectsViewport(el.getBoundingClientRect())
              && (sel !== '.film-caption' || nonWhitespaceText(el).length > 0));
          for (let i = 0; i < filmGroups.length; i++) {
            for (let j = i + 1; j < filmGroups.length; j++) {
              const A = filmGroups[i], B = filmGroups[j];
              const ra = A.el.getBoundingClientRect(), rb = B.el.getBoundingClientRect();
              const hit = intersectArea(ra, rb);
              if (hit.w > 2 && hit.h > 2 && hit.area > 20) {
                add('film-overlap', B.el, `${A.sel} overlaps ${B.sel} by ${round(hit.w)}×${round(hit.h)}px`, {
                  container: A.el, containerRect: rectObj(ra), rect: rectObj(rb),
                });
              }
            }
          }
        }

        // Text overflow, ellipsis and unintended clipping.
        const textCandidates = [...scope.querySelectorAll('*')].filter((el) => {
          if (!cssVisible(el)) return false;
          const r = el.getBoundingClientRect();
          if (!intersectsViewport(r)) return false;
          const clipped = visibleClipRect(el);
          if (clipped.width < 1 || clipped.height < 1) return false;
          return nonWhitespaceText(el).length > 0;
        });
        for (const el of textCandidates) {
          const s = getComputedStyle(el);
          const r = el.getBoundingClientRect();
          const hasOwnText = [...el.childNodes].some((n) => n.nodeType === Node.TEXT_NODE && n.textContent.trim());
          const directText = hasOwnText ? unionTextRect(el) : null;
          const ellipsized = s.textOverflow === 'ellipsis'
            && (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1);
          if (ellipsized) {
            add('ellipsis', el, `text is ellipsized (${el.clientWidth}px visible, ${el.scrollWidth}px needed)`, { rect: rectObj(r) });
          }
          const clipsX = ['hidden', 'clip'].includes(s.overflowX);
          const clipsY = ['hidden', 'clip'].includes(s.overflowY);
          if (hasOwnText && !ellipsized && ((clipsX && el.scrollWidth > el.clientWidth + 2)
            || (clipsY && el.scrollHeight > el.clientHeight + 2))) {
            add('text-clipped', el, `own text needs ${el.scrollWidth}×${el.scrollHeight}px inside ${el.clientWidth}×${el.clientHeight}px`, {
              rect: rectObj(r),
            });
          }
        }

        // Semantic containers: content must fit, or the container must be a real scroller.
        const fitSelector = [
          'button', '.panel-tab', '.wheel-tool', '.action-btn', '.icon-btn', '.context-primary',
          '.map-node', '.plan-card', '.recipe-card', '.field-card', '.mode-card', '.seed-btn',
          '.ticket', '.route-item', '.progress-item', '.setting-row', '.export-option',
          '.film-top', '.film-controls', '.film-side', '.panel-footer', '.panel-header',
          '.dialogue-card', '.dialogue-choices button', '.context-area', '.hud-buttons',
          '.film-timeline-wrap', '.map-board',
        ].join(',');
        const fitNodes = [...scope.querySelectorAll(fitSelector)].filter((el) => {
          if (!cssVisible(el)) return false;
          const r = el.getBoundingClientRect();
          if (!intersectsViewport(r)) return false;
          const clipped = visibleClipRect(el);
          return clipped.width > 1 && clipped.height > 1;
        });
        for (const el of fitNodes) {
          const r = el.getBoundingClientRect();
          const s = getComputedStyle(el);
          const scrollX = isScrollableAxis(el, 'x');
          const scrollY = isScrollableAxis(el, 'y');
          const clippedX = s.overflowX !== 'visible' && !scrollX && el.scrollWidth > el.clientWidth + 2;
          const clippedY = s.overflowY !== 'visible' && !scrollY && el.scrollHeight > el.clientHeight + 2;
          if (clippedX) {
            add('clipped-control-x', el, `content needs ${el.scrollWidth}px inside ${el.clientWidth}px client width`, {
              rect: rectObj(r), severity: el.matches('button') ? 'high' : 'medium',
            });
          }
          if (clippedY) {
            add('clipped-control-y', el, `content needs ${el.scrollHeight}px inside ${el.clientHeight}px client height`, {
              rect: rectObj(r), severity: el.matches('button') ? 'high' : 'medium',
            });
          }
        }

        // Map/frontier nodes must remain inside their boards at every width.
        for (const node of [...scope.querySelectorAll('.map-node')].filter((el) => {
          if (!cssVisible(el)) return false;
          const clipped = visibleClipRect(el);
          return clipped.width > 1 && clipped.height > 1;
        })) {
          const board = node.closest('.map-board');
          if (!board) continue;
          const rn = node.getBoundingClientRect(), rb = board.getBoundingClientRect();
          if (!intersectsViewport(rb)) continue;
          const outside = Math.max(rb.left - rn.left, rn.right - rb.right, rb.top - rn.top, rn.bottom - rb.bottom, 0);
          if (outside > 1) {
            add('map-node-clipped', node, `node extends ${round(outside)}px outside its map board`, {
              rect: rectObj(rn), container: board, containerRect: rectObj(rb),
            });
          }
        }

        // A frontier board must retain a visible drawing at every breakpoint;
        // hiding every SVG under a responsive rule leaves only a blank box.
        for (const board of [...scope.querySelectorAll('.map-board.frontier-board')].filter(cssVisible)) {
          const br = board.getBoundingClientRect();
          if (!intersectsViewport(br)) continue;
          const svg = board.querySelector(':scope > svg');
          const nodes = [...board.querySelectorAll('.map-node')].filter(cssVisible);
          const svgVisible = svg && cssVisible(svg) && svg.getBoundingClientRect().height >= 80;
          if (!svgVisible && !nodes.length) {
            add('map-graphic-missing', board, 'frontier board has no visible generated map graphic at this viewport', {
              rect: rectObj(br),
              container: svg || board,
              containerRect: svg ? rectObj(svg.getBoundingClientRect()) : rectObj(br),
            });
          }
          if (br.height < 160) {
            add('map-graphic-collapsed', board, `frontier graphic container is only ${round(br.height)}px tall`, {
              rect: rectObj(br),
            });
          }
        }

        // SVG symbol geometry: both the element box and drawn paths must fit their host.
        const svgs = [...scope.querySelectorAll('svg')].filter((svg) => {
          if (!cssVisible(svg)) return false;
          const r = svg.getBoundingClientRect();
          if (!intersectsViewport(r)) return false;
          const clipped = visibleClipRect(svg);
          return clipped.width > 1 && clipped.height > 1;
        });
        for (const svg of svgs) {
          const r = svg.getBoundingClientRect();
          const host = svg.closest('button, .icon-slot, .wheel-icon, .film-play, .tab-with-icon, .wheel-center');
          const hostTarget = host && host !== svg ? host : null;
          if (r.width < 4 || r.height < 4) {
            add('zero-size-symbol', svg, `SVG box is ${round(r.width)}×${round(r.height)}px`, { rect: rectObj(r) });
          }
          if (hostTarget) {
            const hr = hostTarget.getBoundingClientRect();
            const over = Math.max(hr.left - r.left, r.right - hr.right, hr.top - r.top, r.bottom - hr.bottom, 0);
            if (over > 1.5) {
              add('svg-box-overflow', svg, `SVG box extends ${round(over)}px beyond ${cssPath(hostTarget)}`, {
                rect: rectObj(r), container: hostTarget, containerRect: rectObj(hr),
              });
            }
          }
          try {
            const box = svg.getBBox();
            const ctm = svg.getScreenCTM();
            if (box && ctm && box.width > 0 && box.height > 0) {
              const pts = [
                new DOMPoint(box.x, box.y).matrixTransform(ctm),
                new DOMPoint(box.x + box.width, box.y).matrixTransform(ctm),
                new DOMPoint(box.x, box.y + box.height).matrixTransform(ctm),
                new DOMPoint(box.x + box.width, box.y + box.height).matrixTransform(ctm),
              ];
              const cb = {
                left: Math.min(...pts.map((p) => p.x)), right: Math.max(...pts.map((p) => p.x)),
                top: Math.min(...pts.map((p) => p.y)), bottom: Math.max(...pts.map((p) => p.y)),
              };
              const overViewport = Math.max(
                r.left - cb.left, cb.right - r.right, r.top - cb.top, cb.bottom - r.bottom, 0,
              );
              const allowedOverflow = ['auto', 'scroll', 'visible'];
              if (overViewport > 1.5) {
                add('svg-content-clipped', svg, `drawn SVG content extends ${round(overViewport)}px outside its ${round(r.width)}×${round(r.height)}px viewport`, {
                  rect: rectObj(r),
                  container: hostTarget || svg.parentElement,
                  containerRect: hostTarget ? rectObj(hostTarget.getBoundingClientRect()) : rectObj(r),
                });
              }
              if (hostTarget) {
                const hr = hostTarget.getBoundingClientRect();
                const overHost = Math.max(hr.left - cb.left, cb.right - hr.right, hr.top - cb.top, cb.bottom - hr.bottom, 0);
                if (overHost > 1.5 && !['auto', 'scroll'].includes(getComputedStyle(svg).overflow)) {
                  add('svg-content-overflow', svg, `drawn SVG content extends ${round(overHost)}px beyond ${cssPath(hostTarget)}`, {
                    rect: rectObj(r), container: hostTarget, containerRect: rectObj(hr),
                  });
                }
              }
              void allowedOverflow;
            }
          } catch {
            // A decorative or display-none transitional SVG can lack a bbox.
          }
        }

        // Clipping by fixed-size ancestors, without flagging real scroll regions.
        const clipAncestors = [...scope.querySelectorAll('*')].filter((el) => {
          if (!cssVisible(el)) return false;
          if (el.tagName.toLowerCase() === 'svg') return false;
          if (['SELECT', 'OPTION', 'OPTGROUP'].includes(el.tagName)) return false;
          const s = getComputedStyle(el);
          if (!['hidden', 'clip'].includes(s.overflowX) && !['hidden', 'clip'].includes(s.overflowY)) return false;
          const r = el.getBoundingClientRect();
          if (!intersectsViewport(r)) return false;
          const clipped = visibleClipRect(el);
          if (clipped.width < 1 || clipped.height < 1) return false;
          if (isScrollableAxis(el, 'x') || isScrollableAxis(el, 'y')) return false;
          return true;
        });
        // Report child boxes that protrude horizontally or vertically from a
        // non-scrolling clipped ancestor (a common cause of “cut-off symbols”).
        for (const ancestor of clipAncestors) {
          const ar = ancestor.getBoundingClientRect();
          const s = getComputedStyle(ancestor);
          let maxOver = 0;
          let offending = null;
          for (const child of ancestor.querySelectorAll(':scope > *')) {
            if (!cssVisible(child)) continue;
            const cr = child.getBoundingClientRect();
            const over = Math.max(
              ['hidden', 'clip'].includes(s.overflowX) ? ar.left - cr.left : 0,
              ['hidden', 'clip'].includes(s.overflowX) ? cr.right - ar.right : 0,
              ['hidden', 'clip'].includes(s.overflowY) ? ar.top - cr.top : 0,
              ['hidden', 'clip'].includes(s.overflowY) ? cr.bottom - ar.bottom : 0,
            );
            if (over > maxOver) { maxOver = over; offending = child; }
          }
          if (maxOver > 1.5 && offending) {
            const already = issues.some((i) => i.type.startsWith('clipped') && i.selector === cssPath(ancestor));
            if (!already) {
              add('clipped-control-x', offending, `child extends ${round(maxOver)}px beyond clipped ancestor ${cssPath(ancestor)}`, {
                rect: rectObj(offending.getBoundingClientRect()), container: ancestor, containerRect: rectObj(ar),
              });
            }
          }
        }

        const scrollables = [...scope.querySelectorAll('*')].filter((el) => {
          if (!cssVisible(el)) return false;
          return isScrollableAxis(el, 'y') || isScrollableAxis(el, 'x');
        }).map((el) => ({
          selector: cssPath(el),
          axisX: isScrollableAxis(el, 'x'),
          axisY: isScrollableAxis(el, 'y'),
          clientWidth: el.clientWidth,
          scrollWidth: el.scrollWidth,
          clientHeight: el.clientHeight,
          scrollHeight: el.scrollHeight,
          scrollTop: Math.round(el.scrollTop),
          scrollLeft: Math.round(el.scrollLeft),
        }));

        const tabs = document.querySelector('#panel-tabs');
        const tabsMetric = tabs && cssVisible(tabs) ? {
          clientWidth: tabs.clientWidth,
          scrollWidth: tabs.scrollWidth,
          scrollLeft: Math.round(tabs.scrollLeft),
          overflowX: getComputedStyle(tabs).overflowX,
          selectedVisible: (() => {
            const active = tabs.querySelector('[aria-selected="true"]');
            if (!active) return null;
            const a = active.getBoundingClientRect(), t = tabs.getBoundingClientRect();
            return a.left >= t.left - 1 && a.right <= t.right + 1;
          })(),
        } : null;

        return {
          viewport: vpMeta.id,
          viewportSize: { width: innerWidth, height: innerHeight },
          state: stateName,
          scope: scopeName,
          scopeSelector: cssPath(scope),
          document: {
            clientWidth: document.documentElement.clientWidth,
            scrollWidth: document.documentElement.scrollWidth,
            clientHeight: document.documentElement.clientHeight,
            scrollHeight: document.documentElement.scrollHeight,
            overflowX: round(docOverflowX),
          },
          metrics: {
            controls: controls.length,
            visibleInViewport: screenControls.length,
            offscreen: offscreenCount,
            scrollReachable: scrollReachableCount,
            scrollables,
            tabs: tabsMetric,
          },
          issues,
          summary: { issues: issues.length },
        };
      },

      scrollAuditTargetToBottom() {
        const panelVisible = !ui.el['panel-layer'].hidden;
        const filmVisible = !ui.el['film-layer'].hidden;
        const target = panelVisible
          ? document.querySelector('#panel-content')
          : filmVisible
            ? document.querySelector('#film-side')
            : null;
        if (!target || !cssVisible(target)) return { scrolled: false, reason: 'no scroll target' };
        const before = target.scrollTop;
        if (target.scrollHeight <= target.clientHeight + 4) return { scrolled: false, reason: 'not scrollable' };
        target.scrollTop = target.scrollHeight;
        return {
          scrolled: target.scrollTop !== before,
          selector: cssPath(target),
          before,
          after: target.scrollTop,
          scrollHeight: target.scrollHeight,
          clientHeight: target.clientHeight,
        };
      },
    };

    function rectSummary(r) {
      return `left ${round(r.left)}, top ${round(r.top)}, right ${round(r.right)}, bottom ${round(r.bottom)}`;
    }
  });
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
