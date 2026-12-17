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
  const mid = new THREE.Vector3(0, -1.5 * IN, -(L / 2) * IN);
  const cam = new THREE.PerspectiveCamera(view === 'whole' ? 30 : 12, W / H, 0.01, 50);
  let target = mid, span = L * IN * 1.12;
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
