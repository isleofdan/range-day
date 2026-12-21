'use strict';
// range-day-twenty-seven: the match on its stage, in a real browser signing in through the form. A scripted run (walk, bring the gun
// up, hit everything) stops the clock by itself and its score is the worked example; a hit on a no-shoot adds its penalty; a wall
// stops the walk and the bullet; a reload refills the gun from the box and the box falls; an empty gun only clicks; every shot's
// strike is the engine's own figure for that target at its own distance; every control can be touched at the five screen sizes,
// with the gun carried and up. Needs Playwright's browser; where it is missing these are skipped and say so (the Checks workflow has it).
//   node --test test/match-browser.test.js

const test = require('node:test');
const assert = require('node:assert');
const { spawn } = require('node:child_process');
const { existsSync } = require('node:fs');
const path = require('node:path');
const E = require('../public/engine.js');
const MM = require('../public/match.js');
const { flat } = require('../lib/data').load();

const root = path.join(__dirname, '..');
const PORT = Number(process.env.TEST_PORT || 8988);
const PASS = 'open sesame';
const base = `http://127.0.0.1:${PORT}`;
let browser = null, server = null, chromium = null;
try { ({ chromium } = require('playwright')); if (!existsSync(chromium.executablePath())) chromium = null; } catch { chromium = null; }
const skip = chromium ? false : "Playwright's browser is missing on this machine; the Checks workflow runs these";

