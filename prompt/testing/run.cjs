'use strict';
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');
const { parseArgs } = require('node:util');
const assert = require('node:assert/strict');
const { initial, plan, verify } = require('./walk.cjs');

const { values: args } = parseArgs({ options: {
  seed: { type: 'string', default: '612' }, steps: { type: 'string', default: '64' },
  headed: { type: 'boolean' }, game: { type: 'string' },
  port: { type: 'string', default: '4173' }, units: { type: 'boolean' }
}});
const kind = args.game ? 'game' : 'fixture';
const seed = Number(args.seed), steps = Number(args.steps), port = Number(args.port);
assert.ok(Number.isInteger(port) && port > 0 && port <= 65535);
const origin = 'http://127.0.0.1:' + port;
const journeys = [false, true].map(touch => ({touch, actions:plan(seed, steps, touch)}));
const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'rain-' + kind + '-'));
console.log('Target:', kind, 'Seed:', seed, 'Proof:', directory);
const quote = value => "'" + String(value).replaceAll("'", "'\\''") + "'";
function replay(count, headed) {
  const argv = [process.execPath, __filename, '--seed', seed, '--steps', Math.max(1,count), '--port', port];
  if (args.game) argv.push('--game', path.resolve(args.game));
  if (headed) argv.push('--headed');
  const env = process.env.LOCAL_BROWSER ? 'LOCAL_BROWSER='+quote(process.env.LOCAL_BROWSER)+' ' : '';
  return env + argv.map(quote).join(' ');
}
function units() {
  const tests = ['unit.test.cjs','brief.test.cjs'];
  const env = { ...process.env };
  if (args.game) {
    const root = path.resolve(args.game);
    env.RAIN_API = path.join(root, 'tests', 'rain-api.mjs');
    assert.ok(fs.existsSync(env.RAIN_API), 'Missing production test adapter ' + env.RAIN_API);
    tests.push('production.cjs');
  }
  const result = spawnSync(process.execPath, ['--test', '--test-reporter=tap', ...tests],
                           { cwd:__dirname, env, encoding:'utf8', maxBuffer:16*1024*1024 });
  fs.writeFileSync(path.join(directory, 'unit.tap'), result.stdout || '');
  if (result.status !== 0 || !/^# pass [1-9]/m.test(result.stdout)) {
    console.error(result.stdout, result.stderr);
    throw result.error || Error('Unit tests failed or no tests ran');
  }
  console.log(result.stdout.split('\n').filter(line => /^# (pass|fail|skipped) /.test(line)).join(' '));
}
async function walk(browser, headed, { touch, actions }) {
  const mode = (headed ? 'headed-' : 'headless-') + (touch ? 'touch' : 'desktop');
  const prefix = path.join(directory, mode);
  const context = await browser.newContext({ hasTouch:touch, isMobile:touch, acceptDownloads:false,
    viewport:touch ? {width:390,height:844} : {width:1366,height:768}, serviceWorkers:'block' });
  const errors = [], history = [];
  const versions = { node:process.version, playwright:require('playwright/package.json').version,
    chromium:browser.version() };
  let page;
  try {
    await context.tracing.start({ screenshots:true, snapshots:true });
    await context.route('**/*', async route => {
      const url = new URL(route.request().url());
      if (url.origin !== origin) {
        errors.push('Unexpected outbound request');
        return route.abort();
      }
      if (kind === 'fixture') {
        if (url.pathname !== '/') { errors.push('Unexpected fixture asset'); return route.abort(); }
        return route.fulfill({ path:path.join(__dirname, 'fixture.html'), contentType:'text/html' });
      }
      return route.continue();
    });
    page = await context.newPage();
    page.setDefaultTimeout(5000);
    page.on('pageerror', e=>errors.push(e.message));
    page.on('console', m=>{ if (m.type()==='error') errors.push(m.text()); });
    page.on('response', r=>{ if (r.status()>=400) errors.push('HTTP '+r.status()+' '+r.url()); });
    page.on('requestfailed', r=>errors.push('Failed request '+r.url()));
    page.on('dialog', async d=>{errors.push('Unexpected dialog');await d.dismiss()});
    page.on('crash', ()=>errors.push('Renderer crash'));
    context.on('page', extra=>{ if (extra!==page) errors.push('Unexpected popup'); });
    await page.goto(origin + '/?qa=station&seed=' + seed, {waitUntil:'domcontentloaded',timeout:20000});
    const settle = async expected => {
      await page.waitForFunction(() => window.__rainRead?.().ready === true, null, {timeout:10000});
      const snapshot = await page.evaluate(() => window.__rainRead());
      verify(snapshot, expected, kind);
      assert.deepEqual(errors, []);
      assert.equal(new URL(page.url()).origin, origin);
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth+1),
                'Horizontal overflow');
      return snapshot;
    };
    await settle(initial());
    for (const step of actions) {
      const { action, via } = step;
      const row = { ...step, viewport:page.viewportSize() };
      history.push(row);
      if (via==='resize') {
        const {width,height} = row.viewport;
        await page.setViewportSize({width:height,height:width});
      } else if (via==='escape') {
        await page.keyboard.press('Escape');
      } else {
        const control=page.locator('[data-qa="'+action+'"]:visible');
        await control.waitFor({state:'visible'});
        const box = await control.boundingBox();
        assert.ok(box && box.x>=-1 && box.y>=-1 &&
          box.x+box.width<=row.viewport.width+1 && box.y+box.height<=row.viewport.height+1,
          'Clipped '+action);
        if (touch) assert.ok(box.width>=48 && box.height>=48, 'Small target '+action);
        if (via==='tap') await control.tap();
        else if (via==='enter') await control.press('Enter');
        else await control.click();
      }
      // Allow a resize handler and a layout frame before consulting the app's ready flag.
      await page.evaluate(() => new Promise(done => requestAnimationFrame(() => requestAnimationFrame(()=>done(true)))));
      row.observed = await settle(step.expected);
    }
    await page.screenshot({path:prefix+'.png'});
    assert.deepEqual(errors, []);
    console.log(mode, history.length, 'actions passed');
  } catch (error) {
    console.error(mode, 'failed at action',history.length,'seed',seed, errors);
    console.error('Replay:', replay(history.length, headed));
    if (page) {
      await page.screenshot({path:prefix+'-failure.png',timeout:2000}).catch(()=>{});
      const last = await page.evaluate(()=>window.__rainRead?.()).catch(()=>null);
      if (history.length) history.at(-1).observed = last;
    }
    await context.tracing.stop({path:prefix+'-trace.zip'}).catch(()=>{});
    throw error;
  } finally {
    fs.writeFileSync(prefix+'.json', JSON.stringify({ kind, mode, seed, steps, port, versions, errors, history }, null, 2));
    await context.close();
  }
}
async function main() {
  units();
  if (args.units) return;
  const { chromium } = require('playwright');
  for (const headed of args.headed ? [false,true] : [false]) {
    const browser = await chromium.launch({headless:!headed,
      ...(process.env.LOCAL_BROWSER ? {executablePath:process.env.LOCAL_BROWSER} : {})});
    try {
      for (const journey of journeys) await walk(browser, headed, journey);
    } finally { await browser.close(); }
  }
}
main().catch(e=>{console.error(e);process.exitCode=1});
