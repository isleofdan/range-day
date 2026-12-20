// range-day-thirty-eight: pictures of the setting "When you drag a finger on the view" in the match's page, as it starts and
// flipped, at the phone's size and a computer's. A local server, signed in through the sign-in page.
//   node scripts/drag-way-shots.mjs <out-dir>
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = process.argv[2]; if (!out) { console.error('usage: node scripts/drag-way-shots.mjs <out-dir>'); process.exit(2); }
mkdirSync(out, { recursive: true });
const PORT = 8961, PASS = 'open sesame', base = `http://127.0.0.1:${PORT}`;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const server = spawn('node', ['server.js'], { cwd: root, env: { ...process.env, PORT: String(PORT), APP_PASSWORD: PASS, COOKIE_SECRET: 'x'.repeat(64), COOKIE_INSECURE: '1', SENTRY_DSN: '' }, stdio: ['ignore', 'ignore', 'inherit'] });
for (let i = 0; i < 100; i++) { try { await fetch(`${base}/alive`); break; } catch { await wait(50); } }
const r = require(join(root, 'lib/data.js')).flatten(require(join(root, 'data/rifles.json'))['iwi-jericho-941']);
const address = `/match?rifle=iwi-jericho-941&sight=${r.sights[0]}&load=${r.loads[0]}`;
const browser = await chromium.launch();
try {
  for (const [w, h] of [[412, 915], [1280, 800]]) {
    const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: w < 600 });
    const page = await context.newPage();
    const errors = []; page.on('pageerror', (e) => errors.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    await page.goto(`${base}/login`); await page.fill('#passphrase', PASS); await page.click('button[type=submit]'); await page.waitForURL(`${base}/`);
    await page.evaluate(() => { localStorage.clear(); localStorage.setItem('range-day:picture', JSON.stringify('plain')); });
    for (const way of ['with', 'against']) {
      await page.goto(`${base}${address}`, { timeout: 120000 });
      await page.waitForFunction(() => window.RangeDayLine && (RangeDayLine.scene || RangeDayLine.sceneFailed || (!RangeDayLine.sceneLoading && RangeDayLine.picture === 'plain')), null, { timeout: 120000 });
      if (way === 'against') await page.selectOption('#drag-way', 'against');
      await page.$eval('#drag-way', (s) => s.scrollIntoView({ block: 'center' }));
      await wait(300);
      const shown = await page.$eval('#drag-way', (s) => s.options[s.selectedIndex].text);
      const f = join(out, `drag-way-${way}-${w}x${h}.png`);
      await page.screenshot({ path: f });
      console.log(f, '|', shown, '| console errors:', errors.length ? errors.join(' / ') : 'none');
    }
    await context.close();
  }
} finally { await browser.close(); server.kill(); }