const COURSE = Object.keys(flat.courses).find((k) => flat.courses[k] && flat.courses[k].matchStage);
const STAGE = MM.stageOf(flat.courses[COURSE], flat.look, flat.physics);
const GUN = 'springfield-xds';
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
  await page.evaluate(() => { localStorage.clear(); localStorage.setItem('range-day:picture', JSON.stringify('plain')); });
  return { page, context, errors };
}
async function match(page, rifleId = GUN) {
  const r = flat.rifles[rifleId];
  await page.goto(`${base}/match?rifle=${rifleId}&sight=${r.sights[0]}&load=${r.loads[0]}`, { timeout: 120000 });
  await page.waitForFunction(() => window.RangeDayLine && RangeDayLine.match && RangeDayLine.picture === 'plain', null, { timeout: 60000 });
  // the run's clock is the test's: window.__T seconds
  await page.evaluate(() => { window.__T = 100; RangeDayLine.match.setClock(() => window.__T); });
}
async function beginRun(page) {
  await page.evaluate(() => { RangeDayLine.match.start(); RangeDayLine.match.beepNow(); });
  await page.waitForFunction(() => RangeDayLine.match.run.state === 'running', null, { timeout: 10000 });
}
const matchShots = (page) => page.evaluate(() => RangeDayLine.day.shots.filter((s) => s.place === 'match').length);
// A place on the stage from which a target is in sight and the line to it crosses no other target first, reachable from `from` in a
// straight walk (the stage's own step, so the walls decide), searched on a half-yard grid nearest first.
function spotFor(id, from) {
  const t = STAGE.targets.find((x) => x.id === id);
  const others = STAGE.targets.filter((x) => x.id !== id);
  const W = STAGE.walk, spots = [];
  for (let x = W.xMin + 0.5; x <= W.xMax - 0.5; x += 0.5) for (let y = W.yMin + 0.5; y <= W.yMax - 0.5; y += 0.5) {
    if (!MM.free(STAGE, x, y) || !MM.sees(STAGE, { x, y }, t)) continue;
    const d = Math.hypot(t.x - x, t.y - y);
    // no other target within 1.5 yards of the line, nearer than this one
    const clear = others.every((o) => { const rel = MM.relative({ x, y, heading: MM.headingTo({ x, y }, t.x, t.y) }, o.x, o.y); return rel.ahead <= 0 || rel.ahead >= d || Math.abs(rel.right) > 1.5; });
    if (!clear) continue;
    const h = MM.headingTo(from, x, y), len = Math.hypot(x - from.x, y - from.y);
    const end = MM.step(STAGE, { ...from, heading: h }, len, 0);
    if (Math.hypot(end.x - x, end.y - y) > 0.01) continue;
    spots.push({ x, y, len, h });
  }
  spots.sort((a, b) => a.len - b.len);
  return spots[0];
}
// Walk to a spot (the stage's own step, as the frame's walking does), face the target, bring the gun up and fire one seeded shot
// with the hold that puts the engine's strike on the target's centre; answers the shot as recorded and the engine's figure for it.
async function walkAndShoot(page, id, seed, { up: upAdd = 0, right: rightAdd = 0 } = {}) {
  const from = await page.evaluate(() => RangeDayLine.match.player);
  const spot = spotFor(id, from);
  assert.ok(spot, `a place to shoot ${id} from, reachable from ${JSON.stringify(from)}`);
  const at = await page.evaluate(({ h, len }) => { RangeDayLine.match.setPlayer(RangeDayLine.match.player.x, RangeDayLine.match.player.y, h); return RangeDayLine.match.walk(len, 0); }, spot);
  assert.ok(Math.abs(at.x - spot.x) < 0.01 && Math.abs(at.y - spot.y) < 0.01, `walked to ${spot.x}, ${spot.y}`);
  await page.evaluate((tid) => { RangeDayLine.match.face(tid); RangeDayLine.match.mount(); }, id);
  const st = await page.evaluate(() => ({ targets: RangeDayLine.match.targets, setting: RangeDayLine.setting, weather: RangeDayLine.match.weather }));
  const tt = st.targets.find((x) => x.id === id);
  assert.ok(!tt.away, `${id} in sight from ${spot.x}, ${spot.y}`);
  const fly = (hold) => engineStrike(tt, st, seed, hold);
  const first = fly({ up: 0, right: 0 });
  const ipm = E.inchesPerMoa(tt.dist);
  const hold = { up: -first.upIn / ipm + upAdd, right: -first.rightIn / ipm + rightAdd };
  const n = await matchShots(page);
  assert.ok(await page.evaluate(({ tid, hold }) => RangeDayLine.match.aimAt(tid, hold.up, hold.right), { tid: id, hold }));
  await page.evaluate((s) => RangeDayLine.fire(s), seed);
  await page.waitForFunction((k) => RangeDayLine.day.shots.filter((s) => s.place === 'match').length > k, n, { timeout: 20000 });
  const shot = await page.evaluate(() => RangeDayLine.day.shots.filter((s) => s.place === 'match').pop());
  await page.evaluate(() => RangeDayLine.match.unmount());
  return { shot, engine: fly(hold), tt };
}
// The engine's strike on a target from a hold (MOA from its centre in the mounted frame), as public/line.js works it: the same
// engine, the same inputs, the target's own distance and height.
function engineStrike(tt, st, seed, hold) {
  const rifle = flat.rifles[GUN], sightId = rifle.sights[0], sight = flat.sights[sightId], load = flat.loads[rifle.loads[0]], w = st.weather;
  const r = E.shoot({ rand: E.seeded(seed), load, drag: flat.physics.dragTables, powder: flat.physics.powderTemperature,
    rifle: { sightHeightIn: rifle.sightHeightIn[sightId], boreOffsetMoa: { up: rifle.boreOffsetMoa.up, right: rifle.boreOffsetMoa.right } },
    sight: { clickMoa: sight.clickMoa, windageClickMoa: sight.windageClickMoa, elevationClicks: st.setting.elevationClicks, windageClicks: st.setting.windageClicks },
    targetYards: tt.dist, targetRiseFt: tt.riseFt, conditions: { altitudeFt: w.altitudeFt, tempF: w.tempF, pressureInHg: w.pressureInHg, humidity: w.humidity }, wind: w.wind, t0: 0 });
  const deg = (x) => (x * 180) / Math.PI, rad = (x) => (x * Math.PI) / 180;
  const yawS = deg(Math.atan2(tt.lateralYd, tt.yards)) + hold.right / 60, pitS = deg(Math.atan2(tt.riseFt, tt.yards * 3)) + hold.up / 60;
  const elevS = deg(Math.atan(Math.tan(rad(pitS)) * Math.cos(rad(yawS))));
  const ipm = E.inchesPerMoa(tt.dist);
  const relUp = (elevS - deg(Math.atan2(tt.riseFt, tt.dist * 3))) * 60, relRight = (yawS - deg(Math.atan2(tt.lateralYd, tt.yards))) * 60;
  return { upIn: r.hit.upIn + relUp * ipm, rightIn: r.hit.rightIn + relRight * ipm };
}

