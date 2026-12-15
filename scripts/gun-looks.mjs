// range-day-thirty-five: the rifles as drawn, in every state where a rifle's body shows, for a before-and-after pair a person
// judges. It signs in through the form, as a person does, then for each rifle named saves:
//   bench   the firing line with the head up: the rifle lying on the bench (the scene's bench gun)
//   lean    the rifle in the shoulder, the cheek not yet down (the same gun, upright under the eye)
//   match   the match's walking view with the gun up (the rifle's body behind the sight), for a rifle with a magazine figure
// each at phone size (412x915, as Dan's phone draws it, twice the pixels) and computer size (1280x800), plus a close crop of the
// picture's lower half where the gun is, enlarged, so the drawing can be judged.
//   node scripts/gun-looks.mjs <out-dir> <tag> <rifle-id> [<rifle-id> ...]
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const [outArg, tag, ...ids] = process.argv.slice(2);
if (!outArg || !tag || !ids.length) { console.error('usage: node scripts/gun-looks.mjs <out-dir> <tag> <rifle-id> ...'); process.exit(2); }
const out = outArg.startsWith('/') ? outArg : join(root, outArg); mkdirSync(out, { recursive: true });
const rifles = JSON.parse(readFileSync(join(root, 'data', 'rifles.json'), 'utf8'));
const PORT = 8931, PASS = 'open sesame', base = `http://127.0.0.1:${PORT}`;
const settle = (page, ms) => page.waitForTimeout(ms);
const ready = async (page) => { await page.waitForSelector('#fire'); await page.waitForFunction(() => window.RangeDayLine && (RangeDayLine.scene || RangeDayLine.sceneFailed), null, { timeout: 90000 }); await page.waitForFunction(() => !RangeDayLine.scene || !RangeDayLine.scene.materials || RangeDayLine.scene.materials.settled, null, { timeout: 90000 }); await settle(page, 500); };
const noDay = (page) => page.evaluate(() => { localStorage.removeItem('range-day:day:open'); localStorage.removeItem('range-day:day:packed'); localStorage.setItem('range-day:picture', JSON.stringify('full')); localStorage.removeItem('range-day:aim'); });

const server = spawn('node', ['server.js'], { cwd: root, env: { ...process.env, PORT: String(PORT), APP_PASSWORD: PASS, COOKIE_SECRET: 'x'.repeat(64), COOKIE_INSECURE: '1' }, stdio: ['ignore', 'ignore', 'inherit'] });
process.on('exit', () => server.kill());
for (let i = 0; ; i++) { try { await fetch(`${base}/alive`); break; } catch { if (i > 200) throw new Error('server never answered'); await new Promise((r) => setTimeout(r, 50)); } }

const SIZES = { phone: { viewport: { width: 412, height: 915 }, scale: 2, mobile: true }, computer: { viewport: { width: 1280, height: 800 }, scale: 1, mobile: false } };
const browser = await chromium.launch();
for (const [size, S] of Object.entries(SIZES)) {
  const context = await browser.newContext({ viewport: S.viewport, deviceScaleFactor: S.scale, isMobile: S.mobile, hasTouch: S.mobile });
  const page = await context.newPage();
  await page.goto(`${base}/login`); await page.fill('#passphrase', `${PASS} `); await page.click('button[type=submit]'); await page.waitForURL(`${base}/`);
  for (const id of ids) {
    const r = rifles[id], q = `course=cta-piru&rifle=${id}&sight=${r.defaultSight}&load=${r.loads[0]}&month=2&time=midday`;
    const states = [
      ['bench', `/line?${q}`, async () => {}],
      ['lean', `/line?${q}`, async () => { await page.evaluate(() => RangeDayLine.leanIn()); }],
    ];
    if (r.magazineRounds) states.push(['match', `/match?${q}`, async () => { await page.evaluate(() => { RangeDayLine.match.start(); RangeDayLine.match.beepNow(); }); await page.waitForFunction(() => RangeDayLine.match.run.state === 'running'); await page.evaluate(() => { RangeDayLine.match.face('steel-1'); RangeDayLine.match.mount(); }); }]);
    for (const [state, path, act] of states) {
      await noDay(page); await page.goto(`${base}${path}`); await ready(page); await act(); await settle(page, 1200);
      const name = `${id}-${state}-${tag}-${size === 'phone' ? '412x915' : '1280x800'}.png`;
      await page.screenshot({ path: join(out, name) });
      // the close crop: the picture's lower middle, where the gun is
      const box = await page.evaluate(() => { const el = document.getElementById(document.getElementById('scene') && document.getElementById('scene').offsetWidth ? 'scene' : 'view'); const b = el.getBoundingClientRect(); return { x: b.x + window.scrollX, y: b.y + window.scrollY, w: b.width, h: b.height }; });
      if (size === 'phone') await page.screenshot({ path: join(out, `${id}-${state}-${tag}-close.png`), clip: state === 'match' ? { x: box.x, y: box.y + box.h * 0.35, width: box.w, height: box.h * 0.65 } : { x: box.x + box.w * 0.2, y: box.y + box.h * 0.55, width: box.w * 0.6, height: box.h * 0.45 } });
      console.log(`${size} ${name}`);
    }
  }
  await context.close();
}
await browser.close();
process.exit(0);
