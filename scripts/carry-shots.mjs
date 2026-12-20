// range-day-thirty-eight: pictures of the gun carried in the match's walking view (src/scene/carry.mjs), signed in through the
// form, as a person does. For each gun named, at each size: the walking view standing at the start facing the first steel
// (carried-<gun>-<size>), the same while walking at a brisk pace (walking-<gun>-<size>, the sway), and the gun up
// (up-<gun>-<size>: the sight picture, unchanged, to show the step from one to the other).
//   node scripts/carry-shots.mjs <out-dir> [--sizes=412x915,1280x800] [--only=carried] [--dpr=2] <gun-id> [<gun-id> ...]
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const opt = (k, d) => { const a = args.find((x) => x.startsWith(`--${k}=`)); return a ? a.slice(k.length + 3) : d; };
const [outArg, ...ids] = args.filter((a) => !a.startsWith('--'));
if (!outArg || !ids.length) { console.error('usage: node scripts/carry-shots.mjs <out-dir> [--sizes=WxH,...] [--only=carried,walking,up] <gun-id> ...'); process.exit(2); }
const out = outArg.startsWith('/') ? outArg : join(root, outArg); mkdirSync(out, { recursive: true });
const sizes = opt('sizes', '412x915').split(',').map((s) => s.split('x').map(Number));
const only = opt('only', 'carried,walking,up').split(',');
const rifles = JSON.parse(readFileSync(join(root, 'data', 'rifles.json'), 'utf8'));
const listOf = (v) => (Array.isArray(v) ? v : v && Array.isArray(v.value) ? v.value : []);
const PORT = 8941, PASS = (await import('node:crypto')).randomBytes(12).toString('hex'), base = `http://127.0.0.1:${PORT}`;
const server = spawn('node', ['server.js'], { cwd: root, env: { ...process.env, PORT: String(PORT), APP_PASSWORD: PASS, COOKIE_SECRET: 'x'.repeat(64), COOKIE_INSECURE: '1', SENTRY_DSN: '' }, stdio: ['ignore', 'ignore', 'inherit'] });
process.on('exit', () => server.kill());
for (let i = 0; ; i++) { try { await fetch(`${base}/alive`); break; } catch { if (i > 200) throw new Error('server never answered'); await new Promise((r) => setTimeout(r, 50)); } }
const browser = await chromium.launch();
const errors = [];
for (const [w, h] of sizes) {
  const small = w < 900;
  const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: Number(opt('dpr', '2')), isMobile: small, hasTouch: small });
  const page = await context.newPage();
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.goto(`${base}/login`); await page.fill('#passphrase', PASS); await page.click('button[type=submit]'); await page.waitForURL(`${base}/`);
  for (const id of ids) {
    const r = rifles[id];
    const sight = opt(`sight-${id}`, listOf(r.sights)[0]);
    await page.evaluate(() => { localStorage.clear(); localStorage.setItem('range-day:picture', JSON.stringify('full')); });
    await page.goto(`${base}/match?course=cta-piru&rifle=${id}&sight=${sight}&load=${listOf(r.loads)[0]}`, { timeout: 180000 });
    await page.waitForFunction(() => window.RangeDayLine && RangeDayLine.match && !RangeDayLine.sceneLoading && (!RangeDayLine.scene || !RangeDayLine.scene.materials || RangeDayLine.scene.materials.settled), null, { timeout: 180000 });
    await page.evaluate(() => { RangeDayLine.match.face('steel-1'); });
    await page.waitForTimeout(1500);
    const tag = `${id}-${w}x${h}`;
    const shown = await page.evaluate(() => Boolean(RangeDayLine.scene && RangeDayLine.scene.carriedShown));
    if (only.includes('carried')) { await page.screenshot({ path: join(out, `carried-${tag}.png`) }); console.log(`carried-${tag}.png (carried gun shown: ${shown})`); }
    if (only.includes('walking')) {
      await page.evaluate(() => { RangeDayLine.match.start(); RangeDayLine.match.beepNow(); RangeDayLine.match.setStick(0, 0.6); });
      await page.waitForTimeout(900);
      await page.screenshot({ path: join(out, `walking-${tag}.png`) }); console.log(`walking-${tag}.png`);
      await page.evaluate(() => RangeDayLine.match.setStick(0, 0));
    }
    if (only.includes('up')) {
      await page.evaluate(() => RangeDayLine.match.mount()); await page.waitForTimeout(1500);
      await page.screenshot({ path: join(out, `up-${tag}.png`) }); console.log(`up-${tag}.png`);
    }
  }
  await context.close();
}
await browser.close();
console.log(errors.length ? `console errors: ${errors.join(' | ')}` : 'console: no errors');
process.exit(0);