test.before(async () => {
  if (skip) return;
  server = spawn('node', ['server.js'], { cwd: root, env: { ...process.env, PORT: String(PORT), APP_PASSWORD: PASS, COOKIE_SECRET: 'x'.repeat(64), COOKIE_INSECURE: '1', SENTRY_DSN: '' }, stdio: ['ignore', 'ignore', 'inherit'] });
  await up();
  browser = await chromium.launch();
});
test.after(async () => { if (browser) await browser.close(); if (server) server.kill(); });

test('range-day-twenty-seven: a scripted run (walk, gun up, hit everything) stops the clock by itself; the score is the worked example, and each strike is the engine\'s figure', { skip }, async () => {
  const { page, context, errors } = await signedIn({ width: 412, height: 915 });
  await match(page);
  await beginRun(page);
  const order = ['steel-1', 'steel-2', 'steel-3', 'paper-1', 'paper-2', 'paper-3'];
  for (const [i, id] of order.entries()) {
    // the trigger pulls at 102, 106, …, the last at 121.4: the run's time is 21.4 seconds
    await page.evaluate((t) => { window.__T = t; }, i === order.length - 1 ? 121.4 : 102 + i * 4);
    const { shot, engine, tt } = await walkAndShoot(page, id, 3100 + i);
    const k = shot.struck.find((x) => x.id === id);
    assert.ok(k, `${id} struck (${JSON.stringify(shot.struck)})`);
    // the strike on the face: the engine's figure across the line of sight, over the face's turn from it
    assert.ok(Math.abs(k.upIn - engine.upIn) < 0.02, `${id}: ${k.upIn} up, the engine says ${engine.upIn.toFixed(3)}`);
    assert.ok(Math.abs(k.rightIn - engine.rightIn / tt.slant) < 0.02, `${id}: ${k.rightIn} right, the engine says ${(engine.rightIn / tt.slant).toFixed(3)}`);
    if (i < order.length - 1) assert.strictEqual(await page.evaluate(() => RangeDayLine.match.run.state), 'running', `the clock still runs after ${id}`);
  }
  await page.waitForFunction(() => RangeDayLine.match.run.state === 'ended', null, { timeout: 10000 });
  const run = await page.evaluate(() => RangeDayLine.match.run);
  assert.deepStrictEqual(run.fallen.sort(), ['steel-1', 'steel-2', 'steel-3']);
  // the worked example: 21.4 seconds, no penalties, 21.4 in all (public/match.js, score; test/match.test.js works it by hand)
  assert.strictEqual(run.score.timeS, 21.4); assert.strictEqual(run.score.penaltyS, 0); assert.strictEqual(run.score.totalS, 21.4);
  const shown = await page.textContent('#match-score');
  assert.match(shown, /Time: 21\.40 seconds\./); assert.match(shown, /No penalties\. Total: 21\.40 seconds\./);
  const day = await page.evaluate(() => RangeDayLine.day);
  assert.strictEqual(day.matches.length, 1); assert.strictEqual(day.matches[0].totalS, 21.4); assert.strictEqual(day.matches[0].shots, 6);
  // the end screen's two ways on are there
  assert.ok(await page.isVisible('#match-again')); assert.strictEqual(await page.getAttribute('#match-home', 'href'), '/');
  assert.deepStrictEqual(errors, []);
  await context.close();
});

