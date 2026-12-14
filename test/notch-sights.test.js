'use strict';
// range-day-thirty-two: a pistol's irons on the firing line are the match's gun-up drawing (drawPistolUp), in place of the rear
// slab to the foot of the view and the post the view's full height (Dan, 13 Dec 2026: "cartoonishly out of proportion"); then
// the four rifle notch sights (the Vepr's, the AK 5.45's two, the .22's) the same way, a leaf of its own width on its base with the
// world beside it (Dan: "Fix the four notch sights first"). The drawings changed; where the sights aim did not. For every pistol
// and every rifle notch sight a rifle carries, at both screen sizes, the line's sight picture is drawn alone on a clear square
// (RangeDayLine.sightOn) and read pixel by pixel:
//   - nothing is drawn above the aim line (the view's middle row): the world shows over the sights;
//   - the post's top and the notch's top are on the aim line;
//   - the post is the data's frontPostMoa wide, and the notch the data's notchMoa wide and notchDepthMoa deep, at the line's
//     scale for that view (the same pixels per minute of angle the view draws) (a ball front: its ball the data's width);
//   - on a front with a glowing stripe, no stripe shows below the notch's floor: the rear sight hides the post's foot.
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
// every notch sight a gun carries: each pistol with its sight, and each rifle with each of its notch sights
const NOTCHED = Object.entries(flat.rifles).filter(([, r]) => r && r.sights).flatMap(([id, r]) => r.sights.filter((s) => flat.sights[s] && flat.sights[s].kind === 'iron' && flat.sights[s].notchMoa && !(flat.sights[s].apertureMoa > 0)).map((s) => [id, s]));

test.before(async () => {
  if (skip) return;
  server = spawn('node', ['server.js'], { cwd: root, env: { ...process.env, PORT: String(PORT), APP_PASSWORD: PASS, COOKIE_SECRET: 'x'.repeat(64), COOKIE_INSECURE: '1', SENTRY_DSN: '' }, stdio: ['ignore', 'ignore', 'inherit'] });
  for (let i = 0; ; i++) { try { await fetch(`${base}/alive`); break; } catch { if (i > 200) throw new Error('server never answered'); await wait(50); } }
  browser = await chromium.launch();
});
test.after(async () => { if (browser) await browser.close(); if (server) server.kill(); });

// The sight picture of the line as it stands, on a clear square three times the view's size, read back as alpha (0 to 255) per
// pixel and whether each pixel is the stripe's green, with the pixels per MOA it was drawn at. Sent back packed (base64): a whole
// picture as a list of numbers is tens of megabytes at the computer size.
async function picture(page) {
  const r = await page.evaluate(() => {
    const size = Math.round(document.getElementById('view').getBoundingClientRect().width) * 3;
    const c = document.createElement('canvas'); c.width = size; c.height = size;
    const k = RangeDayLine.sightOn(c);
    const d = c.getContext('2d').getImageData(0, 0, size, size).data;
    const a = new Uint8Array(size * size), g = new Uint8Array(size * size);
    for (let i = 0; i < a.length; i++) { a[i] = d[i * 4 + 3]; g[i] = d[i * 4 + 1] > d[i * 4] + 25 && d[i * 4 + 1] > 120 ? 1 : 0; }
    const pack = (u) => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
    return { size, k, a: pack(a), g: pack(g) };
  });
  return { size: r.size, k: r.k, a: Buffer.from(r.a, 'base64'), green: Buffer.from(r.g, 'base64') };
}

