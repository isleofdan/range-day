'use strict';
// range-day-thirty-one: the firing line's wide view (head up over the rifle, looked around by drag, tilt and the right stick; a tap
// on Steady down behind the sight and a short tap back up), the moving steel (met where it stands when the bullet arrives), and the
// two XDs (a 3 in subcompact and a 5 in full size, each load's speed worked out for its own barrel). In a real browser, signing in
// through the form.
//   npm test

const test = require('node:test');
const assert = require('node:assert');
const { spawn } = require('node:child_process');
const { existsSync } = require('node:fs');
const path = require('node:path');
const MV = require('../public/mover.js');
const P = require('../public/pad.js');
const guns = require('../lib/guns');
const { raw } = require('../lib/data').load();

const root = path.join(__dirname, '..');
const PORT = Number(process.env.TEST_PORT || 8977);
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
async function line(page, address) {
  await page.evaluate(() => { localStorage.removeItem('range-day:day:open'); localStorage.removeItem('range-day:day:packed'); });
  await page.goto(`${base}${address}`, { timeout: 120000 });
  await page.waitForFunction(() => window.RangeDayLine && (RangeDayLine.scene || RangeDayLine.sceneFailed || (!RangeDayLine.sceneLoading && RangeDayLine.picture === 'plain')), null, { timeout: 120000 });
}
const AR = 'rifle=bcm-ar15&load=imi-m193';

test.before(async () => {
  if (skip) return;
  server = spawn('node', ['server.js'], { cwd: root, env: { ...process.env, PORT: String(PORT), APP_PASSWORD: PASS, COOKIE_SECRET: 'x'.repeat(64), COOKIE_INSECURE: '1', SENTRY_DSN: '' }, stdio: ['ignore', 'ignore', 'inherit'] });
  await up();
  browser = await chromium.launch();
});
test.after(async () => { if (browser) await browser.close(); if (server) server.kill(); });

test('range-day-thirty-one: a mover runs its track end to end at its speed and turns back, its height following the track\'s slope', () => {
  const M = MV.of({ trackFt: 60, mph: 2.5, phase: 0, riseLeftFt: 10, riseRightFt: 14 });
  assert.equal(M.trackYd, 20);
  assert.ok(Math.abs(M.ydPerS - 2.5 * 1760 / 3600) < 1e-12);
  assert.ok(Math.abs(MV.at(M, 0).offYd + 10) < 1e-9, 'starts at the left end');
  assert.ok(Math.abs(MV.at(M, M.periodS / 2).offYd - 10) < 1e-9, 'at the right end half a round trip later');
  assert.ok(Math.abs(MV.at(M, M.periodS).offYd + 10) < 1e-9, 'back at the left end');
  const a = MV.at(M, 2), b = MV.at(M, 3);
  assert.ok(Math.abs(b.offYd - a.offYd - M.ydPerS) < 1e-9, 'a second\'s run is its speed');
  assert.equal(a.dir, 1); assert.equal(MV.at(M, M.periodS * 0.75).dir, -1);
  assert.ok(Math.abs(MV.at(M, 0).riseFt - 10) < 1e-9 && Math.abs(MV.at(M, M.periodS / 2).riseFt - 14) < 1e-9);
  for (let t = -50; t < 200; t += 0.37) { const o = MV.at(M, t).offYd; assert.ok(o >= -10 - 1e-9 && o <= 10 + 1e-9); }
});

test('range-day-thirty-one: every mover in the data carries its sourced speed and size, on both courses', () => {
  for (const id of ['cta-piru', 'angeles-sylmar']) {
    const ms = raw.courses[id].movers;
    assert.ok(Array.isArray(ms) && ms.length >= 2, `${id}: movers`);
    for (const m of ms) {
      for (const k of ['yards', 'lateralYd', 'trackFt', 'mph', 'widthIn', 'heightIn', 'riseLeftFt', 'riseRightFt']) assert.ok(m[k] && (m[k].source || m[k].estimate), `${id} ${m.yards && m.yards.value} yd: ${k} has its source or basis`);
      const mph = m.mph.value; assert.ok(mph >= 2 && mph <= 3, `${mph} mph, within the published 2 to 3 mph`);
    }
  }
});

