'use strict';
// range-day-twenty-two in a real browser, signing in through the form: the three new collection scopes (the Vortex Razor HD Gen
// III 6-36x56, the Nightforce ATACR 7-35x56 F1, the ZCO ZC527 5-27x56), their reticles of the new kind 'drawn'. Each at its lowest
// and highest power at 412 and 1280 px wide: the view's width is the maker's field of view, and a known mark stands at its angle
// times the view's pixels per minute; home's sight chooser still fits a phone with them in it; each zeroed on the bench; a hit
// at 1,000 yards on the canyon course, walked in through the engine. Needs Playwright's browser; where it is missing the browser
// tests are skipped and say so (the Checks workflow has it).
//   node --test test/collection22.test.js

const test = require('node:test');
const assert = require('node:assert');
const { spawn } = require('node:child_process');
const { existsSync } = require('node:fs');
const path = require('node:path');
const { raw, flat } = require('../lib/data').load();
const guns = require('../lib/guns');
const E = require('../public/engine.js');

const root = path.join(__dirname, '..');
const PORT = Number(process.env.TEST_PORT || 8971);
const PASS = 'open sesame';
const base = `http://127.0.0.1:${PORT}`;
let browser = null, server = null, chromium = null;
try { ({ chromium } = require('playwright')); if (!existsSync(chromium.executablePath())) chromium = null; } catch { chromium = null; }
const skip = chromium ? false : "Playwright's browser is missing on this machine; the Checks workflow runs these";
const rifles = guns.fromFiles(raw);
const NEW = ['vortex-razor-6-36', 'nightforce-atacr-7-35-f1', 'zco-zc527-5-27'];
// each new scope on a rifle that carries it, with that rifle's first load, and the known mark read on the canvas: a point in
// minutes of angle (right, down) where the reticle's marks around it are drawn symmetrically, so the centre of their ink is that point
const ON = {
  'vortex-razor-6-36': { rifle: 'barrett-mrad-mk22', load: 'hornady-338lm-285-eldm', mark: [4, 4], what: 'the large dot 4 MOA right on the row 4 MOA down' },
  'nightforce-atacr-7-35-f1': { rifle: 'tikka-t3x-ctr', load: 'hornady-65cm-140-eldm', mark: [4, 4], what: 'the bold dot 4 MOA right on the row 4 MOA down' },
  'zco-zc527-5-27': { rifle: 'blaser-r8', load: 'hornady-65prc-147-eldm', mark: [6, 0], what: 'the even hash 6 MOA right on the main line' },
};

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function up() { for (let i = 0; i < 100; i++) { try { await fetch(`${base}/alive`); return; } catch { await wait(50); } } throw new Error('server never answered'); }
const fresh = (page) => page.evaluate(() => { try { localStorage.clear(); localStorage.setItem('range-day:picture', JSON.stringify('plain')); } catch {} });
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
  await fresh(page);
  return { page, context, errors };
}
const bench = async (page, q) => { await page.goto(`${base}/zero?${q}`); await page.waitForSelector('#fire5'); await page.waitForFunction(() => window.RangeDayZero && /zeroing supply/.test(document.getElementById('rounds').textContent)); await page.evaluate(() => window.scrollTo(0, 0)); };
const line = async (page, q) => { await page.goto(`${base}/line?view=sight&${q}`); await page.waitForSelector('#fire'); await page.waitForFunction(() => window.RangeDayLine); };
const q = (id) => `course=cta-piru&rifle=${ON[id].rifle}&sight=${id}&load=${ON[id].load}`;

test.before(async () => {
  if (skip) return;
  server = spawn('node', ['server.js'], { cwd: root, env: { ...process.env, PORT: String(PORT), APP_PASSWORD: PASS, COOKIE_SECRET: 'x'.repeat(64), COOKIE_INSECURE: '1', SENTRY_DSN: '' }, stdio: ['ignore', 'ignore', 'inherit'] });
  await up();
  browser = await chromium.launch();
});
test.after(async () => { if (browser) await browser.close(); if (server) server.kill(); });

