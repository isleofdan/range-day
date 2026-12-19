'use strict';
// range-day-thirty-seven (Dan: the match's speed under the player's control, "from a slow walk up to a run"): how far the stick is
// pushed sets the pace. The rule (public/match.js, pace) runs through the slow walk, today's brisk walk a little past halfway and a
// run at the edge; the page walks at that pace through both routes Dan plays with: a real finger dragging the on-screen stick, and
// the controller's left stick (a made-up pad through the browser's own gamepad list, as test/pad.test.js does). The keys on a
// computer walk at today's pace and run with Shift. The browser part needs Playwright's browser; where it is missing it is skipped
// and says so.
//   node --test test/pace.test.js

const test = require('node:test');
const assert = require('node:assert');
const { spawn } = require('node:child_process');
const { existsSync } = require('node:fs');
const path = require('node:path');
const MM = require('../public/match.js');
const { flat } = require('../lib/data').load();

const COURSE = Object.keys(flat.courses).find((k) => flat.courses[k] && flat.courses[k].matchStage);
const STAGE = MM.stageOf(flat.courses[COURSE], flat.look, flat.physics);

test('range-day-thirty-seven: the pace rises with the push, from the slow walk through today\'s walk (a little past halfway) to the run at the edge', () => {
  assert.equal(MM.pace(STAGE, 0), 0, 'nothing at rest');
  assert.equal(MM.pace(STAGE, STAGE.slowAtPush), STAGE.slowWalkYdPerS);
  assert.equal(MM.pace(STAGE, STAGE.walkAtPush), STAGE.walkYdPerS, 'today\'s pace is still there, at the middle of the travel');
  assert.equal(MM.pace(STAGE, 1), STAGE.runYdPerS);
  assert.equal(MM.pace(STAGE, 2), STAGE.runYdPerS, 'a push past the edge is the run');
  assert.equal(STAGE.walkYdPerS, 1.6, 'today\'s brisk walk is unchanged');
  assert.ok(STAGE.slowWalkYdPerS < STAGE.walkYdPerS && STAGE.walkYdPerS < STAGE.runYdPerS, 'slow walk, walk, run, in that order');
  let last = -1;
  for (let p = 0; p <= 1.0001; p += 0.01) { const v = MM.pace(STAGE, p); assert.ok(v >= last, `rises at ${p.toFixed(2)}`); last = v; }
});

const root = path.join(__dirname, '..');
const PORT = Number(process.env.TEST_PORT || 8990);
const PASS = 'open sesame';
const base = `http://127.0.0.1:${PORT}`;
let browser = null, server = null, chromium = null;
try { ({ chromium } = require('playwright')); if (!existsSync(chromium.executablePath())) chromium = null; } catch { chromium = null; }
const skip = chromium ? false : "Playwright's browser is missing on this machine; the Checks workflow runs these";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function up() { for (let i = 0; i < 100; i++) { try { await fetch(`${base}/alive`); return; } catch { await wait(50); } } throw new Error('server never answered'); }
const FAKE_PAD = () => {
  window.__pad = null; window.__axes = [0, 0, 0, 0];
  Object.defineProperty(Navigator.prototype, 'getGamepads', { configurable: true, value() { return window.__pad ? [{ id: 'Made-up pad (STANDARD GAMEPAD)', index: 0, connected: true, mapping: 'standard', timestamp: performance.now(), axes: window.__axes.slice(), buttons: window.__pad.map((v) => ({ pressed: v > 0.5, touched: v > 0, value: v })) }] : [null, null, null, null]; } });
};
async function onStage(viewport) {
  const small = viewport.width < 900;
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1, isMobile: small, hasTouch: small });
  await context.addInitScript(FAKE_PAD);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`${base}/login`); await page.fill('#passphrase', PASS); await page.click('button[type=submit]'); await page.waitForURL(`${base}/`);
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('range-day:picture', JSON.stringify('plain')); });
  const r = flat.rifles['iwi-jericho-941'];
  await page.goto(`${base}/match?rifle=iwi-jericho-941&sight=${r.sights[0]}&load=${r.loads[0]}`, { timeout: 120000 });
  await page.waitForFunction(() => window.RangeDayLine && RangeDayLine.match && RangeDayLine.picture === 'plain', null, { timeout: 60000 });
  await page.evaluate(() => { RangeDayLine.match.start(); RangeDayLine.match.beepNow(); });
  await page.waitForFunction(() => RangeDayLine.match.run.state === 'running', null, { timeout: 10000 });
  return { page, context, errors };
}
// From the start, facing downrange, held for ms: the pace the page reports and the yards walked.
async function held(page, ms, press, release) {
  await page.evaluate(([x, y]) => RangeDayLine.match.setPlayer(x, y, 0, -4), [STAGE.start.x, STAGE.start.y]);
  const y0 = await page.evaluate(() => RangeDayLine.match.player.y);
  const t0 = Date.now(); await press();
  await page.waitForFunction(() => RangeDayLine.match.pace > 0, null, { timeout: 5000 });
  await wait(ms);
  const pace = await page.evaluate(() => RangeDayLine.match.pace);
  const y1 = await page.evaluate(() => RangeDayLine.match.player.y); const s = (Date.now() - t0) / 1000;
  await release();
  await page.waitForFunction(() => RangeDayLine.match.pace === 0, null, { timeout: 5000 });
  return { pace, yards: y1 - y0, s };
}

