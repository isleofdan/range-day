'use strict';
// range-day-twenty-five: playing with a game controller. The reading's rules with made-up pads (public/pad.js), and the firing
// line and the zero bench in a real browser, signing in through the form, with the browser's own list of pads
// (navigator.getGamepads) answered by a made-up pad the test presses: the same polling path a real controller takes. No real
// controller is read here: how the GameSir feels in the hand is for Dan's phone to show.
//   npm test

const test = require('node:test');
const assert = require('node:assert');
const { spawn } = require('node:child_process');
const { existsSync } = require('node:fs');
const path = require('node:path');
const P = require('../public/pad.js');

const root = path.join(__dirname, '..');
const PORT = Number(process.env.TEST_PORT || 8997);
const PASS = 'open sesame';
const base = `http://127.0.0.1:${PORT}`;
let browser = null, server = null, chromium = null;
try { ({ chromium } = require('playwright')); if (!existsSync(chromium.executablePath())) chromium = null; } catch { chromium = null; }
const skip = chromium ? false : "Playwright's browser is missing on this machine; the Checks workflow runs these";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function up() { for (let i = 0; i < 100; i++) { try { await fetch(`${base}/alive`); return; } catch { await wait(50); } } throw new Error('server never answered'); }

// --- the reading's rules -----------------------------------------------------------------------------------
// A made-up pad in the shape the browser gives: 17 buttons, each { pressed, value }.
const pad = (set) => { const v = Array(17).fill(0); for (const [i, x] of Object.entries(set || {})) v[i] = x; return [{ id: 'made-up', connected: true, mapping: 'standard', buttons: v.map((x) => ({ pressed: x > 0.5, value: x })) }]; };

test('range-day-twenty-five step 1: no pad, no actions and not connected; a pad listed is connected; the press that wakes a pad counts; a pad that goes away lets go of a held Steady', () => {
  const r = P.reader();
  const still = { left: { x: 0, y: 0 }, right: { x: 0, y: 0 } }; // range-day-twenty-seven: the sticks, at rest with no pad
  assert.deepEqual(r.poll(null, 0), { connected: false, id: null, actions: [], sticks: still, zoom: 0 }); // range-day-thirty: and no zoom held
  assert.deepEqual(r.poll([null, null], 0).actions, []);
  const first = r.poll(pad({ [P.B.next]: 1 }), 10);
  assert.equal(first.connected, true);
  assert.deepEqual(first.actions, ['next']);
  assert.deepEqual(r.poll(pad({ [P.B.steady]: 1 }), 20).actions, ['steadyOn']);
  assert.deepEqual(r.poll(null, 30), { connected: false, id: null, actions: ['steadyOff'], sticks: still, zoom: 0 });
  assert.deepEqual(r.poll(null, 40).actions, []);
});

test('range-day-twenty-five step 2: the right trigger fires once per squeeze past half its travel and must come back under three tenths before the next; the left trigger holds Steady while past half and lets go under three tenths', () => {
  const r = P.reader(), F = P.B.fire, S = P.B.steady;
  const seq = [[0.2, []], [0.6, ['fire']], [1, []], [0.4, []], [0.6, []], [0.2, []], [0.55, ['fire']], [0, []]];
  seq.forEach(([v, want], i) => assert.deepEqual(r.poll(pad({ [F]: v }), i * 16).actions, want, `poll ${i}, trigger at ${v}`));
  const s = P.reader();
  assert.deepEqual(s.poll(pad({ [S]: 0.7 }), 0).actions, ['steadyOn']);
  assert.deepEqual(s.poll(pad({ [S]: 0.35 }), 16).actions, []);
  assert.equal(s.steady, true);
  assert.deepEqual(s.poll(pad({ [S]: 0.1 }), 32).actions, ['steadyOff']);
  assert.equal(s.steady, false);
  // both at once: one shot and Steady, no overlap
  assert.deepEqual(P.reader().poll(pad({ [F]: 1, [S]: 1 }), 0).actions.sort(), ['fire', 'steadyOn']);
});

test('range-day-twenty-five step 4 (range-day-thirty: on the face buttons now): the knob controls give one click on the press, then repeats while held on the on-screen knobs\' own timing (400 ms, then each wait three quarters of the last, never under 30 ms), at most one click a poll; let go, it stops', () => {
  const r = P.reader(), U = P.B.elUp;
  const at = [];
  for (let t = 0; t <= 1500; t += 5) if (r.poll(pad({ [U]: 1 }), t).actions.includes('elUp')) at.push(t);
  // the knobs' holdRepeat (public/game.js): a step at once, then after 400, 300, 225, 168.75, 126.56, ... ms
  // (each wait counted from the click before, as each of holdRepeat's timers is set when the one before ran; polled every 5 ms)
  assert.equal(at[0], 0);
  let w = 400;
  for (let i = 1; i < at.length; i++) { const gap = at[i] - at[i - 1]; assert.ok(gap >= w && gap < w + 5, `click ${i}: ${gap} ms after the one before, the wait ${w.toFixed(2)}`); w = Math.max(30, w * 0.75); }
  assert.ok(at.length >= 9 && 1500 - at[at.length - 1] < w + 5, `clicks at ${at.join(', ')}`);
  assert.deepEqual(r.poll(pad({}), 1505).actions, []);
  assert.deepEqual(r.poll(pad({ [P.B.wdLeft]: 1 }), 1510).actions, ['wdLeft']);
  assert.deepEqual(r.poll(pad({ [P.B.wdLeft]: 1 }), 1520).actions, []);
  // a slow frame lets one click through, not a burst
  assert.deepEqual(r.poll(pad({ [P.B.wdLeft]: 1 }), 5000).actions, ['wdLeft']);
});

