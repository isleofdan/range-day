'use strict';
// range-day-thirty-four, task step 2: a dead-on aim always picks that target. In a real browser, signing in through the form; the
// aim is placed through the line's own doors (RangeDayLine.pickAt: the pick for an aim at exactly that point; setHold: the hold the
// frame loop's own pick reads, with its wander), and the line's own frame loop does the live picking.
//   npm test

const test = require('node:test');
const assert = require('node:assert');
const { spawn } = require('node:child_process');
const { existsSync } = require('node:fs');
const path = require('node:path');
const { flat } = require('../lib/data').load();

const root = path.join(__dirname, '..');
const PORT = Number(process.env.TEST_PORT || 8962);
const PASS = 'open sesame';
const base = `http://127.0.0.1:${PORT}`;
let browser = null, server = null, chromium = null;
try { ({ chromium } = require('playwright')); if (!existsSync(chromium.executablePath())) chromium = null; } catch { chromium = null; }
const skip = chromium ? false : "Playwright's browser is missing on this machine; the Checks workflow runs these";
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function up() { for (let i = 0; i < 100; i++) { try { await fetch(`${base}/alive`); return; } catch { await wait(50); } } throw new Error('server never answered'); }
async function signedIn() {
  const context = await browser.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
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
async function line(page, address) {
  await page.evaluate(() => { localStorage.removeItem('range-day:day:open'); localStorage.removeItem('range-day:day:packed'); });
  await page.goto(`${base}${address}`, { timeout: 120000 });
  await page.waitForFunction(() => window.RangeDayLine && !RangeDayLine.sceneLoading && RangeDayLine.picture === 'plain', null, { timeout: 120000 });
}
const PISTOL = Object.keys(flat.rifles).find((id) => flat.rifles[id] && flat.rifles[id].kind === 'pistol');
const RIFLE = 'molot-vepr-54r', SCOPE = 'utg-bugbuster-3-9x32';
// Every target on both courses, at the lowest and highest power of a sight that fits it: the Vepr's 3-9 power scope for the rifle
// line's targets (paper, standing steel and the movers), the pistol's irons (one power) for its bay's.
const CASES = [];
for (const course of ['cta-piru', 'angeles-sylmar']) {
  const sc = flat.sights[SCOPE];
  CASES.push({ course, gun: RIFLE, sight: SCOPE, load: flat.rifles[RIFLE].loads[0], powers: [sc.zoom.low, sc.zoom.high] });
  CASES.push({ course, gun: PISTOL, sight: flat.rifles[PISTOL].sights[0], load: flat.rifles[PISTOL].loads[0], powers: [null] });
}
const address = (c) => `/line?view=sight&course=${c.course}&rifle=${c.gun}&sight=${c.sight}&load=${c.load}`;

test.before(async () => {
  if (skip) return;
  server = spawn('node', ['server.js'], { cwd: root, env: { ...process.env, PORT: String(PORT), APP_PASSWORD: PASS, COOKIE_SECRET: 'x'.repeat(64), COOKIE_INSECURE: '1', SENTRY_DSN: '' }, stdio: ['ignore', 'ignore', 'inherit'] });
  await up();
  browser = await chromium.launch();
});
test.after(async () => { if (browser) await browser.close(); if (server) server.kill(); });

test('range-day-thirty-four step 2: on both courses, for every target, at the lowest and highest power of a sight that fits, an aim dead-center on the target picks it, whichever target is chosen; so does an aim anywhere on its silhouette (at 45% of its half-sizes from the center)', { skip }, async () => {
  const { page, context, errors } = await signedIn();
  let deadOn = 0, onSilhouette = 0;
  const lines = [];
  for (const c of CASES) {
    await line(page, address(c));
    for (const power of c.powers) {
      const r = await page.evaluate((power) => {
        const L = RangeDayLine; if (power) L.setZoom(power);
        const keys = L.targets.map((t) => t.key), wrong = [];
        let dead = 0, sil = 0;
        for (const chosen of keys) {
          L.setTarget(chosen);
          for (const k of keys) {
            const at = L.moverAim(k) || L.targetAt(k), size = L.targetAt(k);
            for (const [fx, fy] of [[0, 0], [0.45, 0], [-0.45, 0], [0, 0.45], [0, -0.45], [0.45, 0.45], [-0.45, -0.45]]) {
              const got = L.pickAt(at.up + fy * size.hMoa, at.right + fx * size.wMoa);
              if (fx === 0 && fy === 0) dead++; else sil++;
              if (got !== k) wrong.push(`chosen ${chosen}, aim on ${k} at (${fx}, ${fy}) picked ${got}`);
            }
          }
        }
        return { targets: keys.length, dead, sil, wrong, zoom: L.geometry.zoom };
      }, power);
      lines.push(`${c.course}, ${c.gun}, ${c.sight} at ${r.zoom}x: ${r.targets} targets; ${r.dead} dead-center aims, ${r.sil} aims on a silhouette off center; wrong: ${r.wrong.length}`);
      assert.deepEqual(r.wrong, [], `${c.course}, ${c.gun} at ${r.zoom}x`);
      deadOn += r.dead; onSilhouette += r.sil;
    }
  }
  assert.deepEqual(errors, []);
  await context.close();
  console.log(`  ${deadOn} dead-center aims and ${onSilhouette} off-center aims on a silhouette, every one picking its target\n  ` + lines.join('\n  '));
});

test('range-day-thirty-four step 2: live, through the line\'s own frame loop with the aim\'s wander: on both courses, for every target, at the lowest and highest power, the aim held dead-center on a target makes it the chosen target within the dwell and a few frames', { skip }, async () => {
  const { page, context, errors } = await signedIn();
  const lines = [];
  let picked = 0;
  for (const c of CASES) {
    await line(page, address(c));
    await page.evaluate(() => RangeDayLine.setSteady(true));
    for (const power of c.powers) {
      const r = await page.evaluate(async (power) => {
        const L = RangeDayLine; if (power) L.setZoom(power);
        const frame = () => new Promise((done) => requestAnimationFrame(() => done()));
        const keys = L.targets.map((t) => t.key), slow = [], times = [];
        for (const k of keys) {
          // start from another target, chosen by hand, so the aim has to pick this one
          L.setTarget(keys.find((x) => x !== k));
          const t0 = performance.now(); let ms = null;
          while (performance.now() - t0 < 3000) {
            const at = L.moverAim(k) || L.targetAt(k); L.setHold(at.up, at.right); // a mover's center where it is this frame
            await frame();
            if (L.target.key === k) { ms = performance.now() - t0; break; }
          }
          if (ms === null || ms > L.autoDwellS * 1000 + 400) slow.push(`${k}: ${ms === null ? 'not picked in 3 s' : `${Math.round(ms)} ms`}`); else times.push(ms);
        }
        return { n: keys.length, slow, worst: Math.round(Math.max(...times)), zoom: L.geometry.zoom };
      }, power);
      lines.push(`${c.course}, ${c.gun} at ${r.zoom}x: ${r.n} targets picked; slowest ${r.worst} ms`);
      assert.deepEqual(r.slow, [], `${c.course}, ${c.gun} at ${r.zoom}x`);
      picked += r.n;
    }
  }
  assert.deepEqual(errors, []);
  await context.close();
  console.log(`  ${picked} live picks\n  ` + lines.join('\n  '));
});

test('range-day-thirty-four step 2: where the canyon\'s 550-yard mover crosses in front of the 800-yard plate, a dead-on aim at either picks it whichever was chosen, the aim where both silhouettes overlap picks the mover in front; in the gap between them the chosen one keeps the pick, so it does not flap', { skip }, async () => {
  const { page, context, errors } = await signedIn();
  await line(page, address(CASES[0]));
  const r = await page.evaluate(() => {
    const L = RangeDayLine;
    const mover = L.targets.find((t) => t.mover && t.yards === 550), plate = L.targets.find((t) => !t.mover && t.kind === 'steel' && t.yards === 800);
    if (!mover || !plate) return { missing: true };
    const ms = L.targetAt(mover.key), ps = L.targetAt(plate.key);
    // the line's clock moved on, a tenth of a second at a time, to where the mover's silhouette stands half over the plate's
    let found = null;
    for (let s = 0; s < 120 && !found; s += 0.05) {
      const m = L.moverAim(mover.key, s), p = L.targetAt(plate.key), dx = Math.abs(m.right - p.right);
      if (dx > ms.wMoa * 0.4 && dx < (ms.wMoa + ps.wMoa) / 2 * 0.8 && Math.abs(m.up - p.up) < (ms.hMoa + ps.hMoa) / 2) found = s;
    }
    if (found === null) return { never: true };
    L.advanceClock(found);
    const m = L.moverAim(mover.key), p = L.targetAt(plate.key), side = Math.sign(p.right - m.right);
    const out = {};
    for (const chosen of [plate.key, mover.key]) {
      L.setTarget(chosen);
      const m2 = L.moverAim(mover.key), p2 = L.targetAt(plate.key);
      out[chosen] = {
        moverCenter: L.pickAt(m2.up, m2.right),
        plateFarEdge: L.pickAt(p2.up, p2.right + side * ps.wMoa * 0.45), // the plate's side away from the mover: only the plate there
        overlap: L.pickAt((m2.up + p2.up) / 2, (m2.right + side * ms.wMoa * 0.45)), // the mover's edge toward the plate, over the plate
      };
    }
    // the gap: a moment when the two stand apart, the aim halfway between their facing edges
    let gap = null;
    for (let s = 0; s < 120 && !gap; s += 0.05) {
      const mm = L.moverAim(mover.key, s), pp = L.targetAt(plate.key), dx = Math.abs(mm.right - pp.right), edges = dx - (ms.wMoa + ps.wMoa) / 2;
      if (edges > 0.3 && edges < 0.9 && Math.abs(mm.up - pp.up) < 0.5) gap = s;
    }
    if (gap !== null) {
      L.advanceClock(gap);
      out.gap = {};
      for (const chosen of [plate.key, mover.key]) {
        L.setTarget(chosen);
        const mm = L.moverAim(mover.key), pp = L.targetAt(plate.key), sd = Math.sign(pp.right - mm.right);
        const mid = { up: (mm.up + pp.up) / 2, right: (mm.right + sd * ms.wMoa / 2 + pp.right - sd * ps.wMoa / 2) / 2 };
        out.gap[chosen] = L.pickAt(mid.up, mid.right);
      }
    }
    return { mover: mover.key, plate: plate.key, at: found, out };
  });
  assert.ok(!r.missing && !r.never, JSON.stringify(r));
  for (const chosen of [r.plate, r.mover]) {
    assert.equal(r.out[chosen].moverCenter, r.mover, `chosen ${chosen}: dead-on the mover picks it`);
    assert.equal(r.out[chosen].plateFarEdge, r.plate, `chosen ${chosen}: on the plate, clear of the mover, picks the plate`);
    assert.equal(r.out[chosen].overlap, r.mover, `chosen ${chosen}: where both overlap, the mover in front`);
  }
  assert.ok(r.out.gap, 'a moment with a gap between them');
  for (const chosen of [r.plate, r.mover]) assert.equal(r.out.gap[chosen], chosen, `in the gap the chosen ${chosen} keeps the pick`);
  assert.deepEqual(errors, []);
  await context.close();
  console.log(`  ${JSON.stringify(r)}`);
});

test('range-day-thirty-four step 2, after Dan\'s phone check ("harder with, say, an ACOG", aiming by touch): through the 4x ACOG and the 3-9x scope at both ends, on both courses, an aim 4 screen pixels off any target\'s edge (a fingertip\'s miss) picks that target whenever it is the nearest target by angle, whichever target is chosen', { skip }, async () => {
  const { page, context, errors } = await signedIn();
  const lines = [];
  let aims = 0;
  for (const course of ['cta-piru', 'angeles-sylmar']) {
    for (const [gun, sight, powers] of [['bcm-ar15', 'trijicon-acog-ta31f', [null]], [RIFLE, SCOPE, [flat.sights[SCOPE].zoom.low, flat.sights[SCOPE].zoom.high]]]) {
      await line(page, `/line?view=sight&course=${course}&rifle=${gun}&sight=${sight}&load=${flat.rifles[gun].loads[0]}`);
      for (const power of powers) {
        const r = await page.evaluate((power) => {
          const L = RangeDayLine; if (power) L.setZoom(power);
          const k = L.geometry.pxPerMoa, off = 4 / k, keys = L.targets.map((t) => t.key), wrong = [];
          const where = (key) => { const a = L.moverAim(key) || L.targetAt(key), s = L.targetAt(key); return { up: a.up, right: a.right, w: s.wMoa, h: s.hMoa }; };
          const edge = (t, p) => Math.hypot(Math.max(0, Math.abs(p.right - t.right) - t.w / 2), Math.max(0, Math.abs(p.up - t.up) - t.h / 2));
          let n = 0, smallest = Infinity;
          for (const chosen of keys) {
            L.setTarget(chosen);
            const at = Object.fromEntries(keys.map((key) => [key, where(key)]));
            for (const key of keys) {
              const t = at[key]; smallest = Math.min(smallest, t.w * k);
              for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
                const p = { right: t.right + dx * (t.w / 2 + off), up: t.up + dy * (t.h / 2 + off) };
                // only where this target is the nearest by angle (by a clear pixel) is it the one the finger meant
                if (keys.some((o) => o !== key && edge(at[o], p) <= edge(t, p) + 1 / k)) continue;
                n++;
                const got = L.pickAt(p.up, p.right);
                if (got !== key) wrong.push(`chosen ${chosen}, 4 px ${dx ? (dx > 0 ? 'right of' : 'left of') : dy > 0 ? 'above' : 'below'} ${key} picked ${got}`);
              }
            }
          }
          return { n, wrong, zoom: L.geometry.zoom, smallest: smallest.toFixed(1) };
        }, power);
        lines.push(`${course}, ${sight} at ${r.zoom}x: smallest target ${r.smallest} px wide; ${r.n} aims 4 px off an edge; wrong ${r.wrong.length}`);
        assert.deepEqual(r.wrong.slice(0, 10), [], `${course}, ${sight} at ${r.zoom}x`);
        aims += r.n;
      }
    }
  }
  assert.deepEqual(errors, []);
  await context.close();
  console.log(`  ${aims} aims a fingertip off a target's edge, every one picking it\n  ` + lines.join('\n  '));
});
