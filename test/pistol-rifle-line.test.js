'use strict';
// range-day-thirty-seven (Dan, 18 Dec 2026: "I'd like the pistols available to me at the rifle shooting ranges so I can try to
// reach out to 50 or even 100 yards with them"): a pistol on the rifle line (/line?…&stand=rifle), in a real browser signing in
// through the form. Home offers every pistol two doors, its course's pistol bay and the rifle line, and a rifle the one Firing line
// door as before. On the rifle line a pistol's targets are the rifle line's own (nothing added), it starts on the nearest paper,
// and at each range a seeded shot at the 50- and 100-yard targets lands where the engine says and, held on, hits; each shot says
// it was fired from the rifle line. Needs Playwright's browser; where it is missing these are skipped and say so.
//   node --test test/pistol-rifle-line.test.js

const test = require('node:test');
const assert = require('node:assert');
const { spawn } = require('node:child_process');
const { existsSync } = require('node:fs');
const path = require('node:path');
const E = require('../public/engine.js');
const { raw, flat } = require('../lib/data').load();
const B = require('../public/builds.js');
// the guns as the server hands them to the page (lib/guns.js): the two XDs carry each load's speed from their own barrel (loadFps)
const GUNS = require('../lib/guns').fromFiles(raw);

const root = path.join(__dirname, '..');
const PORT = Number(process.env.TEST_PORT || 8989);
const PASS = 'open sesame';
const base = `http://127.0.0.1:${PORT}`;
let browser = null, server = null, chromium = null;
try { ({ chromium } = require('playwright')); if (!existsSync(chromium.executablePath())) chromium = null; } catch { chromium = null; }
const skip = chromium ? false : "Playwright's browser is missing on this machine; the Checks workflow runs these";

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function up() { for (let i = 0; i < 100; i++) { try { await fetch(`${base}/alive`); return; } catch { await wait(50); } } throw new Error('server never answered'); }
async function signedIn(viewport) {
  const small = viewport.width < 900;
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1, isMobile: small, hasTouch: small });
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
const COURSES = Object.keys(flat.courses).filter((k) => k !== '_about' && flat.courses[k].pistolBay);
const PISTOLS = Object.keys(flat.rifles).filter((id) => flat.rifles[id] && flat.rifles[id].kind === 'pistol');
const q = (courseId, rifleId) => { const r = flat.rifles[rifleId]; return `course=${courseId}&rifle=${rifleId}&sight=${r.sights[0]}&load=${r.loads[0]}`; };
async function rifleLine(page, courseId, rifleId) {
  await page.evaluate(() => { localStorage.removeItem('range-day:day:open'); localStorage.setItem('range-day:picture', JSON.stringify('plain')); });
  await page.goto(`${base}/line?view=sight&${q(courseId, rifleId)}&stand=rifle`, { timeout: 120000 }); await page.waitForSelector('#fire', { timeout: 120000 });
  await page.waitForFunction(() => window.RangeDayLine && !RangeDayLine.sceneLoading && RangeDayLine.picture === 'plain', null, { timeout: 120000 });
}
async function seededShot(page, seed) {
  const before = await page.evaluate(() => RangeDayLine.log.length);
  await page.evaluate(() => { if (RangeDayLine.day.box.left < 2) RD.openAnotherBox(RangeDayLine.day); });
  await page.evaluate((s) => RangeDayLine.fire(s), seed);
  await page.waitForFunction((n) => RangeDayLine.log.length > n, before, { timeout: 30000 });
  return page.evaluate(() => ({ row: RangeDayLine.log[RangeDayLine.log.length - 1], shot: RangeDayLine.day.shots[RangeDayLine.day.shots.length - 1], weather: RangeDayLine.weather, setting: RangeDayLine.setting }));
}
function engineShot({ rifleId, sightId, loadId, t, weather, seed, setting, hold }) {
  const rifle = flat.rifles[rifleId], sight = flat.sights[sightId], load = B.loadFor({ ...flat, rifles: GUNS }, rifleId, loadId); // the pistol's own barrel's speed, as the game hands the engine
  const r = E.shoot({ rand: E.seeded(seed), load, drag: flat.physics.dragTables, powder: flat.physics.powderTemperature,
    rifle: { sightHeightIn: rifle.sightHeightIn[sightId], boreOffsetMoa: { up: rifle.boreOffsetMoa.up, right: rifle.boreOffsetMoa.right } },
    sight: { clickMoa: sight.clickMoa, windageClickMoa: sight.windageClickMoa, elevationClicks: setting.elevationClicks, windageClicks: setting.windageClicks },
    targetYards: t.yards, targetRiseFt: t.riseFt, conditions: { altitudeFt: weather.altitudeFt, tempF: weather.tempF, pressureInHg: weather.pressureInHg, humidity: weather.humidity }, wind: weather.wind, t0: 0 });
  const ipm = E.inchesPerMoa(t.yards);
  return r.reached ? { upIn: r.hit.upIn + hold.up * ipm, rightIn: r.hit.rightIn + hold.right * ipm, raw: r } : null;
}

