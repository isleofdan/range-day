/* range-day-thirty: the controller check (/controller). It reads the browser's own list of pads (navigator.getGamepads, the same
   interface public/pad.js reads) and shows, for the first pad listed, each button's value and each stick axis as the browser gives
   them, with the farthest each has gone since the page opened. It is how the GameSir's back buttons and right stick are seen as
   Chrome on the phone sees them: a control that moves nothing here is invisible to the game too. It changes nothing and stores
   nothing; the text block is for copying into a report by hand. */
(function () {
  'use strict';
  const $ = (id) => document.getElementById(id);
  let peak = { buttons: [], axes: [] }, info = null;
  const f2 = (v) => (v >= 0 ? ' ' : '') + v.toFixed(2);
  function pads() { try { return navigator.getGamepads ? navigator.getGamepads() : null; } catch { return null; } }
  function first(list) { if (!list) return null; for (const p of list) if (p && p.connected !== false) return p; return null; }
  function seenText() {
    if (!info) return 'Nothing yet.';
    const lines = [`pad: ${info.id}`, `mapping: ${info.mapping || '(none)'}`, `buttons listed: ${info.nb}, axes listed: ${info.na}`];
    const b = peak.buttons.map((v, i) => [i, v]).filter(([, v]) => v > 0);
    lines.push(b.length ? `buttons pressed (index: farthest value): ${b.map(([i, v]) => `${i}: ${v.toFixed(2)}`).join(', ')}` : 'buttons pressed: none');
    const a = peak.axes.map((m, i) => [i, m]).filter(([, m]) => m.lo < -0.05 || m.hi > 0.05);
    lines.push(a.length ? `axes moved (index: least to most): ${a.map(([i, m]) => `${i}: ${m.lo.toFixed(2)} to ${m.hi.toFixed(2)}`).join(', ')}` : 'axes moved: none');
    return lines.join('\n');
  }
  function frame() {
    const p = first(pads());
    if (p) {
      info = { id: p.id, mapping: p.mapping, nb: p.buttons.length, na: p.axes.length };
      const now = [];
      p.buttons.forEach((b, i) => {
        const v = typeof b === 'number' ? b : (typeof b.value === 'number' && b.value > 0 ? b.value : b.pressed ? 1 : 0);
        peak.buttons[i] = Math.max(peak.buttons[i] || 0, v);
        now.push(`button ${String(i).padStart(2)}: ${v.toFixed(2)}${v > 0 ? '  ◀' : ''}   farthest ${peak.buttons[i].toFixed(2)}`);
      });
      p.axes.forEach((v, i) => {
        const m = peak.axes[i] || (peak.axes[i] = { lo: 0, hi: 0 });
        if (Number.isFinite(v)) { m.lo = Math.min(m.lo, v); m.hi = Math.max(m.hi, v); }
        now.push(`axis ${i}: ${f2(v)}${Math.abs(v) > 0.05 ? '  ◀' : ''}   least ${m.lo.toFixed(2)}, most ${m.hi.toFixed(2)}`);
      });
      $('pad-state').textContent = `${p.id}\n${now.join('\n')}`;
    }
    $('pad-seen').textContent = seenText();
    requestAnimationFrame(frame);
  }
  $('pad-clear').addEventListener('click', () => { peak = { buttons: [], axes: [] }; $('pad-copied').textContent = ''; });
  $('pad-copy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(seenText()); $('pad-copied').textContent = 'Copied.'; } catch { $('pad-copied').textContent = 'The browser refused the copy; press and hold the text above to copy it.'; }
  });
  if (!navigator.getGamepads) $('pad-state').textContent = 'This browser gives no controller readings.';
  requestAnimationFrame(frame);
  window.RangeDayProbe = { seenText };
}());
