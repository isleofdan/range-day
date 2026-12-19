// range-day-thirty-seven: the frame time of the match's view at phone size (412x915), the way scripts/gun-frame-time.mjs times the
// bench and the shoulder. It signs in through the form, as a person does, then for each gun and each view:
//   walking   standing on the stage, the gun at ready, the full picture
//   moving    the same, with the on-screen stick held full forward (the run, from range-day-thirty-seven)
//   up        the gun brought up to its sight picture
// and for each takes two figures:
//   loop      the median interval of 60 frames of the page's own loop (what the player sees)
//   render    the median time of 20 renders of the scene alone, each waited out to its last pixel (one pixel read back)
// Each figure is the median of three passes. The test browser draws in software, so the figures are its, not a phone's: compare
// a before and an after taken on the same machine, never a figure here with a phone.
//   node scripts/match-frame-time.mjs [<gun-id> ...]      (default: the Jericho pistol and the X95)
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const rifles = JSON.parse(readFileSync(join(root, 'data', 'rifles.json'), 'utf8'));
const ids = process.argv.slice(2).length ? process.argv.slice(2) : ['iwi-jericho-941', 'iwi-x95'];
const PORT = 8938, PASS = 'open sesame', base = `http://127.0.0.1:${PORT}`, PASSES = Number(process.env.PASSES || 3);
const median = (a) => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };
const listOf = (v) => (Array.isArray(v) ? v : v && Array.isArray(v.value) ? v.value : []);

const server = spawn('node', ['server.js'], { cwd: root, env: { ...process.env, PORT: String(PORT), APP_PASSWORD: PASS, COOKIE_SECRET: 'x'.repeat(64), COOKIE_INSECURE: '1', SENTRY_DSN: '' }, stdio: ['ignore', 'ignore', 'inherit'] });
process.on('exit', () => server.kill());
for (let i = 0; ; i++) { try { await fetch(`${base}/alive`); break; } catch { if (i > 200) throw new Error('server never answered'); await new Promise((r) => setTimeout(r, 50)); } }

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const page = await context.newPage();
await page.goto(`${base}/login`); await page.fill('#passphrase', PASS); await page.click('button[type=submit]'); await page.waitForURL(`${base}/`);

const VIEWS = ['walking', 'moving', 'up'];
console.log(`match-frame-time: ${new Date().toISOString()}, test browser (software 3D), 412x915 at twice the pixels, Full picture, median of ${PASSES} passes`);
for (const id of ids) {
  const r = rifles[id];
  if (!r) throw new Error(`no gun ${id} in data/rifles.json`);
  const q = `rifle=${id}&sight=${listOf(r.sights)[0]}&load=${listOf(r.loads)[0]}`;
  const res = Object.fromEntries(VIEWS.map((v) => [v, { loop: [], render: [] }]));
  for (let pass = 0; pass < PASSES; pass++) {
    for (const view of VIEWS) {
      await page.evaluate(() => { localStorage.removeItem('range-day:day:open'); localStorage.removeItem('range-day:day:packed'); localStorage.setItem('range-day:picture', JSON.stringify('full')); });
      await page.goto(`${base}/match?${q}`, { timeout: 120000 });
      await page.waitForFunction(() => window.RangeDayLine && RangeDayLine.match && (RangeDayLine.scene || RangeDayLine.sceneFailed), null, { timeout: 120000 });
      await page.waitForFunction(() => !RangeDayLine.scene || !RangeDayLine.scene.materials || RangeDayLine.scene.materials.settled, null, { timeout: 120000 });
      if (!(await page.evaluate(() => Boolean(RangeDayLine.scene)))) throw new Error(`${id}: the full picture did not start`);
      await page.evaluate(() => { RangeDayLine.match.start(); RangeDayLine.match.beepNow(); });
      if (view === 'moving') await page.evaluate(() => RangeDayLine.match.setStick(0, 1));
      if (view === 'up') await page.evaluate(() => RangeDayLine.match.mount());
      await page.waitForTimeout(1500);
      const loop = await page.evaluate(() => new Promise((res) => { const t = []; let last = 0; const f = (now) => { if (last) t.push(now - last); last = now; if (t.length < 60) requestAnimationFrame(f); else res(t.sort((a, b) => a - b)[30]); }; requestAnimationFrame(f); }));
      const render = await page.evaluate(() => {
        const sc = document.getElementById('scene'), gl = sc.getContext('webgl2') || sc.getContext('webgl'), px = new Uint8Array(4), t = [];
        let now = performance.now() / 1000;
        for (let i = 0; i < 20; i++) { const t0 = performance.now(); now += 1 / 60; RangeDayLine.scene.render(now); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); t.push(performance.now() - t0); }
        return t.sort((a, b) => a - b)[10];
      });
      await page.evaluate(() => RangeDayLine.match.setStick(0, 0));
      res[view].loop.push(loop); res[view].render.push(render);
      console.error(`  ${id} ${view} pass ${pass + 1}: loop ${loop.toFixed(1)}, render ${render.toFixed(1)}`);
    }
  }
  for (const view of VIEWS) console.log(`${id}, ${view}: loop ${median(res[view].loop).toFixed(1)} ms a frame, render ${median(res[view].render).toFixed(1)} ms (passes: loop ${res[view].loop.map((x) => x.toFixed(1)).join(' / ')}; render ${res[view].render.map((x) => x.toFixed(1)).join(' / ')})`);
}
await browser.close();
process.exit(0);
