'use strict';
// range-day-thirty-eight, step 7.3: the setting "When you drag a finger on the view" flips which way a finger drag moves the view,
// both axes together, in every view where a drag moves it: the firing line's sight view, its wide view (the rifle not yet in the
// shoulder, or in it with the head up), the spotting scope, and the match's walking view. Dan: "when I am using direct
// touchscreen control, I can toggle as to which way the view moves as I move my finger in the viewfinder." Checked in a real
// browser signed in through the sign-in page: the same drag with the setting untouched moves the view exactly as before; with it
// flipped, exactly the opposite way; the choice is still there after the page is closed and opened again. Needs Playwright's
// browser; where it is missing these are skipped and say so (the Checks workflow has it).
//   npm test

const test = require('node:test');
const assert = require('node:assert');
const { spawn } = require('node:child_process');
const { existsSync } = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const PORT = Number(process.env.TEST_PORT || 8958);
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

async function signedIn() {
  const context = await browser.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 1, hasTouch: true });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(`${base}/login`);
  await page.fill('#passphrase', PASS);
  await page.click('button[type=submit]');
  await page.waitForURL(`${base}/`);
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('range-day:picture', JSON.stringify('plain')); });
  return { page, context, errors };
}
async function open(page, address) {
  await page.evaluate(() => { localStorage.removeItem('range-day:day:open'); localStorage.removeItem('range-day:day:packed'); });
  await page.goto(`${base}${address}`, { timeout: 120000 });
  await page.waitForFunction(() => window.RangeDayLine && (RangeDayLine.scene || RangeDayLine.sceneFailed || (!RangeDayLine.sceneLoading && RangeDayLine.picture === 'plain')), null, { timeout: 120000 });
}
// One finger drags 40 px right and 30 px down on the view; the result is how far the view's aim moved (up and right, or for the
// match's walking view its heading and pitch), from where it stood before the drag.
async function drag(page, which) {
  return page.evaluate((which) => {
    const L = RangeDayLine, c = document.getElementById('view'), r = c.getBoundingClientRect();
    const read = () => (which === 'match' ? [L.match.gaze.pitch, L.match.gaze.heading] : which === 'scope' ? [L.spotAim.up, L.spotAim.right] : which === 'wide' ? [L.look.up, L.look.right] : [L.hold.up, L.hold.right]);
    const at = (type, dx, dy) => c.dispatchEvent(new PointerEvent(type, { pointerId: 1, pointerType: 'touch', isPrimary: true, clientX: r.left + r.width / 2 + dx, clientY: r.top + r.height / 2 + dy, bubbles: true, cancelable: true }));
    const a = read();
    at('pointerdown', 0, 0); at('pointermove', 20, 15); at('pointermove', 40, 30); at('pointerup', 40, 30);
    const b = read();
    return [b[0] - a[0], b[1] - a[1]];
  }, which);
}
async function prepare(page, which) {
  if (which === 'scope') { await page.evaluate(() => RangeDayLine.setSpotting(true)); await page.waitForFunction(() => RangeDayLine.spotting === true); await page.evaluate(() => RangeDayLine.setSpotAim(0, 0)); }
  else if (which === 'wide') { await page.waitForFunction(() => RangeDayLine.wide === true); await page.evaluate(() => RangeDayLine.setLook(0, 0)); }
  else if (which === 'sight') await page.evaluate(() => RangeDayLine.setHold(0, 0));
}
const choose = (page, v) => page.evaluate((v) => { const s = document.getElementById('drag-way'); s.value = v; s.dispatchEvent(new Event('change')); }, v);

const VIEWS = {
  sight: '/line?view=sight&course=angeles-sylmar&rifle=bcm-ar15&sight=troy-battlesights&load=imi-m193',
  wide: '/line?course=cta-piru&rifle=bcm-ar15&load=imi-m193',
  scope: '/line?view=sight&course=angeles-sylmar&rifle=bcm-ar15&sight=troy-battlesights&load=imi-m193',
  match: '/match?rifle=iwi-jericho-941&sight=jericho-irons&load=' ,
};

for (const which of Object.keys(VIEWS)) {
  test(`range-day-thirty-eight 7.3, ${which === 'match' ? "the match's walking view" : which === 'scope' ? 'the spotting scope' : which === 'wide' ? "the firing line's wide view" : "the firing line's sight view"}: the drag setting flips the drag on both axes, the untouched setting leaves it as before, and the choice survives a reload`, { skip }, async () => {
    const { page, context, errors } = await signedIn();
    let address = VIEWS[which];
    if (which === 'match') {
      const r = require(path.join(root, 'lib/data.js')).flatten(require(path.join(root, 'data/rifles.json'))['iwi-jericho-941']);
      address = `/match?rifle=iwi-jericho-941&sight=${r.sights[0]}&load=${r.loads[0]}`;
    }
    await open(page, address);
    assert.strictEqual(await page.$eval('#drag-way', (s) => s.value), 'with', 'the setting starts at the drag as it always was');
    await prepare(page, which);
    const before = await drag(page, which);
    assert.ok(Math.abs(before[0]) > 1e-6 && Math.abs(before[1]) > 1e-6, `the drag moved the view on both axes (${before})`);
    // the drag as it was before this session: a finger right moves the aim left (the picture slides with it), down moves it up
    assert.ok(before[1] < 0 && before[0] > 0, `untouched, the drag moves the view as it always has (up ${before[0]}, right ${before[1]})`);
    await choose(page, 'against');
    await prepare(page, which);
    const flipped = await drag(page, which);
    assert.ok(Math.abs(flipped[0] + before[0]) < 1e-6 && Math.abs(flipped[1] + before[1]) < 1e-6, `flipped, the same drag moves the view the opposite way: before ${before}, flipped ${flipped}`);
    // closed and opened again: the choice is still there and still flips the drag
    await open(page, address);
    assert.strictEqual(await page.$eval('#drag-way', (s) => s.value), 'against', 'the choice is kept on the device');
    await prepare(page, which);
    const again = await drag(page, which);
    assert.ok(Math.abs(again[0] - flipped[0]) < 1e-6 && Math.abs(again[1] - flipped[1]) < 1e-6, `after reopening, the drag is still flipped: ${again} against ${flipped}`);
    await choose(page, 'with');
    await prepare(page, which);
    const back = await drag(page, which);
    assert.ok(Math.abs(back[0] - before[0]) < 1e-6 && Math.abs(back[1] - before[1]) < 1e-6, 'set back, the drag is exactly as before');
    assert.deepStrictEqual(errors, [], 'no page errors');
    await context.close();
  });
}
