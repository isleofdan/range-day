'use strict';
// range-day-twenty: the expansion's two rifles whose barrels change their caliber (data/rifles.json, barrels): the Barrett MRAD
// MK22 (.338 Lapua Magnum, .300 Norma Magnum, 7.62x51) and the Blaser R8 (.308, 6.5 PRC, .375 H&H). Without a browser: the
// barrels' figures and checks, each load's speed from its own barrel, the gun records, and one load against its maker's table.
// In a real browser, signing in through the form: each barrel picked on home, zeroed at the bench and fired on the line through
// a collection scope, the strike the engine's own figure to every digit; the Barrett's three barrels holding three zeros at once.
// Needs Playwright's browser; where it is missing the browser tests are skipped and say so (the Checks workflow has it).
//   node --test test/barrels.test.js

const test = require('node:test');
const assert = require('node:assert');
const { spawn } = require('node:child_process');
const { existsSync } = require('node:fs');
const path = require('node:path');
const { raw, flat } = require('../lib/data').load();
const guns = require('../lib/guns');
const B = require('../public/builds.js');
const E = require('../public/engine.js');

const root = path.join(__dirname, '..');
const PORT = Number(process.env.TEST_PORT || 8996);
const PASS = 'open sesame';
const base = `http://127.0.0.1:${PORT}`;
let browser = null, server = null, chromium = null;
try { ({ chromium } = require('playwright')); if (!existsSync(chromium.executablePath())) chromium = null; } catch { chromium = null; }
const skip = chromium ? false : "Playwright's browser is missing on this machine; the Checks workflow runs these";
const rifles = guns.fromFiles(raw);
const TWO = ['barrett-mrad-mk22', 'blaser-r8'];
const ICAO = { altitudeFt: 0, tempF: 59, pressureInHg: 29.92, humidity: 0 };
const served = () => ({ ...JSON.parse(JSON.stringify(flat)), rifles: JSON.parse(JSON.stringify(rifles)) });

// --- the figures, no browser -------------------------------------------------------------------------------------------------
test('range-day-twenty steps 3 and 4: the two follow the eleven, marked expansion rifles; each has three barrels whose calibers make its own, the first barrel its barrelIn, every barrel\'s loads its loads, each load its barrel\'s caliber', () => {
  const ids = Object.keys(rifles);
  assert.deepEqual(ids.slice(11, 13), TWO); // range-day-twenty-four: the five pistols follow them
  const want = {
    'barrett-mrad-mk22': ['.338 Lapua Magnum', '.300 Norma Magnum', '7.62x51'],
    'blaser-r8': ['7.62x51', '6.5 PRC', '.375 H&H Magnum'],
  };
  for (const id of TWO) {
    const r = rifles[id];
    assert.equal(r.expansion, true, id); assert.equal(r.playable, true, id);
    assert.deepEqual(r.barrels.map((b) => b.caliber), want[id], id);
    assert.equal(r.caliber, want[id].join(' / '), id);
    assert.equal(r.barrelIn, r.barrels[0].barrelIn, `${id}: barrelIn is the first barrel's`);
    assert.deepEqual(r.loads, r.barrels.flatMap((b) => b.loads), `${id}: loads are the barrels' loads`);
    for (const b of r.barrels) {
      assert.ok(b.loads.length >= 2, `${id} ${b.id}: two or more loads`);
      for (const l of b.loads) assert.equal(flat.loads[l].caliber, b.caliber, `${id} ${b.id}: ${l}`);
      assert.ok(b.barrelIn >= 16 && b.barrelIn <= 30, `${id} ${b.id}: ${b.barrelIn} in`);
      assert.ok(b.recoilFactor > 0 && b.recoilFactor < 5, `${id} ${b.id}: recoil`);
      assert.equal(typeof flat.workbench.fpsPerInch[b.caliber], 'number', `${b.caliber}: speed per inch`);
    }
    assert.ok(r.collection.includes(r.defaultSight) || r.sights.includes(r.defaultSight), `${id}: a default sight it carries`);
  }
  assert.equal(rifles['barrett-mrad-mk22'].defaultSight, 'leupold-mark5hd-5-25', 'the Barrett opens on the Leupold Mark 5HD, the MK22 system\'s issued scope');
  assert.deepEqual(raw.rifles['barrett-mrad-mk22'].sights, [], 'the Barrett has no iron sights');
});

