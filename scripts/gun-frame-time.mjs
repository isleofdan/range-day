// range-day-thirty-six: the frame time of the two views where a drawn rifle shows, the rifle lying on the bench with the head up
// and the rifle in the shoulder, at phone size (412x915). scripts/picture-measure.mjs times only the view through a sight, where the
// drawn rifle is not drawn. It signs in through the form, as a person does, then for each rifle and each view:
//   loop    the median interval of 60 frames of the line's own loop (what the player sees)
//   render  the median time of 20 renders of the scene alone, each waited out to its last pixel (one pixel read back), so the
//           figure is the drawing's own cost and not the browser's frame pacing
// Each figure is the median of three passes. The test browser draws in software, so the figures are its, not a phone's: compare
// a before and an after taken on the same machine, never a figure here with a phone.
//   node scripts/gun-frame-time.mjs [<rifle-id> ...]      (default: the seven rifles the drawings cover)
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const rifles = JSON.parse(readFileSync(join(root, 'data', 'rifles.json'), 'utf8'));
const ids = process.argv.slice(2).length ? process.argv.slice(2) : ['iwi-x95', 'iwi-tavor-sar', 'bcm-ar15', 'molot-vepr-54r', 'ak-762', 'ak-545', 'remington-22'];
const PORT = 8937, PASS = 'open sesame', base = `http://127.0.0.1:${PORT}`, PASSES = 3;
const median = (a) => { const s = [...a].sort((x, y) => x - y); return s[s.length >> 1]; };

const server = spawn('node', ['server.js'], { cwd: root, env: { ...process.env, PORT: String(PORT), APP_PASSWORD: PASS, COOKIE_SECRET: 'x'.repeat(64), COOKIE_INSECURE: '1', SENTRY_DSN: '' }, stdio: ['ignore', 'ignore', 'inherit'] });
process.on('exit', () => server.kill());
for (let i = 0; ; i++) { try { await fetch(`${base}/alive`); break; } catch { if (i > 200) throw new Error('server never answered'); await new Promise((r) => setTimeout(r, 50)); } }

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const page = await context.newPage();
await page.goto(`${base}/login`); await page.fill('#passphrase', PASS); await page.click('button[type=submit]'); await page.waitForURL(`${base}/`);

console.log(`gun-frame-time: ${new Date().toISOString()}, test browser (software 3D), 412x915 at twice the pixels, Full picture, median of ${PASSES} passes`);
for (const id of ids) {
  const r = rifles[id], q = `course=cta-piru&rifle=${id}&sight=${r.defaultSight}&load=${r.loads[0]}&month=2&time=midday`;
  const res = { bench: { loop: [], render: [] }, shoulder: { loop: [], render: [] } };
  for (let pass = 0; pass < PASSES; pass++) {
    for (const view of ['bench', 'shoulder']) {
      await page.evaluate(() => { localStorage.removeItem('range-day:day:open'); localStorage.removeItem('range-day:day:packed'); localStorage.setItem('range-day:picture', JSON.stringify('full')); localStorage.removeItem('range-day:aim'); });
      await page.goto(`${base}/line?${q}`); await page.waitForSelector('#fire');
      await page.waitForFunction(() => window.RangeDayLine && (RangeDayLine.scene || RangeDayLine.sceneFailed), null, { timeout: 120000 });
      await page.waitForFunction(() => !RangeDayLine.scene || !RangeDayLine.scene.materials || RangeDayLine.scene.materials.settled, null, { timeout: 120000 });
      if (view === 'shoulder') await page.evaluate(() => RangeDayLine.leanIn());
      await page.waitForTimeout(1500);
      const shown = await page.evaluate(() => RangeDayLine.scene && RangeDayLine.scene.benchGunShown);
      if (!shown) throw new Error(`${id} ${view}: the rifle is not shown`);
      const loop = await page.evaluate(() => new Promise((res) => { const t = []; let last = 0; const f = (now) => { if (last) t.push(now - last); last = now; if (t.length < 60) requestAnimationFrame(f); else res(t.sort((a, b) => a - b)[30]); }; requestAnimationFrame(f); }));
      const render = await page.evaluate(() => {
        const sc = document.getElementById('scene'), gl = sc.getContext('webgl2') || sc.getContext('webgl'), px = new Uint8Array(4), t = [];
        let now = performance.now() / 1000;
        for (let i = 0; i < 20; i++) { const t0 = performance.now(); now += 1 / 60; RangeDayLine.scene.render(now); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); t.push(performance.now() - t0); }
        return t.sort((a, b) => a - b)[10];
      });
      res[view].loop.push(loop); res[view].render.push(render);
    }
  }
  for (const view of ['bench', 'shoulder']) console.log(`${id}, ${view}${r.drawing ? ', drawn from its record' : ', the old look'}: loop ${median(res[view].loop).toFixed(1)} ms a frame, render ${median(res[view].render).toFixed(1)} ms (passes: loop ${res[view].loop.map((x) => x.toFixed(1)).join(' / ')}; render ${res[view].render.map((x) => x.toFixed(1)).join(' / ')})`);
}
await browser.close();
process.exit(0);