test('range-day-thirty-one: the two XDs are a 3 in subcompact and a 5 in full size with 10-round magazines, each load\'s speed the maker\'s 4 in figure moved 81 fps an inch', () => {
  const r = guns.fromFiles();
  const sub = r['springfield-xd-1'], full = r['springfield-xd-2'];
  assert.equal(sub.name, 'Springfield XD 3 in subcompact'); assert.equal(full.name, 'Springfield XD 5 in full size (Tactical)');
  assert.equal(sub.barrelIn, 3); assert.equal(full.barrelIn, 5);
  assert.equal(sub.magazineRounds, 10); assert.equal(full.magazineRounds, 10);
  assert.match(raw.rifles['springfield-xd-1'].barrelIn.source.url, /springfield-armory\.com.*sub-compact/);
  assert.match(raw.rifles['springfield-xd-2'].barrelIn.source.url, /springfield-armory\.com.*xd-5-tactical/);
  assert.equal(raw.workbench.fpsPerInch['9mm Luger'].value, 81);
  for (const l of sub.loads) {
    const L = raw.loads[l], maker = L.muzzleFps.value;
    assert.equal(L.makerBarrelIn.value, 4);
    assert.equal(sub.loadFps[l], Math.round(maker - 81), `${l} from 3 in`);
    assert.equal(full.loadFps[l], Math.round(maker + 81), `${l} from 5 in`);
  }
  assert.equal(r['springfield-xds'].loadFps, undefined, 'the XD-S keeps the maker\'s speeds, as before');
});

