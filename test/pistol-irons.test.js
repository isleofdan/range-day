'use strict';
// range-day-thirty-two: a pistol's irons on the firing line are the match's gun-up drawing (drawPistolUp), in place of the rear
// slab to the foot of the view and the post the view's full height (Dan, 13 Dec 2026: "cartoonishly out of proportion"). The
// drawing changed; where the sight aims did not. For every pistol, at both screen sizes, the line's sight picture is drawn alone
// on a clear square (RangeDayLine.sightOn) and read pixel by pixel:
//   - nothing is drawn above the aim line (the view's middle row): the world shows over the sights;
//   - the post's top and the notch's top are on the aim line;
//   - the post is the data's frontPostMoa wide, and the notch the data's notchMoa wide and notchDepthMoa deep, at the line's
//     scale for that view (the same pixels per minute of angle the view draws).
// A sharp edge (the post) is read where the paint starts; a soft one (the rear blade, drawn out of focus) where it is half
// painted, which is where a blur leaves an edge. Needs Playwright's browser; where it is missing these are skipped and say so.
//   node --test test/pistol-irons.test.js

const test = require('node:test');
const assert = require('node:assert');
const { spawn } = require('node:child_process');
const { existsSync } = require('node:fs');
const path = require('node:path');
const { flat } = require('../lib/data').load();

const root = path.join(__dirname, '..');
const PORT = Number(process.env.TEST_PORT || 8991);
const PASS = 'open sesame';
const base = `http://127.0.0.1:${PORT}`;
let browser = null, server = null, chromium = null;
try { ({ chromium } = require('playwright')); if (!existsSync(chromium.executablePath())) chromium = null; } catch { chromium = null; }
const skip = chromium ? false : "Playwright's browser is missing on this machine; the Checks workflow runs these";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const PISTOLS = Object.keys(flat.rifles).filter((id) => flat.rifles[id] && flat.rifles[id].kind === 'pistol');

test.before(async () => {
  if (skip) return;
  server = spawn('node', ['server.js'], { cwd: root, env: { ...process.env, PORT: String(PORT), APP_PASSWORD: PASS, COOKIE_SECRET: 'x'.repeat(64), COOKIE_INSECURE: '1', SENTRY_DSN: '' }, stdio: ['ignore', 'ignore', 'inherit'] });
  for (let i = 0; ; i++) { try { await fetch(`${base}/alive`); break; } catch { if (i > 200) throw new Error('server never answered'); await wait(50); } }
  browser = await chromium.launch();
});
test.after(async () => { if (browser) await browser.close(); if (server) server.kill(); });

// The sight picture of the line as it stands, on a clear square three times the view's size, read back as alpha (0 to 255) per
// pixel, with the pixels per MOA it was drawn at.
async function picture(page) {
  return page.evaluate(() => {
    const size = Math.round(document.getElementById('view').getBoundingClientRect().width) * 3;
    const c = document.createElement('canvas'); c.width = size; c.height = size;
    const k = RangeDayLine.sightOn(c);
    const d = c.getContext('2d').getImageData(0, 0, size, size).data;
    const a = new Array(size * size); for (let i = 0; i < a.length; i++) a[i] = d[i * 4 + 3];
    return { size, k, a };
  });
}

