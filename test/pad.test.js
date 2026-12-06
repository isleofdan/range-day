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
  assert.deepEqual(r.poll(null, 0), { connected: false, id: null, actions: [] });
  assert.deepEqual(r.poll([null, null], 0).actions, []);
  const first = r.poll(pad({ [P.B.next]: 1 }), 10);
  assert.equal(first.connected, true);
  assert.deepEqual(first.actions, ['next']);
  assert.deepEqual(r.poll(pad({ [P.B.steady]: 1 }), 20).actions, ['steadyOn']);
  assert.deepEqual(r.poll(null, 30), { connected: false, id: null, actions: ['steadyOff'] });
  assert.deepEqual(r.poll(null, 40).actions, []);
});

// --- the browser -------------------------------------------------------------------------------------------
// Runs in the page before its own scripts: the browser's list of pads answers one made-up pad (or none) whose buttons the test sets.
const FAKE_PAD = () => {
  window.__pad = null; // null: nothing connected; else 17 button values from 0 to 1
  Object.defineProperty(Navigator.prototype, 'getGamepads', { configurable: true, value() { return window.__pad ? [{ id: 'Made-up pad (STANDARD GAMEPAD)', index: 0, connected: true, mapping: 'standard', timestamp: performance.now(), axes: [0, 0, 0, 0], buttons: window.__pad.map((v) => ({ pressed: v > 0.5, touched: v > 0, value: v })) }] : [null, null, null, null]; } });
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
const VEPR = '/line?course=cta-piru&rifle=molot-vepr-54r&sight=utg-bugbuster-3-9x32&load=sb-174-hpbt';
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