test('range-day-twenty-two: the three new scopes are carried by every rifle on a Picatinny rail, each between 1.5 and 5 in over the bore', () => {
  for (const id of NEW) assert.equal(flat.sights[id].reticle.kind, 'drawn', id);
  const rail = Object.entries(rifles).filter(([, r]) => r.scopeMount && r.scopeMount.rail === 'picatinny');
  assert.equal(rail.length, 12);
  for (const [rid, r] of rail) for (const id of NEW) { assert.ok(r.sights.includes(id), `${rid} offers ${id}`); assert.ok(r.sightHeightIn[id] >= 1.5 && r.sightHeightIn[id] <= 5, `${rid} ${id}: ${r.sightHeightIn[id]} in`); }
  for (const id of NEW) assert.ok(rifles[ON[id].rifle].sights.includes(id) && rifles[ON[id].rifle].loads.includes(ON[id].load), id);
});

test('range-day-twenty-two (a): each new scope in proportion: at its lowest and highest power, at 412 and 1280 px wide, the view is the maker\'s field of view across and a known mark is drawn at its angle times the view\'s pixels per minute from the center', { skip }, async () => {
  const lines = []; let worst = 0;
  for (const [sizeName, viewport] of [['phone', { width: 412, height: 915 }], ['computer', { width: 1280, height: 800 }]]) {
    const { page, context, errors } = await signedIn(viewport);
    for (const id of NEW) {
      const S = flat.sights[id], [mx, my] = ON[id].mark;
      await line(page, q(id));
      for (const [end, power] of [['low', S.zoom.low], ['high', S.zoom.high]]) {
        await page.evaluate((p) => { RangeDayLine.setZoom(p); RangeDayLine.setHold(0, 0); }, power);
        await page.waitForTimeout(200);
        const r = await page.evaluate(([mx, my]) => {
          const G = RangeDayLine.geometry, size = G.viewPx, k = G.pxPerMoa, cx = size / 2, cy = size / 2;
          const A = RangeDayLine.reticleAlone().getContext('2d');
          // the ink (darkness, red counting as ink) of the reticle drawn alone on white, in the square one minute either side of the mark
          const x0 = Math.floor(cx + (mx - 1) * k), x1 = Math.ceil(cx + (mx + 1) * k), y0 = Math.floor(cy + (my - 1) * k), y1 = Math.ceil(cy + (my + 1) * k);
          const img = A.getImageData(x0, y0, x1 - x0, y1 - y0).data;
          let s = 0, sx = 0, sy = 0;
          for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
            // a pixel's share of the square (the square's edges cut the outer pixels)
            const fx = Math.max(0, Math.min(x + 1, cx + (mx + 1) * k) - Math.max(x, cx + (mx - 1) * k)), fy = Math.max(0, Math.min(y + 1, cy + (my + 1) * k) - Math.max(y, cy + (my - 1) * k));
            const i = ((y - y0) * (x1 - x0) + (x - x0)) * 4, ink = (255 - Math.min(img[i], img[i + 1], img[i + 2])) * fx * fy;
            s += ink; sx += ink * (x + 0.5); sy += ink * (y + 0.5);
          }
          return { k, size, fov: size / k, fovMoa: RangeDayLine.fovMoa, zoom: G.zoom, kind: G.reticleKind, x: sx / s - cx, y: sy / s - cy };
        }, [mx, my]);
        const want = (S.fovFtAt100[end] * 12) / E.inchesPerMoa(100);
        const ex = mx * r.k, ey = my * r.k, off = Math.hypot(r.x - ex, r.y - ey);
        lines.push(`${sizeName} ${id} at ${r.zoom}x: view ${r.fov.toFixed(3)} MOA across (${r.size} px at ${r.k.toFixed(3)} px per MOA), the maker's ${S.fovFtAt100[end]} ft at 100 yd = ${want.toFixed(3)} MOA; ${ON[id].what}: drawn ${r.x.toFixed(2)}, ${r.y.toFixed(2)} px from the center, its angle ${ex.toFixed(2)}, ${ey.toFixed(2)} px, ${off.toFixed(2)} px apart`);
        assert.equal(r.kind, 'drawn');
        assert.equal(r.zoom, power);
        assert.ok(Math.abs(r.fov - want) < 1e-6 && Math.abs(r.fovMoa - want) < 1e-9, lines[lines.length - 1]);
        assert.ok(off <= 1, lines[lines.length - 1]);
        worst = Math.max(worst, off);
      }
    }
    assert.deepEqual(errors, []);
    await context.close();
  }
  console.log(`  largest distance, mark drawn against its angle: ${worst.toFixed(2)} px\n  ` + lines.join('\n  '));
});