test('range-day-thirty-one: the line opens in the wide view; drag, tilt and the right stick turn the eyes; Fire waits for Steady; a tap on Steady gets down behind the sight where the eyes looked, a short tap comes back up, a hold stays down', { skip }, async () => {
  const { page, context, errors } = await signedIn();
  await line(page, `/line?course=cta-piru&${AR}`);
  assert.equal(await page.evaluate(() => RangeDayLine.wide), true, 'opens in the wide view');
  assert.ok((await page.evaluate(() => RangeDayLine.fovMoa)) > 60 * 60, 'the eyes\' own field, over 60 degrees');
  // Fire with the head up shoots nothing
  await page.click('#fire'); await frames(page, 2);
  assert.equal(await page.evaluate(() => RangeDayLine.log.length), 0, 'no shot with the head up');
  assert.match(await page.textContent('#result'), /Steady/);
  // drag: the eyes follow the finger (dragging left looks right)
  const box = await page.locator('#view').boundingBox(), cx = box.x + box.width / 2, cy = box.y + box.height / 2;
  const before = await page.evaluate(() => RangeDayLine.look);
  await page.mouse.move(cx, cy); await page.mouse.down(); await page.mouse.move(cx - 80, cy + 40, { steps: 4 }); await page.mouse.up();
  const dragged = await page.evaluate(() => RangeDayLine.look);
  assert.ok(dragged.right > before.right + 300, `drag left looks right: ${before.right} → ${dragged.right}`);
  assert.ok(dragged.up > before.up + 100, `drag down looks up: ${before.up} → ${dragged.up}`);
  // the right stick turns the eyes at the walking view's rate
  await page.evaluate(() => { window.__pad = Array(17).fill(0); window.__axes = [0, 0, 1, 0]; });
  await wait(400);
  await page.evaluate(() => { window.__axes = [0, 0, 0, 0]; });
  await frames(page, 2);
  const sticked = await page.evaluate(() => RangeDayLine.look);
  assert.ok(sticked.right > dragged.right + 600, `right stick looks right: ${dragged.right} → ${sticked.right}`);
  // tilt: the phone turned looks the same way
  await page.evaluate(() => RangeDayLine.setAimMode('tilt'));
  await page.evaluate(() => { for (let i = 0; i < 6; i++) RangeDayLine.feedOrientation(0, 90, 0, performance.now() + i); });
  await wait(700);
  const tilt0 = await page.evaluate(() => RangeDayLine.look);
  await page.evaluate(() => { for (let i = 0; i < 6; i++) RangeDayLine.feedOrientation(10, 90, 0, performance.now() + i); });
  await frames(page, 3);
  const tilt1 = await page.evaluate(() => RangeDayLine.look);
  assert.ok(Math.hypot(tilt1.right - tilt0.right, tilt1.up - tilt0.up) > 200, `tilting the phone 10 degrees turns the eyes: ${JSON.stringify(tilt0)} → ${JSON.stringify(tilt1)}`);
  await page.evaluate(() => RangeDayLine.setAimMode('drag'));
  // look at the 300-yard plate and tap Steady: down behind the sight, on it, pointing where the eyes looked
  await page.evaluate(() => { const t = RangeDayLine.targets.find((x) => x.key === '300') || RangeDayLine.targets.find((x) => /^\d/.test(x.key) && x.key !== RangeDayLine.target.key); const at = RangeDayLine.targetAt(t.key); RangeDayLine.setLook(at.up + 2, at.right - 1); window.__want = t.key; });
  await page.evaluate(() => { window.__pad = null; });
  await frames(page, 2);
  const s = page.locator('#steady');
  // the first tap picks the rifle up into the shoulder: still the wide field, no sight, Fire still waits
  await s.dispatchEvent('pointerdown', { pointerId: 6, isPrimary: true }); await wait(80); await s.dispatchEvent('pointerup', { pointerId: 6, isPrimary: true });
  await frames(page, 2);
  const lean = await page.evaluate(() => ({ wide: RangeDayLine.wide, leaning: RangeDayLine.leaning, fov: RangeDayLine.fovMoa, n: RangeDayLine.log.length }));
  assert.deepEqual([lean.wide, lean.leaning], [true, true], 'the first tap leans in');
  assert.ok(lean.fov > 60 * 60, 'leaning in keeps the eyes\' wide field');
  // in the shoulder Put the rifle down stands where Fire stood (Dan, 13 Dec); the controller's right trigger still fires nothing
  assert.equal(await page.evaluate(() => document.getElementById('fire').classList.contains('away') && !document.getElementById('put-down').hidden), true, 'Put the rifle down where Fire was');
  await page.evaluate(() => RangeDayLine.fire()); await frames(page, 2);
  assert.equal(await page.evaluate(() => RangeDayLine.log.length), lean.n, 'no shot leaning in');
  assert.match(await page.textContent('#result'), /in your shoulder/);
  // the second tap: down behind the sight
  await s.dispatchEvent('pointerdown', { pointerId: 7, isPrimary: true }); await wait(80); await s.dispatchEvent('pointerup', { pointerId: 7, isPrimary: true });
  await frames(page, 2);
  const down = await page.evaluate(() => ({ wide: RangeDayLine.wide, key: RangeDayLine.target.key, want: window.__want, hold: RangeDayLine.hold, fov: RangeDayLine.fovMoa }));
  assert.equal(down.wide, false, 'a tap on Steady gets down behind the sight');
  assert.equal(down.key, down.want, 'onto the target the eyes looked at');
  assert.ok(Math.abs(down.hold.up - 2) < 0.01 && Math.abs(down.hold.right + 1) < 0.01, `pointing where the eyes looked: ${JSON.stringify(down.hold)}`);
  assert.ok(down.fov < 60 * 30, 'the sight\'s own field');
  // held past the tap's length: stays down
  await s.dispatchEvent('pointerdown', { pointerId: 8, isPrimary: true }); await wait(700); await s.dispatchEvent('pointerup', { pointerId: 8, isPrimary: true });
  await frames(page, 2);
  assert.equal(await page.evaluate(() => RangeDayLine.wide), false, 'a held Steady stays behind the sight');
  // a shot fired while Steady is held does not lift the head on release
  await s.dispatchEvent('pointerdown', { pointerId: 9, isPrimary: true }); await page.evaluate(() => RangeDayLine.fire(5)); await s.dispatchEvent('pointerup', { pointerId: 9, isPrimary: true });
  await frames(page, 2);
  assert.equal(await page.evaluate(() => RangeDayLine.wide), false, 'a shot under Steady keeps the head down');
  // a short tap: back up, the eyes where the sight pointed
  const c = await page.evaluate(() => RangeDayLine.hold);
  await s.dispatchEvent('pointerdown', { pointerId: 10, isPrimary: true }); await wait(80); await s.dispatchEvent('pointerup', { pointerId: 10, isPrimary: true });
  await frames(page, 2);
  const back = await page.evaluate(() => ({ wide: RangeDayLine.wide, look: RangeDayLine.look }));
  assert.equal(back.wide, true, 'a short tap behind the sight comes back up');
  assert.equal(await page.evaluate(() => RangeDayLine.leaning), true, 'up off the stock, the rifle still in the shoulder (Dan, 13 Dec: "rather than shouldered")');
  assert.ok(Math.abs(back.look.up - c.up) < 30 && Math.abs(back.look.right - c.right) < 30, `the eyes where the sight pointed: ${JSON.stringify(c)} → ${JSON.stringify(back.look)}`);
  // the left trigger takes the same steps: from the shoulder down behind the sight, and a short pull back up off the stock
  for (const [step, want] of [[1, { wide: false, leaning: false }], [2, { wide: true, leaning: true }]]) {
    await page.evaluate(() => { window.__pad = Array(17).fill(0); window.__pad[6] = 1; });
    await frames(page, 3);
    await page.evaluate(() => { window.__pad[6] = 0; });
    await frames(page, 3);
    assert.deepEqual(await page.evaluate(() => ({ wide: RangeDayLine.wide, leaning: RangeDayLine.leaning })), want, `left trigger pull ${step}`);
  }
  // view=sight opens behind the sight, as every earlier address did
  await line(page, `/line?view=sight&course=angeles-sylmar&${AR}`);
  assert.equal(await page.evaluate(() => RangeDayLine.wide), false);
  await line(page, `/line?course=angeles-sylmar&${AR}`);
  assert.equal(await page.evaluate(() => RangeDayLine.wide), true, 'the second range opens in the wide view too');
  assert.deepEqual(errors, []);
  await context.close();
});

