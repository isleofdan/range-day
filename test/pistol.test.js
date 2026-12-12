'use strict';
// range-day-twenty-four step 3: a pistol on the firing line, in a real browser signing in through the form. A pistol stands in its
// course's pistol bay (data/courses.json, pistolBay): the line's targets are the bay's paper and steel and nothing else, and a rifle
// on the same course never sees the bay; every seeded shot at every bay target lands where the engine says (the same engine, the
// same inputs); a shot records to the day and, on steel, to the book exactly as a rifle's does; drag and tilt both move the hold and
// a shot fired in each carries its aim; the zero bench offers a pistol only the bay's paper distances. Needs Playwright's browser;
// where it is missing these are skipped and say so (the Checks workflow has it).
//   node --test test/pistol.test.js

const test = require('node:test');
const assert = require('node:assert');
const { spawn } = require('node:child_process');
const { existsSync } = require('node:fs');
const path = require('node:path');
const E = require('../public/engine.js');
const { flat } = require('../lib/data').load();

const root = path.join(__dirname, '..');
const PORT = Number(process.env.TEST_PORT || 8987);
const PASS = 'open sesame';
const base = `http://127.0.0.1:${PORT}`;
let browser = null, server = null, chromium = null;
try { ({ chromium } = require('playwright')); if (!existsSync(chromium.executablePath())) chromium = null; } catch { chromium = null; }
const skip = chromium ? false : "Playwright's browser is missing on this machine; the Checks workflow runs these";

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function up() { for (let i = 0; i < 100; i++) { try { await fetch(`${base}/alive`); return; } catch { await wait(50); } } throw new Error('server never answered'); }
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
  await page.evaluate(() => localStorage.clear());
  return { page, context, errors };
}
const setPicture = (page, p) => page.evaluate((v) => { localStorage.removeItem('range-day:day:open'); localStorage.setItem('range-day:picture', JSON.stringify(v)); }, p);
const PISTOLS = Object.keys(flat.rifles).filter((id) => flat.rifles[id] && flat.rifles[id].kind === 'pistol');
const q = (courseId, rifleId) => { const r = flat.rifles[rifleId]; return `course=${courseId}&rifle=${rifleId}&sight=${r.sights[0]}&load=${r.loads[0]}`; };
const line = async (page, query) => {
  await page.goto(`${base}/line?view=sight&${query}`, { timeout: 120000 }); await page.waitForSelector('#fire', { timeout: 120000 });
  await page.waitForFunction(() => window.RangeDayLine && (RangeDayLine.scene || RangeDayLine.sceneFailed || (!RangeDayLine.sceneLoading && RangeDayLine.picture === 'plain')), null, { timeout: 120000 });
};
async function seededShot(page, seed) {
  const before = await page.evaluate(() => RangeDayLine.log.length);
  await page.evaluate((s) => RangeDayLine.fire(s), seed);
  await page.waitForFunction((n) => RangeDayLine.log.length > n, before, { timeout: 30000 });
  return page.evaluate(() => RangeDayLine.log[RangeDayLine.log.length - 1]);
}
function engineShot({ rifleId, sightId, loadId, t, weather, seed, setting, hold }) {
  const rifle = flat.rifles[rifleId], sight = flat.sights[sightId], load = flat.loads[loadId];
  const r = E.shoot({ rand: E.seeded(seed), load, drag: flat.physics.dragTables, powder: flat.physics.powderTemperature,
    rifle: { sightHeightIn: rifle.sightHeightIn[sightId], boreOffsetMoa: { up: rifle.boreOffsetMoa.up, right: rifle.boreOffsetMoa.right } },
    sight: { clickMoa: sight.clickMoa, windageClickMoa: sight.windageClickMoa, elevationClicks: setting.elevationClicks, windageClicks: setting.windageClicks },
    targetYards: t.yards, targetRiseFt: t.riseFt, conditions: { altitudeFt: weather.altitudeFt, tempF: weather.tempF, pressureInHg: weather.pressureInHg, humidity: weather.humidity }, wind: weather.wind, t0: 0 });
  const ipm = E.inchesPerMoa(t.yards);
  return r.reached ? { upIn: r.hit.upIn + hold.up * ipm, rightIn: r.hit.rightIn + hold.right * ipm } : null;
}

test.before(async () => {
  if (skip) return;
  server = spawn('node', ['server.js'], { cwd: root, env: { ...process.env, PORT: String(PORT), APP_PASSWORD: PASS, COOKIE_SECRET: 'x'.repeat(64), COOKIE_INSECURE: '1', SENTRY_DSN: '' }, stdio: ['ignore', 'ignore', 'inherit'] });
  await up();
  browser = await chromium.launch();
});
test.after(async () => { if (browser) await browser.close(); if (server) server.kill(); });

