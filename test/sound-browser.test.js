'use strict';
// range-day-twenty-one verify 3 and 4, in a real browser signed in through the form: the Remington .22, the BCM 5.56 and the
// Barrett's .338 Lapua barrel each fired once on the firing line; the shot's sound is each rifle's own profile (lib/sound.js,
// served as /sound.js), the numbers differing the way the figures say; the zero bench and a day played back use the firing
// rifle's own sound; and a rifle the profile does not know still makes the old generic bang, not silence. Needs Playwright's
// browser; where it is missing these are skipped and say so (the Checks workflow has it).
//   npm test

const test = require('node:test');
const assert = require('node:assert');
const { spawn } = require('node:child_process');
const { existsSync } = require('node:fs');
const path = require('node:path');
const { raw, flat } = require('../lib/data').load();
const guns = require('../lib/guns');
const S = require('../lib/sound');

const root = path.join(__dirname, '..');
const PORT = Number(process.env.TEST_PORT || 8998);
const PASS = 'open sesame';
const base = `http://127.0.0.1:${PORT}`;
let browser = null, server = null, chromium = null;
try { ({ chromium } = require('playwright')); if (!existsSync(chromium.executablePath())) chromium = null; } catch { chromium = null; }
const skip = chromium ? false : "Playwright's browser is missing on this machine; the Checks workflow runs these";
const rifles = guns.fromFiles(raw);
const d = { ...flat, rifles };

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function up() { for (let i = 0; i < 100; i++) { try { await fetch(`${base}/alive`); return; } catch { await wait(50); } } throw new Error('server never answered'); }
async function signedIn() {
  const context = await browser.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 1 });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`${base}/login`);
  await page.fill('#passphrase', PASS);
  await page.click('button[type=submit]');
  await page.waitForURL(`${base}/`);
  await page.evaluate(() => { try { localStorage.clear(); localStorage.setItem('range-day:picture', JSON.stringify('plain')); } catch {} });
  return { page, context, errors };
}
test.before(async () => {
  if (skip) return;
  server = spawn('node', ['server.js'], { cwd: root, env: { ...process.env, PORT: String(PORT), APP_PASSWORD: PASS, COOKIE_SECRET: 'x'.repeat(64), COOKIE_INSECURE: '1', SENTRY_DSN: '' }, stdio: ['ignore', 'ignore', 'inherit'] });
  await up();
  browser = await chromium.launch();
});
test.after(async () => { if (browser) await browser.close(); if (server) server.kill(); });

// The three the brief names, each with its first load (the Barrett's first barrel is its .338 Lapua).
const THREE = [
  { id: 'remington-22', words: '.22 LR' },
  { id: 'bcm-ar15', words: '5.56' },
  { id: 'barrett-mrad-mk22', words: '.338 Lapua' },
].map((x) => ({ ...x, load: rifles[x.id].loads[0], sight: rifles[x.id].defaultSight, course: rifles[x.id].firstCourse }));
const q = (x) => `course=${x.course}&rifle=${x.id}&sight=${x.sight}&load=${x.load}`;
const strip = (p) => ({ thump: p.thump, crack: p.crack, actionNoise: p.actionNoise });

