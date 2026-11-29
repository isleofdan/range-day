// range-day-twenty-three: how long the canyon course's picture takes to come up on a fresh page (sign-in through the form,
// then the firing line opened five times, each a new page as the screenshot run opens them): from the address to the
// first drawn frame, and the scene's own build time (built.ms).
//   node scripts/scene-ready-measure.mjs [width]
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const PORT = 8967, PASS = 'open sesame', base = `http://127.0.0.1:${PORT}`, W = Number(process.argv[2] || 1280);
const server = spawn('node', ['server.js'], { cwd: root, env: { ...process.env, PORT: String(PORT), APP_PASSWORD: PASS, COOKIE_SECRET: 'x'.repeat(64), COOKIE_INSECURE: '1', SENTRY_DSN: '' }, stdio: ['ignore', 'ignore', 'inherit'] });
process.on('exit', () => server.kill());
for (let i = 0; ; i++) { try { await fetch(`${base}/alive`); break; } catch { if (i > 100) throw new Error('no server'); await new Promise((r) => setTimeout(r, 50)); } }
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: W, height: W > 600 ? 800 : 915 } });
let page = await context.newPage();
await page.goto(`${base}/login`); await page.fill('#passphrase', PASS); await page.click('button[type=submit]'); await page.waitForURL(`${base}/`);
await page.evaluate(() => { localStorage.setItem('range-day:picture', '"full"'); });
const out = [];
for (let k = 0; k < 5; k++) {
  await page.close(); page = await context.newPage();
  const t0 = Date.now();
  await page.goto(`${base}/line?course=cta-piru&rifle=molot-vepr-54r&load=sb-174-hpbt&sight=utg-bugbuster-3-9x32&month=2&time=midday`);
  await page.waitForFunction(() => window.RangeDayLine && RangeDayLine.scene, null, { timeout: 300000 });
  const built = await page.evaluate(() => RangeDayLine.scene.built && RangeDayLine.scene.built.ms);
  await page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));
  out.push([Date.now() - t0, built]);
}
console.log(`${W} px, Full: ready to a drawn frame ${out.map((o) => o[0]).join(', ')} ms; scene build ${out.map((o) => o[1]).join(', ')} ms`);
await browser.close(); process.exit(0);
