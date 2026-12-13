'use strict';
// range-day-thirty-one, after Dan's phone check (13 Dec 2026): "The second tap on steady doesn't get me into my cheek weld, but a
// long hold of steady does." The Steady test built its tap by hand (pointerdown, then pointerup); a real finger's lift also sends
// lostpointercapture, which the hand-built tap never did, so the test passed while the phone failed. Every control that acts on
// the press itself (a pointerdown handler) is therefore tapped with a real finger (Playwright's touchscreen.tap) in some test.
// This check reads the code: each $('<id>').addEventListener('pointerdown', ...) in public/*.js, and the shared knob helper
// holdRepeat, must have a test block in test/*.test.js that names the control and calls touchscreen.tap. It fails naming the
// control that has none.

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const root = path.join(__dirname, '..');
const read = (dir, re) => fs.readdirSync(path.join(root, dir)).filter((f) => re.test(f)).map((f) => [f, fs.readFileSync(path.join(root, dir, f), 'utf8')]);

test('range-day-thirty-one: every control that acts on its press is tapped by a real finger in some test', () => {
  const pub = read('public', /\.js$/).filter(([f]) => !/\.min\.js$/.test(f));
  const want = new Map();
  for (const [f, src] of pub) {
    for (const m of src.matchAll(/\$\('([\w-]+)'\)\.addEventListener\('pointerdown'/g)) want.set(m[1], `${f}: its own press handler`);
    // One shared handler for every knob: a real tap on any knob it serves proves it.
    const knobs = [...src.matchAll(/holdRepeat\(\$\('([\w-]+)'\)/g)].map((m) => m[1]);
    if (knobs.length) want.set(knobs, `${f}: holdRepeat, the knobs' shared press handler`);
  }
  assert.ok(want.size >= 3, 'found the press handlers (Steady, Fire, the knobs)');
  const blocks = read('test', /\.test\.js$/).flatMap(([, src]) => src.split(/\ntest\(/).filter((b) => /touchscreen\.tap\(/.test(b)));
  const tapped = (id) => blocks.some((b) => b.includes(`'#${id}'`));
  const missing = [...want].filter(([ids]) => !(Array.isArray(ids) ? ids.some(tapped) : tapped(ids))).map(([ids, where]) => `${Array.isArray(ids) ? ids.join(' / ') : ids} (${where})`);
  assert.deepEqual(missing, [], `no test taps these with a real finger (touchscreen.tap in a test that names '#<id>'); a hand-built pointerdown/pointerup is not a phone's tap`);
});