for (const [label, viewport] of [['412x915', { width: 412, height: 915 }], ['1280x800', { width: 1280, height: 800 }]]) {
  test(`range-day-thirty-two verify 2 (${label}): each pistol's and rifle's notch sight on the line keeps the aim geometry: nothing above the aim line, the post's and the notch's tops on it, the post, notch and depth the data's minutes of angle at the line's scale`, { skip }, async () => {
    const small = viewport.width < 900;
    const context = await browser.newContext({ viewport, deviceScaleFactor: 1, isMobile: small, hasTouch: small });
    const page = await context.newPage();
    const errors = []; page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`${base}/login`); await page.fill('#passphrase', PASS); await page.click('button[type=submit]'); await page.waitForURL(`${base}/`);
    await page.evaluate(() => { localStorage.clear(); localStorage.setItem('range-day:picture', JSON.stringify('plain')); });
    assert.ok(NOTCHED.filter(([, s]) => flat.sights[s].pistol).length >= 5, 'the pistols are found');
    assert.ok(NOTCHED.filter(([, s]) => flat.sights[s].rearLeaf).length >= 4, 'the four rifle notch sights are found');
    for (const [id, sightId] of NOTCHED) {
      const r = flat.rifles[id], s = flat.sights[sightId];
      assert.ok(s.pistol || s.rearLeaf, `${sightId} is drawn as a pistol's or carries its rear leaf's figures`);
      const halfW = s.pistol ? s.rearWidthMoa : s.rearLeaf.widthMoa;
      await page.goto(`${base}/line?view=sight&course=cta-piru&rifle=${id}&sight=${sightId}&load=${r.loads[0]}`);
      await page.waitForSelector('#fire', { timeout: 60000 });
      await page.waitForFunction(() => window.RangeDayLine && RangeDayLine.sightOn && (RangeDayLine.scene || RangeDayLine.sceneFailed || (!RangeDayLine.sceneLoading && RangeDayLine.picture === 'plain')), null, { timeout: 60000 });
      const { size, k, a, green: greenAt } = await picture(page).catch((e) => { throw new Error(`${id} with ${sightId}: ${e.message} (at ${page.url()})`); });
      const fov = await page.evaluate(() => RangeDayLine.fovMoa);
      assert.ok(Math.abs(k - size / fov) < 1e-6, `${id}: drawn at the line's scale (${k.toFixed(3)} px per MOA)`);
      const at = (x, y) => a[Math.round(y) * size + Math.round(x)];
      const c = size / 2, tol = Math.max(2.5, 0.6 * k); // two and a half pixels, or six tenths of a minute, whichever is more
      // the rear sight is drawn out of focus (a blur of 0.2% of the view for a pistol's, 0.9% for a rifle's leaf, a hand's length
      // from the eye): in the narrow notch the blur of its two walls and floor mixes, so a soft edge is read within a third of
      // the blur's width of where it is drawn
      const soft = Math.max(tol, 0.3 * (s.pistol ? 0.002 : 0.009) * size);
      const name = `${id} with ${sightId} at ${label}`;
      // nothing above the aim line: a row just clear of the rear sight's soft edge (three times its blur: two minutes for a
      // pistol's, eleven for a rifle's leaf, drawn well out of focus), across the rear sight's width and beyond, is clear
      const up = s.pistol ? 2 : 11;
      for (let x = c - halfW * k; x <= c + halfW * k; x++) assert.ok(at(x, c - up * k) < 40, `${name}: nothing drawn ${up} minutes above the aim line (x ${((x - c) / k).toFixed(1)} MOA)`);
      // the post's top: down its middle, the first painted pixel is on the aim line
      let post = c - 4 * k; while (at(c, post) < 128 && post < c + 10 * k) post++;
      assert.ok(Math.abs(post - c) <= tol, `${name}: the post's top is on the aim line (${((post - c) / k).toFixed(2)} MOA off)`);
      // the notch's top: on the blade, three minutes out from the notch's edge, the edge is half painted on the aim line
      const bladeX = c + (s.notchMoa / 2 + 3) * k;
      let top = c - 4 * k; while (at(bladeX, top) < 128 && top < c + 10 * k) top++;
      assert.ok(Math.abs(top - c) <= soft, `${name}: the notch's top is on the aim line (${((top - c) / k).toFixed(2)} MOA off)`);
      // half way down the notch (a ball front: through the ball's middle): the post's width from its edges, then the notch's from
      // where the blade starts either side
      const row = s.frontBead ? c + (s.frontPostMoa / 2) * k : c + (s.notchDepthMoa / 2) * k;
      if (s.frontPostMoa >= s.notchMoa - 1) {
        // a post as wide as the notch (the XS stripe post, 24.26 MOA in a 24 MOA notch) fills it: no light either side, so its
        // edges cannot be told from the blade's. Its own place is read from its glowing stripe instead, sharp and the data's width,
        // centred on the aim; the notch itself is the AK's, the same figures and drawing read on the AK's ball front above.
        for (let x = c - (s.notchMoa / 2) * k + soft; x <= c + (s.notchMoa / 2) * k - soft; x++) assert.ok(at(x, row) >= 128, `${name}: the post fills the notch (x ${((x - c) / k).toFixed(1)} MOA)`);
        const sy = c + (s.frontStripeTopMoa + 3) * k, g = (x) => greenAt[Math.round(sy) * size + Math.round(x)] === 1;
        let sl = c; while (g(sl - 1)) sl--;
        let sr = c; while (g(sr + 1)) sr++;
        assert.ok(Math.abs((sr - sl + 1) - s.frontStripeMoa * k) <= tol * 2, `${name}: the stripe is ${s.frontStripeMoa} MOA wide (drawn ${((sr - sl + 1) / k).toFixed(2)})`);
        assert.ok(Math.abs((sl + sr) / 2 - c) <= tol, `${name}: the stripe is centred on the aim`);
      } else {
        let pl = c; while (at(pl - 1, row) >= 128) pl--;
        let pr = c; while (at(pr + 1, row) >= 128) pr++;
        const postW = (pr - pl + 1) / k;
        assert.ok(Math.abs(postW - s.frontPostMoa) * k <= tol, `${name}: the post is ${s.frontPostMoa} MOA wide (drawn ${postW.toFixed(2)})`);
        let nl = pl - 1; while (at(nl, row) < 128 && nl > 0) nl--;
        let nr = pr + 1; while (at(nr, row) < 128 && nr < size - 1) nr++;
        assert.ok(at(pr + 2, row) < 128 && at(pl - 2, row) < 128, `${name}: light shows either side of the post in the notch`);
        const notchW = (nr - nl - 1) / k;
        assert.ok(Math.abs(notchW - s.notchMoa) * k <= 2 * soft, `${name}: the notch is ${s.notchMoa} MOA wide (drawn ${notchW.toFixed(2)})`);
        // the notch's depth: down the gap between post and blade, where the blade's floor starts
        const gapX = (pr + nr) / 2;
        // in a slot narrower than a few blurs the light never reaches full: the floor is read halfway between the slot's lightest
        // point down this column and solid steel, as an edge is read under a blur
        let lightest = 255; for (let y = c + k; y < c + (s.notchDepthMoa - 1) * k; y++) lightest = Math.min(lightest, at(gapX, y));
        const half = (lightest + 255) / 2;
        let floor = c + k; while (at(gapX, floor) < half && floor < size - 1) floor++;
        const depth = (floor - c) / k;
        assert.ok(Math.abs(depth - s.notchDepthMoa) * k <= soft, `${name}: the notch is ${s.notchDepthMoa} MOA deep (drawn ${depth.toFixed(2)})`);
      }
      if (s.frontStripeMoa) {
        // the glowing stripe shows above the notch's floor and nowhere below it: the rear sight stands in front of the post's foot
        const green = (y) => greenAt[Math.round(y) * size + Math.round(c)] === 1;
        assert.ok(green(c + (s.frontStripeTopMoa + 3) * k), `${name}: the stripe shows in the notch`);
        for (let y = c + (s.notchDepthMoa + 3) * k; y < size; y += 2) assert.ok(!green(y), `${name}: no stripe below the notch's floor (${((y - c) / k).toFixed(1)} MOA down)`);
      }
    }
    assert.deepStrictEqual(errors, [], 'no errors on the page');
    await context.close();
  });
}