test.before(async () => {
  if (skip) return;
  server = spawn('node', ['server.js'], { cwd: root, env: { ...process.env, PORT: String(PORT), APP_PASSWORD: PASS, COOKIE_SECRET: 'x'.repeat(64), COOKIE_INSECURE: '1', SENTRY_DSN: '' }, stdio: ['ignore', 'ignore', 'inherit'] });
  await up();
  browser = await chromium.launch();
});
test.after(async () => { if (browser) await browser.close(); if (server) server.kill(); });

const PUSHES = [['slowest', 0.25], ['middle', 0.6], ['fastest', 1]];

test('range-day-thirty-seven: at phone size a real finger on the on-screen stick reaches the slow walk, today\'s walk and the run, and walks at that pace', { skip }, async () => {
  const { page, context, errors } = await onStage({ width: 412, height: 915 });
  const box = await page.locator('#stick').boundingBox();
  const cx = box.x + box.width / 2, cy = box.y + box.height / 2, R = box.width / 2;
  const cdp = await context.newCDPSession(page);
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y]) => ({ x, y, id: 1 })) });
  const lines = [];
  for (const [name, push] of PUSHES) {
    const r = await held(page, 600, async () => { await touch('touchStart', [[cx, cy]]); await touch('touchMove', [[cx, cy - (push * R) / 2]]); await touch('touchMove', [[cx, cy - push * R]]); }, () => touch('touchEnd', []));
    const want = MM.pace(STAGE, push);
    assert.ok(Math.abs(r.pace - want) < 0.05, `${name}: the finger at ${push} of the stick walks at ${want} yd/s: ${r.pace}`);
    assert.ok(r.yards > 0.5 * want * r.s - 0.3 && r.yards < want * r.s + 0.3, `${name}: ${r.yards.toFixed(2)} yd in ${r.s.toFixed(2)} s at ${want} yd/s`);
    lines.push(`touch, ${name} (push ${push}): ${r.pace.toFixed(2)} yd/s (${(r.pace * 3600 / 1760).toFixed(1)} mph), ${r.yards.toFixed(2)} yd walked in ${r.s.toFixed(2)} s`);
  }
  assert.deepEqual(errors, []);
  await context.close();
  console.log('  ' + lines.join('\n  '));
});

test('range-day-thirty-seven: the controller\'s left stick reaches the same three paces (its tilt past the dead zone is the push); the keys walk at today\'s pace and run with Shift', { skip }, async () => {
  const { page, context, errors } = await onStage({ width: 800, height: 330 });
  const lines = [];
  const DEAD = 0.18;
  for (const [name, push] of PUSHES) {
    const raw = DEAD + push * (1 - DEAD);
    const r = await held(page, 600, () => page.evaluate((a) => { window.__pad = new Array(17).fill(0); window.__axes = [0, -a, 0, 0]; }, raw), () => page.evaluate(() => { window.__axes = [0, 0, 0, 0]; }));
    const want = MM.pace(STAGE, push);
    assert.ok(Math.abs(r.pace - want) < 0.05, `${name}: the left stick at ${raw.toFixed(2)} walks at ${want} yd/s: ${r.pace}`);
    lines.push(`controller, ${name} (stick tilted ${raw.toFixed(2)}, push ${push}): ${r.pace.toFixed(2)} yd/s, ${r.yards.toFixed(2)} yd walked in ${r.s.toFixed(2)} s`);
  }
  await page.evaluate(() => { window.__pad = null; });
  const k = await held(page, 400, () => page.keyboard.down('w'), () => page.keyboard.up('w'));
  assert.ok(Math.abs(k.pace - STAGE.walkYdPerS) < 0.01, `W walks at today's pace: ${k.pace}`);
  await page.keyboard.down('Shift');
  const kr = await held(page, 400, () => page.keyboard.down('w'), () => page.keyboard.up('w'));
  await page.keyboard.up('Shift');
  assert.ok(Math.abs(kr.pace - STAGE.runYdPerS) < 0.01, `Shift and W run: ${kr.pace}`);
  lines.push(`keys: W ${k.pace.toFixed(2)} yd/s, Shift+W ${kr.pace.toFixed(2)} yd/s`);
  assert.deepEqual(errors, []);
  await context.close();
  console.log('  ' + lines.join('\n  '));
});