test.before(async () => {
  if (skip) return;
  server = spawn('node', ['server.js'], { cwd: root, env: { ...process.env, PORT: String(PORT), APP_PASSWORD: PASS, COOKIE_SECRET: 'x'.repeat(64), COOKIE_INSECURE: '1', SENTRY_DSN: '' }, stdio: ['ignore', 'ignore', 'inherit'] });
  await up();
  browser = await chromium.launch();
});
test.after(async () => { if (browser) await browser.close(); if (server) server.kill(); });

test('range-day-thirty-seven: home gives each pistol a Pistol bay door and a Rifle line door; a rifle keeps the one Firing line door', { skip }, async () => {
  const { page, context, errors } = await signedIn({ width: 412, height: 915 });
  for (const rifleId of [...PISTOLS, 'bcm-ar15']) {
    const r = flat.rifles[rifleId];
    await page.goto(`${base}/?${q(COURSES[0], rifleId)}`);
    await page.waitForFunction((id) => document.getElementById('go-line').href.includes(`rifle=${id}`), rifleId, { timeout: 10000 });
    const doors = await page.evaluate(() => ({ line: document.getElementById('go-line').textContent, rifleLine: !document.getElementById('go-rifle-line').hidden, href: document.getElementById('go-rifle-line').getAttribute('href') }));
    if (r.kind === 'pistol') {
      assert.equal(doors.line, 'Pistol bay', `${rifleId}: the first door is the pistol bay`);
      assert.ok(doors.rifleLine, `${rifleId}: the Rifle line door shows`);
      assert.match(doors.href, /\/line\?.*&stand=rifle/, `${rifleId}: the Rifle line door goes to the rifle line`);
      const box = await page.locator('#go-rifle-line').boundingBox();
      assert.ok(box && box.x >= 0 && box.x + box.width <= 412 && box.height >= 40, `${rifleId}: the Rifle line door is on the phone's screen and thumb-sized: ${JSON.stringify(box)}`);
    } else {
      assert.equal(doors.line, 'Firing line'); assert.ok(!doors.rifleLine, 'a rifle has no second door');
    }
  }
  assert.deepEqual(errors, []);
  await context.close();
});