test('range-day-twenty-seven: a hit on a no-shoot adds its 5 seconds; a run ended early adds 10 for each target never hit', { skip }, async () => {
  const { page, context, errors } = await signedIn({ width: 412, height: 915 });
  await match(page);
  await beginRun(page);
  await page.evaluate(() => { window.__T = 101; });
  const ns = await walkAndShoot(page, 'no-shoot-1', 4200);
  assert.ok(ns.shot.struck.some((k) => k.id === 'no-shoot-1'), 'the no-shoot is struck');
  for (const [i, id] of ['steel-1', 'steel-2', 'steel-3', 'paper-1', 'paper-2', 'paper-3'].entries()) {
    await page.evaluate((t) => { window.__T = t; }, i === 5 ? 121.4 : 103 + i * 3);
    await walkAndShoot(page, id, 4300 + i);
  }
  await page.waitForFunction(() => RangeDayLine.match.run.state === 'ended', null, { timeout: 10000 });
  const sc = await page.evaluate(() => RangeDayLine.match.run.score);
  // 21.4 seconds and one no-shoot hit at 5 seconds: 26.4
  assert.strictEqual(sc.timeS, 21.4); assert.strictEqual(sc.noShoots, 1); assert.strictEqual(sc.penaltyS, 5); assert.strictEqual(sc.totalS, 26.4);
  assert.match(await page.textContent('#match-score'), /1 hit on a no-shoot, 5 seconds each, adds 5 seconds\.[\s\S]*Total: 26\.40 seconds\./);
  // Run it again: two steel down, then End the run at 15 seconds: the other steel and the three papers cost 10 each
  await page.click('#match-again');
  await page.evaluate(() => { window.__T = 100; RangeDayLine.match.beepNow(); });
  await page.waitForFunction(() => RangeDayLine.match.run.state === 'running', null, { timeout: 10000 });
  for (const [i, id] of ['steel-1', 'steel-2'].entries()) { await page.evaluate((t) => { window.__T = t; }, 104 + i * 4); await walkAndShoot(page, id, 4400 + i); }
  await page.evaluate(() => { window.__T = 115; });
  await page.click('#match-run');
  const early = await page.evaluate(() => RangeDayLine.match.run.score);
  assert.strictEqual(early.timeS, 15); assert.deepStrictEqual(early.missed.sort(), ['paper-1', 'paper-2', 'paper-3', 'steel-3']); assert.strictEqual(early.penaltyS, 40); assert.strictEqual(early.totalS, 55);
  assert.strictEqual((await page.evaluate(() => RangeDayLine.day.matches)).length, 2);
  assert.deepStrictEqual(errors, []);
  await context.close();
});