test('range-day-thirty-one (Dan, 12 Dec: "I want the rifle to be visible on the table in front of me"): with the head up the rifle lies on the bench in the 3D picture, leaning in it is in the shoulder (Dan: "leaning in to shoulder it but not yet cheek welding"), behind the sight it is not drawn', { skip }, async () => {
  const { page, context, errors } = await signedIn();
  await page.evaluate(() => localStorage.setItem('range-day:picture', JSON.stringify('light')));
  await line(page, `/line?course=cta-piru&${AR}`);
  if (!(await page.evaluate(() => Boolean(RangeDayLine.scene)))) { await context.close(); return; } // no WebGL here: the plain picture has no bench
  await frames(page, 3);
  assert.equal(await page.evaluate(() => RangeDayLine.scene.benchGunShown), true, 'the rifle on the bench with the head up');
  assert.equal(await page.evaluate(() => RangeDayLine.scene.benchGunPose), 'bench');
  await page.evaluate(() => RangeDayLine.leanIn()); await frames(page, 3);
  assert.deepEqual(await page.evaluate(() => [RangeDayLine.scene.benchGunShown, RangeDayLine.scene.benchGunPose]), [true, 'shoulder'], 'leaning in, the rifle in the shoulder');
  await page.evaluate(() => RangeDayLine.getDown()); await frames(page, 3);
  assert.equal(await page.evaluate(() => RangeDayLine.scene.benchGunShown), false, 'not drawn behind the sight');
  await page.evaluate(() => RangeDayLine.comeUp()); await frames(page, 3);
  assert.deepEqual(await page.evaluate(() => [RangeDayLine.scene.benchGunShown, RangeDayLine.scene.benchGunPose]), [true, 'shoulder'], 'up off the stock, the rifle stays in the shoulder');
  assert.deepEqual(errors.filter((e) => !/WebGL|GPU stall|swiftshader/i.test(e)), []);
  await context.close();
});

