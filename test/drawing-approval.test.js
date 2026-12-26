// A drawing meant to look real is judged by Dan, not by the session that drew
// it. Each drawing named in docs/approvals/drawings.json is hashed from its
// code in public/line.js; a change to that code fails here until an entry
// records the new hash with Dan's own words on the screenshots he saw.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const root = path.join(__dirname, '..');
const src = fs.readFileSync(path.join(root, 'public/line.js'), 'utf8');
const book = JSON.parse(fs.readFileSync(path.join(root, 'docs/approvals/drawings.json'), 'utf8'));
const rifles = JSON.parse(fs.readFileSync(path.join(root, 'data/rifles.json'), 'utf8'));

// A part is a function or const in public/line.js, or (range-day-thirty-five) "<file>:<name>" in another file, such as the rifle
// drawing's builder in src/scene/gun.mjs; "rifle:<id>" is that rifle's drawing in data/rifles.json, its figures and their bases.
function part(spec) {
  if (spec.startsWith('look:')) { // range-day-thirty-eight: a section of data/look.json, such as the carried gun's pose
    const look = JSON.parse(fs.readFileSync(path.join(root, 'data/look.json'), 'utf8'));
    assert.ok(look[spec.slice(5)], spec + ' is not in data/look.json; update docs/approvals/drawings.json');
    return JSON.stringify(look[spec.slice(5)]);
  }
  if (spec.startsWith('rifle:')) {
    const r = rifles[spec.slice(6)];
    assert.ok(r && r.drawing, spec + ' has no drawing in data/rifles.json; update docs/approvals/drawings.json');
    return JSON.stringify(r.drawing);
  }
  const [file, name] = spec.includes(':') ? spec.split(':') : ['public/line.js', spec];
  const src = fs.readFileSync(path.join(root, file), 'utf8');
  const m = new RegExp('(function ' + name + '\\b|const ' + name + ' )').exec(src);
  assert.ok(m, file + ' no longer has ' + name + '; update docs/approvals/drawings.json');
  if (m[0].startsWith('const')) return src.slice(m.index, src.indexOf('\n', m.index));
  let depth = 0;
  for (let j = src.indexOf('{', m.index); j < src.length; j++) {
    if (src[j] === '{') depth++;
    else if (src[j] === '}' && --depth === 0) return src.slice(m.index, j + 1);
  }
  throw new Error('unclosed ' + name);
}

function hashOf(parts) {
  return crypto.createHash('sha256').update(parts.map(part).join('\n')).digest('hex').slice(0, 16);
}

for (const [name, d] of Object.entries(book.drawings)) {
  test(name + ': the drawing in the app carries Dan\'s recorded verdict', () => {
    const now = hashOf(d.parts);
    const v = d.verdicts.find((e) => e.hash === now);
    assert.ok(v, name + ' changed (code hash ' + now + ') with no verdict from Dan on file. ' +
      'Show Dan the screenshots, then add an entry with this hash, his words and the files he saw.');
    // range-day-thirty-eight: the drawing in the app must be the one Dan accepted; a rejected verdict on file no longer passes
    assert.strictEqual(v.verdict, 'accepted', name + ': Dan\'s verdict on the drawing in the app is "' + v.verdict + '", not accepted');
    assert.ok(typeof v.words === 'string' && v.words.trim().length > 3, 'Dan\'s own words are recorded');
    assert.ok(/^\d{4}-\d{2}-\d{2}$/.test(v.date), 'dated');
    assert.ok(v.seen.length > 0, 'names the screenshots Dan saw');
    for (const f of v.seen) assert.ok(fs.existsSync(path.join(root, f)), f + ' exists');
  });
}

// A list fires only on what is on it: every hand drawing and the carried gun in public/line.js must be named in the book, so a
// new one cannot go live unlisted (range-day-twenty-nine: the carried gun was missed by the first version of this check).
test('every hand drawing, the carried gun and the pistol\'s sights are in the book', () => {
  const listed = new Set(Object.values(book.drawings).flatMap((d) => d.parts));
  const found = [...src.matchAll(/function (drawCarried|drawPistolUp|drawPeepLeaf|drawFlipFront|\w+Hands?)\b/g)].map((m) => m[1]); // range-day-thirty: the pistol's sights too
  assert.ok(found.length >= 3, 'the pattern still finds the drawings');
  for (const f of found) assert.ok(listed.has(f), f + ' is drawn but not in docs/approvals/drawings.json');
});

// range-day-thirty-five: every rifle drawn from its record has its own entry in the book, so a new or changed rifle drawing cannot go
// live without Dan's words on it.
test('every rifle drawn from its record is in the book', () => {
  const listed = new Set(Object.values(book.drawings).flatMap((d) => d.parts));
  const drawn = Object.keys(rifles).filter((id) => !id.startsWith('_') && rifles[id].drawing);
  for (const id of drawn) assert.ok(listed.has('rifle:' + id), id + ' is drawn from its record but not in docs/approvals/drawings.json');
});

// range-day-thirty-eight: the 3D hands and carried gun live in src/scene/carry.mjs, which the line.js scan above never read, so
// round 1's hands reached Dan with no entry. Every function there, and its pose in data/look.json, must be in the book.
test('every part of the 3D carried gun and its hands is in the book', () => {
  const listed = new Set(Object.values(book.drawings).flatMap((d) => d.parts));
  // the hands' shape (hand.mjs, and from round 4 the hand meshes in handmesh.mjs) and the pistol slide's flats (prism.mjs) are drawn too, so their functions are held to the same book
  const found = ['src/scene/carry.mjs', 'src/scene/hand.mjs', 'src/scene/handmesh.mjs', 'src/scene/prism.mjs'].flatMap((file) =>
    [...fs.readFileSync(path.join(root, file), 'utf8').matchAll(/^(?:export )?function (\w+)/gm)].map((m) => file + ':' + m[1]));
  assert.ok(found.includes('src/scene/carry.mjs:buildCarried'), 'the pattern still finds buildCarried');
  for (const f of [...found, 'look:carry']) assert.ok(listed.has(f), f + ' is drawn but not in docs/approvals/drawings.json');
});