// range-day-thirty-three: the last two iron kinds (Dan, 14 Dec 2026: yes to redrawing the AK 7.62's peep, "a hard-edged black
// box", and the flip-up's front wings "that run to the foot of the view"). The same reading of the line's sight picture alone
// (RangeDayLine.sightOn), at both sizes:
//   the KNS peep on the AK 7.62: nothing drawn above the housing's top, and the housing no taller than the data's topAboveMoa; the
//     world beside the housing above the leaf's shoulders (it is no longer a box); the ball's top on the aim line and the ball the
//     data's width; the hole the data's aperture; the ball's stem hidden by the rear sight below the hole.
//   the FAB flip-up on the Tavor and the X95: the post's top on the aim line and the post the data's width; the ring the data's
//     larger peep; the rear sight over the front, so the post is hidden below the hole; the guards' tops the data's topAboveMoa
//     over the aim; nothing between the guards and the post down to the guards' foot (the data's heightMoa), the base under it;
//     nothing outside the base down to the foot of the view.
async function linePicture(page, rifle, sight, load) {
  await page.goto(`${base}/line?view=sight&course=cta-piru&rifle=${rifle}&sight=${sight}&load=${load}`);
  await page.waitForSelector('#fire', { timeout: 60000 });
  await page.waitForFunction(() => window.RangeDayLine && RangeDayLine.sightOn && (RangeDayLine.scene || RangeDayLine.sceneFailed || (!RangeDayLine.sceneLoading && RangeDayLine.picture === 'plain')), null, { timeout: 60000 });
  const r = await page.evaluate(() => {
    const size = Math.round(document.getElementById('view').getBoundingClientRect().width) * 3;
    const c = document.createElement('canvas'); c.width = size; c.height = size;
    const k = RangeDayLine.sightOn(c);
    const d = c.getContext('2d').getImageData(0, 0, size, size).data;
    const a = new Uint8Array(size * size), l = new Uint8Array(size * size);
    for (let i = 0; i < a.length; i++) { a[i] = d[i * 4 + 3]; l[i] = Math.round(0.299 * d[i * 4] + 0.587 * d[i * 4 + 1] + 0.114 * d[i * 4 + 2]); }
    const pack = (u) => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
    return { size, k, fov: RangeDayLine.fovMoa, a: pack(a), l: pack(l) };
  });
  const a = Buffer.from(r.a, 'base64'), l = Buffer.from(r.l, 'base64');
  const at = (x, y) => a[Math.round(y) * r.size + Math.round(x)], lum = (x, y) => l[Math.round(y) * r.size + Math.round(x)];
  return { size: r.size, k: r.k, fov: r.fov, at, lum, c: r.size / 2 };
}