test('range-day-thirty-one: a mover is met where it stands when the bullet arrives: at 650 yards a hold on where it is now misses by its run, a hold led by the flight time hits; the automatic pick takes a mover', { skip }, async () => {
  const { page, context, errors } = await signedIn();
  await line(page, `/line?view=sight&course=cta-piru&${AR}`);
  const movers = await page.evaluate(() => RangeDayLine.targets.filter((t) => t.mover).map((t) => ({ key: t.key, yards: t.yards })));
  assert.equal(movers.length, 3);
  const far = movers.find((m) => m.yards === 650);
  assert.ok(far, 'a 650-yard mover');
  await page.evaluate((k) => RangeDayLine.setTarget(k), far.key);
  // wait until the mover is well inside its track, so it keeps running one way for the whole flight
  await page.waitForFunction((k) => { const a = RangeDayLine.moverAim(k, 0), b = RangeDayLine.moverAim(k, 1.6); return Math.abs(a.offYd) < 6 && Math.abs(b.offYd) < 8 && Math.abs(Math.abs(b.offYd - a.offYd) - 1.6 * 2.7 * 1760 / 3600) < 0.01; }, far.key, { timeout: 60000 });
  const r = await page.evaluate((k) => {
    const L = RangeDayLine, SEED = 31;
    // where it is now: the hold on the plate this instant, then the engine's own correction for drop and drift from the same seed
    const now0 = L.moverAim(k, 0); L.setHold(now0.up, now0.right);
    let d = L.dryShot(SEED);
    for (let i = 0; i < 2; i++) { L.setHold(now0.up - d.upIn / d.ipm, now0.right - d.rightIn / d.ipm); d = L.dryShot(SEED); }
    const flight = d.timeS;
    const n0 = L.log.length; L.fire(SEED); L.landAll();
    const atNow = L.log[L.log.length - 1];
    // led by the flight: where it will be when the bullet gets there, with the same correction
    const ahead = L.moverAim(k, flight); const h = L.hold, du = h.up - now0.up, dr = h.right - now0.right;
    L.setHold(ahead.up + du, ahead.right + dr);
    L.fire(SEED); L.landAll();
    const led = L.log[L.log.length - 1];
    return { n: L.log.length - n0, flight, atNow: { hit: atNow.hit, rightIn: atNow.rightIn, upIn: atNow.upIn }, led: { hit: led.hit, rightIn: led.rightIn, upIn: led.upIn }, ipm: d.ipm };
  }, far.key);
  assert.equal(r.n, 2);
  assert.ok(r.flight > 0.6, `a flight of ${r.flight} s`);
  const run = r.flight * 2.7 * 1760 / 3600 * 36;
  assert.equal(r.atNow.hit, false, `aimed at where it is now: ${JSON.stringify(r.atNow)}`);
  assert.ok(Math.abs(Math.abs(r.atNow.rightIn) - run) < 3, `missed by the mover's run in the flight (${run.toFixed(1)} in): ${r.atNow.rightIn.toFixed(1)} in`);
  assert.equal(r.led.hit, true, `led by the flight time: ${JSON.stringify(r.led)}`);
  assert.ok(Math.abs(r.led.rightIn) < 3 && Math.abs(r.led.upIn) < 3);
  // the automatic pick: the aim settled on a mover (followed as it moves) makes it the chosen target
  const near = movers.find((m) => m.yards === 250);
  await page.evaluate(() => RangeDayLine.setTarget(RangeDayLine.targets.find((t) => /^\d/.test(t.key)).key));
  await page.evaluate(() => RangeDayLine.setSteady(true));
  const t0 = Date.now(); let picked = null;
  while (Date.now() - t0 < 8000) {
    await page.evaluate((k) => { const a = RangeDayLine.moverAim(k, 0); RangeDayLine.setHold(a.up, a.right); }, near.key);
    await wait(50);
    picked = await page.evaluate(() => RangeDayLine.target.key);
    if (picked === near.key) break;
  }
  assert.equal(picked, near.key, 'the aim on the mover picks it');
  assert.deepEqual(errors, []);
  await context.close();
});

