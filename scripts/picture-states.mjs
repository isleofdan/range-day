// range-day-twenty-three: screenshots of the canyon course's firing line in a fixed set of states, for a picture
// session's before and after. The Vepr (a Picatinny rail, so it carries the scope collection) through its iron sights
// at 1x and through the Vortex Razor HD Gen III 6-36x56 at 12x and 36x; aimed at the steel plates at 200, 500 and
// 1,000 yards (the nearest steel is at 200; the 100-yard line holds boards); on a February midday and a September
// afternoon; on the Full picture at 412 x 915 (Dan's phone width). Signs in through the form. Heat shimmer off so a
// before and an after differ by the change, not by the air.
//   node scripts/picture-states.mjs <out-dir> [full|light]
// PS_ONLY=feb-razor-36x (a comma-separated list of name starts) takes part of the set, for trying a change.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = process.argv[2] || join(root, 'picture-states');
const picture = process.argv[3] || 'full';
mkdirSync(out, { recursive: true });
const PORT = 8964, PASS = 'open sesame', base = `http://127.0.0.1:${PORT}`;
const RIFLE = 'rifle=molot-vepr-54r&load=sb-174-hpbt&course=cta-piru';
const DAYS = [['feb', 'month=2&time=midday'], ['sep', 'month=9&time=afternoon']];
const SIGHTS = [['irons-1x', 'vepr-irons', null], ['razor-12x', 'vortex-razor-6-36', 12], ['razor-36x', 'vortex-razor-6-36', 36]];
const PLATES = [[0, '200yd'], [3, '500yd'], [8, '1000yd']];

const server = spawn('node', ['server.js'], { cwd: root, env: { ...process.env, PORT: String(PORT), APP_PASSWORD: PASS, COOKIE_SECRET: 'x'.repeat(64), COOKIE_INSECURE: '1', SENTRY_DSN: '' }, stdio: ['ignore', 'ignore', 'inherit'] });
process.on('exit', () => server.kill());
for (let i = 0; ; i++) { try { await fetch(`${base}/alive`); break; } catch { if (i > 100) throw new Error('server never answered'); await new Promise((r) => setTimeout(r, 50)); } }

