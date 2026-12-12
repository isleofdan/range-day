'use strict';
// range-day-twenty-six: the automatic target pick and the firing line held sideways. In a real browser, signing in through the
// form; the aim is set through the line's own door (RangeDayLine.setHold), as a drag or a tilt sets it, and the line's own frame
// loop does the picking. The controller is the made-up pad of test/pad.test.js, answered through the browser's own list of pads.
//   npm test

const test = require('node:test');
const assert = require('node:assert');
const { spawn } = require('node:child_process');
const { existsSync } = require('node:fs');
const path = require('node:path');
const P = require('../public/pad.js');
const { flat } = require('../lib/data').load();

const root = path.join(__dirname, '..');
const PORT = Number(process.env.TEST_PORT || 8993);
const PASS = 'open sesame';
const base = `http://127.0.0.1:${PORT}`;
let browser = null, server = null, chromium = null;
try { ({ chromium } = require('playwright')); if (!existsSync(chromium.executablePath())) chromium = null; } catch { chromium = null; }
const skip = chromium ? false : "Playwright's browser is missing on this machine; the Checks workflow runs these";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function up() { for (let i = 0; i < 100; i++) { try { await fetch(`${base}/alive`); return; } catch { await wait(50); } } throw new Error('server never answered'); }

const FAKE_PAD = () => {
  window.__pad = null;
  Object.defineProperty(Navigator.prototype, 'getGamepads', { configurable: true, value() { return window.__pad ? [{ id: 'Made-up pad (STANDARD GAMEPAD)', index: 0, connected: true, mapping: 'standard', timestamp: performance.now(), axes: [0, 0, 0, 0], buttons: window.__pad.map((v) => ({ pressed: v > 0.5, touched: v > 0, value: v })) }] : [null, null, null, null]; } });
};
async function signedIn(viewport) {
  const vp = viewport || { width: 412, height: 915 };
  const small = Math.min(vp.width, vp.height) < 900;
  const context = await browser.newContext({ viewport: vp, deviceScaleFactor: 1, isMobile: small, hasTouch: small });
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
const frames = (page, n) => page.evaluate((n) => new Promise((done) => { let i = 0; const f = () => (++i >= n ? done() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n || 3);
async function setPad(page, buttons) {
  await page.evaluate((b) => { if (b === null) { window.__pad = null; return; } const v = Array(17).fill(0); for (const [i, x] of Object.entries(b)) v[i] = x; window.__pad = v; }, buttons);
  await frames(page, 3);
}
const q = (courseId, rifleId) => { const r = flat.rifles[rifleId]; return `/line?view=sight&course=${courseId}&rifle=${rifleId}&sight=${r.sights[0]}&load=${r.loads[0]}`; };
const VEPR = '/line?view=sight&course=cta-piru&rifle=molot-vepr-54r&sight=utg-bugbuster-3-9x32&load=sb-174-hpbt';
const PISTOL = Object.keys(flat.rifles).find((id) => flat.rifles[id] && flat.rifles[id].kind === 'pistol');
async function line(page, address) {
  // an open day with shots wins over the address (public/game.js enterDay): each line here starts a fresh day
  await page.evaluate(() => { localStorage.removeItem('range-day:day:open'); localStorage.removeItem('range-day:day:packed'); });
  await page.goto(`${base}${address}`, { timeout: 120000 });
  await page.waitForFunction(() => window.RangeDayLine && (RangeDayLine.scene || RangeDayLine.sceneFailed || (!RangeDayLine.sceneLoading && RangeDayLine.picture === 'plain')), null, { timeout: 120000 });
  await page.evaluate(() => RangeDayLine.setSteady(true)); // the aim's wander at its calmest, so a hold on a target's center stays on it
}
// Two targets other than the chosen one whose areas hold their own centers alone (the aim on each center picks that one), and a
// place well above every target where the aim picks none.
async function spots(page) {
  return page.evaluate(() => {
    const L = RangeDayLine, was = L.hold, own = [];
    for (const t of L.targets) {
      if (t.key === L.target.key) continue;
      const at = L.targetAt(t.key); L.setHold(at.up, at.right);
      if (L.aimedTarget === t.key) own.push({ key: t.key, yards: t.yards, kind: t.kind, up: at.up, right: at.right });
    }
    let sky = null;
    for (const up of [60, 120, 240, -400]) { L.setHold(up, 0); if (L.aimedTarget === null) { sky = { up, right: 0 }; break; } }
    L.setHold(was.up, was.right);
    return { own, sky };
  });
}
// Waits for the line's clock (the frame loop's own time) to pass ms of wall time: the line's clock never runs faster than the wall's.
const hold = (page, up, right) => page.evaluate(([u, r]) => RangeDayLine.setHold(u, r), [up, right]);

test.before(async () => {
  if (skip) return;
  server = spawn('node', ['server.js'], { cwd: root, env: { ...process.env, PORT: String(PORT), APP_PASSWORD: PASS, COOKIE_SECRET: 'x'.repeat(64), COOKIE_INSECURE: '1', SENTRY_DSN: '' }, stdio: ['ignore', 'ignore', 'inherit'] });
  await up();
  browser = await chromium.launch();
});
test.after(async () => { if (browser) await browser.close(); if (server) server.kill(); });

test('range-day-twenty-six step 3: on both courses, rifle and pistol, the aim settled on another target for the dwell makes it the chosen target, the view not moving; the picker, the tag in the view and the book\'s line follow', { skip }, async () => {
  const { page, context, errors } = await signedIn();
  for (const [course, gun] of [['cta-piru', 'molot-vepr-54r'], ['angeles-sylmar', 'molot-vepr-54r'], ['cta-piru', PISTOL], ['angeles-sylmar', PISTOL]]) {
    await line(page, q(course, gun));
    const start = await page.evaluate(() => RangeDayLine.target.key);
    assert.equal(await page.evaluate(() => RangeDayLine.pickedBy), null);
    const { own } = await spots(page);
    assert.ok(own.length >= 1, `${course}, ${gun}: a target the aim can settle on`);
    const to = own[0];
    await hold(page, to.up, to.right);
    // the aim is on it, but not yet for the dwell: the chosen target stands
    assert.equal(await page.evaluate(() => RangeDayLine.target.key), start, `${course}, ${gun}: not before the dwell`);
    await page.waitForFunction((k) => RangeDayLine.target.key === k, to.key, { timeout: 5000 });
    const after = await page.evaluate(() => ({ key: RangeDayLine.target.key, by: RangeDayLine.pickedBy, hold: RangeDayLine.hold, plate: document.getElementById('plate').value, tag: document.getElementById('target-tag').textContent, tagShown: !document.getElementById('target-tag').hidden, book: document.getElementById('book-line').textContent }));
    assert.equal(after.by, 'aim');
    assert.equal(after.plate, to.key, 'the picker shows the target the aim picked');
    // the view stays where it pointed: the hold is now counted from the new target's center, where the aim was
    assert.ok(Math.abs(after.hold.up) < 1e-6 && Math.abs(after.hold.right) < 1e-6, `${course}, ${gun}: hold ${JSON.stringify(after.hold)} from the new target`);
    assert.ok(after.tagShown);
    assert.equal(after.tag, `${to.yards} yards ${to.kind} · by aim`);
    if (to.kind === 'steel') assert.match(after.book, new RegExp(`${to.yards} yards`), 'the book\'s line is for the target picked');
  }
  assert.deepEqual(errors, []);
  await context.close();
});

test('range-day-twenty-six step 3: a sweep across targets, each crossed in under the dwell, changes nothing; a hold off every target (holding over) keeps the target chosen', { skip }, async () => {
  const { page, context, errors } = await signedIn();
  await line(page, VEPR);
  const start = await page.evaluate(() => RangeDayLine.target.key);
  const { own, sky } = await spots(page);
  assert.ok(own.length >= 2 && sky, 'two targets to sweep across and a place on none');
  // record the chosen target every frame while the sweep runs
  await page.evaluate(() => { window.__keys = new Set(); const f = () => { window.__keys.add(RangeDayLine.target.key); if (window.__keys) requestAnimationFrame(f); }; requestAnimationFrame(f); });
  const dwellMs = (await page.evaluate(() => RangeDayLine.autoDwellS)) * 1000;
  for (const s of [own[0], own[1], own[0], own[1]]) { await hold(page, s.up, s.right); await wait(dwellMs * 0.4); }
  await hold(page, sky.up, sky.right);
  await wait(dwellMs * 3);
  const keys = await page.evaluate(() => [...window.__keys]);
  assert.deepEqual(keys, [start], 'the chosen target never changed during the sweep');
  assert.equal(await page.evaluate(() => RangeDayLine.pickedBy), null);
  assert.deepEqual(errors, []);
  await context.close();
});

test('range-day-twenty-six step 3: a shot fired after the dwell records against the target the aim picked, and a pistol\'s running shot timer counts it; the shot lands where the engine says for that target', { skip }, async () => {
  const { page, context, errors } = await signedIn();
  for (const gun of ['molot-vepr-54r', PISTOL]) {
    await line(page, q('cta-piru', gun));
    const { own } = await spots(page);
    const to = own[0];
    if (gun === PISTOL) await page.click('#timer');
    await hold(page, to.up, to.right);
    await page.waitForFunction((k) => RangeDayLine.target.key === k, to.key, { timeout: 5000 });
    const before = await page.evaluate(() => RangeDayLine.log.length);
    await page.evaluate(() => RangeDayLine.fire(7));
    await page.waitForFunction((n) => RangeDayLine.log.length > n, before, { timeout: 30000 });
    const r = await page.evaluate(() => ({ shot: RangeDayLine.day.shots[RangeDayLine.day.shots.length - 1], input: RangeDayLine.lastShotInput, timer: RangeDayLine.timer }));
    assert.equal(r.shot.targetKey, to.key, `${gun}: the shot is recorded against the target picked`);
    assert.equal(r.shot.yards, to.yards);
    assert.equal(r.shot.target, to.kind);
    assert.equal(r.input.targetYards, to.yards, 'the engine was given the picked target\'s distance');
    if (gun === PISTOL) assert.deepEqual(r.timer[r.timer.length - 1].shots, [r.shot.n], 'the running timer counted the shot');
  }
  assert.deepEqual(errors, []);
  await context.close();
});

test('range-day-twenty-six step 3: a pick by hand (the picker or the controller\'s bumper) overrides the aim\'s pick and stands until the aim settles on another target', { skip }, async () => {
  const { page, context, errors } = await signedIn();
  await line(page, VEPR);
  const { own } = await spots(page);
  const to = own[0];
  await hold(page, to.up, to.right);
  await page.waitForFunction((k) => RangeDayLine.target.key === k, to.key, { timeout: 5000 });
  // by the picker: the view jumps onto the target picked, as it always has
  const other = (await page.evaluate(() => RangeDayLine.targets.map((t) => t.key))).find((k) => k !== to.key);
  await page.selectOption('#plate', other);
  await wait(1500);
  let s = await page.evaluate(() => ({ key: RangeDayLine.target.key, by: RangeDayLine.pickedBy, hold: RangeDayLine.hold, tag: document.getElementById('target-tag').textContent }));
  assert.equal(s.key, other, 'the hand\'s pick stands while the aim stays on it');
  assert.equal(s.by, 'hand');
  assert.deepEqual(s.hold, { up: 0, right: 0 });
  assert.match(s.tag, / · picked$/);
  // by the controller's right bumper: the next target in the picker
  await setPad(page, {});
  const keys = await page.evaluate(() => RangeDayLine.targets.map((t) => t.key));
  const want = keys[Math.min(keys.length - 1, keys.indexOf(other) + 1)];
  await setPad(page, { [P.B.next]: 1 });
  await setPad(page, {});
  await wait(1500);
  s = await page.evaluate(() => ({ key: RangeDayLine.target.key, by: RangeDayLine.pickedBy }));
  assert.equal(s.key, want);
  assert.equal(s.by, 'hand');
  // then the aim settles elsewhere: the aim's pick takes over again
  const { own: again } = await spots(page);
  await hold(page, again[0].up, again[0].right);
  await page.waitForFunction((k) => RangeDayLine.target.key === k, again[0].key, { timeout: 5000 });
  assert.equal(await page.evaluate(() => RangeDayLine.pickedBy), 'aim');
  await setPad(page, null);
  assert.deepEqual(errors, []);
  await context.close();
});

test('range-day-twenty-six step 3: at the spotting scope nothing is picked by aim', { skip }, async () => {
  const { page, context, errors } = await signedIn();
  await line(page, VEPR);
  const start = await page.evaluate(() => RangeDayLine.target.key);
  const { own } = await spots(page);
  await page.evaluate(() => RangeDayLine.setSpotting(true));
  await page.evaluate((s) => RangeDayLine.setSpotAim(s.up, s.right), own[0]);
  await wait(1500);
  assert.equal(await page.evaluate(() => RangeDayLine.target.key), start);
  assert.deepEqual(errors, []);
  await context.close();
});

test('range-day-twenty-six step 2: held sideways (915 x 412) the view takes the screen\'s height, Steady and Fire stand beside it, the knobs and the target are on screen, nothing scrolls sideways; dragging aims; turning the phone keeps the hold and the day', { skip }, async () => {
  const { page, context, errors } = await signedIn({ width: 915, height: 412 });
  await line(page, VEPR);
  await page.evaluate(() => RangeDayLine.setSteady(false));
  const box = (sel) => page.evaluate((s) => { const r = document.querySelector(s).getBoundingClientRect(); return { left: r.left, top: r.top, right: r.right, bottom: r.bottom, w: r.width, h: r.height }; }, sel);
  const within = (b, what) => assert.ok(b.left >= 0 && b.top >= 0 && b.right <= 915 && b.bottom <= 412 && b.w > 0 && b.h > 0, `${what} on screen: ${JSON.stringify(b)}`);
  const apart = (a, b, what) => assert.ok(a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top, `${what} do not overlap`);
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 915, 'no sideways scroll');
  const view = await box('#view'), steady = await box('#steady'), fire = await box('#fire');
  within(view, 'the view'); within(steady, 'Steady'); within(fire, 'Fire');
  assert.ok(view.h >= 412 - 14, `the view is ${view.h} px tall`);
  assert.ok(steady.h <= 52 && fire.h <= 52, `Steady and Fire are small, for a touch beside the controller: ${steady.h}, ${fire.h} px`);
  assert.ok(steady.right <= view.left && fire.left >= view.right, 'Steady left of the view, Fire right of it');
  for (const id of ['el-down', 'el-up', 'el-down-moa', 'el-up-moa', 'wd-left', 'wd-right', 'wd-left-moa', 'wd-right-moa', 'plate', 'target-tag', 'line-head', 'aim-mode', 'spotting', 'book-line', 'result']) {
    const b = await box(`#${id}`); within(b, id); apart(b, steady, `${id} and Steady`); apart(b, fire, `${id} and Fire`);
    if (id !== 'target-tag') apart(b, view, `${id} and the view`);
  }
  // every knob button shows its whole label
  assert.deepEqual(await page.evaluate(() => [...document.querySelectorAll('.strip .knob .btn')].filter((b) => b.scrollWidth > b.clientWidth + 1).map((b) => b.id)), []);
  // a drag on the view moves the hold, as upright
  const h0 = await page.evaluate(() => RangeDayLine.hold);
  await page.mouse.move(view.left + 200, view.top + 200); await page.mouse.down(); await page.mouse.move(view.left + 160, view.top + 240, { steps: 5 }); await page.mouse.up();
  const h1 = await page.evaluate(() => RangeDayLine.hold);
  assert.ok(h1.right > h0.right && h1.up > h0.up, `the drag moved the hold: ${JSON.stringify(h0)} to ${JSON.stringify(h1)}`);
  // Steady and Fire by touch, sideways
  await page.dispatchEvent('#steady', 'pointerdown', { pointerId: 3, button: 0, pointerType: 'touch' });
  assert.equal(await page.evaluate(() => RangeDayLine.steady), true);
  // range-day-thirty-one: Steady held through the shot (a short tap on it with no shot lifts the head out of the sight)
  const n0 = await page.evaluate(() => RangeDayLine.log.length);
  await page.dispatchEvent('#fire', 'pointerdown', { pointerId: 4, button: 0, pointerType: 'touch' });
  await page.waitForFunction((n) => RangeDayLine.log.length > n, n0, { timeout: 30000 });
  await page.dispatchEvent('#steady', 'pointerup', { pointerId: 3, button: 0, pointerType: 'touch' });
  // turning the phone upright mid-day: the hold and the day's shots stay; the view fits the upright screen
  const held = await page.evaluate(() => RangeDayLine.hold), shots = await page.evaluate(() => RangeDayLine.day.shots.length);
  await page.setViewportSize({ width: 412, height: 915 });
  await frames(page, 5);
  const upright = await page.evaluate(() => ({ hold: RangeDayLine.hold, shots: RangeDayLine.day.shots.length, log: RangeDayLine.log.length, view: document.getElementById('view').getBoundingClientRect().width }));
  assert.ok(Math.abs(upright.hold.up - held.up) < 1e-9 && Math.abs(upright.hold.right - held.right) < 1e-9, 'the hold kept');
  assert.equal(upright.shots, shots); assert.equal(upright.log, n0 + 1);
  assert.ok(upright.view > 300 && upright.view <= 412, `upright the view is ${upright.view} px wide`);
  await page.setViewportSize({ width: 915, height: 412 });
  await frames(page, 5);
  assert.ok((await box('#view')).h >= 412 - 14, 'sideways again, the view takes the height again');
  assert.deepEqual(errors, []);
  await context.close();
});

test('range-day-twenty-six step 2: held sideways at the sizes of real phones (800 x 330 is an estimate of Dan\'s with the browser\'s bars, read from his screenshot, not measured), on every gun, sight and course, in tilt mode with Center shown, fresh and with the box spent: nothing on the page stands under Steady or Fire, Open another box stands clear and whole (and Back to the rifle, at the spotting scope), the shot\'s line shows no sliver of a third line, no knob, Steady or Fire label is cut, nothing scrolls sideways', { skip }, async () => {
  for (const [width, height] of [[800, 330], [740, 340], [915, 412]]) {
    const { page, context, errors } = await signedIn({ width, height });
    const bad = [];
    for (const id of Object.keys(flat.rifles)) {
      const r = flat.rifles[id]; if (!r || !r.sights) continue;
      for (const sight of Array.isArray(r.sights) ? r.sights : Object.keys(r.sights)) for (const course of ['cta-piru', 'angeles-sylmar']) {
        await page.evaluate(() => { localStorage.removeItem('range-day:day:open'); localStorage.setItem('range-day:picture', JSON.stringify('plain')); });
        await page.goto(`${base}/line?view=sight&course=${course}&rifle=${id}&sight=${sight}&load=${r.loads[0]}`);
        await page.waitForFunction(() => window.RangeDayLine);
        await page.evaluate(() => { document.getElementById('aim-center').hidden = false; });
        await frames(page, 2);
        for (const state of ['fresh', 'box empty', 'scope, box empty']) {
        if (state === 'box empty') {
          // range-day-twenty-six-b (Dan's phone, 8 Dec 2026): a spent box put "Open another box" under Steady. The empty box as the page
          // shows it: its button shown, Fire spent, the line holding the longest sentence it carries.
          await page.evaluate(() => { document.getElementById('another-box-row').hidden = false; document.getElementById('fire').classList.add('spent'); document.getElementById('result').textContent = 'Hit at 200 yards, 3.3 in high from the center. The ring would score a 9. The box of 20 is empty. Open another box to go on, or pack up; the day\'s page has every shot.'; });
          await frames(page, 2);
        }
        if (state === 'scope, box empty') { await page.click('#spotting'); await frames(page, 2); }
        const res = await page.evaluate((state) => {
          const b = (s) => document.querySelector(s).getBoundingClientRect(); const st = b('#steady'), fi = b('#fire');
          const under = [...document.querySelectorAll('.reach .head, .reach .pick > :not([hidden]), .reach .slot, .reach .strip .knob')].filter((e) => { const r = e.getBoundingClientRect(); return r.height > 0 && r.bottom > Math.min(st.top, fi.top) - 1; }).map((e) => e.id || e.className);
          const cut = [...document.querySelectorAll('.strip .knob .btn, #fire, #steady, .headrow .btn')].filter((x) => x.offsetParent && x.scrollWidth > x.clientWidth + 1).map((x) => x.id);
          // the shot's line shows two whole lines and no sliver of a third
          const r = document.getElementById('result'), cs = getComputedStyle(r), lh = parseFloat(cs.lineHeight);
          const inner = r.clientHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
          const sliver = !r.classList.contains('open') && inner > 2 * lh + 1;
          let another = 'n/a';
          if (state !== 'fresh') {
            const which = state === 'box empty' ? 'another-box' : 'back-to-rifle';
            const a = b('#' + which); const hit = document.elementFromPoint(a.left + a.width / 2, a.top + a.height / 2);
            const el = document.getElementById(which);
            another = a.width > 0 && (hit === el || el.contains(hit)) && a.bottom <= innerHeight && el.scrollWidth <= el.clientWidth + 1 ? 'ok' : `${which} covered or cut`;
          }
          return { wide: document.documentElement.scrollWidth > innerWidth, under, cut, sliver, another };
        }, state);
        if (res.wide || res.under.length || res.cut.length || res.sliver || (res.another !== 'n/a' && res.another !== 'ok')) bad.push({ id, sight, course, state, ...res });
        }
      }
    }
    assert.deepEqual(bad, [], `${width} x ${height}`);
    assert.deepEqual(errors, []);
    await context.close();
  }
});

// range-day-twenty-six-b (8 Dec 2026): the size test above checked the states it listed, and Dan's spent box was not one of them.
// This one lists no states of its own: on every gun and course it opens the line fresh and with the box spent (the stored day read
// back with no rounds left, as a real day ends), and in each it presses, in turn, every switch the page shows beside the view (the
// way of aiming, the spotting scope, the magnifier, the aperture, the shot timer: whatever that gun has), and checks every control
// then visible can be touched where it stands: none under another, none off the screen.
test('range-day-twenty-six-b: sideways, upright and on a computer, fresh and with the box spent, with each switch beside the view pressed in turn, every visible control can be touched (none under another, none off the screen)', { skip }, async () => {
  for (const [width, height] of [[800, 330], [740, 340], [915, 412], [412, 915], [1280, 800]]) {
    const { page, context, errors } = await signedIn({ width, height });
    const bad = [];
    for (const id of Object.keys(flat.rifles)) {
      const r = flat.rifles[id]; if (!r || !r.sights) continue;
      for (const sight of Array.isArray(r.sights) ? r.sights : Object.keys(r.sights)) for (const course of ['cta-piru', 'angeles-sylmar']) for (const spent of [false, true]) {
        await page.evaluate(() => { localStorage.removeItem('range-day:day:open'); localStorage.removeItem('range-day:day:packed'); localStorage.setItem('range-day:picture', JSON.stringify('plain')); });
        const url = `${base}/line?view=sight&course=${course}&rifle=${id}&sight=${sight}&load=${r.loads[0]}`;
        await page.goto(url);
        await page.waitForFunction(() => window.RangeDayLine);
        if (spent) {
          const ok = await page.evaluate(() => { const raw = localStorage.getItem('range-day:day:open'); if (!raw) return false; const d = JSON.parse(raw); d.box.left = 0; localStorage.setItem('range-day:day:open', JSON.stringify(d)); return true; });
          if (!ok) { bad.push(`${id} ${sight} ${course}: no open day stored to spend`); continue; }
          await page.goto(url);
          await page.waitForFunction(() => window.RangeDayLine);
          if (!(await page.isVisible('#another-box'))) { bad.push(`${id} ${sight} ${course}: the spent box shows no Open another box`); continue; }
        }
        await frames(page, 2);
        const found = await page.evaluate(async () => {
          const out = [];
          const wait = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
          const shown = (c) => { if (c.closest('[hidden], .more, .playpanel')) return false; const st = getComputedStyle(c); if (st.visibility === 'hidden' || st.display === 'none') return false; const b = c.getBoundingClientRect(); return b.width > 2 && b.height > 2; };
          const controls = () => [...document.querySelectorAll('.reach button, .reach select, .reach input[type=range], .reach header a, header.bar a, .firebar button')].filter(shown);
          const touchable = (c) => { const b = c.getBoundingClientRect(); if (b.bottom > innerHeight + 1 || b.right > innerWidth + 1 || b.top < -1 || b.left < -1) return false; const hit = document.elementFromPoint(b.left + b.width / 2, b.top + b.height / 2); return Boolean(hit) && (hit === c || c.contains(hit) || (c.labels && [...c.labels].some((l) => l.contains(hit)))); };
          const look = (where) => { for (const c of controls()) if (!touchable(c)) out.push(`${where}: ${c.id || c.textContent.trim().slice(0, 24)} cannot be touched`); };
          look('as it opens');
          const switches = [...document.querySelectorAll('.reach .headrow button:not(#line-head), .reach .pick .glass > button')].filter(shown); // the short line opens its description over the page by design; a second tap closes it
          for (const sw of switches) {
            const name = sw.id || sw.textContent.trim().slice(0, 24);
            sw.click(); await wait(); await wait();
            look(`${name} pressed`);
            const back = document.getElementById('back-to-rifle');
            if (sw.id === 'spotting' && back && !back.hidden) back.click(); else if (shown(sw)) sw.click();
            await wait(); await wait();
          }
          return out;
        });
        for (const f of found) bad.push(`${id} ${sight} ${course}${spent ? ' spent' : ''}: ${f}`);
      }
    }
    assert.deepEqual([...new Set(bad)], [], `${width} x ${height}`);
    assert.deepEqual(errors, []);
    await context.close();
  }
});