test('range-day-twenty-seven: a wall stops the walk (the on-screen stick, through the page\'s own frames) and the bullet', { skip }, async () => {
  const { page, context, errors } = await signedIn({ width: 412, height: 915 });
  await match(page);
  // the left-hand wall runs across at 8 yards from 15 to 6 yards left: stand in front of it facing downrange and push the stick forward
  const W = STAGE.walls.find((w) => w.id === 'left-wall');
  const limit = W.y1 - STAGE.bodyRadiusYd - STAGE.wallThickYd / 2;
  assert.ok(await page.evaluate(() => RangeDayLine.match.setPlayer(-10, 6, 0, 0)));
  await page.evaluate(() => RangeDayLine.match.setStick(0, 1));
  // Until the walk reaches the wall, not a fixed 2.5 seconds: each frame moves at most 0.05 s of game time
  // (public/line.js), and on GitHub's runner a frame drawn in software takes about half a second (range-day-thirty-eight).
  await page.waitForFunction((lim) => RangeDayLine.match.player.y > lim - 0.05, limit, { timeout: 60000 });
  await wait(1500); // a little longer pushing into the wall: it must hold there
  await page.evaluate(() => RangeDayLine.match.setStick(0, 0));
  const p = await page.evaluate(() => RangeDayLine.match.player);
  assert.ok(p.y <= limit + 1e-9 && p.y > limit - 0.05, `stopped at the wall's face: y ${p.y.toFixed(3)}, the limit ${limit.toFixed(3)}`);
  assert.ok(Math.abs(p.x + 10) < 1e-9, 'straight on into the wall: no sideways drift');
  // the stick does walk where the way is open: from the start, a second forward (range-day-thirty-seven: at the walk's push,
  // a little past halfway; the full push is the run, test/pace.test.js)
  await page.evaluate(() => RangeDayLine.match.setPlayer(0, 1, 0, 0));
  await page.evaluate((p) => RangeDayLine.match.setStick(0, p), STAGE.walkAtPush); await wait(1000); await page.evaluate(() => RangeDayLine.match.setStick(0, 0));
  const q = await page.evaluate(() => RangeDayLine.match.player);
  assert.ok(q.y > 1 + STAGE.walkYdPerS * 0.6 && q.y < 1 + STAGE.walkYdPerS * 1.5, `walked forward about ${STAGE.walkYdPerS} yards a second: y ${q.y.toFixed(2)}`);
  // the bullet: steel-1 stands behind the wall from here; a shot at it goes into the wall and the steel stays up
  await beginRun(page);
  await page.evaluate(() => { RangeDayLine.match.setPlayer(-10, 6, 0, 0); RangeDayLine.match.face('steel-1'); RangeDayLine.match.mount(); });
  assert.strictEqual(await page.evaluate(() => RangeDayLine.match.targets.find((t) => t.id === 'steel-1').away), true, 'steel-1 is out of sight behind the wall');
  assert.ok(await page.evaluate(() => RangeDayLine.match.aimAt('steel-1', 0, 0, true)));
  await page.evaluate(() => RangeDayLine.fire(5150));
  await page.waitForFunction(() => RangeDayLine.day.shots.some((s) => s.place === 'match'), null, { timeout: 10000 });
  const shot = await page.evaluate(() => RangeDayLine.day.shots.find((s) => s.place === 'match'));
  assert.strictEqual(shot.wall, 'left-wall'); assert.deepStrictEqual(shot.struck, []); assert.strictEqual(shot.hit, false);
  assert.deepStrictEqual(await page.evaluate(() => RangeDayLine.match.run.fallen), []);
  assert.deepStrictEqual(errors, []);
  await context.close();
});

test('range-day-twenty-seven: a reload takes about 2 seconds and refills the gun from the box, and the box falls; an empty gun only clicks', { skip }, async () => {
  const { page, context, errors } = await signedIn({ width: 412, height: 915 });
  await match(page);
  const cap = flat.rifles[GUN].magazineRounds;
  const box0 = await page.evaluate(() => RangeDayLine.match.box);
  await beginRun(page);
  assert.deepStrictEqual(await page.evaluate(() => RangeDayLine.match.gun), { cap, inGun: cap, reloading: false }, 'the run starts with the gun full');
  assert.strictEqual(await page.evaluate(() => RangeDayLine.match.box), box0 - cap, 'filling the gun took its rounds out of the box');
  await page.evaluate(() => { RangeDayLine.match.setPlayer(0, 1, 0, 0); RangeDayLine.match.face('paper-3'); RangeDayLine.match.mount(); });
  for (let i = 0; i < cap; i++) { await page.evaluate((s) => RangeDayLine.fire(s), 6000 + i); await wait(60); }
  await page.waitForFunction((n) => RangeDayLine.day.shots.filter((s) => s.place === 'match').length === n, cap, { timeout: 10000 });
  assert.strictEqual(await page.evaluate(() => RangeDayLine.match.gun.inGun), 0);
  // empty: Fire clicks and nothing is fired
  await page.evaluate(() => RangeDayLine.fire(6100)); await wait(300);
  assert.strictEqual(await matchShots(page), cap, 'an empty gun fires nothing');
  assert.match(await page.textContent('#result'), /empty/);
  // the Reload button: about 2 seconds, then full again from the box
  await page.tap('#match-reload').catch(() => page.click('#match-reload'));
  assert.strictEqual(await page.evaluate(() => RangeDayLine.match.gun.reloading), true);
  await page.evaluate(() => RangeDayLine.fire(6101)); await wait(200);
  assert.strictEqual(await matchShots(page), cap, 'no shot while reloading');
  await wait(1400);
  assert.strictEqual(await page.evaluate(() => RangeDayLine.match.gun.inGun), 0, 'not yet full at 1.6 seconds');
  await page.waitForFunction(() => !RangeDayLine.match.gun.reloading, null, { timeout: 5000 });
  assert.strictEqual(await page.evaluate(() => RangeDayLine.match.gun.inGun), cap);
  assert.strictEqual(await page.evaluate(() => RangeDayLine.match.box), box0 - 2 * cap, 'the box fell by the rounds the reload took');
  assert.strictEqual(STAGE.rules.reloadS, 2);
  assert.deepStrictEqual(errors, []);
  await context.close();
});