test('range-day-twenty-four step 3: on each course a pistol\'s targets are the pistol bay\'s, and every seeded shot at each lands where the engine says; a rifle on the same course never sees the bay', { skip }, async () => {
  const { page, context, errors } = await signedIn({ width: 1280, height: 800 });
  const lines = [];
  for (const courseId of Object.keys(flat.courses).filter((k) => k !== '_about')) {
    const bay = flat.courses[courseId].pistolBay;
    for (const rifleId of [PISTOLS[0], 'dan-wesson-1911']) {
      const r = flat.rifles[rifleId], sightId = r.sights[0], loadId = r.loads[0];
      await setPicture(page, 'plain');
      await line(page, q(courseId, rifleId));
      const targets = await page.evaluate(() => RangeDayLine.targets);
      assert.deepEqual(targets.map((t) => `${t.kind} ${t.yards}`).sort(), bay.targets.map((t) => `${t.kind === 'paper' ? 'paper' : 'steel'} ${t.yards}`).sort(), `${courseId} ${rifleId}: the line's targets are the bay's`);
      assert.match(await page.textContent('#intro'), /the pistol bay/);
      for (const t of targets) {
        await page.evaluate((k) => RangeDayLine.setTarget(k), t.key);
        const hold = { up: 2, right: -1 };
        await page.evaluate(([u, rr]) => RangeDayLine.setHold(u, rr), [hold.up, hold.right]);
        let worst = 0, onIt = 0;
        for (let i = 0; i < 8; i++) {
          await page.evaluate(() => { if (RangeDayLine.day.box.left < 2) RD.openAnotherBox(RangeDayLine.day); });
          const seed = 300 + i;
          const row = await seededShot(page, seed);
          const day = await page.evaluate(() => ({ weather: RangeDayLine.weather, setting: RangeDayLine.setting, last: RangeDayLine.day.shots[RangeDayLine.day.shots.length - 1] }));
          const e = engineShot({ rifleId, sightId, loadId, t, weather: day.weather, seed, setting: day.setting, hold });
          assert.ok(e, `${courseId} ${rifleId} ${t.kind} ${t.yards}: the engine's bullet reaches`);
          const dd = Math.max(Math.abs(row.upIn - e.upIn), Math.abs(row.rightIn - e.rightIn));
          worst = Math.max(worst, dd);
          assert.ok(dd < 1e-6, `${courseId} ${rifleId} ${t.kind} ${t.yards} seed ${seed}: the row's landing ${row.upIn}, ${row.rightIn} is the engine's ${e.upIn}, ${e.rightIn}`);
          assert.equal(day.last.target, t.kind); assert.equal(day.last.yards, t.yards); assert.equal(day.last.place, 'line');
          if (row.hit) onIt++;
        }
        lines.push(`${courseId} ${rifleId} ${t.kind} ${t.yards} yd: 8 seeded shots, largest difference from the engine ${worst.toExponential(1)} in, ${onIt} on it`);
      }
    }
    // a rifle on the same course: the bay's targets are not among its own
    const rifleId = 'bcm-ar15';
    await setPicture(page, 'plain');
    await line(page, q(courseId, rifleId));
    const rt = await page.evaluate(() => RangeDayLine.targets.map((t) => t.yards));
    assert.ok(Math.min(...rt) >= 50, `${courseId}: a rifle's nearest target is the rifle line's, not the bay's: ${rt}`);
    assert.doesNotMatch(await page.textContent('#intro'), /pistol bay/);
  }
  assert.deepEqual(errors, []);
  await context.close();
  console.log('  ' + lines.join('\n  '));
});