test('range-day-thirty-seven: a pistol on the rifle line at each range has the rifle line\'s own targets, starts on the nearest paper, and hits the 50- and 100-yard targets with the engine\'s own drop', { skip }, async () => {
  const { page, context, errors } = await signedIn({ width: 412, height: 915 });
  const lines = [];
  for (const courseId of COURSES) {
    const course = flat.courses[courseId];
    // the rifle line's targets as a rifle sees them, to compare
    await rifleLine(page, courseId, 'bcm-ar15');
    const rifleTargets = await page.evaluate(() => RangeDayLine.targets.map((t) => `${t.kind} ${t.yards}`).sort());
    for (const rifleId of PISTOLS) {
      const r = flat.rifles[rifleId], sightId = r.sights[0], loadId = r.loads[0];
      await rifleLine(page, courseId, rifleId);
      const targets = await page.evaluate(() => RangeDayLine.targets);
      assert.deepEqual(targets.map((t) => `${t.kind} ${t.yards}`).sort(), rifleTargets, `${courseId} ${rifleId}: the rifle line's own targets, nothing added`);
      assert.match(await page.textContent('#intro'), /the rifle line/);
      assert.doesNotMatch(await page.textContent('#intro'), /pistol bay/);
      const first = await page.evaluate(() => RangeDayLine.target);
      const nearest = targets.filter((t) => t.key.startsWith('near')).sort((a, b) => a.yards - b.yards)[0];
      assert.equal(first.key || first, nearest.key, `${courseId} ${rifleId}: starts on the nearest paper`);
      // the close targets: everything at 100 yards or nearer (the 50- and 100-yard paper, and the 100-yard steel)
      const close = targets.filter((t) => t.yards <= 100);
      assert.ok(close.some((t) => t.yards === 50) && close.some((t) => t.yards === 100), `${courseId}: targets at 50 and 100 yards`);
      for (const t of (rifleId === PISTOLS[0] || rifleId === 'dan-wesson-1911') ? close : close.filter((x) => x.yards === 100).slice(0, 1)) {
        await page.evaluate((k) => RangeDayLine.setTarget(k), t.key);
        // a probe with the hold at the middle: where this pistol's bullet lands, against the engine
        await page.evaluate(() => RangeDayLine.setHold(0, 0));
        const probe = await seededShot(page, 700);
        const e0 = engineShot({ rifleId, sightId, loadId, t, weather: probe.weather, seed: 700, setting: probe.setting, hold: { up: 0, right: 0 } });
        assert.ok(e0, `${courseId} ${rifleId} ${t.kind} ${t.yards}: the engine's bullet reaches`);
        assert.ok(Math.abs(probe.row.upIn - e0.upIn) < 1e-6 && Math.abs(probe.row.rightIn - e0.rightIn) < 1e-6, `${courseId} ${rifleId} ${t.yards}: the landing ${probe.row.upIn}, ${probe.row.rightIn} is the engine's ${e0.upIn}, ${e0.rightIn}`);
        assert.equal(probe.shot.stand, 'rifle line'); assert.equal(probe.shot.place, 'line'); assert.equal(probe.shot.yards, t.yards);
        // held over by what the probe showed (as a shooter would after seeing the hole), the next shot with the same seed hits
        const ipm = E.inchesPerMoa(t.yards), hold = { up: -probe.row.upIn / ipm, right: -probe.row.rightIn / ipm };
        await page.evaluate(([u, rr]) => RangeDayLine.setHold(u, rr), [hold.up, hold.right]);
        const held = await seededShot(page, 700);
        const e1 = engineShot({ rifleId, sightId, loadId, t, weather: held.weather, seed: 700, setting: held.setting, hold });
        assert.ok(Math.abs(held.row.upIn - e1.upIn) < 1e-6, `${courseId} ${rifleId} ${t.yards}: the held shot is the engine's too`);
        assert.ok(held.row.hit, `${courseId} ${rifleId} ${t.kind} ${t.yards}: held over, it hits (${held.row.upIn}, ${held.row.rightIn})`);
        lines.push(`${courseId} ${rifleId} (${loadId}) ${t.kind} ${t.yards} yd: with the sight as set it lands ${probe.row.upIn.toFixed(1)} in up, ${probe.row.rightIn.toFixed(1)} in right (the engine's ${e0.upIn.toFixed(1)}); held ${hold.up.toFixed(1)} minutes of angle up, it hits; flight ${e0.raw.timeS.toFixed(3)} s`);
      }
    }
  }
  // the day just shot is played back on the rifle line, not in the bay
  const dayId = await page.evaluate(() => RangeDayLine.day.id);
  await page.goto(`${base}/playback?id=${encodeURIComponent(dayId)}`, { timeout: 120000 });
  await page.waitForFunction(() => window.RangeDayLine && RangeDayLine.playback, null, { timeout: 60000 });
  assert.match(await page.textContent('#intro'), /the rifle line/, 'the playback stands on the rifle line');
  assert.deepEqual(errors, []);
  await context.close();
  console.log('  ' + lines.join('\n  '));
});
