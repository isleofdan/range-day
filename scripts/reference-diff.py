#!/usr/bin/env python3
"""Lay a rifle's drawing over a side-on reference picture at the same scale and score how well they match.

range-day-thirty-six. A drawing is shown to Dan only after this check passes against the reference
picture he gave: the drawing's side outline is drawn from data/rifles.json, scaled so its butt and
muzzle land on the picture's, and compared pixel by pixel with the rifle in the picture.

    python3 scripts/reference-diff.py <id> <picture> <overlay.png> --picture-is own|stand-in
                                       [--min 0.85] [--clip-up 1.0] [--butt PX] [--muzzle PX] [--trace]

--picture-is is required: "own" when the picture is of the owner's own rifle, "stand-in" when it is
another of the same model (a maker's product picture). A stand-in gives the shape only: its color is
not compared, and the drawing's colors come from the rifle's own description (docs/GUNS-LOOK.md, the
owner's word). range-day-thirty-six: the .22 was colored gray from a maker's picture of the gray model,
while the rifle is olive drab.

The picture must show the rifle's right side, muzzle to the right or left (either; it is mirrored to
match), on a plain light or transparent background, and must not be committed (the reference
photographs stay out of the repository). --clip-up leaves out everything higher than that many inches
above the bore (a scope in the picture). --trace prints the picture's outline, top and bottom, every
half inch, in the drawing's units: the numbers a redraw is made from.

Prints the overall match (intersection over union), the worst two-inch stretches, and the stock
color against the picture's; exits 1 with "REFERENCE DIFF FAILED" when the match is under --min or the
color is off by more than 40 in any channel. A pass is recorded in docs/approvals/reference-diff.json against the
drawing's fingerprint; scripts/gun-studio.mjs will not make a drawing's pictures for Dan without a pass for the drawing as it
stands (range-day-thirty-six: two .22 drawings reached Dan unchecked against his picture and were far off).
"""
import argparse, datetime, hashlib, json, math, os, sys
import numpy as np
from PIL import Image, ImageDraw

ap = argparse.ArgumentParser()
ap.add_argument('id'); ap.add_argument('picture'); ap.add_argument('overlay')
ap.add_argument('--min', type=float, default=0.85)
ap.add_argument('--clip-up', type=float, default=1.0)
ap.add_argument('--butt', type=float); ap.add_argument('--muzzle', type=float)
ap.add_argument('--mirror', action='store_true', help='the picture shows the muzzle on the left')
ap.add_argument('--trace', action='store_true')
ap.add_argument('--bore-y', type=float, help='a pistol: the picture row (pixels) of the bore, level; the rifle rule (the middle of the column near the muzzle) does not hold for a pistol, whose slide stands above its bore and frame below (range-day-thirty-eight)')
ap.add_argument('--picture-is', required=True, choices=['own', 'stand-in'], help='own: the owner\'s rifle; stand-in: another of the model (shape only)')
ap.add_argument('--rifles', default='data/rifles.json')
a = ap.parse_args()

val = lambda v: v['value'] if isinstance(v, dict) and 'value' in v else v
gun = json.load(open(a.rifles))[a.id]
dr = gun['drawing']
L = float(val(dr['lengthIn']))
parts = [val(p) for p in val(dr['parts'])]

im = Image.open(a.picture).convert('RGBA')
if a.mirror: im = im.transpose(Image.FLIP_LEFT_RIGHT)
px = np.array(im).astype(int)
rgb, alpha = px[..., :3], px[..., 3]
fg = (alpha > 128) & (rgb.min(2) < 235)
H, W = fg.shape
cols = np.where(fg.any(0))[0]
butt = a.butt if a.butt is not None else float(cols.min())
muzzle = a.muzzle if a.muzzle is not None else float(cols.max() + 1)
s = (muzzle - butt) / L  # pixels per inch

# The bore: the barrel's centre, measured in two windows far apart along the barrel (60-70% and 88-99% of the length),
# so a picture that is slightly tilted is straightened.
def barrel_edges(a0, a1):
    tops, bots = [], []
    for x in range(int(butt + a0 * s), int(butt + a1 * s)):
        r = np.where(fg[:, x])[0]
        if len(r): tops.append(r.min()); bots.append(r.max())
    return float(np.median(tops)), float(np.median(bots))
# Ahead of the forend the barrel is alone in the column; behind it the forend hangs below, so its top edge is used there,
# offset by the barrel's half-height measured near the muzzle.
t1, b1 = barrel_edges(0.88 * L, 0.99 * L)
half = (b1 - t1) / 2
barrel_centre = lambda a0, a1: barrel_edges(a0, a1)[0] + half
xa, xb = 0.65 * L, 0.935 * L
ya, yb = barrel_centre(0.60 * L, 0.70 * L), barrel_centre(0.88 * L, 0.99 * L)
slope = (yb - ya) / ((xb - xa) * s)
if a.bore_y is not None: ya, slope = a.bore_y, 0.0
bore_y = lambda xpx: ya + (xpx - (butt + xa * s)) * slope
to_px = lambda al, up: (butt + al * s, bore_y(butt + al * s) - up * s)