test('range-day-thirty-one: each renamed XD opens on the line under its new name', { skip }, async () => {
  const { page, context, errors } = await signedIn();
  for (const [id, want] of [['springfield-xd-1', /Springfield XD 3 in subcompact/], ['springfield-xd-2', /Springfield XD 5 in full size \(Tactical\)/]]) {
    await line(page, `/line?view=sight&course=angeles-sylmar&rifle=${id}&load=federal-ae9dp-115`);
    await page.waitForFunction(() => !/Loading/.test(document.getElementById('intro').textContent));
    const text = await page.evaluate(() => document.body.innerText);
    assert.match(text, want, id);
    assert.doesNotMatch(text, /of two/, 'no "first of two" left');
  }
  assert.deepEqual(errors, []);
  await context.close();
});

void P;

// range-day-thirty-one, Dan's phone check (13 Dec 2026): "The second tap on steady doesn't get me into my cheek weld, but a long
// hold of steady does." A real finger's lift sends pointerup and then lostpointercapture; the second release was taken for a new
// short tap behind the sight and lifted the head straight back up. Real touch taps here, not hand-built events.
test('range-day-thirty-one: real finger taps on Steady: the first leans in, the second gets down behind the sight and stays there, a third short one comes back up', { skip }, async () => {
  const { page, context, errors } = await signedIn();
  await line(page, `/line?course=cta-piru&${AR}`);
  const box = await page.locator('#steady').boundingBox(), x = box.x + box.width / 2, y = box.y + box.height / 2;
  const tap = async () => { await page.touchscreen.tap(x, y); await frames(page, 3); await wait(60); return page.evaluate(() => ({ wide: RangeDayLine.wide, leaning: RangeDayLine.leaning })); };
  assert.deepEqual(await tap(), { wide: true, leaning: true }, 'the first tap leans in');
  assert.deepEqual(await tap(), { wide: false, leaning: false }, 'the second tap gets down behind the sight');
  await wait(500); await frames(page, 2);
  assert.equal(await page.evaluate(() => RangeDayLine.wide), false, 'and stays down after the finger lifts');
  assert.deepEqual(await tap(), { wide: true, leaning: true }, 'a third short tap lifts the cheek, the rifle still in the shoulder (Dan, 13 Dec: "Third tap takes me back to the table rather than shouldered")');
  assert.deepEqual(await tap(), { wide: false, leaning: false }, 'and a fourth gets down behind the sight again');
  assert.deepEqual(errors, []);
  await context.close();
});