const SIZES = [{ width: 800, height: 330 }, { width: 740, height: 340 }, { width: 915, height: 412 }, { width: 412, height: 915 }, { width: 1280, height: 800 }];
test('range-day-twenty-seven: every control of the match can be touched at the five sizes, with the gun carried and up, and after a run', { skip }, async () => {
  for (const vp of SIZES) {
    const { page, context, errors } = await signedIn(vp);
    await match(page);
    const touchable = (sel) => page.evaluate((s) => {
      window.scrollTo(0, 0);
      const el = document.querySelector(s); if (!el) return `${s}: missing`;
      const r = el.getBoundingClientRect();
      if (!r.width || !r.height) return `${s}: not shown`;
      if (r.left < 0 || r.top < 0 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5) return `${s}: outside the screen (${Math.round(r.left)}, ${Math.round(r.top)}, ${Math.round(r.right)}, ${Math.round(r.bottom)})`;
      if (r.height < 36) return `${s}: ${Math.round(r.height)} px tall`; // the line's own floor held sideways is 38 px (range-day-twenty-six)
      const hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return hit && (hit === el || el.contains(hit)) ? true : `${s}: covered by ${hit ? hit.id || hit.className : 'nothing'}`;
    }, sel);
    const carried = ['#stick', '#steady', '#fire', '#match-run', '#match-reload', '#aim-mode'];
    for (const s of carried) assert.strictEqual(await touchable(s), true, `${vp.width}x${vp.height}, gun carried: ${s}`);
    await beginRun(page);
    await page.evaluate(() => { RangeDayLine.match.face('paper-1'); RangeDayLine.match.mount(); });
    for (const s of ['#steady', '#fire', '#match-run', '#match-reload']) assert.strictEqual(await touchable(s), true, `${vp.width}x${vp.height}, gun up: ${s}`);
    assert.strictEqual(await page.isVisible('#stick'), false, 'the walking stick stands aside with the gun up');
    await page.evaluate(() => { RangeDayLine.match.unmount(); RangeDayLine.match.end(); });
    for (const s of ['#match-again', '#match-home']) assert.strictEqual(await touchable(s), true, `${vp.width}x${vp.height}, run over: ${s}`);
    assert.deepStrictEqual(errors, [], `${vp.width}x${vp.height}`);
    await context.close();
  }
});

test('range-day-twenty-seven: home offers the match for a gun it is shot with, and not for one it is not', { skip }, async () => {
  const { page, context, errors } = await signedIn({ width: 412, height: 915 });
  let fits = 0, not = 0;
  for (const id of Object.keys(flat.rifles).filter((k) => flat.rifles[k] && flat.rifles[k].sights && flat.rifles[k].playable !== false)) {
    await page.goto(`${base}/?rifle=${id}`);
    await page.waitForSelector('#go-line[href*="rifle="]');
    if (!(await page.evaluate((r) => document.querySelector('#go-line').getAttribute('href').includes(`rifle=${r}&`), id))) continue; // an address the picks do not take
    const shown = await page.isVisible('#go-match');
    assert.strictEqual(shown, Boolean(flat.rifles[id].magazineRounds), `${id}: the Match door ${shown ? 'shown' : 'hidden'}`);
    if (shown) { fits++; assert.match(await page.getAttribute('#go-match', 'href'), new RegExp(`^/match\\?course=${COURSE}&rifle=${id}&`)); } else not++;
  }
  assert.strictEqual(fits, 8, 'the five pistols and the three 5.56 rifles'); assert.ok(not > 0);
  assert.deepStrictEqual(errors, []);
  await context.close();
});