test('range-day-twenty-one verify 3: the .22, the 5.56 and the .338 Lapua fired once each on the line: each shot plays its own rifle\'s sound, the figures in the direction the data says; the bench and a day played back use the firing rifle\'s own', { skip }, async () => {
  const { page, context, errors } = await signedIn();
  const got = {};
  for (const x of THREE) {
    await page.goto(`${base}/line?view=sight&${q(x)}`); await page.waitForSelector('#fire'); await page.waitForFunction(() => window.RangeDayLine);
    await page.waitForFunction(() => typeof window.RangeDaySound === 'object', null, { timeout: 10000 }); // /sound.js loads after the page is parsed (defer)
    // The player's Fire button, as a finger presses it.
    await page.dispatchEvent('#fire', 'pointerdown', { button: 0, pointerType: 'touch' });
    const p = await page.evaluate(() => RD.lastShotProfile());
    assert.ok(p && !p.generic, `${x.id}: its own sound, not the generic bang`);
    assert.equal(p.loudness, 1, 'the line\'s shot at its own loudness, as before');
    assert.deepEqual(strip(p), strip(S.profile(d, x.id, x.load)), `${x.id}: the numbers lib/sound.js works out in node`);
    got[x.id] = p;
    console.log(`#   ${x.words} (${x.id}, ${x.load}): ${p.energyFtLb} ft-lb; thump gain ${p.thump.gain}, ${p.thump.startHz} to ${p.thump.endHz} Hz over ${p.thump.decayS} s; crack gain ${p.crack.gain}, filter ${p.crack.startHz} to ${p.crack.endHz} Hz over ${p.crack.decayS} s; action ${p.actionNoise.kind} (${p.actionNoise.events.map((e) => `${e.atS} s`).join(', ')})`);
    // The shot lands and is written to the day, then the day is packed up so the next rifle starts its own.
    await page.evaluate(() => { RangeDayLine.landAll(); RD.packUp(); });
  }
  const [rim, ar, lapua] = THREE.map((x) => got[x.id]);
  assert.ok(rim.thump.gain < ar.thump.gain && ar.thump.gain < lapua.thump.gain, 'the boom grows .22 to 5.56 to .338');
  assert.ok(rim.thump.startHz > ar.thump.startHz && ar.thump.startHz > lapua.thump.startHz, 'and deepens');
  assert.ok(rim.thump.decayS < ar.thump.decayS && ar.thump.decayS < lapua.thump.decayS, 'and lasts longer');
  assert.ok(lapua.crack.startHz < ar.crack.startHz, 'the .338\'s wider bore, the deeper crack');
  assert.deepEqual([rim.actionNoise.kind, ar.actionNoise.kind, lapua.actionNoise.kind], ['semi-automatic', 'semi-automatic', 'bolt']); // range-day-thirty-five: the .22 is a semi-automatic

  // The zero bench: the 5.56's shot, at the bench's own half loudness, is the 5.56's sound.
  const x = THREE[1];
  await page.goto(`${base}/zero?${q(x)}`); await page.waitForSelector('#fire1'); await page.waitForFunction(() => window.RangeDayZero && /zeroing supply/.test(document.getElementById('rounds').textContent));
  await page.waitForFunction(() => typeof window.RangeDaySound === 'object', null, { timeout: 10000 }); // the bench loads it too
  await page.click('#fire1');
  const b = await page.evaluate(() => RD.lastShotProfile());
  assert.ok(b && !b.generic, 'the bench plays the rifle\'s own sound');
  assert.equal(b.loudness, 0.5, 'the bench\'s shot at its own loudness, as before');
  assert.deepEqual(strip(b), strip(S.profile(d, x.id, x.load)));
  await page.evaluate(() => RD.packUp()); // the bench's shot is the day's: packed up so the next page starts the .338's own day
  console.log(`#   the bench, ${x.id}: loudness ${b.loudness}, thump gain ${b.thump.gain}, crack ${b.crack.startHz} Hz, action ${b.actionNoise.kind}`);

  // A day played back: a day of the .338 Lapua with a shot on the line, finished, then played back through the spotting scope.
  const y = THREE[2];
  await page.goto(`${base}/line?view=sight&${q(y)}`); await page.waitForSelector('#fire'); await page.waitForFunction(() => window.RangeDayLine);
  const dayId = await page.evaluate(() => { RangeDayLine.setTarget(RangeDayLine.targets.find((t) => t.kind === 'steel').key); RangeDayLine.setHold(0, 0); RangeDayLine.fire(3); RangeDayLine.landAll(); return RD.packUp().id; });
  await page.goto(`${base}/playback?id=${encodeURIComponent(dayId)}`); await page.waitForFunction(() => window.RangeDayLine && RangeDayLine.playback);
  assert.equal(await page.evaluate(() => RD.lastShotProfile()), null, 'nothing played before the playback reaches the shot');
  await page.waitForFunction(() => RD.lastShotProfile() !== null, null, { timeout: 30000 });
  const pb = await page.evaluate(() => RD.lastShotProfile());
  assert.ok(!pb.generic, 'the playback plays the day\'s rifle\'s own sound');
  assert.deepEqual(strip(pb), strip(S.profile(d, y.id, y.load)));
  console.log(`#   a day played back, ${y.id}: loudness ${pb.loudness}, thump gain ${pb.thump.gain}, crack ${pb.crack.startHz} Hz, action ${pb.actionNoise.kind}`);
  assert.deepEqual(errors, []);
  await context.close();
});

test('range-day-twenty-one verify 4: a rifle the profile does not know still makes the old generic bang, not silence', { skip }, async () => {
  const { page, context, errors } = await signedIn();
  const x = THREE[1];
  await page.goto(`${base}/line?view=sight&${q(x)}`); await page.waitForSelector('#fire'); await page.waitForFunction(() => window.RangeDayLine);
  const p = await page.evaluate(() => RD.data().then((dd) => { RD.shotSound(1, RD.soundProfile(dd, 'no-such-rifle', 'no-such-load')); return RD.lastShotProfile(); }));
  assert.equal(p.generic, true, 'the generic bang');
  assert.deepEqual([p.thump.gain, p.thump.startHz, p.thump.endHz, p.thump.decayS, p.crack.gain, p.crack.startHz, p.crack.endHz, p.crack.decayS, p.actionNoise.events.length], [0.8, 90, 40, 0.35, 0.9, 6000, 300, 0.45, 0], 'the bang every rifle made before');
  // And with /sound.js gone from the page, the shot still sounds: the profile is null and the bang plays.
  const gone = await page.evaluate(() => { delete window.RangeDaySound; return RD.data().then((dd) => { RD.shotSound(1, RD.soundProfile(dd, 'bcm-ar15', dd.rifles['bcm-ar15'].loads[0])); return RD.lastShotProfile(); }); });
  assert.equal(gone.generic, true);
  console.log(`#   unknown rifle: generic ${p.generic}, thump ${p.thump.gain} at ${p.thump.startHz} Hz, crack ${p.crack.gain} at ${p.crack.startHz} Hz`);
  assert.deepEqual(errors, []);
  await context.close();
});
