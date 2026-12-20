// range-day-thirty-eight: the carried gun and its hands on their own (src/scene/carry.mjs), against a plain gray backdrop, lit
// as the bench drawings' studio lights them (scripts/gun-studio.mjs), so the hands can be judged from every side:
//   eye    from the eye, as the match's walking view frames it (70 degrees), with nothing else in the picture
//   side   from the right, square on
//   left   from the left, square on
//   above  from above and a little behind
//   front  from ahead of the muzzle, looking back at the hands
//   node scripts/carry-studio.mjs <out-dir> <tag> --reference=<photo> <gun-id> [<gun-id> ...]
// --reference is required (range-day-thirty-eight, after Dan called round 1's hands "a fucking freakshow"): a real photograph of
// hands holding that kind of gun, from the eye or the side. Every view is written beside it (<id>-<view>-<tag>-vs-reference.png),
// so the drawing is judged against the real thing before Dan sees it, never on its own. The photograph stays outside the repository.
import { chromium } from 'playwright';
import { build } from 'esbuild';
import { mkdirSync, readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const argv = process.argv.slice(2);
const refArg = argv.find((a) => a.startsWith('--reference='));
const [outArg, tag, ...ids] = argv.filter((a) => !a.startsWith('--'));
if (!outArg || !tag || !ids.length || !refArg) { console.error('usage: node scripts/carry-studio.mjs <out-dir> <tag> --reference=<photo of real hands on that kind of gun> <gun-id> ...\nNo reference photograph, no pictures: hands are judged beside real ones, never alone.'); process.exit(2); }
const refPath = refArg.slice(12);
if (!existsSync(refPath)) { console.error('reference photograph not found: ' + refPath); process.exit(2); }
const refData = 'data:image/' + (/\.png$/i.test(refPath) ? 'png' : 'jpeg') + ';base64,' + readFileSync(refPath).toString('base64');
const out = outArg.startsWith('/') ? outArg : join(root, outArg); mkdirSync(out, { recursive: true });
const plain = (v) => (v && typeof v === 'object' && 'value' in v && ('estimate' in v || 'source' in v) ? plain(v.value) : Array.isArray(v) ? v.map(plain) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, plain(x)])) : v);
const rifles = JSON.parse(readFileSync(join(root, 'data', 'rifles.json'), 'utf8'));
const sights = plain(JSON.parse(readFileSync(join(root, 'data', 'sights.json'), 'utf8')));
const look = plain(JSON.parse(readFileSync(join(root, 'data', 'look.json'), 'utf8')));

const entry = `
import * as THREE from 'three';
import { gunEnvironment } from ${JSON.stringify(join(root, 'src', 'scene', 'gun.mjs'))};
import { buildCarried } from ${JSON.stringify(join(root, 'src', 'scene', 'carry.mjs'))};
window.studio = (look, gun, view) => {
  const W = 700, H = 700;
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H; document.body.appendChild(canvas);
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.9; renderer.outputColorSpace = THREE.SRGBColorSpace;
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#9aa2a8');
  const envMap = gunEnvironment(renderer);
  scene.add(new THREE.HemisphereLight(0xdde6ee, 0x6a6052, 1.1));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(-1.5, 3, 2); scene.add(sun);
  const fill = new THREE.DirectionalLight(0xffffff, 0.8); fill.position.set(2, 1, -2); scene.add(fill);
  const eye = new THREE.PerspectiveCamera(70, 1, 0.05, 100); eye.position.set(0, 0, 0); eye.lookAt(0, 0, -1); eye.updateMatrixWorld();
  const c = buildCarried({ look, envMap });
  c.set({ gunId: gun.id, kind: gun.kind, drawing: gun.drawing, sight: gun.sight, sightId: gun.sightId, visible: true });
  c.follow(eye, { pace: 0, t: 0 });
  scene.add(c.group);
  let cam = eye;
  if (view !== 'eye') {
    cam = new THREE.PerspectiveCamera(30, 1, 0.01, 50);
    // looking at the held gun's middle (the hands and the gun, not the forearms), from about 0.7 m
    c.group.updateMatrixWorld(true);
    const t = new THREE.Box3().setFromObject(c.group.children[0]).getCenter(new THREE.Vector3());
    const at = { side: [-0.7, 0, 0], left: [0.7, 0, 0], above: [0, 0.65, 0.3], front: [0.12, 0.06, -0.7] }[view];
    cam.position.set(t.x + at[0], t.y + at[1], t.z + at[2]); cam.lookAt(t);
  }
  renderer.render(scene, cam);
  return true;
};`;
const bundle = await build({ stdin: { contents: entry, resolveDir: root, loader: 'js' }, bundle: true, write: false, format: 'iife', platform: 'browser', target: 'es2020', minify: true, logLevel: 'error' });
const js = bundle.outputFiles[0].text;
const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const page = await browser.newPage({ viewport: { width: 700, height: 700 }, deviceScaleFactor: 1 });
page.on('pageerror', (e) => console.error(String(e)));
for (const id of ids) {
  const r = plain(rifles[id]);
  const sightId = r.sights[0];
  const gun = { id, kind: r.kind === 'pistol' ? 'pistol' : 'rifle', drawing: r.drawing, sight: sights[sightId], sightId };
  for (const view of ['eye', 'side', 'left', 'above', 'front']) {
    await page.setContent('<!doctype html><html><body style="margin:0;background:#9aa2a8"></body></html>');
    await page.addScriptTag({ content: js });
    await page.evaluate(([l, g, v]) => window.studio(l, g, v), [look, gun, view]);
    const file = join(out, `${id}-${view}-${tag}.png`);
    await page.locator('canvas').screenshot({ path: file });
    console.log(file);
    const pair = join(out, `${id}-${view}-${tag}-vs-reference.png`);
    const shot = 'data:image/png;base64,' + readFileSync(file).toString('base64');
    const side = await browser.newPage({ viewport: { width: 1400, height: 760 }, deviceScaleFactor: 1 });
    await side.setContent(`<body style="margin:0;background:#222;display:flex;gap:0;font:16px sans-serif;color:#eee">
      <div style="width:700px;text-align:center"><div style="height:40px;line-height:40px">real (reference)</div><img src="${refData}" style="width:700px;height:700px;object-fit:contain"></div>
      <div style="width:700px;text-align:center"><div style="height:40px;line-height:40px">drawn (${view})</div><img src="${shot}" style="width:700px;height:700px"></div></body>`);
    await side.screenshot({ path: pair }); await side.close();
    console.log(pair);
  }
}
await browser.close();