// The same lesson for the other controls that act on the press (test/real-touch.test.js checks each is tapped by a real finger):
// one real tap on Fire is one shot; one real tap on a knob is one click, not two (the press steps, the click must not).
test('range-day-thirty-one: a real finger tap on Fire is one shot, and on a knob one click', { skip }, async () => {
  const { page, context, errors } = await signedIn();
  await line(page, `/line?view=sight&course=cta-piru&${AR}`);
  const tapAt = async (sel) => { await page.locator(sel).scrollIntoViewIfNeeded(); const b = await page.locator(sel).boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await frames(page, 3); await wait(80); };
  const el0 = await page.evaluate(() => RangeDayLine.setting.elevationClicks);
  await tapAt('#el-up');
  assert.equal(await page.evaluate(() => RangeDayLine.setting.elevationClicks), el0 + 1, 'one tap on the knob is one click up');
  await wait(600); await frames(page, 2);
  assert.equal(await page.evaluate(() => RangeDayLine.setting.elevationClicks), el0 + 1, 'and the lifted finger does not keep turning it');
  const n0 = await page.evaluate(() => RangeDayLine.log.length + RangeDayLine.pending);
  await tapAt('#fire');
  await page.waitForFunction((n) => RangeDayLine.log.length + RangeDayLine.pending > n, n0);
  await wait(400);
  assert.equal(await page.evaluate(() => RangeDayLine.log.length + RangeDayLine.pending), n0 + 1, 'one tap on Fire is one shot');
  assert.equal(await page.evaluate(() => RangeDayLine.wide), false, 'and the eyes stay down behind the sight');
  assert.deepEqual(errors, []);
  await context.close();
});

// Dan, 13 Dec 2026: "I'd also like the option to put the gun back on the table from Shoulder." In the shoulder, Put the rifle down
// stands where Fire stands (Fire does nothing there); a real tap on it lays the rifle back on the bench and Fire returns.
test('range-day-thirty-one: in the shoulder, Put the rifle down lays it back on the bench (Dan, 13 Dec)', { skip }, async () => {
  const { page, context, errors } = await signedIn();
  await line(page, `/line?course=cta-piru&${AR}`);
  const state = () => page.evaluate(() => ({ wide: RangeDayLine.wide, leaning: RangeDayLine.leaning, putDown: !document.getElementById('put-down').hidden, fireAway: document.getElementById('fire').classList.contains('away') }));
  assert.deepEqual(await state(), { wide: true, leaning: false, putDown: false, fireAway: false }, 'head up: no Put the rifle down, Fire in its place');
  const tapAt = async (sel) => { const b = await page.locator(sel).boundingBox(); await page.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); await frames(page, 3); await wait(60); };
  await tapAt('#steady');
  assert.deepEqual(await state(), { wide: true, leaning: true, putDown: true, fireAway: true }, 'in the shoulder: Put the rifle down where Fire was');
  const pd = await page.locator('#put-down').boundingBox(), vp = page.viewportSize();
  assert.ok(pd && pd.width >= 44 && pd.height >= 44 && pd.x >= 0 && pd.y >= 0 && pd.x + pd.width <= vp.width && pd.y + pd.height <= vp.height, `Put the rifle down is on screen and big enough to tap: ${JSON.stringify(pd)}`);
  await tapAt('#put-down');
  assert.deepEqual(await state(), { wide: true, leaning: false, putDown: false, fireAway: false }, 'back on the bench, Fire back');
  if (await page.evaluate(() => Boolean(RangeDayLine.scene))) assert.equal(await page.evaluate(() => RangeDayLine.scene.benchGunPose), 'bench', 'the rifle lies on the bench again');
  // and from behind the sight, a short tap up to the shoulder, then down on the bench
  await tapAt('#steady'); await tapAt('#steady');
  assert.equal(await page.evaluate(() => RangeDayLine.wide), false);
  await tapAt('#steady');
  assert.deepEqual(await state(), { wide: true, leaning: true, putDown: true, fireAway: true });
  await tapAt('#put-down');
  assert.deepEqual(await state(), { wide: true, leaning: false, putDown: false, fireAway: false });
  assert.deepEqual(errors, []);
  await context.close();
});