const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 412, height: 915 }, deviceScaleFactor: 1 });
const page = await context.newPage();
await page.goto(`${base}/login`); await page.fill('#passphrase', PASS); await page.click('button[type=submit]'); await page.waitForURL(`${base}/`);
const wanted = (name) => !process.env.PS_ONLY || process.env.PS_ONLY.split(',').some((p) => name.startsWith(p));
for (const [dayName, dq] of DAYS) for (const [sName, sight, zoom] of SIGHTS) {
  if (!PLATES.some(([, pName]) => wanted(`${dayName}-${sName}-${pName}`))) continue;
  await page.evaluate((p) => { try { localStorage.removeItem('range-day:day:open'); localStorage.removeItem('range-day:day:packed'); localStorage.setItem('range-day:picture', JSON.stringify(p)); } catch {} }, picture);
  await page.goto(`${base}/line?view=sight&${RIFLE}&sight=${sight}&${dq}`); await page.waitForSelector('#fire');
  await page.waitForFunction(() => RangeDayLine.scene || RangeDayLine.sceneFailed, null, { timeout: 180000 });
  await page.waitForFunction(() => !RangeDayLine.scene.materials || RangeDayLine.scene.materials.settled, null, { timeout: 180000 });
  await page.evaluate(() => { window.RD_SCENE_DEBUG = 'noshimmer'; });
  for (const [ix, pName] of PLATES) {
    if (!wanted(`${dayName}-${sName}-${pName}`)) continue;
    await page.selectOption('#plate', String(ix));
    if (zoom) await page.evaluate((z) => RangeDayLine.setZoom(z), zoom);
    await page.waitForTimeout(1500);
    const file = join(out, `${dayName}-${sName}-${pName}.png`);
    const box = await page.locator('#view').boundingBox();
    await page.screenshot({ path: file, clip: box });
    console.log(file);
  }
}
// close-ups of the brush: the nearest bush of each kind between 150 and 400 m, and a weed on the floor, each filling the
// view (the scene's own canvas, the loop stopped, as scripts/picture-measure.mjs reads it)
for (const [dayName, dq] of DAYS) {
  if (!wanted(`${dayName}-brush`)) continue;
  await page.evaluate(() => { try { localStorage.removeItem('range-day:day:open'); localStorage.removeItem('range-day:day:packed'); } catch {} });
  await page.goto(`${base}/line?view=sight&${RIFLE}&sight=vortex-razor-6-36&${dq}`); await page.waitForSelector('#fire');
  await page.waitForFunction(() => RangeDayLine.scene || RangeDayLine.sceneFailed, null, { timeout: 180000 });
  await page.waitForFunction(() => !RangeDayLine.scene.materials || RangeDayLine.scene.materials.settled, null, { timeout: 180000 });
  await page.evaluate(() => { window.RD_SCENE_DEBUG = 'noshimmer'; window.requestAnimationFrame = () => 0; });
  await page.waitForTimeout(300);
  // the ground alone: the floor 25 m out at 1x (the irons' field), ground 350 and 600 m out at 12x (the mid-ground)
  for (const [gName, d, fov] of [['floor-25m-1x', 25, 6.68], ['ground-350m-12x', 350, 6.68 / 12], ['ground-600m-12x', 600, 6.68 / 12]]) {
    const url = await page.evaluate(([d, fov]) => { const s = RangeDayLine.scene, eye = 4 * 0.3048, g = s.groundAt(2, -d); s.setView({ yawDeg: 0, pitchDeg: (Math.atan2(g - eye, d) * 180) / Math.PI, fovDeg: fov, glass: false, windMph: 0 }); s.render(3); return document.getElementById('scene').toDataURL('image/png'); }, [d, fov]);
    const file = join(out, `${dayName}-${gName}.png`);
    writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'));
    console.log(file);
  }
  for (const [kind, lo, hi, fovK] of [['sage', 150, 400, 2.2], ['chamise', 400, 800, 2.2], ['grass', 10, 60, 3]]) {
    const url = await page.evaluate(([kind, lo, hi, fovK]) => {
      const s = RangeDayLine.scene, eye = 4 * 0.3048; let best = null;
      s.scene.traverse((o) => { if (o.isInstancedMesh && o.name === `brush-${kind}`) { const a = o.instanceMatrix.array; for (let i = 0; i < o.count; i++) { const x = a[i * 16 + 12], y = a[i * 16 + 13], z = a[i * 16 + 14], sy = Math.hypot(a[i * 16 + 4], a[i * 16 + 5], a[i * 16 + 6]); const d = Math.hypot(x, z); if (d > lo && d < hi && (!best || Math.abs(x) < Math.abs(best[0]))) best = [x, y + sy * 0.45, z, sy, d]; } } });
      if (!best) return null;
      const [x, y, z, sy, d] = best;
      const fov = (Math.atan2(sy * fovK, d) * 180) / Math.PI;
      s.setView({ yawDeg: (Math.atan2(x, -z) * 180) / Math.PI, pitchDeg: (Math.atan2(y - eye, -z) * 180) / Math.PI, fovDeg: fov, glass: false, windMph: 0 });
      s.render(3);
      return document.getElementById('scene').toDataURL('image/png');
    }, [kind, lo, hi, fovK]);
    if (!url) { console.log(`${dayName}-brush-${kind}: none found`); continue; }
    const file = join(out, `${dayName}-brush-${kind}.png`);
    writeFileSync(file, Buffer.from(url.split(',')[1], 'base64'));
    console.log(file);
  }
}
await browser.close();
process.exit(0);