test('range-day-twenty-four step 3: a pistol\'s shots record exactly as a rifle\'s: the day\'s shot, the cold-bore line for the first, one book line for a steel hit and none for paper; drag and tilt both move the hold and each shot carries its aim', { skip }, async () => {
  const { page, context, errors } = await signedIn();
  const rifleId = 'springfield-xds', r = flat.rifles[rifleId], sightId = r.sights[0], loadId = r.loads[0];
  await setPicture(page, 'plain');
  await line(page, q('angeles-sylmar', rifleId));
  const counts = () => page.evaluate(([a, b, c]) => ({ book: RD.getBook(a, b, c).length, cold: RD.getColdBore(a, c).length, shots: RangeDayLine.day.shots.length }), [rifleId, sightId, loadId]);
  const c0 = await counts();
  const paperKey = await page.evaluate(() => RangeDayLine.targets.find((t) => t.kind === 'paper').key);
  await page.evaluate((k) => RangeDayLine.setTarget(k), paperKey);
  const paper = await seededShot(page, 11);
  assert.equal(paper.target, 'paper');
  const c1 = await counts();
  assert.equal(c1.shots, c0.shots + 1, 'the day holds the shot');
  assert.equal(c1.book, c0.book, 'a paper shot writes no book line');
  assert.equal(c1.cold, c0.cold + 1, 'the day\'s first shot writes the cold-bore line');
  // a steel hit: probe where the pistol lands at the near steel, then hold off it
  const steel = await page.evaluate(() => RangeDayLine.targets.find((t) => t.kind === 'steel'));
  await page.evaluate((k) => RangeDayLine.setTarget(k), steel.key);
  await page.evaluate(() => RangeDayLine.setHold(0, 0));
  const probe = await seededShot(page, 12);
  const cp = await counts();
  const ipm = E.inchesPerMoa(steel.yards);
  await page.evaluate(([u, rr]) => RangeDayLine.setHold(u, rr), [-probe.upIn / ipm, -probe.rightIn / ipm]);
  const hit = await seededShot(page, 12);
  assert.equal(hit.target, 'steel'); assert.equal(hit.hit, true, JSON.stringify(hit));
  assert.equal((await counts()).book, cp.book + 1, 'a steel hit writes one book line');
  // drag moves the hold; tilt moves it; a shot in each carries its aim
  await page.evaluate(() => RangeDayLine.setHold(0, 0));
  const box = await page.locator('#view').boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2); await page.mouse.down(); await page.mouse.move(box.x + box.width / 2 - 40, box.y + box.height / 2 + 20, { steps: 4 }); await page.mouse.up();
  const dragged = await page.evaluate(() => RangeDayLine.hold);
  assert.ok(dragged.right > 0 && dragged.up > 0, `the drag moved the hold: ${JSON.stringify(dragged)}`);
  await seededShot(page, 13);
  await page.click('#aim-mode');
  await page.waitForFunction(() => RangeDayLine.aimMode === 'tilt');
  await page.evaluate(() => RangeDayLine.feedOrientation(0, 90, 0, 0));
  const hold = (a, b, g) => page.evaluate(([a, b, g]) => { const t0 = performance.now() / 1000; for (let i = 1; i <= 120; i++) RangeDayLine.feedOrientation(a, b, g, t0 + i / 60); return RangeDayLine.hold; }, [a, b, g]);
  await hold(0, 90, 0); await page.click('#aim-center'); await hold(0, 90, 0);
  const tilted = await page.evaluate(() => { const t0 = performance.now() / 1000; for (let i = 1; i <= 120; i++) RangeDayLine.feedOrientation(-1, 91, 0, t0 + i / 60); return RangeDayLine.hold; });
  assert.ok(tilted.right > 1 && tilted.up > 1, `the tilt moved the hold: ${JSON.stringify(tilted)}`);
  await seededShot(page, 14);
  const aims = await page.evaluate(() => RangeDayLine.day.shots.slice(-2).map((s) => s.aim));
  assert.deepEqual(aims, ['drag', 'tilt']);
  assert.deepEqual(errors, []);
  await context.close();
});

test('range-day-twenty-four step 3: the zero bench offers a pistol only the distances up to the bay\'s farthest paper, starting at the farthest; a rifle keeps every distance', { skip }, async () => {
  const { page, context, errors } = await signedIn();
  for (const courseId of Object.keys(flat.courses).filter((k) => k !== '_about')) {
    const c = flat.courses[courseId];
    const far = Math.max(...c.pistolBay.targets.filter((t) => t.kind === 'paper').map((t) => t.yards));
    await page.goto(`${base}/zero?${q(courseId, 'iwi-jericho-941')}`); await page.waitForSelector('#distance option', { state: 'attached' });
    const opts = await page.$$eval('#distance option', (o) => o.map((x) => [Number(x.value), x.selected]));
    assert.deepEqual(opts.map((o) => o[0]), c.zeroYards.filter((y) => y <= far));
    assert.equal(opts.find((o) => o[1])[0], opts[opts.length - 1][0]);
    await page.evaluate(() => localStorage.removeItem('range-day:day:open'));
    await page.goto(`${base}/zero?course=${courseId}&rifle=bcm-ar15&sight=troy-battlesights&load=imi-m193`); await page.waitForSelector('#distance option', { state: 'attached' });
    assert.deepEqual(await page.$$eval('#distance option', (o) => o.map((x) => Number(x.value))), c.zeroYards);
    await page.evaluate(() => localStorage.removeItem('range-day:day:open'));
  }
  assert.deepEqual(errors, []);
  await context.close();
});