test('range-day-twenty step 2: each load\'s speed from its barrel is the maker\'s moved by the caliber\'s speed per inch (the single-barrel loads\' rule), and the engine is handed that speed', () => {
  const d = served(), lines = [];
  for (const id of TWO) {
    const r = rifles[id];
    for (const b of r.barrels) for (const l of b.loads) {
      const L = flat.loads[l];
      const want = Math.round(L.makerFps - (L.makerBarrelIn - b.barrelIn) * flat.workbench.fpsPerInch[b.caliber]);
      assert.equal(r.loadFps[l], want, `${id} ${b.id} ${l}`);
      assert.equal(B.loadFor(d, id, l).muzzleFps, want, `${id} ${l}: loadFor hands the engine the barrel's speed`);
      assert.equal(B.barrelOf(d, id, l).id, b.id, `${l} is fired from barrel ${b.id}`);
      lines.push(`${id} ${b.id} (${b.barrelIn} in): ${l} ${L.makerFps} fps from ${L.makerBarrelIn} in -> ${want} fps`);
    }
  }
  console.log('  ' + lines.join('\n  '));
});

test('range-day-twenty step 2: the eleven rifles are untouched by the barrels: no barrels, no loadFps, each load its own speed, barrelOf null', () => {
  const d = served();
  // range-day-thirty-one: the two XDs carry loadFps from their own barrels (speedFromBarrel; test/wide-mover.test.js proves them)
  for (const id of Object.keys(rifles).filter((k) => !TWO.includes(k) && !['springfield-xd-1', 'springfield-xd-2'].includes(k))) {
    assert.equal(rifles[id].barrels, undefined, id); assert.equal(rifles[id].loadFps, undefined, id);
    for (const l of rifles[id].loads) { assert.equal(B.loadFor(d, id, l), d.loads[l], `${id} ${l}`); assert.equal(B.barrelOf(d, id, l), null); }
  }
});

test('range-day-twenty step 2: a workbench build of a rifle whose barrels change its caliber keeps each barrel\'s speeds and its barrels; only a scope\'s mount can change', () => {
  const d = served();
  const vortex = B.mountsOf(d, 'vortex-razor-1-10');
  B.withBuilds(d, [{ id: 'b-mradlow', name: 'low', rifle: 'barrett-mrad-mk22', barrelIn: d.rifles['barrett-mrad-mk22'].barrelIn, mounts: { 'vortex-razor-1-10': vortex[vortex.length - 1].name } }]);
  const b = d.rifles['b-mradlow'], r = rifles['barrett-mrad-mk22'];
  assert.deepEqual(b.loadFps, r.loadFps, 'each load keeps its barrel\'s speed');
  assert.deepEqual(b.barrels, r.barrels);
  for (const l of r.loads) assert.equal(B.loadFor(d, 'b-mradlow', l).muzzleFps, r.loadFps[l], l);
  assert.equal(B.barrelOf(d, 'b-mradlow', r.barrels[2].loads[0]).id, r.barrels[2].id);
  assert.notEqual(b.sightHeightIn['vortex-razor-1-10'], r.sightHeightIn['vortex-razor-1-10'], 'the mount changed the height');
});

