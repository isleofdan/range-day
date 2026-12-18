// range-day-thirty-seven: the pictures of this session's two changes, signed in through the form, at 412x915 (phone upright),
// 800x330 (phone sideways, Dan's controller grip) and 1280x800 (computer):
//   home-pistol-doors       home with a pistol picked: the Pistol bay and Rifle line doors
//   line-pistol-start       a pistol on the rifle line: the intro and the 50-yard paper it starts on
//   line-pistol-miss-100    the 100-yard paper, held on the middle: the miss low (the mistake state)
//   line-pistol-hit-100     the same, held over: the hit
//   match-stick-idle        the match's walking view with the stick and its walk ring
//   match-stick-run         a real finger holding the stick at its edge: the run
//   match-stick-sideways    the same at 800x330
//   node scripts/pace-and-pistol-shots.mjs <out-dir>
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const out = process.argv[2] || join(root, 'docs', 'reports', 'range-day-thirty-seven');
mkdirSync(out, { recursive: true });
const PORT = 8939, PASS = 'open sesame', base = `http://127.0.0.1:${PORT}`;
const server = spawn('node', ['server.js'], { cwd: root, env: { ...process.env, PORT: String(PORT), APP_PASSWORD: PASS, COOKIE_SECRET: 'x'.repeat(64), COOKIE_INSECURE: '1', SENTRY_DSN: '' }, stdio: ['ignore', 'ignore', 'inherit'] });
process.on('exit', () => server.kill());
for (let i = 0; ; i++) { try { await fetch(`${base}/alive`); break; } catch { if (i > 200) throw new Error('server never answered'); await new Promise((r) => setTimeout(r, 50)); } }
const browser = await chromium.launch();
const JER = 'rifle=iwi-jericho-941&sight=jericho-941-irons&load=federal-ae9dp-115';

async function signedIn(viewport, picture = 'full') {
  const small = viewport.width < 900;
  const context = await browser.newContext({ viewport, deviceScaleFactor: 1, isMobile: small, hasTouch: small });
  const page = await context.newPage();
  await page.goto(`${base}/login`); await page.fill('#passphrase', PASS); await page.click('button[type=submit]'); await page.waitForURL(`${base}/`);
  await page.evaluate((p) => { localStorage.clear(); localStorage.setItem('range-day:picture', JSON.stringify(p)); }, picture);
  return { page, context };
}
const settled = (page) => page.waitForFunction(() => window.RangeDayLine && !RangeDayLine.sceneLoading && (!RangeDayLine.scene || !RangeDayLine.scene.materials || RangeDayLine.scene.materials.settled), null, { timeout: 180000 });
const shot = async (page, name) => { await page.screenshot({ path: join(out, `${name}.png`) }); console.log(`${name}.png`); };

for (const vp of [{ width: 412, height: 915 }, { width: 1280, height: 800 }]) {
  const tag = `${vp.width}x${vp.height}`;
  const { page, context } = await signedIn(vp);
  await page.goto(`${base}/?course=cta-piru&${JER}`); await page.waitForSelector('#go-rifle-line:not([hidden])');
  await page.evaluate(() => document.getElementById('go-zero').scrollIntoView({ block: 'center' }));
  await shot(page, `home-pistol-doors-${tag}`);
  await page.click('#go-rifle-line'); await page.waitForSelector('#fire'); await settled(page); await page.waitForTimeout(1500);
  await shot(page, `line-pistol-start-${tag}`);
  // behind the sight; the 100-yard paper, held on the middle: a miss low; then held over by what it showed: a hit
  await page.goto(`${await page.url()}&view=sight`); await page.waitForSelector('#fire'); await settled(page); await page.waitForTimeout(1500);
  const key100 = await page.evaluate(() => RangeDayLine.targets.find((t) => t.kind === 'paper' && t.yards === 100).key);
  await page.evaluate((k) => RangeDayLine.setTarget(k), key100); await page.waitForTimeout(800);
  await page.evaluate(() => RangeDayLine.setHold(0, 0));
  const n0 = await page.evaluate(() => RangeDayLine.log.length);
  await page.evaluate(() => RangeDayLine.fire(700)); await page.waitForFunction((n) => RangeDayLine.log.length > n, n0, { timeout: 120000 }); await page.waitForTimeout(1200);
  await shot(page, `line-pistol-miss-100-${tag}`);
  const row = await page.evaluate(() => RangeDayLine.log[RangeDayLine.log.length - 1]);
  const ipm = 1.047 * 1; // inches a minute of angle at 100 yards
  await page.evaluate(([u, r]) => RangeDayLine.setHold(u, r), [-row.upIn / ipm, -row.rightIn / ipm]);
  await page.evaluate(() => RangeDayLine.fire(700)); await page.waitForFunction((n) => RangeDayLine.log.length > n + 1, n0, { timeout: 120000 }); await page.waitForTimeout(1200);
  await shot(page, `line-pistol-hit-100-${tag}`);
  await context.close();
}

for (const vp of [{ width: 412, height: 915 }, { width: 800, height: 330 }]) {
  const tag = `${vp.width}x${vp.height}`;
  const { page, context } = await signedIn(vp);
  await page.goto(`${base}/match?${JER}`, { timeout: 180000 }); await page.waitForFunction(() => window.RangeDayLine && RangeDayLine.match, null, { timeout: 60000 }); await settled(page);
  await page.evaluate(() => { RangeDayLine.match.start(); RangeDayLine.match.beepNow(); });
  await page.waitForTimeout(1500);
  await shot(page, `match-stick-idle-${tag}`);
  const box = await page.locator('#stick').boundingBox();
  const cx = box.x + box.width / 2, cy = box.y + box.height / 2;
  const cdp = await context.newCDPSession(page);
  const touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y]) => ({ x, y, id: 1 })) });
  for (const [name, push] of [['walk', 0.6], ['run', 1]]) {
    await touch('touchStart', [[cx, cy]]); await touch('touchMove', [[cx, cy - push * box.height / 2]]);
    await page.waitForTimeout(1200);
    const pace = await page.evaluate(() => RangeDayLine.match.pace);
    await shot(page, `match-stick-${name}-${tag}`);
    console.log(`  ${name}: ${pace} yd/s`);
    await touch('touchEnd', []); await page.waitForTimeout(300);
  }
  await context.close();
}
await browser.close();
process.exit(0);