// range-day-twenty-eight: Steady must not change how wide the world looks. Dan, 9 Dec 2026, on his phone: "suddenly the view zooms
// compared to where I was running … I'm doing this shit with iron fucking sights". For each of the eight match guns and each of its
// sights that does not magnify, the frame before Steady and the frame after are read: the field of view across the picture, and
// where one fixed point of the stage (a target's centre, off the middle of the view) stands on the screen. The field may not change
// by more than 1%, nor the point move more than 2 px. The 3x magnifier (flipped in behind the Tavor SAR's red dot) is the only sight
// allowed to narrow, and even then the middle of the view stays where the eyes looked.
const MATCH_GUNS = Object.keys(flat.rifles).filter((k) => flat.rifles[k] && flat.rifles[k].magazineRounds);
const frameAfter = (page, mounted) => page.waitForFunction((m) => { const v = RangeDayLine.match.view; return v && v.mounted === m && (window.__frames = (window.__frames || 0) + 1) > 0; }, mounted, { timeout: 20000, polling: 'raf' });
// The before and after of Steady, from the start, eyes turned a little off a target in sight: answers the two views and the point's
// two places on the screen, and the stage point that the middle of the view showed before Steady, read again after.
async function beforeAfterSteady(page, offRightDeg = 6, offDownDeg = 3) {
  const id = await page.evaluate(() => RangeDayLine.match.stage.targets.find((t) => RangeDayLine.match.sees(t.id)).id);
  const t = STAGE.targets.find((x) => x.id === id);
  await page.evaluate(({ tid, r, dn }) => { const M = RangeDayLine.match; M.face(tid); const g = M.gaze; M.setPlayer(M.player.x, M.player.y, g.heading + r, g.pitch - dn); }, { tid: id, r: offRightDeg, dn: offDownDeg });
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  await frameAfter(page, false);
  const before = await page.evaluate(({ x, y, z }) => ({ view: RangeDayLine.match.view, point: RangeDayLine.match.screenOf(x, y, z) }), { x: t.x, y: t.y, z: t.centreFt });
  // the stage point at the middle of the view before Steady: along the eyes' line, at the target's distance
  const g = await page.evaluate(() => RangeDayLine.match.gaze), p = await page.evaluate(() => RangeDayLine.match.player);
  const dist = Math.hypot(t.x - p.x, t.y - p.y), h = (g.heading * Math.PI) / 180, flatYd = dist * Math.cos((g.pitch * Math.PI) / 180);
  const mid = { x: p.x + Math.sin(h) * flatYd, y: p.y + Math.cos(h) * flatYd, z: STAGE.eyeHeightFt + dist * 3 * Math.sin((g.pitch * Math.PI) / 180) };
  await page.evaluate(() => RangeDayLine.match.mount());
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  await frameAfter(page, true);
  const after = await page.evaluate(({ x, y, z, m }) => ({ view: RangeDayLine.match.view, point: RangeDayLine.match.screenOf(x, y, z), mid: RangeDayLine.match.screenOf(m.x, m.y, m.z) }), { x: t.x, y: t.y, z: t.centreFt, m: mid });
  // the gun then finishes coming up (range-day-twenty-eight: it rises over the raise, it does not appear in one frame)
  after.raisedUp = await page.waitForFunction(() => { const v = RangeDayLine.match.view; return v && v.mounted && v.raise >= 1; }, null, { timeout: 10000, polling: 'raf' }).then(() => true, () => false);
  await page.evaluate(() => RangeDayLine.match.unmount());
  return { id, before, after };
}