for (const [label, viewport] of [['412x915', { width: 412, height: 915 }], ['1280x800', { width: 1280, height: 800 }]]) {
  test(`range-day-thirty-three verify 2 (${label}): the KNS peep on the AK 7.62 and the FAB flip-up on the Tavor and X95 keep the aim geometry, the peep's housing no taller than its figure, the flip-up's guards ending at their own foot, the rear sight over the front`, { skip }, async () => {
    const small = viewport.width < 900;
    const context = await browser.newContext({ viewport, deviceScaleFactor: 1, isMobile: small, hasTouch: small });
    const page = await context.newPage();
    const errors = []; page.on('pageerror', (e) => errors.push(e.message));
    await page.goto(`${base}/login`); await page.fill('#passphrase', PASS); await page.click('button[type=submit]'); await page.waitForURL(`${base}/`);
    await page.evaluate(() => { localStorage.clear(); localStorage.setItem('range-day:picture', JSON.stringify('plain')); });
    const peeps = Object.entries(flat.rifles).filter(([, r]) => r && r.sights).flatMap(([id, r]) => r.sights.filter((s) => flat.sights[s] && (flat.sights[s].rearBody || flat.sights[s].frontEars)).map((s) => [id, s]));
    assert.ok(peeps.some(([, s]) => flat.sights[s].rearBody) && peeps.filter(([, s]) => flat.sights[s].frontEars).length >= 2, 'the KNS peep and the two flip-up rifles are found');
    for (const [id, sightId] of peeps) {
      const s = flat.sights[sightId], name = `${id} with ${sightId} at ${label}`;
      const { size, k, fov, at, lum, c } = await linePicture(page, id, sightId, flat.rifles[id].loads[0]);
      assert.ok(Math.abs(k - size / fov) < 1e-6, `${name}: drawn at the line's scale (${k.toFixed(3)} px per MOA)`);
      const tol = Math.max(2.5, 0.6 * k);
      // the front's top on the aim line, down its middle (a ball: its top); its width through its middle
      let post = c - 4 * k; while (at(c, post) < 128 && post < c + 10 * k) post++;
      assert.ok(Math.abs(post - c) <= tol, `${name}: the front's top is on the aim line (${((post - c) / k).toFixed(2)} MOA off)`);
      const row = c + (s.frontBead ? s.frontPostMoa / 2 : 5) * k;
      let pl = c; while (at(pl - 1, row) >= 128) pl--;
      let pr = c; while (at(pr + 1, row) >= 128) pr++;
      assert.ok(Math.abs((pr - pl + 1) / k - s.frontPostMoa) * k <= tol, `${name}: the front is ${s.frontPostMoa} MOA wide (drawn ${((pr - pl + 1) / k).toFixed(2)})`);
      // the hole: up the middle from just over the front's top, clear to the ring's edge, which is half dark at the aperture's radius
      const ap = s.apertures ? s.apertures[0].apertureMoa : s.apertureMoa;
      let edge = c - 2; while (at(c, edge) < 128 && edge > 0) edge--;
      assert.ok(Math.abs((c - edge) / k - ap / 2) <= Math.max(tol / k, ap * 0.06), `${name}: the hole is the data's ${ap} MOA across (drawn ${((2 * (c - edge)) / k).toFixed(2)})`);
      if (s.rearBody) {
        const B = s.rearBody, blur = 0.009 * size, top = c - B.topAboveMoa * k;
        // nothing above the housing: a row three blurs over its top, across the leaf's width and beyond, is clear
        for (let x = c - (B.widthMoa / 2 + 20) * k; x <= c + (B.widthMoa / 2 + 20) * k; x++) assert.ok(at(x, top - 3 * blur) < 40, `${name}: nothing drawn over the housing (x ${((x - c) / k).toFixed(1)} MOA)`);
        // the housing's top is half painted at its figure's height: no taller than drawn, and no shorter
        let t = top - 3 * blur; while (at(c, t) < 128 && t < c) t++;
        assert.ok(Math.abs(t - top) <= Math.max(tol, 0.3 * blur), `${name}: the housing's top is ${B.topAboveMoa} MOA over the aim (drawn ${((c - t) / k).toFixed(2)})`);
        // the world beside the housing, above the leaf's shoulders: not a box
        for (const sx of [-1, 1]) assert.ok(at(c + sx * (B.topAboveMoa + 3 * blur / k + 4) * k, c - B.topAboveMoa * 0.4 * k) < 40, `${name}: the world shows beside the housing (${sx < 0 ? 'left' : 'right'})`);
        // the leaf's shoulders: solid steel across the leaf's width just under them
        assert.ok(at(c - (B.widthMoa / 2 - 12) * k, c + (B.shoulderBelowMoa + 12) * k) > 200 && at(c + (B.widthMoa / 2 - 12) * k, c + (B.shoulderBelowMoa + 12) * k) > 200, `${name}: the leaf stands the data's width under its shoulders`);
        // the ball's stem is hidden below the hole: the housing's own shade, the same down the middle as beside it
        for (let y = c + ((ap / 2) * 1.25 + 4) * k + 2 * blur; y < c + (B.topAboveMoa - 4) * k; y += 2) {
          // across the stem's width, every pixel the housing's own shade on that row (a pure up-and-down shading)
          let worst = 0; for (let x = c - 3 * k; x <= c + 3 * k; x++) worst = Math.max(worst, Math.abs(lum(x, y) - lum(c + 10 * k, y)));
          assert.ok(worst <= 2, `${name}: no stem below the hole (${((y - c) / k).toFixed(1)} MOA down: off the housing's shade by ${worst})`);
        }
      } else {
        const e = s.frontEars, b = s.frontBase, earX = (e.gapMoa / 2 + e.widthMoa / 2) * k, earFoot = c + (e.heightMoa - e.topAboveMoa) * k;
        // outside the hole the rear sight lays its shade (alpha 247, 97%) over the view; where the front stands under it the
        // pixel is fully painted (255), so the front's parts are read through the rear by their alpha
        const under = (x, y) => at(x, y) >= 253, shadeOnly = (x, y) => at(x, y) <= 250 && at(x, y) >= 200;
        // the post below the hole is under the rear's shade: as dark as the shade beside it
        for (let y = c + ((ap / 2) * 1.25 + 6) * k; y < size; y += 3) assert.ok(lum(c, y) <= lum(c + (e.gapMoa / 2 - 10) * k, y) + 3, `${name}: the post is hidden below the hole (${((y - c) / k).toFixed(1)} MOA down)`);
        for (const sx of [-1, 1]) {
          const x = c + sx * earX;
          // the guard's top at its figure
          assert.ok(shadeOnly(x, c - (e.topAboveMoa + 4) * k) && under(x, c - (e.topAboveMoa - 4) * k), `${name}: the ${sx < 0 ? 'left' : 'right'} guard's top is ${e.topAboveMoa} MOA over the aim`);
          // between the guard and the post, nothing down to the guard's foot; the base under it
          const gx = c + sx * (e.gapMoa / 2 - 12) * k;
          if (earFoot - 6 * k < size) assert.ok(shadeOnly(gx, earFoot - 6 * k), `${name}: nothing between the ${sx < 0 ? 'left' : 'right'} guard and the post above the guard's foot`);
          if (earFoot + 6 * k < size) assert.ok(under(gx, earFoot + 6 * k), `${name}: the base stands under the guards' foot`);
          // outside the base nothing runs to the foot of the view
          for (let y = c - (e.topAboveMoa + 4) * k; y < Math.min(size, c + (e.heightMoa - e.topAboveMoa + b.heightMoa) * k); y += 3) assert.ok(shadeOnly(c + sx * ((b.widthMoa / 2 + 6) * k), y), `${name}: nothing beside the base (${((y - c) / k).toFixed(1)} MOA down)`);
        }
      }
    }
    assert.deepStrictEqual(errors, [], 'no errors on the page');
    await context.close();
  });
}