// --- the browser -------------------------------------------------------------------------------------------
// Runs in the page before its own scripts: the browser's list of pads answers one made-up pad (or none) whose buttons the test sets.
const FAKE_PAD = () => {
  window.__pad = null; // null: nothing connected; else 17 button values from 0 to 1
  window.__axes = [0, 0, 0, 0]; // range-day-thirty: the sticks as the browser gives them (y down)
  Object.defineProperty(Navigator.prototype, 'getGamepads', { configurable: true, value() { return window.__pad ? [{ id: 'Made-up pad (STANDARD GAMEPAD)', index: 0, connected: true, mapping: 'standard', timestamp: performance.now(), axes: window.__axes.slice(), buttons: window.__pad.map((v) => ({ pressed: v > 0.5, touched: v > 0, value: v })) }] : [null, null, null, null]; } });
};
async function signedIn(viewport) {
  const small = (viewport || { width: 412 }).width < 900;
  const context = await browser.newContext({ viewport: viewport || { width: 412, height: 915 }, deviceScaleFactor: 1, isMobile: small, hasTouch: small });
  await context.grantPermissions(['accelerometer', 'gyroscope']);
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`${base}/login`);
  await page.fill('#passphrase', PASS);
  await page.click('button[type=submit]');
  await page.waitForURL(`${base}/`);
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('range-day:picture', JSON.stringify('plain')); });
  await context.addInitScript(FAKE_PAD);
  return { page, context, errors };
}
// The pad's buttons as given (index: value; the rest let go), then a few frames so the page has polled it.
const frames = (page, n) => page.evaluate((n) => new Promise((done) => { let i = 0; const f = () => (++i >= n ? done() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n || 3);
async function setPad(page, buttons) {
  await page.evaluate((b) => { if (b === null) { window.__pad = null; return; } const v = Array(17).fill(0); for (const [i, x] of Object.entries(b)) v[i] = x; window.__pad = v; }, buttons);
  await frames(page, 3);
}
const VEPR = '/line?view=sight&course=cta-piru&rifle=molot-vepr-54r&sight=utg-bugbuster-3-9x32&load=sb-174-hpbt';
async function line(page, q) { await page.goto(`${base}${q}`); await page.waitForFunction(() => window.RangeDayLine && RangeDayLine.feedOrientation); }

test.before(async () => {
  if (skip) return;
  server = spawn('node', ['server.js'], { cwd: root, env: { ...process.env, PORT: String(PORT), APP_PASSWORD: PASS, COOKIE_SECRET: 'x'.repeat(64), COOKIE_INSECURE: '1', SENTRY_DSN: '' }, stdio: ['ignore', 'ignore', 'inherit'] });
  await up();
  browser = await chromium.launch();
});
test.after(async () => { if (browser) await browser.close(); if (server) server.kill(); });

test('range-day-twenty-five step 1: "Controller" shows in the view\'s corner while a pad is connected, on the firing line and the zero bench, and goes when it goes; no pad, no marker', { skip }, async () => {
  const { page, context, errors } = await signedIn();
  await line(page, VEPR);
  await frames(page, 3);
  assert.equal(await page.isVisible('#pad-mark'), false);
  assert.equal(await page.evaluate(() => RangeDayLine.pad), false);
  await setPad(page, {});
  assert.equal(await page.isVisible('#pad-mark'), true);
  assert.equal(await page.textContent('#pad-mark'), 'Controller');
  await setPad(page, null);
  assert.equal(await page.isVisible('#pad-mark'), false);
  // the bench: its loop starts when the browser says a pad connected, or at once when one is already listed
  await page.evaluate(() => { const v = Array(17).fill(0); window.__pad = v; });
  await page.goto(`${base}/zero?course=cta-piru&rifle=molot-vepr-54r&sight=utg-bugbuster-3-9x32&load=sb-174-hpbt`);
  await page.waitForFunction(() => window.RangeDayZero);
  assert.equal(await page.isVisible('#pad-mark'), false, 'a fresh page lists no pad until the test sets one');
  await page.evaluate(() => { window.__pad = Array(17).fill(0); window.dispatchEvent(new Event('gamepadconnected')); });
  await frames(page, 3);
  assert.equal(await page.isVisible('#pad-mark'), true);
  await setPad(page, null);
  assert.equal(await page.isVisible('#pad-mark'), false);
  assert.deepEqual(errors, []);
  await context.close();
});

test('range-day-twenty-five step 2: on the firing line a held squeeze of the right trigger fires one shot, not two; a second squeeze after letting go fires the next; the left trigger holds Steady while held, as the Steady button does; at the spotting scope neither does anything', { skip }, async () => {
  const { page, context, errors } = await signedIn();
  await line(page, VEPR);
  await setPad(page, {});
  await setPad(page, { [P.B.fire]: 1 });
  await frames(page, 20); // held for many frames
  await page.evaluate(() => RangeDayLine.landAll());
  assert.equal(await page.evaluate(() => RangeDayLine.log.length), 1, 'one shot for one squeeze');
  await setPad(page, { [P.B.fire]: 0.4 }); await setPad(page, { [P.B.fire]: 0.9 }); // not let go far enough: no shot
  await page.evaluate(() => RangeDayLine.landAll());
  assert.equal(await page.evaluate(() => RangeDayLine.log.length), 1);
  await setPad(page, {}); await setPad(page, { [P.B.fire]: 0.9 }); await setPad(page, {});
  await page.evaluate(() => RangeDayLine.landAll());
  assert.equal(await page.evaluate(() => RangeDayLine.log.length), 2, 'let go, squeezed again: the second shot');
  // Steady: the left trigger, the same as the button (its look and the game's state)
  await setPad(page, { [P.B.steady]: 1 });
  assert.equal(await page.evaluate(() => RangeDayLine.steady), true);
  assert.equal(await page.evaluate(() => document.getElementById('steady').classList.contains('on')), true);
  await frames(page, 10);
  assert.equal(await page.evaluate(() => RangeDayLine.steady), true, 'held: still on');
  await setPad(page, {});
  assert.equal(await page.evaluate(() => RangeDayLine.steady), false);
  assert.equal(await page.evaluate(() => document.getElementById('steady').classList.contains('on')), false);
  // at the spotting scope Fire and Steady are away, and the triggers do nothing either
  await page.click('#spotting');
  await setPad(page, { [P.B.fire]: 1, [P.B.steady]: 1 }); await setPad(page, {});
  await page.evaluate(() => RangeDayLine.landAll());
  assert.equal(await page.evaluate(() => RangeDayLine.log.length), 2);
  assert.equal(await page.evaluate(() => RangeDayLine.steady), false);
  assert.deepEqual(errors, []);
  await context.close();
});

test('range-day-twenty-five step 2 and verify: in tilt mode a shot fired by the right trigger records with its way of aiming (tilt) and the same target, sight and call, exactly as the Fire button\'s shot does', { skip }, async () => {
  const { page, context, errors } = await signedIn();
  await line(page, VEPR);
  await page.click('#aim-mode');
  await page.waitForFunction(() => RangeDayLine.aimMode === 'tilt');
  await page.evaluate(() => { const t0 = performance.now() / 1000; RangeDayLine.feedOrientation(0, 90, 0, t0); for (let i = 1; i <= 120; i++) RangeDayLine.feedOrientation(-0.05, 90.03, 0, t0 + i / 60); });
  const held = await page.evaluate(() => RangeDayLine.hold);
  assert.ok(Math.abs(held.right) > 0.1, `the tilt moved the hold: ${JSON.stringify(held)}`);
  await setPad(page, {}); await setPad(page, { [P.B.fire]: 1 }); await setPad(page, {});
  await page.evaluate(() => RangeDayLine.landAll());
  const pad1 = await page.evaluate(() => RangeDayLine.log[RangeDayLine.log.length - 1]);
  assert.equal(pad1.aim, 'tilt');
  await page.waitForFunction(() => RangeDayLine.recoilMoa < 0.01, null, { timeout: 10000 }); // the first shot's recoil settled
  // the Fire button's shot, the same hold: the same record but for its number and where it landed
  await page.locator('#fire').dispatchEvent('pointerdown', { button: 0, pointerType: 'touch', isPrimary: true });
  await page.evaluate(() => RangeDayLine.landAll());
  const btn = await page.evaluate(() => RangeDayLine.log[RangeDayLine.log.length - 1]);
  // (the held figures differ by the hand's own wander between two shots, the same for any two shots)
  for (const k of ['aim', 'yards', 'target', 'el', 'wd', 'zoom', 'call', 'conditionsShown']) assert.deepEqual(pad1[k], btn[k], k);
  const shots = await page.evaluate(() => RangeDayLine.day.shots.slice(-2).map((x) => x.aim));
  assert.deepEqual(shots, ['tilt', 'tilt']);
  assert.deepEqual(errors, []);
  await context.close();
});

test('range-day-twenty-five step 2: at the zero bench the right trigger is "Fire one": one shot per squeeze, and nothing once the zeroing supply is used up', { skip }, async () => {
  const { page, context, errors } = await signedIn();
  await page.goto(`${base}/zero?course=cta-piru&rifle=molot-vepr-54r&sight=utg-bugbuster-3-9x32&load=sb-174-hpbt`);
  await page.waitForFunction(() => window.RangeDayZero);
  await page.evaluate(() => { window.__pad = Array(17).fill(0); window.dispatchEvent(new Event('gamepadconnected')); });
  await frames(page, 3);
  const before = await page.evaluate(() => RangeDayZero.day.shots.length);
  await setPad(page, { [P.B.fire]: 1 }); await frames(page, 10); await setPad(page, {});
  await page.waitForFunction((n) => RangeDayZero.day.shots.length === n + 1, before);
  await wait(300);
  assert.equal(await page.evaluate(() => RangeDayZero.day.shots.length), before + 1);
  assert.deepEqual(errors, []);
  await context.close();
});

test('range-day-twenty-five step 3: the right bumper picks the next target and the left the one before, the same change the target picker makes (the hold back to the target\'s center); at either end it stays; at the bench the bumpers move the paper', { skip }, async () => {
  const { page, context, errors } = await signedIn();
  await line(page, VEPR);
  await setPad(page, {});
  const keys = (await page.evaluate(() => RangeDayLine.targets)).map((t) => t.key);
  assert.ok(keys.length >= 3);
  await page.evaluate((k) => RangeDayLine.setTarget(k), keys[0]);
  await page.evaluate(() => RangeDayLine.setHold(3, -2));
  await setPad(page, { [P.B.next]: 1 }); await frames(page, 10); await setPad(page, {});
  assert.equal(await page.evaluate(() => RangeDayLine.target.key), keys[1], 'held: one step, not more');
  assert.equal(await page.inputValue('#plate'), keys[1]);
  assert.deepEqual(await page.evaluate(() => RangeDayLine.hold), { up: 0, right: 0 }, 'the hold back to the center, as the picker does');
  await setPad(page, { [P.B.next]: 1 }); await setPad(page, {});
  assert.equal(await page.evaluate(() => RangeDayLine.target.key), keys[2]);
  await setPad(page, { [P.B.prev]: 1 }); await setPad(page, {});
  await setPad(page, { [P.B.prev]: 1 }); await setPad(page, {});
  await setPad(page, { [P.B.prev]: 1 }); await setPad(page, {});
  assert.equal(await page.evaluate(() => RangeDayLine.target.key), keys[0], 'at the first it stays');
  await page.evaluate((k) => RangeDayLine.setTarget(k), keys[keys.length - 1]);
  await setPad(page, { [P.B.next]: 1 }); await setPad(page, {});
  assert.equal(await page.evaluate(() => RangeDayLine.target.key), keys[keys.length - 1], 'at the last it stays');
  // the bench
  await page.goto(`${base}/zero?course=cta-piru&rifle=molot-vepr-54r&sight=utg-bugbuster-3-9x32&load=sb-174-hpbt`);
  await page.waitForFunction(() => window.RangeDayZero);
  await page.evaluate(() => { window.__pad = Array(17).fill(0); window.dispatchEvent(new Event('gamepadconnected')); });
  await frames(page, 3);
  const yards = await page.evaluate(() => [...document.getElementById('distance').options].map((o) => Number(o.value)));
  const at = await page.evaluate(() => RangeDayZero.distance);
  const ix = yards.indexOf(at);
  const d = ix + 1 < yards.length ? 1 : -1;
  await setPad(page, { [d > 0 ? P.B.next : P.B.prev]: 1 }); await setPad(page, {});
  assert.equal(await page.evaluate(() => RangeDayZero.distance), yards[ix + d]);
  assert.deepEqual(errors, []);
  await context.close();
});

test('range-day-twenty-five step 4 (range-day-thirty: on the face buttons now): the knob controls click the sight as the knobs\' buttons do: up and down the elevation, left and right the windage, one click a press, on the firing line and the zero bench', { skip }, async () => {
  const { page, context, errors } = await signedIn();
  for (const where of ['line', 'zero']) {
    if (where === 'line') { await line(page, VEPR); await setPad(page, {}); } else {
      await page.goto(`${base}/zero?course=cta-piru&rifle=molot-vepr-54r&sight=utg-bugbuster-3-9x32&load=sb-174-hpbt`);
      await page.waitForFunction(() => window.RangeDayZero);
      await page.evaluate(() => { window.__pad = Array(17).fill(0); window.dispatchEvent(new Event('gamepadconnected')); });
      await frames(page, 3);
    }
    const S = where === 'line' ? () => RangeDayLine.setting : () => RangeDayZero.setting;
    const get = () => page.evaluate((f) => { const s = (0, eval)(f)(); return { el: s.elevationClicks || 0, wd: s.windageClicks || 0 }; }, S.toString());
    const start = await get();
    for (const [b, el, wd] of [[P.B.elUp, 1, 0], [P.B.elDown, -1, 0], [P.B.wdRight, 0, 1], [P.B.wdLeft, 0, -1]]) {
      const was = await get();
      await setPad(page, { [b]: 1 }); await setPad(page, {});
      const now = await get();
      assert.deepEqual({ el: now.el - was.el, wd: now.wd - was.wd }, { el, wd }, `${where}: button ${b}`);
    }
    // the same click as the knob's own button
    const was = await get();
    await page.locator('#el-up').dispatchEvent('pointerdown', { button: 0, pointerType: 'touch', isPrimary: true }); await page.locator('#el-up').dispatchEvent('pointerup', { button: 0, pointerType: 'touch', isPrimary: true });
    await setPad(page, { [P.B.elUp]: 1 }); await setPad(page, {});
    assert.equal((await get()).el - was.el, 2, `${where}: one click each from the button and the d-pad`);
    assert.deepEqual(await get(), { el: start.el + 2, wd: start.wd });
  }
  assert.deepEqual(errors, []);
  await context.close();
});

test('range-day-twenty-five step 5, range-day-thirty: holding the d-pad\'s up zooms in and its down out, steadily while held at the data\'s rate and not at all once let go, within the zoom\'s ends; at the spotting scope they zoom the scope; a sight with a magnifier flips it in and out; on a pistol the d-pad\'s left starts and stops the shot timer as its button does', { skip }, async () => {
  const { page, context, errors } = await signedIn();
  await line(page, VEPR);
  await setPad(page, {});
  const RATE = require('../lib/data').load().flat.look.controller.zoomTimesPerS;
  const zoomAt = () => page.evaluate(() => RangeDayLine.geometry.zoom);
  const { lo, hi } = await page.evaluate(() => { const z = document.getElementById('zoom'); return { lo: Number(z.min), hi: Number(z.max) }; });
  await page.evaluate(() => RangeDayLine.setZoom(3));
  // held in: the power rises every few frames, and after t seconds it is near 3 times RATE to the t (the frames' own clock)
  const held = await page.evaluate(async (yIx) => {
    const v = Array(17).fill(0); v[yIx] = 1; window.__pad = v;
    const seen = [], t0 = performance.now();
    await new Promise((done) => { let i = 0; const f = () => { seen.push(RangeDayLine.geometry.zoom); if (++i >= 60) done(); else requestAnimationFrame(f); }; requestAnimationFrame(f); });
    const t = (performance.now() - t0) / 1000; window.__pad = Array(17).fill(0); return { seen, t };
  }, P.B.zoomIn);
  const end = held.seen[held.seen.length - 1];
  assert.ok(end > 3, `held in, it rose: ${end}`);
  for (let i = 1; i < held.seen.length; i++) assert.ok(held.seen[i] >= held.seen[i - 1], 'never back down while held in');
  assert.ok(new Set(held.seen).size > 10, `a smooth change, not a few steps: ${new Set(held.seen).size} powers seen`);
  const want = 3 * Math.pow(RATE, held.t);
  assert.ok(Math.abs(end - want) <= 3 * Math.pow(RATE, held.t) * (Math.pow(RATE, 0.1) - 1), `after ${held.t.toFixed(2)} s held: ${end}, the rate gives ${want.toFixed(2)} (within a tenth of a second's change)`);
  console.log(`  held d-pad up ${held.t.toFixed(2)} s: 3x to ${end}x (rate ${RATE} a second gives ${want.toFixed(2)}x)`);
  await frames(page, 3);
  const let_go = await zoomAt();
  await frames(page, 20);
  assert.equal(await zoomAt(), let_go, 'let go: it stays');
  assert.match(await page.textContent('#zoom-text'), new RegExp(String(Math.round(let_go * 10) / 10).replace('.', '\\.')));
  // held out: down to the low end and no further
  await setPad(page, { [P.B.zoomOut]: 1 }); await frames(page, 300); await setPad(page, {});
  assert.equal(await zoomAt(), lo, 'held out long enough, it stops at its low end');
  await page.evaluate((h) => RangeDayLine.setZoom(h), hi);
  await setPad(page, { [P.B.zoomIn]: 1 }); await frames(page, 10); await setPad(page, {});
  assert.equal(await zoomAt(), hi, 'at its end it stays');
  // both held: nothing
  await page.evaluate(() => RangeDayLine.setZoom(5));
  await setPad(page, { [P.B.zoomIn]: 1, [P.B.zoomOut]: 1 }); await frames(page, 10); await setPad(page, {});
  assert.equal(await zoomAt(), 5);
  await page.evaluate((h) => RangeDayLine.setZoom(h), hi);
  // the spotting scope's own zoom
  await page.click('#spotting');
  const s0 = await page.evaluate(() => RangeDayLine.spotZoom);
  await setPad(page, { [P.B.zoomIn]: 1 }); await frames(page, 20); await setPad(page, {});
  const s1 = await page.evaluate(() => RangeDayLine.spotZoom);
  assert.ok(s1 > s0, `the scope's zoom rose: ${s0} to ${s1}`);
  await frames(page, 10);
  assert.equal(await page.evaluate(() => RangeDayLine.spotZoom), s1, 'and stays once let go');
  assert.equal(await zoomAt(), hi, 'the rifle\'s zoom untouched at the scope');
  // X on a rifle: nothing (no timer)
  await page.click('#back-to-rifle');
  await setPad(page, { [P.B.timer]: 1 }); await setPad(page, {});
  assert.deepEqual(await page.evaluate(() => RangeDayLine.timer), []);
  // the magnifier (the Tavor's dot)
  await line(page, '/line?view=sight&course=cta-piru&rifle=iwi-tavor-sar&sight=pa-md25&load=imi-m193');
  await setPad(page, {});
  assert.equal(await page.isVisible('#magnifier'), true);
  assert.equal(await page.evaluate(() => RangeDayLine.geometry.magnifierIn), false);
  await setPad(page, { [P.B.zoomIn]: 1 }); await setPad(page, {});
  assert.equal(await page.evaluate(() => RangeDayLine.geometry.magnifierIn), true);
  assert.match(await page.textContent('#magnifier'), /^Magnifier is in/);
  await setPad(page, { [P.B.zoomIn]: 1 }); await setPad(page, {});
  assert.equal(await page.evaluate(() => RangeDayLine.geometry.magnifierIn), true, 'in stays in');
  await setPad(page, { [P.B.zoomOut]: 1 }); await setPad(page, {});
  assert.equal(await page.evaluate(() => RangeDayLine.geometry.magnifierIn), false);
  // the shot timer on a pistol
  const { flat } = require('../lib/data').load();
  const r = flat.rifles['iwi-jericho-941'];
  await line(page, `/line?view=sight&course=angeles-sylmar&rifle=iwi-jericho-941&sight=${r.sights[0]}&load=${r.loads[0]}`);
  await setPad(page, {});
  await setPad(page, { [P.B.timer]: 1 }); await setPad(page, {});
  assert.equal(await page.textContent('#timer'), 'Stop timer');
  await setPad(page, { [P.B.fire]: 1 }); await setPad(page, {});
  await page.evaluate(() => RangeDayLine.landAll());
  await setPad(page, { [P.B.timer]: 1 }); await setPad(page, {});
  assert.equal(await page.textContent('#timer'), 'Shot timer');
  const t = await page.evaluate(() => RangeDayLine.timer);
  assert.equal(t.length, 1);
  assert.equal(t[0].shots.length, 1, 'the trigger\'s shot took its split');
  assert.ok(t[0].endedAt, 'stopped by the second press');
  assert.deepEqual(errors, []);
  await context.close();
});

test('range-day-twenty-five step 6: the controller\'s buttons are listed in the firing line\'s description (opened from the short line) and on the zero bench, in plain words, with or without a controller', { skip }, async () => {
  const { page, context, errors } = await signedIn();
  await line(page, VEPR);
  assert.equal(await page.isVisible('#pad-words'), false, 'folded with the description');
  await page.click('#line-head');
  assert.equal(await page.isVisible('#pad-words'), true);
  const words = await page.textContent('#pad-words');
  for (const w of ['right trigger fires', 'left trigger holds Steady', 'bumpers pick the next and the previous target', 'Y and A turn the elevation up and down, X and B the windage left and right', 'hold the d-pad\'s up to zoom in and its down to zoom out', 'the d-pad\'s left starts and stops a pistol\'s shot timer', 'the right stick aims']) assert.ok(words.includes(w), w); // range-day-thirty: the knobs on the face buttons, the zoom on the d-pad
  await page.goto(`${base}/zero?course=cta-piru&rifle=molot-vepr-54r&sight=utg-bugbuster-3-9x32&load=sb-174-hpbt`);
  await page.waitForFunction(() => window.RangeDayZero);
  const bench = await page.textContent('#pad-words');
  for (const w of ['right trigger fires one shot', 'bumpers move the paper', 'Y and A turn the elevation up and down, X and B the windage left and right']) assert.ok(bench.includes(w), w);
  assert.deepEqual(errors, []);
  await context.close();
});

test('range-day-twenty-seven step 2 and 5: the sticks read right and forward from -1 to 1 past a dead zone; B is the reload, once per press', () => {
  const r = P.reader();
  const withAxes = (axes, buttons = {}) => { const p = pad(buttons); p[0].axes = axes; return p; };
  const a = r.poll(withAxes([0.1, -0.1, 0, 0]), 0);
  assert.deepEqual(a.sticks.left, { x: 0, y: 0 }, 'inside the dead zone');
  const b = r.poll(withAxes([1, -1, -1, 0.5]), 16);
  assert.deepEqual(b.sticks.left, { x: 1, y: 1 }, 'full right and full forward (the interface\'s up is negative)');
  assert.ok(Math.abs(b.sticks.right.x + 1) < 1e-9 && b.sticks.right.y < 0 && b.sticks.right.y > -0.5);
  // range-day-thirty: B also turns the windage right; the match takes only its reload (public/line.js), the firing line only the turn
  assert.deepEqual(r.poll(withAxes([0, 0, 0, 0], { [P.B.reload]: 1 }), 32).actions, ['reload', 'wdRight']);
  assert.deepEqual(r.poll(withAxes([0, 0, 0, 0], { [P.B.reload]: 1 }), 48).actions, [], 'held, nothing more');
});

// --- range-day-thirty --------------------------------------------------------------------------------------
test('range-day-thirty: the held zoom as the reading gives it: 1 while Y is held, -1 while A is, 0 for neither or both, and nothing with no pad; a held zoom multiplies the power by the rate each second held, within the ends', () => {
  const r = P.reader();
  assert.equal(r.poll(null, 0).zoom, 0);
  assert.equal(r.poll(pad({}), 10).zoom, 0);
  assert.equal(r.poll(pad({ [P.B.zoomIn]: 1 }), 20).zoom, 1);
  assert.equal(r.poll(pad({ [P.B.zoomIn]: 1 }), 30).zoom, 1, 'held: still 1 (a press once, a hold every frame)');
  assert.equal(r.poll(pad({ [P.B.zoomOut]: 1 }), 40).zoom, -1);
  assert.equal(r.poll(pad({ [P.B.zoomIn]: 1, [P.B.zoomOut]: 1 }), 50).zoom, 0);
  assert.equal(P.zoomed(3, 1, 1, 1.4, 3, 9), 4.2);
  assert.equal(P.zoomed(4.2, -1, 1, 1.4, 3, 9), 3);
  assert.equal(P.zoomed(8.9, 1, 1, 1.4, 3, 9), 9, 'not past the high end');
  assert.equal(P.zoomed(3.1, -1, 1, 1.4, 3, 9), 3, 'not past the low end');
  assert.equal(P.zoomed(5, 0, 1, 1.4, 3, 9), 5, 'nothing held, nothing changes');
  // two half seconds are one second
  assert.ok(Math.abs(P.zoomed(P.zoomed(3, 1, 0.5, 1.4, 3, 9), 1, 0.5, 1.4, 3, 9) - 4.2) <= 0.01);
});

test('range-day-thirty: on the firing line the controller\'s right stick moves the hold, squared and at the match\'s share of the view a second (range-day-thirty-four: ramped up from a share of it, and slower at a higher power); at the spotting scope it moves the scope\'s view; in tilt it moves the tilt\'s centre with the hold; the drag still moves the hold; a stick at rest moves nothing', { skip }, async () => {
  const { page, context, errors } = await signedIn();
  await line(page, VEPR);
  await setPad(page, {});
  await page.evaluate(() => { RangeDayLine.setZoom(9); RangeDayLine.setHold(0, 0); });
  const { flat } = require('../lib/data').load();
  const M = require('../public/match.js');
  const course = Object.values(flat.courses).find((c) => c.matchStage);
  const S = M.stageOf(course, flat.look, flat.physics);
  const viewsPerS = S.gunUpTurnDegPerS / S.viewDeg;
  // range-day-thirty-four: the speed ramps from a share of full over the first moments held, and is slowed at 9x on a 3-9x scope
  // by (3 / 9) to the falloff: the time in the formula is the ramp's sum over the time held (aimRampSum, as public/line.js has it)
  const C = flat.look.controller, rampSum = (h) => { const r = Math.min(h, C.aimRampS); return C.aimStartShare * h + (1 - C.aimStartShare) * ((r * r * r) / (3 * C.aimRampS * C.aimRampS) + Math.max(0, h - C.aimRampS)); };
  const share9 = (3 / 9) ** C.aimPowerFalloff;
  // full push right for a measured time: the hold moves right by about viewsPerS x the view's width in MOA x the power's share x the ramp's sum
  const moved = await page.evaluate(async () => {
    const fov = RangeDayLine.fovMoa;
    window.__axes = [0, 0, 1, 0];
    const h0 = RangeDayLine.hold, t0 = performance.now();
    await new Promise((done) => { let i = 0; const f = () => (++i >= 40 ? done() : requestAnimationFrame(f)); requestAnimationFrame(f); });
    const h1 = RangeDayLine.hold, t = (performance.now() - t0) / 1000;
    window.__axes = [0, 0, 0, 0];
    return { fov, right: h1.right - h0.right, up: h1.up - h0.up, t };
  });
  assert.ok(moved.fov > 0, `the view's width in MOA: ${moved.fov}`);
  const want = viewsPerS * moved.fov * share9 * rampSum(moved.t);
  assert.ok(moved.right > 0 && Math.abs(moved.right - want) <= viewsPerS * moved.fov * share9 * 0.1, `full push right ${moved.t.toFixed(2)} s: ${moved.right.toFixed(1)} MOA, the rate gives ${want.toFixed(1)}`);
  assert.ok(Math.abs(moved.up) < 1e-9, 'pushed right, it does not move up');
  console.log(`  right stick, full push ${moved.t.toFixed(2)} s at 9x (view ${moved.fov.toFixed(0)} MOA): ${moved.right.toFixed(1)} MOA right, the rate gives ${want.toFixed(1)}`);
  await frames(page, 3);
  // up (the browser's y runs down) and a half push: a quarter of the speed (squared)
  const half = await page.evaluate(async () => {
    const h0 = RangeDayLine.hold, t0 = performance.now();
    window.__axes = [0, 0, 0, -0.5];
    await new Promise((done) => { let i = 0; const f = () => (++i >= 40 ? done() : requestAnimationFrame(f)); requestAnimationFrame(f); });
    const h1 = RangeDayLine.hold, t = (performance.now() - t0) / 1000;
    window.__axes = [0, 0, 0, 0];
    return { up: h1.up - h0.up, t };
  });
  const k = (0.5 - P.DEAD) / (1 - P.DEAD);
  const wantHalf = viewsPerS * moved.fov * share9 * rampSum(half.t) * k * k;
  assert.ok(half.up > 0 && Math.abs(half.up - wantHalf) <= viewsPerS * moved.fov * share9 * 0.1 * k * k, `half push up ${half.t.toFixed(2)} s: ${half.up.toFixed(2)} MOA, squared gives ${wantHalf.toFixed(2)}`);
  // at rest: nothing
  await frames(page, 3);
  const rest0 = await page.evaluate(() => RangeDayLine.hold);
  await frames(page, 20);
  assert.deepEqual(await page.evaluate(() => RangeDayLine.hold), rest0, 'a stick at rest moves nothing');
  // the drag still moves the hold
  const box = await page.locator('#view').boundingBox();
  const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
  await page.mouse.move(cx, cy); await page.mouse.down(); await page.mouse.move(cx + 40, cy, { steps: 4 }); await page.mouse.up();
  const dragged = await page.evaluate(() => RangeDayLine.hold);
  assert.ok(dragged.right < rest0.right - 1, `the drag moved the hold: ${rest0.right.toFixed(1)} to ${dragged.right.toFixed(1)}`);
  // at the spotting scope the stick moves the scope's view, not the hold
  await page.click('#spotting');
  const sp = await page.evaluate(async () => {
    const h0 = RangeDayLine.hold, a0 = RangeDayLine.spotAim;
    window.__axes = [0, 0, -1, 0];
    await new Promise((done) => { let i = 0; const f = () => (++i >= 20 ? done() : requestAnimationFrame(f)); requestAnimationFrame(f); });
    window.__axes = [0, 0, 0, 0];
    return { hold: [h0, RangeDayLine.hold], aim: [a0, RangeDayLine.spotAim] };
  });
  assert.deepEqual(sp.hold[1], sp.hold[0], 'the hold untouched at the scope');
  assert.ok(sp.aim[1].right < sp.aim[0].right, `the scope's view moved left: ${JSON.stringify(sp.aim)}`);
  await page.click('#back-to-rifle');
  // tilt: the stick moves the hold and the tilt's centre together, so the next tilt reading keeps the stick's move
  await page.click('#aim-mode');
  await page.waitForFunction(() => RangeDayLine.aimMode === 'tilt');
  await page.evaluate(() => { const t0 = performance.now() / 1000; RangeDayLine.feedOrientation(0, 90, 0, t0); RangeDayLine.feedOrientation(0, 90, 0, t0 + 1 / 60); });
  const t0 = await page.evaluate(() => RangeDayLine.hold);
  await page.evaluate(() => { window.__axes = [0, 0, 1, 0]; });
  await frames(page, 20);
  await page.evaluate(() => { window.__axes = [0, 0, 0, 0]; });
  await frames(page, 2);
  const t1 = await page.evaluate(() => RangeDayLine.hold);
  assert.ok(t1.right > t0.right + 0.5, `in tilt the stick moved the hold: ${t0.right.toFixed(1)} to ${t1.right.toFixed(1)}`);
  await page.evaluate(() => { const t = performance.now() / 1000; RangeDayLine.feedOrientation(0, 90, 0, t); });
  const t2 = await page.evaluate(() => RangeDayLine.hold);
  assert.ok(Math.abs(t2.right - t1.right) < 0.5, `the same tilt after the stick keeps the stick's move: ${t1.right.toFixed(2)} then ${t2.right.toFixed(2)}`);
  assert.deepEqual(errors, []);
  await context.close();
});

test('range-day-thirty: the controller check (/controller) shows each button and stick the browser lists, and in its text every button pressed with how far and every stick moved, including a button past the standard seventeen', { skip }, async () => {
  const { page, context, errors } = await signedIn();
  await page.goto(`${base}/controller`);
  await page.waitForFunction(() => window.RangeDayProbe);
  assert.equal(await page.textContent('#pad-seen'), 'Nothing yet.');
  await page.evaluate(() => { const v = Array(19).fill(0); v[17] = 1; v[3] = 0.6; window.__pad = v; window.__axes = [0, 0, 0.8, -1]; });
  await frames(page, 3);
  await page.evaluate(() => { window.__pad = Array(19).fill(0); window.__axes = [0, 0, 0, 0]; });
  await frames(page, 3);
  const text = await page.textContent('#pad-seen');
  assert.match(text, /^pad: Made-up pad/);
  assert.match(text, /buttons listed: 19, axes listed: 4/);
  assert.match(text, /buttons pressed \(index: farthest value\): 3: 0\.60, 17: 1\.00/);
  assert.match(text, /axes moved \(index: least to most\): 2: 0\.00 to 0\.80, 3: -1\.00 to 0\.00/);
  assert.match(await page.textContent('#pad-state'), /button 17: 0\.00/);
  await page.click('#pad-clear'); await frames(page, 2);
  assert.match(await page.textContent('#pad-seen'), /buttons pressed: none/);
  assert.deepEqual(errors, []);
  await context.close();
});

test('range-day-thirty: the knobs on the face buttons: on the firing line X and B turn the windage left and right; in the match B reloads and turns nothing', { skip }, async () => {
  const { page, context, errors } = await signedIn();
  await line(page, VEPR);
  await setPad(page, {});
  const wd = () => page.evaluate(() => RangeDayLine.setting.windageClicks);
  const w0 = await wd();
  await setPad(page, { [P.B.wdRight]: 1 }); await setPad(page, {});
  assert.equal(await wd(), w0 + 1, 'B: one click right');
  await setPad(page, { [P.B.wdLeft]: 1 }); await setPad(page, {});
  await setPad(page, { [P.B.wdLeft]: 1 }); await setPad(page, {});
  assert.equal(await wd(), w0 - 1, 'X twice: two clicks left');
  // the match: B is the reload, the windage stays
  const { flat } = require('../lib/data').load();
  const r = flat.rifles['springfield-xds'];
  await page.goto(`${base}/match?rifle=springfield-xds&sight=${r.sights[0]}&load=${r.loads[0]}`);
  await page.waitForFunction(() => window.RangeDayLine && RangeDayLine.match && RangeDayLine.match.gun);
  await setPad(page, {});
  const m0 = await wd();
  await page.evaluate(() => { RangeDayLine.match.start(); RangeDayLine.match.beepNow(); });
  await page.waitForFunction(() => RangeDayLine.match.run.state === 'running');
  await page.evaluate(() => { RangeDayLine.match.setPlayer(0, 1, 0, 0); RangeDayLine.match.face('paper-3'); RangeDayLine.match.mount(); RangeDayLine.fire(6000); });
  await page.waitForFunction(() => RangeDayLine.match.gun.inGun < RangeDayLine.match.gun.cap);
  await setPad(page, { [P.B.reload]: 1 }); await setPad(page, {});
  assert.equal(await page.evaluate(() => RangeDayLine.match.gun.reloading), true, 'B reloads in the match');
  assert.equal(await wd(), m0, 'and turns no windage there');
  assert.deepEqual(errors, []);
  await context.close();
});

test('range-day-thirty-four step 3: the right stick aims finer: a short flick (full push, about a tenth of a second) moves the aim less than before at the lowest and the highest power, much less at the highest; held, it ramps up smoothly and still crosses a good share of the view in a second; each flick starts from the slow end again; at 9x a flick moves less than at 3x', { skip }, async () => {
  const { page, context, errors } = await signedIn();
  await line(page, VEPR);
  await setPad(page, {});
  const { flat } = require('../lib/data').load();
  const M = require('../public/match.js');
  const S = M.stageOf(Object.values(flat.courses).find((c) => c.matchStage), flat.look, flat.physics);
  const viewsPerS = S.gunUpTurnDegPerS / S.viewDeg; // before range-day-thirty-four: this share of the view a second, from the first moment, at every power
  // one full push right for about ms of the line's frames; the hold's move in MOA, the view's width and the time it was pushed
  const push = (ms) => page.evaluate(async (ms) => {
    const frame = () => new Promise((done) => requestAnimationFrame(() => done()));
    await frame(); await frame();
    const fov = RangeDayLine.fovMoa, h0 = RangeDayLine.hold.right, t0 = performance.now();
    window.__axes = [0, 0, 1, 0];
    while (performance.now() - t0 < ms) await frame();
    window.__axes = [0, 0, 0, 0];
    const t = (performance.now() - t0) / 1000;
    await frame(); await frame();
    return { fov, moa: RangeDayLine.hold.right - h0, t };
  }, ms);
  const lines = [];
  const at = {};
  for (const power of [3, 9]) {
    await page.evaluate((p) => { RangeDayLine.setZoom(p); RangeDayLine.setHold(0, 0); }, power);
    const tap = await push(100), tap2 = await push(100), held = await push(1000);
    // before: the full speed at once, for the same time (a frame more is allowed: the stick is read once a frame)
    const beforeTap = viewsPerS * tap.fov * (tap.t + 1 / 30), beforeHeld = viewsPerS * held.fov * held.t;
    lines.push(`${power}x: a flick of ${(tap.t * 1000).toFixed(0)} ms moved ${tap.moa.toFixed(2)} MOA (before: about ${beforeTap.toFixed(1)}); held ${held.t.toFixed(2)} s, ${held.moa.toFixed(1)} MOA, ${((held.moa / held.fov) * 100).toFixed(0)}% of the view (before: about ${beforeHeld.toFixed(0)} MOA)`);
    assert.ok(tap.moa > 0 && tap.moa < beforeTap, `${power}x: the flick moved ${tap.moa.toFixed(2)} MOA, under the ${beforeTap.toFixed(2)} before`);
    assert.ok(Math.abs(tap2.moa - tap.moa) <= Math.max(0.5, tap.moa * 0.5), `${power}x: the second flick starts slow again (${tap.moa.toFixed(2)}, ${tap2.moa.toFixed(2)} MOA)`);
    assert.ok(held.moa > held.fov * 0.25, `${power}x: held a second it still crosses a quarter of the view (${held.moa.toFixed(1)} of ${held.fov.toFixed(0)} MOA)`);
    assert.ok(held.moa / held.t > (tap.moa / tap.t) * 2, `${power}x: held, it is moving faster than a flick does`);
    at[power] = tap;
  }
  assert.ok(at[9].moa < at[3].moa, `a flick at 9x (${at[9].moa.toFixed(2)} MOA) moves less than at 3x (${at[3].moa.toFixed(2)} MOA)`);
  assert.ok(at[9].moa < viewsPerS * at[9].fov * at[9].t * 0.5, 'at the highest power, a flick moves less than half what it did');
  assert.deepEqual(errors, []);
  await context.close();
  console.log('  ' + lines.join('\n  '));
});