test('range-day-twenty-two (b): home\'s sight chooser with the three new scopes still fits a phone: at 412 and 378 px wide, on every rifle, "From the scope collection" lists all seven on each with a Picatinny rail, the list is wholly on the screen and nothing scrolls sideways', { skip }, async () => {
  const lines = [];
  const COLLECTION = Object.keys(flat.sights).filter((k) => !k.startsWith('_') && flat.sights[k].collection);
  assert.equal(COLLECTION.length, 7);
  for (const width of [412, 378]) {
    const { page, context, errors } = await signedIn({ width, height: 915 });
    // range-day-twenty-two result check, finding 2: every rifle, not two of them; a rifle with no Picatinny rail lists no collection
    for (const rid of Object.keys(flat.rifles).filter((k) => !k.startsWith('_'))) {
      await page.goto(`${base}/?rifle=${rid}`); await page.waitForSelector(`.rifle.picked[data-rifle="${rid}"]`);
      const m = await page.evaluate(() => {
        const s = document.getElementById('sight'), b = s.getBoundingClientRect();
        const groups = [...s.children].map((e) => (e.tagName === 'OPTGROUP' ? { group: e.label, options: [...e.children].map((o) => o.value) } : e.value));
        return { left: b.left, right: b.right, width: b.width, height: b.height, inner: window.innerWidth, scrollWidth: document.documentElement.scrollWidth, groups, shown: s.options[s.selectedIndex].textContent, longest: Math.max(...[...s.options].map((o) => o.textContent.length)) };
      });
      const group = m.groups.find((g) => g.group);
      const rail = flat.rifles[rid].scopeMount && flat.rifles[rid].scopeMount.rail;
      if (rail === 'picatinny') {
        assert.equal(group.group, 'From the scope collection');
        assert.deepEqual(group.options, COLLECTION, `${rid}: every collection scope, the new three last`);
      } else assert.ok(!group, `${rid}: no Picatinny rail, no collection scopes`);
      lines.push(`${width} px, ${rid}: the chooser ${m.left.toFixed(1)} to ${m.right.toFixed(1)} px (${m.width.toFixed(1)} x ${m.height.toFixed(1)}) of ${m.inner}; page ${m.scrollWidth} px wide; showing "${m.shown}"; longest choice ${m.longest} characters`);
      assert.ok(m.left >= 0 && m.right <= m.inner && m.scrollWidth <= m.inner, lines[lines.length - 1]);
    }
    // each new scope picked: the chooser shows its name and the page still fits
    for (const id of NEW) {
      await page.goto(`${base}/?rifle=${ON[id].rifle}`); await page.waitForSelector(`.rifle.picked[data-rifle="${ON[id].rifle}"]`);
      await page.selectOption('#sight', id);
      const m = await page.evaluate(() => { const s = document.getElementById('sight'), b = s.getBoundingClientRect(); return { right: b.right, inner: window.innerWidth, scrollWidth: document.documentElement.scrollWidth, shown: s.options[s.selectedIndex].textContent }; });
      lines.push(`${width} px, ${id} picked on ${ON[id].rifle}: shows "${m.shown}", right edge ${m.right.toFixed(1)} of ${m.inner}, page ${m.scrollWidth} px`);
      assert.ok(m.right <= m.inner && m.scrollWidth <= m.inner, lines[lines.length - 1]);
    }
    assert.deepEqual(errors, []);
    await context.close();
  }
  console.log('  ' + lines.join('\n  '));
});

