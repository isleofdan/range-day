// range-day-twenty-three: the mid-ground's sharpness and the cost of sharpening it, by the way the ground's materials pick
// their level of detail: 0, the long side of a pixel's footprint (trilinear, as range-day-eight left it); 1, partway toward
// the short side, at most RD_MAT_PULL levels finer (trilinear, no extra reads); 2, the hardware's anisotropic filtering
// (4 samples, textureGrad). For each, at 412 px on Full and on Light, a February midday: the median of 60 frames through
// the irons, and the ground's local contrast (scripts/ground-measure.cjs) on ground aimed at 100, 200, 350 and 600 m
// through the irons (1x) and at 350 and 600 m at 12x, heat shimmer off. Signs in through the form.
//   node scripts/midground-measure.mjs [modes, e.g. 0,1,2]
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import GM from './ground-measure.cjs';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 8965, PASS = 'open sesame', base = `http://127.0.0.1:${PORT}`;
const modes = (process.argv[2] || '0,1,2').split(',').map(Number);
const pictures = (process.env.MG_PICTURES || 'full,light').split(',');
const server = spawn('node', ['server.js'], { cwd: root, env: { ...process.env, PORT: String(PORT), APP_PASSWORD: PASS, COOKIE_SECRET: 'x'.repeat(64), COOKIE_INSECURE: '1', SENTRY_DSN: '' }, stdio: ['ignore', 'ignore', 'inherit'] });
process.on('exit', () => server.kill());
for (let i = 0; ; i++) { try { await fetch(`${base}/alive`); break; } catch { if (i > 100) throw new Error('server never answered'); await new Promise((r) => setTimeout(r, 50)); } }
const browser = await chromium.launch();
const VIEWS = [[100, 6.68], [200, 6.68], [350, 6.68], [600, 6.68], [350, 6.68 / 12], [600, 6.68 / 12]];
for (const picture of pictures) for (const mode of modes) {
  const W = Number(process.env.MG_WIDTH || 412);
  const context = await browser.newContext({ viewport: W > 600 ? { width: W, height: 800 } : { width: W, height: 915 }, deviceScaleFactor: 1 });
  await context.addInitScript(([m, t]) => { window.RD_MAT_ANISO = m; window.RD_TRY = t; }, [mode, process.env.RD_TRY || '']);
  const page = await context.newPage();
  await page.goto(`${base}/login`); await page.fill('#passphrase', PASS); await page.click('button[type=submit]'); await page.waitForURL(`${base}/`);
  await page.evaluate((p) => { localStorage.removeItem('range-day:day:open'); localStorage.setItem('range-day:picture', JSON.stringify(p)); }, picture);
  await page.goto(`${base}/line?course=cta-piru&rifle=molot-vepr-54r&load=sb-174-hpbt&sight=vepr-irons&month=2&time=midday`); await page.waitForSelector('#fire');
  await page.waitForFunction(() => RangeDayLine.scene, null, { timeout: 180000 });
  await page.waitForFunction(() => !RangeDayLine.scene.materials || RangeDayLine.scene.materials.settled, null, { timeout: 180000 });
  await page.waitForTimeout(1500);
  const frames = [];
  for (let k = 0; k < 3; k++) frames.push(await page.evaluate(() => new Promise((res) => { const t = []; let last = 0; const f = (now) => { if (last) t.push(now - last); last = now; if (t.length < 40) requestAnimationFrame(f); else res(t.sort((a, b) => a - b)[20]); }; requestAnimationFrame(f); })));
  await page.evaluate(() => { window.RD_SCENE_DEBUG = 'noshimmer'; window.requestAnimationFrame = () => 0; });
  const lc = [];
  for (const [d, fov] of VIEWS) lc.push(await page.evaluate(new Function('v', `const contrast = ${GM.contrast.toString()}; const s = RangeDayLine.scene, eye = 4 * 0.3048; const g = s.groundAt(0, -v[0]); s.setView({ yawDeg: 0, pitchDeg: (Math.atan2(g - eye, v[0]) * 180) / Math.PI, fovDeg: v[1], glass: v[1] < 3, windMph: 0 }); s.render(3); return contrast();`), [d, fov]));
  frames.sort((a, b) => a - b);
  console.log(`${picture}, mode ${mode}: median frame ${frames[1].toFixed(1)} ms (runs ${frames.map((f) => f.toFixed(0)).join(', ')}); local contrast ${VIEWS.map(([d, f], i) => `${d} m at ${f > 3 ? '1x' : '12x'} ${lc[i].toFixed(2)}`).join(', ')}`);
  await context.close();
}
await browser.close();
process.exit(0);