test('range-day-twenty step 2: a bad barrel is refused by name', () => {
  const rec = () => JSON.parse(JSON.stringify(guns.toRecord('barrett-mrad-mk22', raw.rifles['barrett-mrad-mk22'])));
  const L0 = raw.rifles['barrett-mrad-mk22'].barrels[0].loads[0];
  let r = rec(); r.fields.game.barrels[1].loads.push(L0);
  assert.throws(() => guns.fromRecords([r], raw), new RegExp(`load '${L0}' is listed by barrel '[a-z0-9-]+' and barrel '[a-z0-9-]+'; a load belongs to one barrel`));
  r = rec(); r.fields.game.barrels = [r.fields.game.barrels[0]];
  assert.throws(() => guns.fromRecords([r], raw), /barrels must list two or more barrels/);
  r = rec(); r.fields.game.caliber = r.fields.caliber = '.338 Lapua Magnum';
  assert.throws(() => guns.fromRecords([r], raw), /caliber must be the barrels' calibers joined/);
  r = rec(); r.fields.game.loads = [...r.fields.game.loads].reverse();
  assert.throws(() => guns.fromRecords([r], raw), /loads must be the barrels' loads in the barrels' order/);
  r = rec(); const g = r.fields.game; const tmp = g.barrels[0].loads; g.barrels[0].loads = g.barrels[2].loads; g.barrels[2].loads = tmp; g.loads = g.barrels.flatMap((b) => b.loads);
  assert.throws(() => guns.fromRecords([r], raw), /is .*, not the barrel '[a-z0-9-]+''s /);
});

test('range-day-twenty step 6: the two gun records say they are no one\'s, and pass the same check as the file', () => {
  for (const id of TWO) {
    const rec = guns.toRecord(id, raw.rifles[id]);
    assert.equal(rec.fields.whose, guns.EXPANSION_WHOSE);
    assert.equal(rec.fields.gameId, id);
    assert.equal(rec.fields.caliber, raw.rifles[id].caliber);
    assert.deepEqual(guns.fromRecords([rec], raw)[id], rifles[id]);
  }
});

// Hornady Match .338 Lapua Magnum 285 gr ELD Match (#82300): Hornady's published figures, 200 yd zero, the sight 1.5 in over the
// bore, 2,745 fps from a 24 in barrel, as a review site relays them as "manufacturer-published" (https://ammoreports.com/hornady-338-lapua-285-grain-eld-match/,
// search text, read 2026-11-28): 100 yd +1.8 in, 200 yd 0, 300 yd -7.2, 400 yd -20.3, 500 yd -39.8. Hornady's own page did not show
// its table in the indexed text. The table gives no speeds downrange, so only the drop is checked.
const HORNADY_338 = { 100: 1.8, 200: 0, 300: -7.2, 400: -20.3, 500: -39.8 };
test('range-day-twenty step 7: Hornady 285 gr ELD Match .338 Lapua Magnum against Hornady\'s table, G7 0.394, 2,745 fps, drop within 0.2 MOA to 500 yd (the tolerance the other makers\' checks use)', () => {
  const load = flat.loads['hornady-338lm-285-eldm'];
  assert.deepEqual([load.muzzleFps, load.makerFps, load.makerBarrelIn, load.bc, load.dragModel], [2745, 2745, 24, 0.394, 'G7']);
  const base = { load, drag: flat.physics.dragTables, conditions: ICAO, wind: [], sightHeightIn: 1.5 };
  const el = E.zeroElevationMoa(base, 200);
  const lines = [];
  for (const y of Object.keys(HORNADY_338).map(Number)) {
    const r = E.fly({ ...base, elevationMoa: el, windageMoa: 0, targetYards: y });
    const diff = (r.hit.upIn - HORNADY_338[y]) / E.inchesPerMoa(y);
    lines.push(`${y} yd: drop ${r.hit.upIn.toFixed(1)} vs Hornady ${HORNADY_338[y]} in (${diff.toFixed(2)} MOA); ${r.speedFps.toFixed(0)} fps`);
    assert.ok(Math.abs(diff) <= 0.2, lines[lines.length - 1]);
  }
  console.log('  Hornady .338 Lapua Magnum 285 gr ELD Match (G7 0.394, 2,745 fps, ICAO air, sight 1.5 in, 200 yd zero):\n    ' + lines.join('\n    '));
});

// --- in a browser ------------------------------------------------------------------------------------------------------------
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function up() { for (let i = 0; i < 100; i++) { try { await fetch(`${base}/alive`); return; } catch { await wait(50); } } throw new Error('server never answered'); }
async function signedIn(viewport) {
  const context = await browser.newContext({ viewport: viewport || { width: 412, height: 915 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`${base}/login`);
  await page.fill('#passphrase', PASS);
  await page.click('button[type=submit]');
  await page.waitForURL(`${base}/`);
  await page.waitForFunction(() => document.querySelector('#set li'));
  await page.evaluate(() => { try { localStorage.clear(); localStorage.setItem('range-day:picture', JSON.stringify('plain')); } catch {} });
  return { page, context, errors };
}
const engineFor = (rifleId, sightId, loadId, yards, setting, w, extra) => {
  const R = rifles[rifleId], S = flat.sights[sightId];
  return E.shoot({
    load: { ...flat.loads[loadId], muzzleFps: R.loadFps[loadId] }, drag: flat.physics.dragTables, powder: flat.physics.powderTemperature,
    rifle: { sightHeightIn: R.sightHeightIn[sightId], boreOffsetMoa: { up: R.boreOffsetMoa.up, right: R.boreOffsetMoa.right } },
    sight: { clickMoa: S.clickMoa, windageClickMoa: S.windageClickMoa, elevationClicks: setting.elevationClicks, windageClicks: setting.windageClicks },
    conditions: { altitudeFt: w.altitudeFt, tempF: w.tempF, pressureInHg: w.pressureInHg, humidity: w.humidity }, wind: w.wind, targetYards: yards, ...extra });
};

test.before(async () => {
  if (skip) return;
  server = spawn('node', ['server.js'], { cwd: root, env: { ...process.env, PORT: String(PORT), APP_PASSWORD: PASS, COOKIE_SECRET: 'x'.repeat(64), COOKIE_INSECURE: '1', SENTRY_DSN: '' }, stdio: ['ignore', 'ignore', 'inherit'] });
  await up();
  browser = await chromium.launch();
});
test.after(async () => { if (browser) await browser.close(); if (server) server.kill(); });

// One barrel: picked on home under "More rifles", the Barrel control naming its caliber; a zero saved at the bench, the hole
// the engine's; a shot on the line through the rifle's default scope, the strike the engine's to every digit.
async function zeroAndFire(page, id, barrel, clicksUp) {
  const R = rifles[id], SIGHT = R.defaultSight, LOAD = barrel.loads[0];
  await page.goto(`${base}/`); await page.waitForSelector('.rifle.turn');
  if (!(await page.$('.rifles-head'))) { await page.click('.rifle.turn'); await page.waitForSelector('.rifles-head'); }
  await page.click(`.rifle[data-rifle="${id}"]`); await page.waitForSelector(`.rifle.picked[data-rifle="${id}"]`);
  assert.equal(await page.textContent('#load-label'), 'Barrel and load', 'the load list picks the barrel for a rifle whose barrel changes its caliber');
  assert.deepEqual(await page.$$eval('#load optgroup', (o) => o.map((x) => x.label)), R.barrels.map((b) => `${b.caliber} barrel, ${b.barrelIn} in`));
  assert.deepEqual(await page.$$eval('#load optgroup', (o) => o.map((g) => [...g.querySelectorAll('option')].map((x) => x.value))), R.barrels.map((b) => b.loads), 'each barrel\'s loads under it');
  await page.selectOption('#load', LOAD);
  assert.equal((await page.$eval('#load', (el) => el.selectedOptions[0].textContent)), `${barrel.short} · ${flat.loads[LOAD].name}`, 'the closed list shows the barrel');
  const q = `course=${R.firstCourse}&rifle=${id}&sight=${SIGHT}&load=${LOAD}`;
  await page.goto(`${base}/zero?${q}`); await page.waitForSelector('#fire5'); await page.waitForFunction(() => window.RangeDayZero && /zeroing supply/.test(document.getElementById('rounds').textContent));
  assert.match(await page.textContent('#bench-short'), new RegExp(barrel.short.replace(/[.()&]/g, '\\$&')), 'the bench names the fitted barrel');
  assert.match(await page.textContent('#intro'), new RegExp(`${barrel.caliber.replace(/[.()&]/g, '\\$&')} barrel`));
  const b = await page.evaluate(() => { Math.random = () => 0.5; performance.now = () => 1000; document.getElementById('fire1').click(); const d = RangeDayZero.day; return { shot: d.shots[d.shots.length - 1], w: d.weather, distance: RangeDayZero.distance, setting: { ...RangeDayZero.setting } }; });
  const eb = engineFor(id, SIGHT, LOAD, b.distance, b.setting, b.w, { targetRiseFt: 0, t0: 1, rand: () => 0.5 });
  assert.equal(b.shot.upIn, Math.round(eb.hit.upIn * 100) / 100, 'the bench\'s hole, up');
  assert.equal(b.shot.rightIn, Math.round(eb.hit.rightIn * 100) / 100, 'the bench\'s hole, right');
  for (let i = 0; i < clicksUp; i++) await page.click('#el-up');
  await page.click('#save');
  const saved = await page.evaluate(([r, s, l]) => RD.getZero(r, s, l), [id, SIGHT, LOAD]);
  await page.goto(`${base}/line?view=sight&${q}`); await page.waitForSelector('#fire'); await page.waitForFunction(() => window.RangeDayLine);
  assert.match(await page.textContent('#line-short'), new RegExp(barrel.short.replace(/[.()&]/g, '\\$&')), 'the line names the fitted barrel');
  const l = await page.evaluate(() => { RangeDayLine.setTarget(RangeDayLine.targets.find((t) => t.kind === 'steel').key); RangeDayLine.setHold(0, 0); RangeDayLine.fire(9); RangeDayLine.landAll(); const d = RD.openDay(); return { shot: d.shots[d.shots.length - 1], row: RangeDayLine.log[RangeDayLine.log.length - 1], input: RangeDayLine.lastShotInput, w: d.weather, setting: RangeDayLine.setting }; });
  assert.equal(l.setting.elevationClicks, saved.elevationClicks, 'the line opens on the barrel\'s saved zero');
  const el = await page.evaluate(([id, S, h, input, setting, w, load, R]) => { const E = RangeDayEngine; return RD.data().then((d) => E.shoot({
    load: RD.loadFor(d, id, load), drag: d.physics.dragTables, powder: d.physics.powderTemperature,
    rifle: { sightHeightIn: h, boreOffsetMoa: { up: R.boreOffsetMoa.up, right: R.boreOffsetMoa.right } },
    sight: { clickMoa: S.clickMoa, windageClickMoa: S.windageClickMoa, elevationClicks: setting.elevationClicks, windageClicks: setting.windageClicks },
    conditions: RD.conditionsOf(w), wind: w.wind, targetYards: input.targetYards, targetRiseFt: input.targetRiseFt, t0: 0, rand: E.seeded(9) })); }, [id, flat.sights[SIGHT], R.sightHeightIn[SIGHT], l.input, l.setting, l.w, LOAD, R]);
  const node = engineFor(id, SIGHT, LOAD, l.input.targetYards, l.setting, l.w, { targetRiseFt: l.input.targetRiseFt, t0: 0, rand: E.seeded(9) });
  assert.ok(Math.abs(node.hit.upIn - el.hit.upIn) < 1e-9 && Math.abs(node.hit.rightIn - el.hit.rightIn) < 1e-9, 'Node\'s engine agrees with the browser\'s');
  assert.equal(l.row.upIn, el.hit.upIn, 'where it landed, up: the engine\'s, every digit');
  assert.equal(l.row.rightIn, el.hit.rightIn, 'where it landed, right: the engine\'s, every digit');
  assert.equal(l.shot.flightS, el.timeS, 'the time of flight is the engine\'s');
  // pack up so the next barrel starts its own day
  await page.evaluate(() => RD.packUp());
  return { LOAD, SIGHT, b, l, el, saved };
}

for (const id of TWO) {
  test(`range-day-twenty verify 3, ${id}: each barrel picked on home, zeroed at the bench and fired on the line through a collection scope, the strike the engine's to every digit; the barrels' zeros held apart at once`, { skip }, async () => {
    const R = rifles[id];
    const { page, context, errors } = await signedIn();
    const got = [];
    for (const [i, barrel] of R.barrels.entries()) {
      const g = await zeroAndFire(page, id, barrel, i + 1);
      got.push(g);
      console.log(`  ${id} ${barrel.id} (${g.SIGHT}, ${g.LOAD}, ${R.loadFps[g.LOAD]} fps): bench at ${g.b.distance} yd: hole ${g.b.shot.upIn}, ${g.b.shot.rightIn} in; line at ${g.l.input.targetYards} yd: ${g.l.row.upIn} in up, ${g.l.row.rightIn} in right, ${g.l.shot.flightS} s; the engine: ${g.el.hit.upIn}, ${g.el.hit.rightIn}, ${g.el.timeS} s`);
    }
    // three zeros at once, one per barrel, each under its own load's key, each as saved
    const zeros = await page.evaluate(([id, sight, loads]) => loads.map((l) => ({ l, key: `range-day:zero:${id}:${sight}:${l}`, z: RD.getZero(id, sight, l) })), [id, R.defaultSight, got.map((g) => g.LOAD)]);
    for (const [i, z] of zeros.entries()) {
      assert.ok(z.z && z.z.elevationClicks === got[i].saved.elevationClicks, `${z.key}: barrel ${R.barrels[i].id}'s zero kept`);
      assert.ok(await page.evaluate((k) => localStorage.getItem(k) !== null, z.key), `${z.key} stored`);
    }
    assert.equal(new Set(zeros.map((z) => z.z.elevationClicks)).size, zeros.length, 'three different zeros held at once');
    assert.deepEqual(errors, []);
    await context.close();
  });
}

test('range-day-twenty step 5: home names the picked rifle beside Sight when its list is folded away; the load list picks the barrel only for a rifle whose barrel changes its caliber', { skip }, async () => {
  const { page, context, errors } = await signedIn();
  await page.goto(`${base}/`); await page.waitForSelector('.rifle.turn');
  await page.click('.rifle[data-rifle="iwi-x95"]');
  assert.equal(await page.textContent('#sight-label'), 'Sight');
  assert.equal(await page.textContent('#load-label'), 'Load', 'a rifle with one barrel: Load, as before');
  assert.equal(await page.$$eval('#load optgroup', (o) => o.length), 0);
  await page.click('.rifle.turn'); await page.waitForSelector('.rifles-head');
  assert.equal(await page.textContent('#sight-label'), 'Sight, on the IWI Tavor X95');
  await page.click('.rifle[data-rifle="blaser-r8"]');
  assert.equal(await page.textContent('#sight-label'), 'Sight');
  assert.equal(await page.textContent('#load-label'), 'Barrel and load');
  await page.click('.rifle.turn[data-list="first"]'); // range-day-twenty-four: the doors name their list
  assert.match(await page.textContent('#sight-label'), /^Sight, on the Blaser R8/);
  assert.deepEqual(errors, []);
  await context.close();
});