// Zeroing as a player does it: a group of five at 100 yards, the knobs turned by the group's center in this scope's own clicks,
// again until the center is within a click and a half of the aim, then Save this zero. Every shot is the engine's (the bench page's
// own fire); nothing is set from outside but the buttons pressed.
async function zeroOnBench(page, id) {
  const S = flat.sights[id], ipm = E.inchesPerMoa(100), steps = [];
  // a day is one load: each scope's rifle and load start their own day (the open day is put away, every record kept)
  await page.evaluate(() => { localStorage.removeItem('range-day:day:open'); });
  await bench(page, q(id));
  await page.selectOption('#distance', '100');
  for (let round = 0; round < 8; round++) {
    if (await page.isVisible('#another-box')) await page.click('#another-box');
    const before = await page.evaluate(() => RangeDayZero.holes.length);
    await page.click('#fire5');
    const g = await page.evaluate((n) => { const h = RangeDayZero.holes.slice(n); return { up: h.reduce((s, x) => s + x.upIn, 0) / h.length, right: h.reduce((s, x) => s + x.rightIn, 0) / h.length, n: h.length, setting: RangeDayZero.setting }; }, before);
    const el = Math.round(-g.up / ipm / S.clickMoa), wd = Math.round(-g.right / ipm / S.windageClickMoa);
    steps.push({ at: { ...g.setting }, groupUpIn: g.up, groupRightIn: g.right, shots: g.n, turn: { el, wd } });
    if (Math.abs(g.up) <= 1.5 * S.clickMoa * ipm && Math.abs(g.right) <= 1.5 * S.windageClickMoa * ipm) break;
    const press = async (sel, n) => { for (let i = 0; i < n; i++) await page.click(sel); };
    const perMoa = Math.round(1 / S.clickMoa);
    for (const [n, big, small, bigNeg, smallNeg] of [[el, '#el-up-moa', '#el-up', '#el-down-moa', '#el-down'], [wd, '#wd-right-moa', '#wd-right', '#wd-left-moa', '#wd-left']]) {
      const a = Math.abs(n), whole = Math.floor(a / perMoa);
      await press(n > 0 ? big : bigNeg, whole); await press(n > 0 ? small : smallNeg, a - whole * perMoa);
    }
    await page.click('#fresh');
  }
  await page.click('#save');
  const saved = await page.evaluate(([r, s, l]) => JSON.parse(localStorage.getItem(`range-day:zero:${r}:${s}:${l}`)), [ON[id].rifle, id, ON[id].load]);
  return { steps, saved, words: await page.textContent('#saved') };
}

test('range-day-twenty-two: each new scope zeroed on the bench at 100 yards on a rifle that carries it, by its own clicks, and the zero saved', { skip }, async () => {
  const { page, context, errors } = await signedIn();
  const lines = [];
  for (const id of NEW) {
    const S = flat.sights[id], z = await zeroOnBench(page, id);
    const last = z.steps[z.steps.length - 1];
    lines.push(`${id} on ${ON[id].rifle} with ${ON[id].load} (${rifles[ON[id].rifle].sightHeightIn[id]} in over the bore): ` + z.steps.map((s, i) => `group ${i + 1} at ${s.at.elevationClicks}/${s.at.windageClicks} clicks: center ${s.groupUpIn.toFixed(2)} in up, ${s.groupRightIn.toFixed(2)} in right`).join('; ') + `; saved ${JSON.stringify({ elevationClicks: z.saved.elevationClicks, windageClicks: z.saved.windageClicks, zeroYards: z.saved.zeroYards })}; "${z.words.trim()}"`);
    assert.equal(z.saved.zeroYards, 100);
    assert.deepEqual([z.saved.elevationClicks, z.saved.windageClicks], [last.at.elevationClicks, last.at.windageClicks], id);
    assert.ok(Math.abs(last.groupUpIn) <= 1.5 * S.clickMoa * 1.047 && Math.abs(last.groupRightIn) <= 1.5 * S.windageClickMoa * 1.047, lines[lines.length - 1]);
    assert.ok(Math.abs(z.saved.elevationClicks) <= S.clicks / 2 && Math.abs(z.saved.windageClicks) <= (S.windageClicks || S.clicks) / 2, `${id}: within its travel`);
  }
  console.log('  ' + lines.join('\n  '));
  assert.deepEqual(errors, []);
  await context.close();
});