for (const [label, viewport] of [['412x915', { width: 412, height: 915 }], ['1280x800', { width: 1280, height: 800 }]]) {
  test(`range-day-thirty-two verify 2 (${label}): each pistol's irons on the line keep the aim geometry: nothing above the aim line, the post's and the notch's tops on it, the post, notch and depth the data's minutes of angle at the line's scale`, { skip }, async () => {
    const small = viewport.width < 900;
    const context = await browser.newContext({ viewport, deviceScaleFactor: 1, isMobile: small, hasTouch: small });
    const page = await context.newPage();
    const errors = []; page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`${base}/login`); await page.fill('#passphrase', PASS); await page.click('button[type=submit]'); await page.waitForURL(`${base}/`);
    await page.evaluate(() => { localStorage.clear(); localStorage.setItem('range-day:picture', JSON.stringify('plain')); });
    assert.ok(PISTOLS.length >= 5, 'the pistols are found');
    for (const id of PISTOLS) {
      const r = flat.rifles[id], sightId = r.sights[0], s = flat.sights[sightId];
      assert.ok(s.pistol, `${sightId} is a pistol's sight`);
      await page.goto(`${base}/line?view=sight&course=cta-piru&rifle=${id}&sight=${sightId}&load=${r.loads[0]}`);
      await page.waitForFunction(() => window.RangeDayLine && RangeDayLine.sightOn, null, { timeout: 60000 });
      const { size, k, a } = await picture(page);
      const fov = await page.evaluate(() => RangeDayLine.fovMoa);
      assert.ok(Math.abs(k - size / fov) < 1e-6, `${id}: drawn at the line's scale (${k.toFixed(3)} px per MOA)`);
      const at = (x, y) => a[Math.round(y) * size + Math.round(x)];
      const c = size / 2, tol = Math.max(2.5, 0.6 * k); // two and a half pixels, or six tenths of a minute, whichever is more
      const name = `${id} at ${label}`;
      // nothing above the aim line: a row two minutes up, across the slide's width and beyond, is clear
      for (let x = c - s.rearWidthMoa * k; x <= c + s.rearWidthMoa * k; x++) assert.ok(at(x, c - 2 * k) < 40, `${name}: nothing drawn two minutes above the aim line (x ${x - c})`);
      // the post's top: down its middle, the first painted pixel is on the aim line
      let post = c - 4 * k; while (at(c, post) < 128 && post < c + 10 * k) post++;
      assert.ok(Math.abs(post - c) <= tol, `${name}: the post's top is on the aim line (${((post - c) / k).toFixed(2)} MOA off)`);
      // the notch's top: on the blade, three minutes out from the notch's edge, the edge is half painted on the aim line
      const bladeX = c + (s.notchMoa / 2 + 3) * k;
      let top = c - 4 * k; while (at(bladeX, top) < 128 && top < c + 10 * k) top++;
      assert.ok(Math.abs(top - c) <= tol, `${name}: the notch's top is on the aim line (${((top - c) / k).toFixed(2)} MOA off)`);
      // half way down the notch: the post's width from its edges, then the notch's from where the blade starts either side
      const row = c + (s.notchDepthMoa / 2) * k;
      let pl = c; while (at(pl - 1, row) >= 128) pl--;
      let pr = c; while (at(pr + 1, row) >= 128) pr++;
      const postW = (pr - pl + 1) / k;
      assert.ok(Math.abs(postW - s.frontPostMoa) * k <= tol, `${name}: the post is ${s.frontPostMoa} MOA wide (drawn ${postW.toFixed(2)})`);
      let nl = pl - 1; while (at(nl, row) < 128 && nl > 0) nl--;
      let nr = pr + 1; while (at(nr, row) < 128 && nr < size - 1) nr++;
      assert.ok(at(pr + 2, row) < 128 && at(pl - 2, row) < 128, `${name}: light shows either side of the post in the notch`);
      const notchW = (nr - nl - 1) / k;
      assert.ok(Math.abs(notchW - s.notchMoa) * k <= 2 * tol, `${name}: the notch is ${s.notchMoa} MOA wide (drawn ${notchW.toFixed(2)})`);
      // the notch's depth: down the gap between post and blade, where the blade's floor starts
      const gapX = (pr + nr) / 2;
      let floor = c; while (at(gapX, floor) < 128 && floor < size - 1) floor++;
      const depth = (floor - c) / k;
      assert.ok(Math.abs(depth - s.notchDepthMoa) * k <= tol, `${name}: the notch is ${s.notchDepthMoa} MOA deep (drawn ${depth.toFixed(2)})`);
    }
    assert.deepStrictEqual(errors, [], 'no errors on the page');
    await context.close();
  });
}
