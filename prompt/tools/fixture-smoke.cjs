'use strict';
// Use Chrome already on the runner. The Playwright suite covers actual touch,
// keyboard, orientation and headed input separately from these DOM events.
const assert = require('node:assert/strict');
const {mkdtempSync, readFileSync, rmSync} = require('node:fs');
const {tmpdir} = require('node:os');
const {join} = require('node:path');
const {spawn} = require('node:child_process');
const {createServer} = require('node:http');
const {once} = require('node:events');
const {plan, verify} = require(join(process.cwd(), 'testing/walk.cjs'));
const actions = plan(612, 64, false);
const html = readFileSync('testing/fixture.html', 'utf8') + `
<script>
  const results = [];
  for (const id of ${JSON.stringify(actions.map(a => a.action))}) {
    if (id === 'rotate') window.dispatchEvent(new Event('resize'));
    else document.querySelector('[data-qa="' + id + '"]').click();
    results.push(window.__rainRead());
  }
  fetch('/result', {method:'POST', body:JSON.stringify(results)});
</script>`;

async function smoke() {
  const server = createServer();
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  const origin = 'http://127.0.0.1:' + server.address().port;
  const profile = mkdtempSync(join(tmpdir(), 'rain-chrome-'));
  let browser, timer;
  try {
    const data = await new Promise((resolve, reject) => {
      timer = setTimeout(() => reject(Error('Chrome fixture timeout')), 30000);
      server.on('request', (req, res) => {
        if (req.method === 'GET' && req.url === '/') {
          res.writeHead(200, {'content-type':'text/html', 'content-security-policy':"default-src 'self'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:"});
          res.end(html);
        } else if (req.method === 'POST' && req.url === '/result' && req.headers.origin === origin) {
          let body = '';
          req.on('data', chunk => { body += chunk; });
          req.on('end', () => { res.end(); resolve(body); });
        } else res.writeHead(404).end();
      });
      browser = spawn(process.env.LOCAL_BROWSER || 'google-chrome', [
        '--headless','--no-first-run','--disable-background-networking','--disable-extensions',
        '--user-data-dir=' + profile, origin
      ], {stdio:'ignore'});
      browser.once('error', reject);
      browser.once('exit', code => reject(Error('Chrome exited early with status ' + code)));
    });
    const states = JSON.parse(data);
    assert.equal(states.length, actions.length);
    states.forEach((state, i) => verify(state, actions[i].expected, 'fixture'));
    console.log('Chrome fixture smoke test passed for 64 seeded DOM events.');
  } finally {
    clearTimeout(timer);
    server.close();
    server.closeAllConnections();
    if (browser?.pid && browser.exitCode === null && browser.signalCode === null) {
      const done = once(browser, 'exit');
      browser.kill();
      await done;
    }
    rmSync(profile, {recursive:true, force:true, maxRetries:3});
  }
}
smoke().catch(e => {console.error(e); process.exitCode = 1});
