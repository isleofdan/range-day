// range-day-twenty-five: the firing line's frame time before and after a change, in alternating pairs, at 412 px. Two servers:
// "before" from a checkout of the earlier code (its folder given), "after" from this one. Each run signs in through the form,
// opens the line on the canyon course with a made-up game controller connected (the browser's list of pads answered in the
// page), waits for the picture, and takes the median of 60 frames of the line's own loop. States: a rifle (the Vepr's scope)
// and a pistol (the Jericho's irons, in the pistol bay); pictures Full, Light and Plain. The figure per state is the median of
// the pairs' medians.
//   node scripts/frame-pairs.mjs /path/to/before-checkout [pairs]
// The test browser draws in software; frame times are its, not a phone's.
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const BEFORE = process.argv[2];
const PAIRS = Number(process.argv[3] || 4);
if (!BEFORE) { console.error('give the folder of the earlier checkout'); process.exit(1); }
const PASS = 'open sesame';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const STATES = [
  { name: 'rifle (Vepr, scope)', q: '/line?view=sight&course=cta-piru&rifle=molot-vepr-54r&sight=utg-bugbuster-3-9x32&load=sb-174-hpbt' },
  { name: 'pistol (Jericho, irons)', q: null },
];
const PICTURES = ['full', 'light', 'plain'];
// range-day-twenty-six: FRAME_VIEWPORT=915x412 measures the line held sideways instead of upright
const [vw, vh] = (process.env.FRAME_VIEWPORT || '412x915').split('x').map(Number);
const VIEWPORT = { width: vw, height: vh };

function serve(dir, port) {
  const p = spawn('node', ['server.js'], { cwd: dir, env: { ...process.env, PORT: String(port), APP_PASSWORD: PASS, COOKIE_SECRET: 'x'.repeat(64), COOKIE_INSECURE: '1', SENTRY_DSN: '' }, stdio: ['ignore', 'ignore', 'inherit'] });
  return p;
}
async function up(base) { for (let i = 0; i < 200; i++) { try { await fetch(`${base}/alive`); return; } catch { await wait(50); } } throw new Error(`${base} never answered`); }

const FAKE_PAD = () => { Object.defineProperty(Navigator.prototype, 'getGamepads', { configurable: true, value() { return [{ id: 'Made-up pad', index: 0, connected: true, mapping: 'standard', timestamp: 0, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, touched: false, value: 0 })) }]; } }); };

async function measure(browser, base, q, picture) {
  const context = await browser.newContext({ viewport: VIEWPORT, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
  const page = await context.newPage();
  await page.goto(`${base}/login`); await page.fill('#passphrase', PASS); await page.click('button[type=submit]'); await page.waitForURL(`${base}/`);
  await page.evaluate((p) => { localStorage.clear(); localStorage.setItem('range-day:picture', JSON.stringify(p)); }, picture);
  await context.addInitScript(FAKE_PAD);
  await page.goto(`${base}${q}`, { timeout: 180000 });
  await page.waitForFunction(() => window.RangeDayLine && !RangeDayLine.sceneLoading, null, { timeout: 180000 });
  await wait(1500);
  const ms = await page.evaluate(() => new Promise((res) => { const t = []; let last = 0; const f = (now) => { if (last) t.push(now - last); last = now; if (t.length < 60) requestAnimationFrame(f); else res(t.sort((a, b) => a - b)[30]); }; requestAnimationFrame(f); }));
  const pad = await page.evaluate(() => (window.RangeDayLine && 'pad' in RangeDayLine ? RangeDayLine.pad : null));
  const picked = await page.evaluate(() => RangeDayLine.picture);
  await context.close();
  return { ms, pad, picked };
}

const { flat } = (await import(join(root, 'lib', 'data.js'))).default.load();
const j = flat.rifles['iwi-jericho-941'];
STATES[1].q = `/line?view=sight&course=cta-piru&rifle=iwi-jericho-941&sight=${j.sights[0]}&load=${j.loads[0]}`;
const servers = [serve(BEFORE, 8971), serve(root, 8972)];
const bases = { before: 'http://127.0.0.1:8971', after: 'http://127.0.0.1:8972' };
try {
  await up(bases.before); await up(bases.after);
  const browser = await chromium.launch();
  const med = (a) => { const s = a.slice().sort((x, y) => x - y); return s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2; };
  for (const st of STATES) for (const picture of PICTURES) {
    const runs = { before: [], after: [] };
    const notes = [];
    for (let i = 0; i < PAIRS; i++) for (const side of i % 2 ? ['after', 'before'] : ['before', 'after']) {
      const r = await measure(browser, bases[side], st.q, picture);
      runs[side].push(r.ms);
      if (side === 'after' && i === 0) notes.push(`after: controller marker ${r.pad ? 'shown' : 'NOT shown'}, picture ${r.picked}`);
    }
    const b = med(runs.before), a = med(runs.after);
    console.log(`${st.name}, ${picture}: before ${b.toFixed(1)} ms [${runs.before.map((x) => x.toFixed(1)).join(', ')}], after ${a.toFixed(1)} ms [${runs.after.map((x) => x.toFixed(1)).join(', ')}], ${((a / b - 1) * 100).toFixed(0)}%, budget ${(b * 1.25).toFixed(1)} ms; ${notes.join('; ')}`);
  }
  await browser.close();
} finally { for (const s of servers) s.kill(); }
