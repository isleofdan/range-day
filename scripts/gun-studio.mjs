// range-day-thirty-six: a rifle's drawing on its own, against a plain gray backdrop, built by the game's own builder
// (src/scene/gun.mjs, gunBody) with its lit sky, so a drawing can be judged part by part beside the in-game pictures
// (scripts/gun-looks.mjs). It saves, for each rifle named:
//   side   its right side, square on (the side the bench view shows), muzzle to the left
//   left   its left side, square on, muzzle to the right
//   whole  three-quarters from its right side and a little above
//   close  its right side, square on, enlarged around a stretch of the rifle (--close=<from>,<to>: inches along from the butt;
//          default the middle fifth of its length)
// Iron sights are drawn (the parts marked "iron"); no optic.
//   node scripts/gun-studio.mjs <out-dir> <tag> [--close=a,b] <rifle-id> [<rifle-id> ...]
import { chromium } from 'playwright';
import { build } from 'esbuild';
import { mkdirSync, readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
const closeArg = args.find((a) => a.startsWith('--close='));
const [outArg, tag, ...ids] = args.filter((a) => !a.startsWith('--'));
if (!outArg || !tag || !ids.length) { console.error('usage: node scripts/gun-studio.mjs <out-dir> <tag> [--close=a,b] <rifle-id> ...'); process.exit(2); }
const out = outArg.startsWith('/') ? outArg : join(root, outArg); mkdirSync(out, { recursive: true });
const rifles = JSON.parse(readFileSync(process.env.GUN_STUDIO_DATA || join(root, 'data', 'rifles.json'), 'utf8')); // GUN_STUDIO_DATA: another copy of the file, for a before picture
// range-day-thirty-six: a drawing traced from reference photographs is shown only after scripts/reference-diff.py has laid
// it over the picture and passed, for the drawing exactly as it stands. --unchecked=<reason> makes a picture anyway (a
// before picture, a rejected drawing) and says so on every line it prints.
const { createHash } = await import('node:crypto');
const unchecked = (args.find((a) => a.startsWith('--unchecked=')) || '').slice(12);
let refBook = {}; try { refBook = JSON.parse(readFileSync(join(root, 'docs', 'approvals', 'reference-diff.json'), 'utf8')); } catch {}
const sortKeys = (v) => Array.isArray(v) ? v.map(sortKeys) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, sortKeys(v[k])])) : v;
for (const id of ids) {
  const dr = rifles[id] && rifles[id].drawing;
  if (!dr || !JSON.stringify(dr).includes('reference photographs')) continue;
  const fp = createHash('sha256').update(JSON.stringify(sortKeys(dr))).digest('hex').slice(0, 16);
  const rec = refBook[id];
  if (rec && rec.drawing === fp) { console.log(`${id}: reference diff passed (match ${rec.match}, ${rec.date})`); continue; }
  if (unchecked) { console.log(`${id}: NOT CHECKED AGAINST THE REFERENCE PICTURE (${unchecked})`); continue; }
  console.error(`REFERENCE DIFF MISSING: ${id}'s drawing has no pass in docs/approvals/reference-diff.json for the drawing as it stands; run scripts/reference-diff.py first`);
  process.exit(1);
}
const plain = (v) => (v && typeof v === 'object' && 'value' in v && ('estimate' in v || 'source' in v) ? plain(v.value) : Array.isArray(v) ? v.map(plain) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, plain(x)])) : v);

const entry = `
import * as THREE from 'three';
import { gunBody, gunEnvironment } from ${JSON.stringify(join(root, 'src', 'scene', 'gun.mjs'))};
window.studio = (drawing, view, close) => {
  const W = 1100, H = view === 'close' ? 700 : 440;
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H; document.body.appendChild(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.9; renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#9aa2a8');
  const envMap = gunEnvironment(renderer);
  scene.add(new THREE.HemisphereLight(0xdde6ee, 0x6a6052, 1.1));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(-1.5, 3, 2); scene.add(sun);
  const fill = new THREE.DirectionalLight(0xffffff, 0.8); fill.position.set(2, 1, -2); scene.add(fill);
  const g = gunBody(drawing, { sightKind: 'iron', full: false, envMap });
  scene.add(g);
  const IN = 0.0254, L = drawing.lengthIn;
  // the rifle's frame: along runs to -z, up is y, its right side faces -x
  // range-day-thirty-eight: framed on the drawing's own box, its height fitted as well as its length (a pistol is tall for its
  // length: framed by length alone, as a rifle is, its grip and sights fell outside the picture)
  const box = new THREE.Box3().setFromObject(g), size = box.getSize(new THREE.Vector3());
  const mid = box.getCenter(new THREE.Vector3());
  const cam = new THREE.PerspectiveCamera(view === 'whole' ? 30 : 12, W / H, 0.01, 50);
  let target = mid, span = Math.max(L * IN, size.y * cam.aspect * (view === 'whole' ? 1.5 : 1)) * 1.12;
  if (view === 'close') { const a = close[0], b = close[1]; target = new THREE.Vector3(0, close[2] * IN, -((a + b) / 2) * IN); span = (b - a) * IN; }
  const dist = (span / 2) / Math.tan((cam.fov * Math.PI / 180) / 2) / cam.aspect;
  if (view === 'side' || view === 'close') cam.position.set(-dist, target.y, target.z);
  else if (view === 'left') cam.position.set(dist, target.y, target.z);
  else cam.position.set(-dist * 0.95, target.y + dist * 0.5, target.z - dist * 0.75);
  cam.lookAt(target);
  renderer.render(scene, cam);
  return true;
};`;
const bundle = await build({ stdin: { contents: entry, resolveDir: root, loader: 'js' }, bundle: true, write: false, format: 'iife', platform: 'browser', target: 'es2020', minify: true, logLevel: 'error' });
const js = bundle.outputFiles[0].text;

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 1100, height: 700 }, deviceScaleFactor: 1 });
for (const id of ids) {
  const d = plain(rifles[id] && rifles[id].drawing);
  if (!d) { console.error(`${id} has no drawing in data/rifles.json`); continue; }
  const close = closeArg ? closeArg.slice(8).split(',').map(Number) : [d.lengthIn * 0.4, d.lengthIn * 0.6];
  if (close.length < 3) close.push(-1.5);
  for (const view of ['side', 'left', 'whole', 'close']) {
    await page.setContent('<!doctype html><html><body style="margin:0;background:#9aa2a8"></body></html>');
    await page.addScriptTag({ content: js });
    await page.evaluate(([dr, v, c]) => window.studio(dr, v, c), [d, view, close]);
    const file = join(out, `${id}-${view}-${tag}.png`);
    await page.locator('canvas').screenshot({ path: file });
    console.log(file);
  }
}
await browser.close();