test('range-day-twenty-four step 4: the shot timer: a scripted string of N shots gives N splits that add up to the total, shows on screen, saves with the day and shows on the day\'s page; a rifle has no timer', { skip }, async () => {
  const { page, context, errors } = await signedIn();
  await setPicture(page, 'plain');
  await line(page, q('angeles-sylmar', 'iwi-jericho-941'));
  assert.equal(await page.isVisible('#timer'), true);
  assert.equal(await page.isVisible('#timer-read'), false, 'no times before the first string');
  // a clock the test sets: the beep at 1000 ms, then shots at the moments below
  await page.evaluate(() => { window.__clock = 1000; RangeDayLine.setTimerClock(() => window.__clock); });
  await page.click('#timer');
  assert.equal(await page.getAttribute('#timer', 'aria-pressed'), 'true');
  assert.match(await page.textContent('#timer-read'), /^Timer running: no shots \(fire when ready\)$/);
  const at = [2234, 2871, 3409, 4102, 4655];
  for (let i = 0; i < at.length; i++) {
    await page.evaluate((t) => { window.__clock = t; }, at[i]);
    await seededShot(page, 50 + i);
  }
  await page.click('#timer');
  const t = (await page.evaluate(() => RangeDayLine.timer)).slice(-1)[0];
  assert.equal(t.shots.length, at.length);
  assert.equal(t.splitsMs.length, at.length, 'N shots give N splits');
  assert.equal(t.splitsMs.reduce((a, b) => a + b, 0), t.totalMs, 'the splits add up to the total');
  assert.deepEqual(t.splitsMs, [1234, 637, 538, 693, 553]);
  assert.equal(t.totalMs, 3655);
  assert.ok(t.endedAt, 'Stop ends the string');
  assert.equal(await page.textContent('#timer-read'), 'Timer: 5 shots in 3.66 s: 1.23, 0.64, 0.54, 0.69, 0.55');
  // saved with the day: read back from the device's storage after a reload, and shown on the day's page
  await page.reload(); await page.waitForSelector('#fire');
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('range-day:day:open')).timer);
  assert.equal(saved.length, 1); assert.deepEqual(saved[0].splitsMs, t.splitsMs);
  await page.waitForFunction(() => !document.getElementById('timer-read').hidden);
  assert.match(await page.textContent('#timer-read'), /^Timer: 5 shots in 3\.66 s/);
  // a string left running when the page is left is stopped where it stood
  await page.click('#timer');
  await page.reload(); await page.waitForSelector('#fire');
  const after = await page.evaluate(() => JSON.parse(localStorage.getItem('range-day:day:open')).timer);
  assert.equal(after.length, 2); assert.ok(after[1].endedAt); assert.equal(after[1].endedBy, 'left');
  await page.goto(`${base}/day`); await page.waitForSelector('#facts');
  assert.match(await page.textContent('#facts'), /Shot timer: string 1, 5 shots in 3\.66 s: 1\.23, 0\.64, 0\.54, 0\.69, 0\.55\./);
  // a rifle's line has no timer
  await setPicture(page, 'plain');
  await line(page, 'course=angeles-sylmar&rifle=bcm-ar15&sight=troy-battlesights&load=imi-m193');
  assert.equal(await page.isVisible('#timer'), false);
  assert.deepEqual(errors, []);
  await context.close();
});

test('range-day-twenty-four step 5: a pistol fired on the line plays its own report (the bark, the slide), the 9 mm and the .45 their own, not a rifle\'s', { skip }, async () => {
  const { page, context, errors } = await signedIn();
  const heard = {};
  for (const rifleId of ['springfield-xd-1', 'dan-wesson-1911', 'bcm-ar15']) {
    const r = flat.rifles[rifleId];
    await setPicture(page, 'plain');
    await line(page, q('angeles-sylmar', rifleId));
    await seededShot(page, 5);
    heard[rifleId] = await page.evaluate(() => RD.lastShotProfile());
  }
  for (const id of ['springfield-xd-1', 'dan-wesson-1911']) { assert.equal(heard[id].generic, false); assert.ok(heard[id].bark, `${id}: a bark`); assert.equal(heard[id].actionNoise.kind, 'slide'); }
  assert.ok(!heard['bcm-ar15'].bark);
  assert.notDeepEqual(heard['springfield-xd-1'].bark, heard['dan-wesson-1911'].bark);
  assert.deepEqual(errors, []);
  await context.close();
});
