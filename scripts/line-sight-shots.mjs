// range-day-thirty-three: the firing line's sight picture for one rifle and sight, at Dan's phone (412×915) and a computer
// (1280×800), on the full 3D picture, for a drawing Dan judges from screenshots (docs/approvals/drawings.json). It signs in through
// the form, opens the line looking through the sight at the 100-yard paper, waits for the picture, and saves
// <out>/<name>-<w>x<h>.png (the whole page) and <name>-view-<w>x<h>.png (the sight view alone).
// With --before <dir>, it also saves <name>-before-after-<w>x<h>.png: the view from <dir> (the same file names, made from main
// before the change) on the left and this one on the right, each labeled.
//   node scripts/line-sight-shots.mjs --rifle ak-762 --sight ak762-kns-peep --name kns-peep --out docs/reports/range-day-thirty-three
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, existsSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import path from 'node:path';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require('playwright');

const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const RIFLE = arg('--rifle', 'ak-762'), SIGHT = arg('--sight', 'ak762-kns-peep'), NAME = arg('--name', 'sight'), OUT = arg('--out', '.');
const BEFORE = arg('--before', null), COURSE = arg('--course', 'cta-piru'), APERTURE = arg('--aperture', null);
const root = path.resolve(arg('--root', path.join(path.dirname(new URL(import.meta.url).pathname), '..')));
const PORT = Number(arg('--port', 8941)), PASS = randomBytes(12).toString('hex'), base = `http://127.0.0.1:${PORT}`;
const { flat } = require(path.join(root, 'lib/data')).load();
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
mkdirSync(OUT, { recursive: true });
const server = spawn('node', ['server.js'], { cwd: root, env: { ...process.env, PORT: String(PORT), APP_PASSWORD: PASS, COOKIE_SECRET: 'x'.repeat(64), COOKIE_INSECURE: '1', SENTRY_DSN: '' }, stdio: ['ignore', 'ignore', 'inherit'] });
for (let i = 0; i < 200; i++) { try { await fetch(`${base}/alive`); break; } catch { await wait(50); } }
const browser = await chromium.launch();
try {
  const r = flat.rifles[RIFLE];
  for (const [w, h] of [[412, 915], [1280, 800]]) {
    const small = w < 900;
    const context = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1, isMobile: small, hasTouch: small });
    const page = await context.newPage();
    await page.goto(`${base}/login`); await page.fill('#passphrase', PASS); await page.click('button[type=submit]'); await page.waitForURL(`${base}/`);
    await page.evaluate(([rf, s, ap]) => { localStorage.clear(); localStorage.setItem('range-day:picture', JSON.stringify('full')); if (ap != null) localStorage.setItem(`range-day:sight:${rf}:${s}`, JSON.stringify({ elevationClicks: 0, windageClicks: 0, aperture: Number(ap) })); }, [RIFLE, SIGHT, APERTURE]);
    await page.goto(`${base}/line?view=sight&course=${COURSE}&rifle=${RIFLE}&sight=${SIGHT}&load=${r.loads[0]}&month=3&time=midday`, { timeout: 120000 });
    await page.waitForSelector('#fire', { timeout: 120000 });
    await page.waitForFunction(() => window.RangeDayLine && (RangeDayLine.scene || RangeDayLine.sceneFailed || (!RangeDayLine.sceneLoading && RangeDayLine.picture === "plain")), null, { timeout: 120000 }).catch(async (e) => { console.log(await page.evaluate(() => JSON.stringify({ l: RangeDayLine.sceneLoading, f: RangeDayLine.sceneFailed, p: RangeDayLine.picture }))); throw e; });
    await page.waitForFunction(() => !RangeDayLine.scene || !RangeDayLine.scene.materials || RangeDayLine.scene.materials.settled, null, { timeout: 90000 });
    if (!(await page.evaluate(() => Boolean(RangeDayLine.scene)))) console.log(`${w}x${h}: the 3D picture did not load (plain picture)`);
    // the 100-yard paper, held still on it
    const opts = await page.$$eval('#plate > option', (o) => o.map((x) => [x.value, x.textContent]));
    const hundred = opts.find(([, t]) => /^100 yards \(paper/.test(t)) || opts[0];
    await page.selectOption('#plate', hundred[0]);
    await page.evaluate(() => RangeDayLine.setHold(0, 0));
    await wait(2500);
    await page.evaluate(() => { window.requestAnimationFrame = () => 0; });
    await wait(300);
    await page.screenshot({ path: path.join(OUT, `${NAME}-${w}x${h}.png`) });
    await page.locator('#view').screenshot({ path: path.join(OUT, `${NAME}-view-${w}x${h}.png`) });
    if (BEFORE) {
      const b = path.join(BEFORE, `${NAME}-view-${w}x${h}.png`), a = path.join(OUT, `${NAME}-view-${w}x${h}.png`);
      if (!existsSync(b)) throw new Error(`no before picture at ${b}`);
      const uri = (f) => 'data:image/png;base64,' + readFileSync(f).toString('base64');
      const cp = await context.newPage();
      await cp.setViewportSize({ width: 1400, height: 800 });
      await cp.setContent(`<body style="margin:0;background:#fff;font:bold 22px sans-serif"><div id="x" style="display:inline-flex;gap:16px;padding:12px">
        <div><div style="padding:4px 0 8px">Before</div><img src="${uri(b)}"></div><div><div style="padding:4px 0 8px">After</div><img src="${uri(a)}"></div></div></body>`);
      await cp.waitForFunction(() => [...document.images].every((i) => i.complete));
      await cp.locator('#x').screenshot({ path: path.join(OUT, `${NAME}-before-after-${w}x${h}.png`) });
    }
    await context.close();
  }
} finally { await browser.close(); server.kill(); }
