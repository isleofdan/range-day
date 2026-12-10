// range-day-twenty-nine: the match's frame time before and after a change, in alternating pairs. Two servers: "before" from a
// checkout of the earlier code (its folder given), "after" from this one. Each run signs in through the form, opens the match on
// the canyon course, starts a run, and times 60 frames of the page's own loop with the gun carried, then 60 with the gun up
// (after the raise has finished). Guns: the XD-S (a pistol, both hands drawn) and the Tavor with its red dot (a rifle, the front
// hand drawn). The figure per state is the median of the pairs' figures, each the mean of its 60 frames.
//   node scripts/match-frames.mjs /path/to/before-checkout [pairs]
//   FRAME_VIEWPORT=800x330 for the phone held sideways; FRAME_PICTURE=light or plain for the other pictures (full by default)
// The test browser draws in software; frame times are its, not a phone's.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const BEFORE = process.argv[2];
const PAIRS = Number(process.argv[3] || 3);
if (!BEFORE) { console.error('give the folder of the earlier checkout'); process.exit(1); }
// a throwaway sign-in word for the two local servers this script starts, made fresh each run
const PASS = (await import('node:crypto')).randomBytes(12).toString('hex');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const GUNS = [
  { name: 'pistol (XD-S)', q: '/match?course=cta-piru&rifle=springfield-xds&sight=xds-irons&load=speer-gold-dot-9-124' },
  { name: 'rifle (Tavor, red dot)', q: '/match?course=cta-piru&rifle=iwi-tavor-sar&sight=pa-md25&load=imi-m193' },
];
const PICTURE = process.env.FRAME_PICTURE || 'full';
const [vw, vh] = (process.env.FRAME_VIEWPORT || '412x915').split('x').map(Number);

const serve = (dir, port) => spawn('node', ['server.js'], { cwd: dir, env: { ...process.env, PORT: String(port), APP_PASSWORD: PASS, COOKIE_SECRET: 'x'.repeat(64), COOKIE_INSECURE: '1', SENTRY_DSN: '' }, stdio: ['ignore', 'ignore', 'inherit'] });
async function up(base) { for (let i = 0; i < 200; i++) { try { await fetch(`${base}/alive`); return; } catch { await wait(50); } } throw new Error(`${base} never answered`); }
const frames = (page) => page.evaluate(() => new Promise((res) => { const t = []; let last = 0; const f = (now) => { if (last) t.push(now - last); last = now; if (t.length < 60) requestAnimationFrame(f); else res(t.reduce((a, b) => a + b, 0) / t.length); }; requestAnimationFrame(f); }));

async function measure(browser, base, q) {
  const context = await browser.newContext({ viewport: { width: vw, height: vh }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  await page.goto(`${base}/login`); await page.fill('#passphrase', PASS); await page.click('button[type=submit]'); await page.waitForURL(`${base}/`);
  await page.evaluate((p) => { localStorage.clear(); localStorage.setItem('range-day:picture', JSON.stringify(p)); }, PICTURE);
  await page.goto(`${base}${q}`, { timeout: 180000 });
  await page.waitForFunction(() => window.RangeDayLine && !RangeDayLine.sceneLoading, null, { timeout: 180000 });
  await wait(1500);
  await page.evaluate(() => { RangeDayLine.match.start(); RangeDayLine.match.beepNow(); RangeDayLine.match.face('steel-1'); });
  await wait(500);
  const carried = await frames(page);
  await page.evaluate(() => RangeDayLine.match.mount());
  await wait(1000);
  const raised = await frames(page);
  await context.close();
  return { carried, raised };
}

const servers = [serve(BEFORE, 8981), serve(root, 8982)];
const bases = { before: 'http://127.0.0.1:8981', after: 'http://127.0.0.1:8982' };
try {
  await up(bases.before); await up(bases.after);
  const browser = await chromium.launch();
  const med = (a) => { const s = a.slice().sort((x, y) => x - y); return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2; };
  console.log(`viewport ${vw}x${vh}, picture ${PICTURE}, ${PAIRS} pairs`);
  for (const gun of GUNS) {
    const runs = { before: { carried: [], raised: [] }, after: { carried: [], raised: [] } };
    for (let i = 0; i < PAIRS; i++) for (const side of i % 2 ? ['after', 'before'] : ['before', 'after']) {
      const r = await measure(browser, bases[side], gun.q);
      runs[side].carried.push(r.carried); runs[side].raised.push(r.raised);
    }
    for (const st of ['carried', 'raised']) {
      const b = med(runs.before[st]), a = med(runs.after[st]);
      console.log(`${gun.name}, gun ${st === 'raised' ? 'up' : 'carried'}: before ${b.toFixed(1)} ms [${runs.before[st].map((x) => x.toFixed(1)).join(', ')}], after ${a.toFixed(1)} ms [${runs.after[st].map((x) => x.toFixed(1)).join(', ')}], ${((a / b - 1) * 100).toFixed(0)}%`);
    }
  }
  await browser.close();
} finally { for (const s of servers) s.kill(); }