test('range-day-twenty-two: a hit at 1,000 yards on the canyon course with the Vortex on the Barrett MRAD .338, zeroed on the bench, the elevation dialed and walked in shot by shot through the engine', { skip }, async () => {
  const id = 'vortex-razor-6-36', S = flat.sights[id];
  const { page, context, errors } = await signedIn();
  const z = await zeroOnBench(page, id);
  await line(page, q(id));
  const plates = await page.evaluate(() => RangeDayLine.plateAngles);
  const ix = plates.findIndex((p) => p.yards === 1000);
  assert.ok(ix >= 0, 'a plate at 1,000 yards');
  await page.evaluate((k) => { RangeDayLine.setTarget(k); RangeDayLine.setZoom(36); RangeDayLine.setHold(0, 0); }, String(ix));
  const ipm = E.inchesPerMoa(1000), lines = [`zero: ${z.saved.elevationClicks}/${z.saved.windageClicks} clicks at 100 yards`];
  let hit = null;
  for (let n = 1; n <= 12 && !hit; n++) {
    const before = await page.evaluate(() => RangeDayLine.log.length);
    const shot = await page.evaluate((seed) => { RangeDayLine.fire(seed); RangeDayLine.landAll(); const e = RangeDayLine.log[RangeDayLine.log.length - 1]; return { e, setting: RangeDayLine.setting, input: RangeDayLine.lastShotInput }; }, 2200 + n);
    assert.equal(await page.evaluate(() => RangeDayLine.log.length), before + 1);
    const e = shot.e;
    lines.push(`shot ${n}: dialed ${e.el}/${e.wd} clicks (${(e.el * S.clickMoa).toFixed(2)} MOA up, ${(e.wd * S.windageClickMoa).toFixed(2)} MOA right), held ${e.heldUp}/${e.heldRight} MOA: ${e.where}${e.upIn != null ? ` (${e.upIn.toFixed(1)} in up, ${e.rightIn.toFixed(1)} in right)` : ''}; ${shot.input.muzzleFps.toFixed(0)} fps, ${shot.input.timeS.toFixed(2)} s`);
    if (e.hit) { hit = e; break; }
    // the next shot: turn the knobs by where this one struck, in the scope's own clicks, as a shooter reading the dust does
    const el = e.upIn == null ? 20 : Math.round(-e.upIn / ipm / S.clickMoa), wd = e.rightIn == null ? 0 : Math.round(-e.rightIn / ipm / S.windageClickMoa);
    const perMoa = Math.round(1 / S.clickMoa), press = async (sel, k) => { for (let i = 0; i < k; i++) await page.click(sel); };
    for (const [k, big, small, bigNeg, smallNeg] of [[el, '#el-up-moa', '#el-up', '#el-down-moa', '#el-down'], [wd, '#wd-right-moa', '#wd-right', '#wd-left-moa', '#wd-left']]) {
      const a = Math.abs(k), whole = Math.floor(a / perMoa);
      await press(k > 0 ? big : bigNeg, whole); await press(k > 0 ? small : smallNeg, a - whole * perMoa);
    }
  }
  console.log('  ' + lines.join('\n  '));
  assert.ok(hit, 'a hit at 1,000 yards within twelve shots');
  assert.deepEqual(errors, []);
  await context.close();
});
