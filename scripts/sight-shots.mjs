// range-day-thirty: the match's gun-up sight picture, full and close, at the three sizes Dan's screens use (412×915 his phone
// upright, 800×330 on its side, 1280×800 a computer), for a drawing Dan judges from screenshots (docs/approvals/drawings.json).
// It signs in through the form, opens the match with the gun asked for on the full 3D picture, brings the gun up with Steady, waits
// for the raise to end, and saves <out>/<name>-<w>x<h>.png (the page) and <name>-close-<w>x<h>.png (the view around the sights).
//   node scripts/sight-shots.mjs --gun springfield-xds --name pistol --out docs/reports/range-day-thirty
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const { flat } = require('../lib/data').load();

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const GUN = arg('--gun', 'springfield-xds'), NAME = arg('--name', 'pistol'), OUT = arg('--out', 'docs/reports/range-day-thirty');
const PORT = Number(arg('--port', 8931)), PASS = randomBytes(12).toString('hex'), base = `http://127.0.0.1:${PORT}`;
const root = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(OUT, { recursive: true });
const server = spawn('node', ['server.js'], { cwd: root, env: { ...process.env, PORT: String(PORT), APP_PASSWORD: PASS, COOKIE_SECRET: 'x'.repeat(64), COOKIE_INSECURE: '1', SENTRY_DSN: '' }, stdio: ['ignore', 'ignore', 'inherit'] });
for (let i = 0; i < 100; i++) { try { await fetch(`${base}/alive`); break; } catch { await wait(50); } }
const browser = await chromium.launch();
try {
  const r = flat.rifles[GUN];
  for (const [w, h] of [[412, 915], [800, 330], [1280, 800]]) {
    const small = w < 900;
    const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: small, hasTouch: small });
    const page = await context.newPage();
    await page.goto(`${base}/login`); await page.fill('#passphrase', PASS); await page.click('button[type=submit]'); await page.waitForURL(`${base}/`);
    await page.evaluate(() => { localStorage.clear(); localStorage.setItem('range-day:picture', JSON.stringify('full')); });
    await page.goto(`${base}/match?rifle=${GUN}&sight=${arg('--sight', r.sights[0])}&load=${r.loads[0]}&month=3&time=midday`, { timeout: 120000 });
    await page.waitForFunction(() => window.RangeDayLine && RangeDayLine.match && (RangeDayLine.scene || RangeDayLine.sceneFailed), null, { timeout: 180000 });
    await page.evaluate(() => RangeDayLine.setSteady(true));
    await wait(1500);
    await page.evaluate(() => document.getElementById('view').scrollIntoView({ block: 'center' }));
    await wait(1500);
    await page.screenshot({ path: path.join(OUT, `${NAME}-${w}x${h}.png`) });
    const box = await page.locator('#view').boundingBox();
    const cw = Math.min(box.width, 640), ch = Math.min(box.height, 478);
    await page.screenshot({ path: path.join(OUT, `${NAME}-close-${w}x${h}.png`), clip: { x: box.x + (box.width - cw) / 2, y: box.y + box.height - ch, width: cw, height: ch } });
    console.log(`${NAME} ${w}x${h}: saved`);
    await context.close();
  }
} finally { await browser.close(); server.kill(); }