def arc_pts(pts):
    """A slab's outline with its rounded corners (third number = radius) traced as short arcs."""
    out, n = [], len(pts)
    for i, p in enumerate(pts):
        r = p[2] if len(p) > 2 else 0
        if not r: out.append((p[0], p[1])); continue
        q0, q2 = pts[i - 1], pts[(i + 1) % n]
        v0 = (q0[0] - p[0], q0[1] - p[1]); v2 = (q2[0] - p[0], q2[1] - p[1])
        l0, l2 = math.hypot(*v0) or 1, math.hypot(*v2) or 1
        d = min(r, l0 / 2, l2 / 2)
        A = (p[0] + v0[0] / l0 * d, p[1] + v0[1] / l0 * d); B = (p[0] + v2[0] / l2 * d, p[1] + v2[1] / l2 * d)
        for k in range(9):
            t = k / 8
            out.append(((1 - t) ** 2 * A[0] + 2 * (1 - t) * t * p[0] + t * t * B[0], (1 - t) ** 2 * A[1] + 2 * (1 - t) * t * p[1] + t * t * B[1]))
    return out

dm = Image.new('L', (W, H), 0); dd = ImageDraw.Draw(dm)
for p in parts:
    if p.get('only') == 'iron': continue
    if p['k'] == 'slab':
        dd.polygon([to_px(*q) for q in arc_pts(p['pts'])], fill=255)
        for h in p.get('holes', []) or []: dd.polygon([to_px(*q) for q in arc_pts(h)], fill=0)
    elif p['k'] == 'tube':
        r0, r1 = p['r'], p.get('r1', p['r']); y = p.get('y', 0)
        dd.polygon([to_px(p['a'], y + r0), to_px(p['b'], y + r1), to_px(p['b'], y - r1), to_px(p['a'], y - r0)], fill=255)
    elif p['k'] == 'pin':
        cx, cy = to_px(*p['at']); r = p['r'] * s
        dd.ellipse([cx - r, cy - r, cx + r, cy + r], fill=255)
dmask = np.array(dm) > 0

yy = np.arange(H)[:, None]; xx = np.arange(W)[None, :]
keep = yy >= (ya + (xx - (butt + xa * s)) * slope) - a.clip_up * s
R, D = fg & keep, dmask & keep
inter, union = (R & D).sum(), (R | D).sum()
iou = inter / max(union, 1)

bands = []
for a0 in np.arange(0, L, 2.0):
    x0, x1 = int(butt + a0 * s), int(butt + min(a0 + 2, L) * s)
    u = (R | D)[:, x0:x1].sum()
    if u: bands.append((float((R & D)[:, x0:x1].sum() / u), a0))
bands.sort()

# Stock color: the picture's mid-gray (non-black) pixels inside the drawn stock, against the drawing's color.
stock = next((p for p in parts if p.get('name') == 'stock'), None)
cfail = False
if stock and a.picture_is == 'stand-in':
    print(f"stock color: not compared (the picture is a stand-in for the rifle; the drawing's {stock['c']} must come from the rifle's own description)")
elif stock:
    sm = Image.new('L', (W, H), 0); ImageDraw.Draw(sm).polygon([to_px(*q) for q in arc_pts(stock['pts'])], fill=255)
    inside = (np.array(sm) > 0) & R & (rgb.max(2) > 60)
    ref_c = np.median(rgb[inside], 0) if inside.any() else None
    dc = stock['c'].lstrip('#'); drw_c = np.array([int(dc[i:i + 2], 16) for i in (0, 2, 4)])
    if ref_c is not None:
        delta = np.abs(ref_c - drw_c)
        cfail = bool((delta > 40).any())
        print(f"stock color: picture #{''.join('%02x' % int(v) for v in ref_c)}, drawing #{dc} (off by {delta.astype(int).tolist()})")

ov = np.full((H, W, 3), 255, np.uint8)
ov[R & ~D] = (40, 90, 220)    # blue: in the picture, not in the drawing
ov[D & ~R] = (220, 40, 40)    # red: in the drawing, not in the picture
ov[R & D] = (150, 150, 150)   # gray: both
Image.fromarray(ov).save(a.overlay)

print(f"{a.id}: {s:.2f} pixels per inch, picture tilted {math.degrees(math.atan(slope)):.2f} degrees; match {iou:.3f} (minimum {a.min}); worst stretches (inches from butt):",
      ', '.join(f"{a0:.0f}-{a0 + 2:.0f} {v:.2f}" for v, a0 in bands[:5]))
if a.trace:
    for al in np.arange(0, L + 0.01, 0.5):
        x = int(min(W - 1, butt + al * s)); r = np.where(R[:, x])[0]
        if len(r):
            top = (bore_y(x) - r.min()) / s; bot = (bore_y(x) - r.max()) / s
            print(f"  {al:5.1f}: top {top:6.2f}  bottom {bot:6.2f}")
if iou < a.min or cfail:
    print('REFERENCE DIFF FAILED', '(shape)' if iou < a.min else '', '(color)' if cfail else '')
    sys.exit(1)
book = 'docs/approvals/reference-diff.json'
rec = json.load(open(book)) if os.path.exists(book) else {}
def canon(v):  # the same text JavaScript's JSON.stringify gives with sorted keys (gun-studio.mjs checks it)
    if isinstance(v, dict): return {k: canon(v[k]) for k in sorted(v)}
    if isinstance(v, list): return [canon(x) for x in v]
    if isinstance(v, float) and v.is_integer(): return int(v)
    return v
rec[a.id] = {'drawing': hashlib.sha256(json.dumps(canon(dr), separators=(',', ':'), ensure_ascii=False).encode()).hexdigest()[:16], 'match': round(float(iou), 3),
             'minimum': a.min, 'picture': os.path.basename(a.picture), 'pictureIs': a.picture_is, 'date': datetime.date.today().isoformat()}
json.dump(rec, open(book, 'w'), indent=2); open(book, 'a').write('\n')
print('reference diff passed; recorded in', book)