test('range-day-twenty-eight: Steady keeps the walking field of view for every match sight that does not magnify, and the world does not move', { skip }, async () => {
  assert.strictEqual(MATCH_GUNS.length, 8, 'the eight match guns');
  const failures = [];
  let checked = 0;
  for (const gunId of MATCH_GUNS) {
    for (const sightId of flat.rifles[gunId].sights.filter((s) => flat.sights[s].kind !== 'magnifier' && !(flat.sights[s].zoom && flat.sights[s].zoom.low > 1))) {
      const { page, context, errors } = await signedIn({ width: 412, height: 915 });
      const r = flat.rifles[gunId];
      await page.goto(`${base}/match?rifle=${gunId}&sight=${sightId}&load=${r.loads[0]}`, { timeout: 120000 });
      await page.waitForFunction(() => window.RangeDayLine && RangeDayLine.match && RangeDayLine.match.view && RangeDayLine.picture === 'plain', null, { timeout: 60000 });
      const { id, before, after } = await beforeAfterSteady(page);
      const fovChange = Math.abs(after.view.fovDeg / before.view.fovDeg - 1);
      const moved = Math.hypot(after.point[0] - before.point[0], after.point[1] - before.point[1]);
      const label = `${gunId} with ${sightId} (${id}): field ${before.view.fovDeg.toFixed(2)}° before Steady, ${after.view.fovDeg.toFixed(2)}° after; the point moved ${moved.toFixed(1)} px`;
      if (fovChange > 0.01 || moved > 2) failures.push(label);
      // range-day-twenty-eight (Dan, 9 Dec 2026: "the sight looks like shit and pops up too high"): the sights sit on the aim line the
      // data puts below the view's middle, the aim's own point on the screen, and the gun rises into it over the raise
      const size = after.view.size, wantY = size / 2 + STAGE.sightLineBelowCentre * size;
      if (Math.abs(after.view.aim[1] - wantY) > 2 || Math.abs(after.view.aim[0] - size / 2) > 2) failures.push(`${gunId} with ${sightId}: the sights at ${after.view.aim.map((v) => v.toFixed(1)).join(', ')}, not on the line at ${(size / 2).toFixed(1)}, ${wantY.toFixed(1)}`);
      if (!(after.view.raise < 1)) failures.push(`${gunId} with ${sightId}: the gun was already up the first frame after Steady (it popped up)`);
      if (!after.raisedUp) failures.push(`${gunId} with ${sightId}: the gun never finished coming up`);
      assert.deepStrictEqual(errors, [], `${gunId} with ${sightId}`);
      checked++;
      await context.close();
    }
  }
  assert.ok(checked >= 11, `every non-magnifying sight of the eight guns (${checked})`);
  assert.deepStrictEqual(failures, [], 'Steady changed the view');
});

test('range-day-twenty-eight: the 3x magnifier is the one match sight that narrows the view, and the middle of the view stays where the eyes looked', { skip }, async () => {
  const gunId = MATCH_GUNS.find((k) => flat.rifles[k].sights.some((s) => flat.sights[s].kind === 'magnifier'));
  assert.ok(gunId, 'a match gun with a magnifier');
  const dot = flat.rifles[gunId].sights.find((s) => flat.sights[s].kind === 'dot');
  const { page, context, errors } = await signedIn({ width: 412, height: 915 });
  await page.goto(`${base}/match?rifle=${gunId}&sight=${dot}&load=${flat.rifles[gunId].loads[0]}`, { timeout: 120000 });
  await page.waitForFunction(() => window.RangeDayLine && RangeDayLine.match && RangeDayLine.match.view && RangeDayLine.picture === 'plain', null, { timeout: 60000 });
  assert.strictEqual(await page.evaluate(() => RangeDayLine.match.flipMagnifier()), true, 'the magnifier flipped in');
  const { before, after } = await beforeAfterSteady(page);
  assert.ok(after.view.fovDeg < before.view.fovDeg * 0.5, `the magnifier narrows: ${before.view.fovDeg.toFixed(2)}° walking, ${after.view.fovDeg.toFixed(2)}° through it`);
  const size = after.view.size;
  assert.ok(Math.hypot(after.mid[0] - size / 2, after.mid[1] - size / 2) <= 2, `the middle of the view stays on the eyes' point: ${after.mid.map((v) => v.toFixed(1)).join(', ')} of ${size}`);
  assert.deepStrictEqual(errors, []);
  await context.close();
});
