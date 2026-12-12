'use strict';
// range-day-twenty-one step 1 and verify 2, in a real browser signed in through the sign-in page: on the firing line, two
// overlapping fingers on the view (down A, move A, down B, move B, up B, move A, up A). The hold follows finger A alone: B's
// touch, move and lift change nothing, with no re-anchor and no jump; a single-finger drag moves the hold exactly as before
// (the same moves from one finger give the same hold). The same check at the spotting scope. Needs Playwright's browser;
// where it is missing these are skipped and say so (the Checks workflow has it).
//   npm test

const test = require('node:test');
const assert = require('node:assert');
const { spawn } = require('node:child_process');
const { existsSync } = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const PORT = Number(process.env.TEST_PORT || 8999);
const PASS = 'open sesame';
const base = `http://127.0.0.1:${PORT}`;
let browser = null, server = null, chromium = null;
try { ({ chromium } = require('playwright')); if (!existsSync(chromium.executablePath())) chromium = null; } catch { chromium = null; }
const skip = chromium ? false : "Playwright's browser is missing on this machine; the Checks workflow runs these";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function up() { for (let i = 0; i < 100; i++) { try { await fetch(`${base}/alive`); return; } catch { await wait(50); } } throw new Error('server never answered'); }
test.before(async () => {
  if (skip) return;
  server = spawn('node', ['server.js'], { cwd: root, env: { ...process.env, PORT: String(PORT), APP_PASSWORD: PASS, COOKIE_SECRET: 'x'.repeat(64), COOKIE_INSECURE: '1', SENTRY_DSN: '' }, stdio: ['ignore', 'ignore', 'inherit'] });
  await up();
  browser = await chromium.launch();
});
test.after(async () => { if (browser) await browser.close(); if (server) server.kill(); });

async function lineSignedIn() {
  const context = await browser.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 1, hasTouch: true });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${base}/login`);
  await page.fill('#passphrase', PASS);
  await page.click('button[type=submit]');
  await page.waitForURL(`${base}/`);
  await page.evaluate(() => { try { localStorage.clear(); localStorage.setItem('range-day:picture', JSON.stringify('plain')); } catch {} });
  await page.goto(`${base}/line?view=sight&course=angeles-sylmar&rifle=bcm-ar15&sight=troy-battlesights&load=imi-m193`);
  await page.waitForSelector('#fire'); await page.waitForFunction(() => window.RangeDayLine && RangeDayLine.day);
  return { page, context, errors };
}
// Pointer events as a phone's browser sends them for touches on the view, each followed by where the aim then stands: the
// rifle's hold, or at the spotting scope its own aim (read from the page's spotting state).
async function touches(page, steps, at) {
  return page.evaluate(([steps, at]) => {
    const c = document.getElementById('view'), r = c.getBoundingClientRect();
    const read = () => (at === 'scope' ? RangeDayLine.spotAim : RangeDayLine.hold);
    const out = [];
    for (const [type, id, dx, dy] of steps) {
      c.dispatchEvent(new PointerEvent(type, { pointerId: id, pointerType: 'touch', isPrimary: id === 1, clientX: r.left + r.width / 2 + dx, clientY: r.top + r.height / 2 + dy, bubbles: true, cancelable: true }));
      const a = read(); out.push({ type, id, up: a.up, right: a.right });
    }
    return out;
  }, [steps, at]);
}
// Finger A (id 1) drags 40 px right and 30 px down in three moves; finger B (id 2) lands far off, moves and lifts in between.
const TWO = [['pointerdown', 1, 0, 0], ['pointermove', 1, 20, 10], ['pointerdown', 2, -120, 90], ['pointermove', 2, -60, 140], ['pointerup', 2, -60, 140], ['pointermove', 1, 40, 30], ['pointerup', 1, 40, 30]];
const ONE = TWO.filter(([, id]) => id === 1);

for (const at of ['rifle', 'scope']) {
  test(`range-day-twenty-one verify 2, ${at === 'rifle' ? 'the rifle\'s view' : 'the spotting scope'}: a second finger mid-drag moves nothing; the first finger's drag is exactly a single-finger drag`, { skip }, async () => {
    const { page, context, errors } = await lineSignedIn();
        if (at === 'scope') {
      await page.evaluate(() => RangeDayLine.setSpotting(true)); await page.waitForFunction(() => RangeDayLine.spotting === true);
    }
    const reset = () => page.evaluate((at) => { if (at === 'scope') RangeDayLine.setSpotAim(0, 0); else RangeDayLine.setHold(0, 0); }, at);
    await reset();
    const two = await touches(page, TWO, at);
    await reset();
    const one = await touches(page, ONE, at);
    console.log(`#   ${at}, two fingers: ${two.map((s) => `${s.type.replace('pointer', '')}${s.id === 1 ? 'A' : 'B'} ${s.up.toFixed(3)}/${s.right.toFixed(3)}`).join(', ')}`);
    console.log(`#   ${at}, one finger:  ${one.map((s) => `${s.type.replace('pointer', '')}A ${s.up.toFixed(3)}/${s.right.toFixed(3)}`).join(', ')}`);
    // B's three events change nothing: the aim after each is the aim before it.
    for (const i of [2, 3, 4]) assert.deepEqual([two[i].up, two[i].right], [two[i - 1].up, two[i - 1].right], `finger B's ${two[i].type} moved the aim`);
    // A's events land exactly where the same moves from one finger land.
    const aOnly = two.filter((s) => s.id === 1);
    assert.deepEqual(aOnly.map((s) => [s.up, s.right]), one.map((s) => [s.up, s.right]), 'finger A drags exactly as a single finger does');
    assert.ok(Math.abs(one[2].right) > 0.1 && Math.abs(one[2].up) > 0.1, 'the drag moved the aim at all');
    // After A lifts, a move from A no longer drags.
    const after = await touches(page, [['pointermove', 1, 200, 200]], at);
    assert.deepEqual([after[0].up, after[0].right], [one[3].up, one[3].right], 'nothing moves after the drag ends');
    assert.deepEqual(errors, []);
    await context.close();
  });
}
