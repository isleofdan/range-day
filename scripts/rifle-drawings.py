#!/usr/bin/env python3
# range-day-thirty-five: writes each named rifle's drawing section into data/rifles.json (src/scene/gun.mjs draws it), so the
# figures are made the same way every time and every part carries its basis. Proportions are inches along the rifle from the butt's
# end (along), up from the bore line (up), across (x, toward the rifle's left). Colors and shapes come from docs/GUNS-LOOK.md (the
# reference photographs); overall lengths from the makers where a page was read.
#   python3 scripts/rifle-drawings.py <rifle-id> [<rifle-id> ...]
import json, sys, collections
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
O = collections.OrderedDict
LOOK = 'reference photographs, docs/GUNS-LOOK.md'


def r1(v):
    return round(v, 3)


def fig(value, basis):
    return O([('value', value), ('estimate', basis)])


def slab(name, pts, w, c, f='polymer', x=0, bevel=None, only=None, holes=None, tex=None):
    pt = lambda q: [r1(q[0]), r1(q[1])] + ([r1(q[2])] if len(q) > 2 and q[2] else [])
    p = O([('k', 'slab'), ('name', name), ('pts', [pt(q) for q in pts]), ('w', w), ('c', c), ('f', f)])
    if holes: p['holes'] = [[pt(q) for q in h] for h in holes]
    if x: p['x'] = r1(x)
    if bevel is not None: p['bevel'] = bevel
    if tex: p['tex'] = tex
    if only: p['only'] = only
    return p


def pin(name, along, up, r, w, c, f='metal', x=0, tex=None, only=None):
    p = O([('k', 'pin'), ('name', name), ('at', [r1(along), r1(up)]), ('r', r), ('w', r1(w)), ('c', c), ('f', f)])
    if x: p['x'] = r1(x)
    if tex: p['tex'] = tex
    if only: p['only'] = only
    return p


def side(name, pts, body_w, c, f='polymer', proud=0.03, both=True, bevel=0.01, tex=None):
    """A panel, seam or opening on the side of a part body_w thick: a thin slab standing just proud of each side face."""
    out = [slab(name, pts, proud, c, f, x=-(body_w / 2 + proud / 2 - 0.005), bevel=bevel, tex=tex)]
    if both: out.append(slab(name, pts, proud, c, f, x=(body_w / 2 + proud / 2 - 0.005), bevel=bevel, tex=tex))
    return out


def seam(name, path, body_w, c, thick=0.045, both=True):
    """A molded parting line or panel joint along a path of [along, up] points: a thin dark line on each side face."""
    out = []
    for (a0, b0), (a1, b1) in zip(path, path[1:]):
        import math
        L = math.hypot(a1 - a0, b1 - b0) or 1
        nx, ny = -(b1 - b0) / L * thick / 2, (a1 - a0) / L * thick / 2
        out += side(name, [(a0 + nx, b0 + ny), (a1 + nx, b1 + ny), (a1 - nx, b1 - ny), (a0 - nx, b0 - ny)], body_w, c, proud=0.02, both=both, bevel=0, tex='smooth')
    return out


def tube(name, a, b, r, c, f='metal', r1_=None, y=0, x=0, seg=None, only=None, bore=None, tex=None):
    p = O([('k', 'tube'), ('name', name), ('a', r1(a)), ('b', r1(b)), ('r', r)])
    if r1_ is not None: p['r1'] = r1_
    if bore: p['bore'] = bore
    if tex: p['tex'] = tex
    if y: p['y'] = y
    if x: p['x'] = x
    if seg: p['seg'] = seg
    p['c'] = c; p['f'] = f
    if only: p['only'] = only
    return p


def rail(name, a, b, base, top, w, c, slot=0.394, x=0):
    """A Picatinny-style rail seen from the side: its body from base to top, its top cut into teeth every slot inches."""
    pts = [(a, base), (a, top)]
    z = a + 0.12
    while z + slot * 0.5 < b - 0.1:
        pts += [(z, top), (z, top - 0.14), (z + slot * 0.45, top - 0.14), (z + slot * 0.45, top)]
        z += slot
    pts += [(b, top), (b, base)]
    return slab(name, pts, w, c, 'metal', x=x, bevel=0.02)


def ribs(name, a, b, every, wide, lo, hi, w, c, f='polymer'):
    """Vertical ribs (or slots) across a span: a thin slab each, a little proud of the surface they stand on."""
    out, z = [], a
    while z + wide <= b:
        out.append(slab(name, [(z, lo), (z + wide, lo), (z + wide, hi), (z, hi)], w, c, f, bevel=0.02))
        z += every
    return out


TAN, TAN_DARK, BLACK, BLACK_SOFT, STEEL = '#9a8262', '#857052', '#1e1f21', '#2a2b2e', '#2c2d30'


def flipup_rear(a, base, top, c, only):
    """A flip-up rear sight standing on a rail: its clamp, its leaf with the round aperture, the guards either side of the leaf."""
    return [
        slab('rear sight clamp', [(a - 0.1, base - 0.05), (a + 1.2, base - 0.05), (a + 1.2, base + 0.32, 0.08), (a - 0.1, base + 0.32, 0.08)], 0.95, c, 'metal', bevel=0.03, only=only),
        slab('rear sight leaf', [(a + 0.3, base + 0.3), (a + 0.8, base + 0.3), (a + 0.78, top - 0.05, 0.12), (a + 0.32, top - 0.05, 0.12)], 0.62, c, 'metal', bevel=0.025, only=only,
             holes=[[(a + 0.5, top - 0.4, 0.1), (a + 0.6, top - 0.4, 0.1), (a + 0.6, top - 0.3, 0.1), (a + 0.5, top - 0.3, 0.1)]]),
        slab('rear sight aperture', [(a + 0.42, top - 0.5), (a + 0.68, top - 0.5), (a + 0.68, top - 0.2), (a + 0.42, top - 0.2)], 0.2, c, 'metal', bevel=0.02, only=only,
             holes=[[(a + 0.51, top - 0.41), (a + 0.59, top - 0.41), (a + 0.59, top - 0.29), (a + 0.51, top - 0.29)]]),
        *[slab('rear sight guard', [(a + 0.15, base + 0.3), (a + 0.95, base + 0.3), (a + 0.9, top - 0.25, 0.1), (a + 0.2, top - 0.25, 0.1)], 0.09, c, 'metal', x=sx * 0.42, bevel=0.02, only=only) for sx in (-1, 1)],
        pin('rear sight clamp screw', a + 0.55, base + 0.12, 0.09, 1.1, '#3a3b3d', only=only),
    ]


def flipup_front(a, base, top, c, only):
    """A flip-up front sight: its clamp, the post between its two guard wings, the hole the post shows through."""
    return [
        slab('front sight clamp', [(a - 0.1, base - 0.05), (a + 1.3, base - 0.05), (a + 1.3, base + 0.32, 0.08), (a - 0.1, base + 0.32, 0.08)], 0.95, c, 'metal', bevel=0.03, only=only),
        slab('front sight wings', [(a + 0.15, base + 0.3), (a + 1.05, base + 0.3), (a + 0.95, top + 0.05, 0.15), (a + 0.25, top + 0.05, 0.15)], 0.72, c, 'metal', bevel=0.03, only=only,
             holes=[[(a + 0.42, top - 0.55, 0.08), (a + 0.78, top - 0.55, 0.08), (a + 0.74, top - 0.12, 0.1), (a + 0.46, top - 0.12, 0.1)]]),
        slab('front sight post', [(a + 0.55, base + 0.3), (a + 0.65, base + 0.3), (a + 0.65, top - 0.15), (a + 0.55, top - 0.15)], 0.1, c, 'metal', bevel=0.01, only=only),
        pin('front sight clamp screw', a + 0.6, base + 0.12, 0.09, 1.1, '#3a3b3d', only=only),
    ]


def folded(name, a, base, c, only):
    """A flip-up sight folded flat on the rail: its clamp and the leaf lying along it."""
    return [slab(name, [(a, base - 0.05), (a + 1.5, base - 0.05), (a + 1.5, base + 0.4, 0.08), (a, base + 0.4, 0.08)], 0.9, c, 'metal', bevel=0.03, only=only),
            pin(name + ' screw', a + 0.7, base + 0.12, 0.09, 1.05, '#3a3b3d', only=only)]


def stanag(a, top, c, rake=0.0, name='magazine', curve=0.0):
    """A 30-round polymer AR magazine hanging from a well whose bottom is at top, its front edge at along a: the body (straight at
    the top, curving forward toward the floor plate by curve inches when curve is given), the raised panels on its sides, the floor
    plate, a dot of the follower's window."""
    bend = lambda v: rake * (v / 6.4) + curve * (max(v - 0.8, 0) / 5.6) ** 1.7
    k = lambda u, v, rr=0: (a + u + bend(v), top - v, rr)
    if curve:
        front = [k(0, v) for v in (1.0, 2.0, 3.0, 4.0, 5.0)] + [k(0.05, 5.95, 0.2)]
        rear = [k(-2.5, v) for v in (5.0, 4.0, 3.0, 2.0, 1.0)]
        parts = [slab(name, [k(-2.5, 0), k(0, 0)] + front + [k(-2.45, 6.3, 0.2)] + rear, 0.9, c, bevel=0.1)]
        for v0 in (0.9, 2.05, 3.2, 4.35):  # the raised panels down its side
            v1 = v0 + 0.95
            parts += side(name + ' panel', [k(-2.15, v0, 0.08), k(-0.35, v0, 0.08), k(-0.35, v1, 0.08), k(-2.15, v1, 0.08)], 0.9, c, proud=0.04, tex='grip')
        parts.append(slab(name + ' floor plate', [k(-2.6, 5.85), k(0.15, 5.6), k(0.18, 5.95, 0.1), k(-2.55, 6.42, 0.1)], 1.02, '#161718', bevel=0.04))
        parts += side(name + ' window', [k(-1.9, 0.25), k(-1.6, 0.25), k(-1.6, 0.7), k(-1.9, 0.7)], 0.9, '#0e0e0f', proud=0.02)
        return parts
    body = [k(-2.55, 0), k(0, 0), k(0.45, 2.8), k(1.15, 5.9, 0.25), k(-1.45, 6.4, 0.25), k(-2.05, 3.1)]
    parts = [slab(name, body, 0.95, c, bevel=0.15)]
    for i, v in enumerate((3.6, 3.95, 4.3, 4.65)):  # the grip band's raised ribs
        f = v / 6.4
        parts.append(slab(name + ' rib', [k(-2.0 + 0.6 * f - 0.1, v), k(0.4 + 0.75 * f, v), k(0.4 + 0.75 * f, v + 0.13), k(-2.0 + 0.6 * f - 0.1, v + 0.13)], 1.03, c, bevel=0.02))
    parts.append(slab(name + ' floor plate', [k(-1.6, 6.1), k(1.25, 5.65), k(1.32, 5.95, 0.1), k(-1.5, 6.55, 0.1)], 1.07, '#161718', bevel=0.04))
    parts += side(name + ' window', [k(-1.4, 1.1), k(-1.1, 1.1), k(-1.0, 2.6), k(-1.3, 2.6)], 0.95, '#0e0e0f', proud=0.02)
    return parts


def picatinny(name, a, b, base, top, w, c):
    """A Picatinny rail seen from the side and from above: its body, its teeth (a slot every 0.394 in), the lines of its numbers."""
    return [rail(name, a, b, base, top, w, c)] + seam(name + ' edge', [(a + 0.05, top - 0.22), (b - 0.05, top - 0.22)], w, '#0b0b0c', thick=0.03)


def x95():
    L = 26.125
    basis = f'{LOOK}, and a reference photograph of an X95 from its left side, measured at about 36 pixels to the inch from the top rail\'s height over the bore (flat-topped desert tan body; a deep stock section from the butt pad to the magazine well with a flat bottom about 3.4 in under the bore; a shallower middle under the grip, the step up to it square to the bore at the magazine well\'s front; a 30-round magazine, straight at the top and curving gently forward; a rectangular handguard with a flat underside, its upper half black with windows, its lower half tan with a row of small holes; a tan grip raked back toward the butt, its base flared and level with the bore, a small tan trigger guard joining the grip\'s front (two more reference photographs, from the right side); black butt pad, rail, irons, ejection-port covers, magazine release and charging handle; a steel-gray trigger); its overall length {L} in is the maker\'s (IWI US, Tavor X95 specifications, https://iwi.us/firearms/tavor-x95/, search text, read 2026-12-15) and the other proportions are scaled to it from the photographs; the width is drawn narrower after Dan judged the rifle about 20% too thick; the small parts (pins, controls, seams, sling cups) are where an X95 has them. A drawing figure, not a measurement'
    W = 1.52   # Dan, on the fourth drawing: "laid on the table, the gun looks maybe 20% too thick"
    TOP, DEEP, MID, HG = 1.5, -3.36, -1.42, -1.14     # the body's flat top; the stock's flat bottom; the middle's bottom; the handguard's
    SEAM, RECESS, SLOT = '#5b4c37', '#6f5d43', '#15130f'
    left = lambda name, pts, c, f='polymer', proud=0.05, tex=None: slab(name, pts, proud, c, f, x=W / 2 + proud / 2 - 0.005, bevel=0.012, tex=tex)
    right = lambda name, pts, c, f='polymer', proud=0.05, tex=None: slab(name, pts, proud, c, f, x=-(W / 2 + proud / 2 - 0.005), bevel=0.012, tex=tex)
    parts = [
        # the body: one tan molding, flat on top from the butt to the handguard, flat underneath from the butt pad to the magazine
        # well's front, then a step straight up, square to the bore, to the shallower middle that carries the grip
        slab('body', [(0.9, DEEP, 0.12), (0.9, 1.3), (1.15, TOP, 0.2), (16.75, TOP), (16.75, MID), (9.2, MID, 0.12), (9.2, DEEP, 0.06)], W, TAN, bevel=0.14),
        *seam('body seam', [(1.1, -0.3), (16.6, -0.3)], W, SEAM, thick=0.035),
        *seam('top ridge', [(1.3, 1.08), (9.3, 1.08), (9.8, 0.8), (16.6, 0.8)], W, SEAM, thick=0.035),
        *seam('stock seam', [(1.1, -2.6), (8.9, -2.6)], W, SEAM, thick=0.03),
        # the butt pad: black rubber over the stock's end, its grooves on the side
        slab('butt pad', [(0, DEEP + 0.02, 0.15), (0.95, DEEP + 0.02), (0.95, 1.3), (0.2, 1.3, 0.25), (0, 1.0, 0.1)], W + 0.04, BLACK, bevel=0.1),
        *[slab('butt pad groove', [(0.08, u), (0.88, u), (0.88, u + 0.05), (0.08, u + 0.05)], W + 0.08, '#0d0d0e', bevel=0.005) for u in (-2.6, -1.6, -0.6, 0.4, 1.0)],
        # the maker's round badge near the butt, the sling cups, the takedown pins
        pin('badge', 2.0, -0.35, 0.36, W + 0.05, TAN_DARK, 'polymer'), pin('badge ring', 2.0, -0.35, 0.29, W + 0.08, '#3c3226', 'polymer', tex='smooth'), pin('badge face', 2.0, -0.35, 0.23, W + 0.1, '#7b6a4f', 'metal'),
        pin('sling cup', 1.7, -2.95, 0.22, W + 0.07, '#2a2a2b'), pin('sling cup bore', 1.7, -2.95, 0.12, W + 0.1, '#080808'),
        *[pin('pin head', z, u, 0.15, W + 0.06, '#232426') for z, u in ((2.2, 1.2), (2.8, -0.73), (4.2, -1.43), (4.6, -1.9), (5.9, -2.4))],
        pin('takedown pin', 10.9, -0.9, 0.12, W + 0.05, '#2c2d2f'),
        # the black ejection-port covers with their bars, closed on both sides as the reference photographs show them
        left('ejection port cover', [(5.1, -0.17, 0.1), (9.2, -0.17, 0.1), (9.2, 0.4, 0.1), (5.1, 0.4, 0.1)], BLACK, proud=0.06),
        left('ejection cover bracket', [(5.1, -0.6, 0.08), (6.0, -0.6, 0.08), (6.0, 0.95, 0.08), (5.1, 0.95, 0.08)], BLACK, proud=0.08),
        left('ejection cover bar', [(5.3, -1.6, 0.05), (7.5, -1.6, 0.05), (7.5, -1.4, 0.05), (5.3, -1.4, 0.05)], BLACK, proud=0.05),
        right('ejection port cover', [(4.9, 0.05, 0.1), (9.6, 0.05, 0.1), (9.6, 0.9, 0.1), (4.9, 0.9, 0.1)], BLACK, proud=0.06),
        *[pin('cover screw', z, 0.47, 0.09, W + 0.16, '#3a3b3d') for z in (5.4, 8.3, 9.05)],
        right('ejection cover bar', [(5.6, -1.06, 0.05), (8.0, -1.06, 0.05), (8.0, -0.68, 0.05), (5.6, -0.68, 0.05)], BLACK, proud=0.05),
        # the magazine well's lip and the magazine hanging from the stock's flat bottom, its release paddle behind it,
        # the bolt release just behind the well's front
        slab('magazine well lip', [(6.3, DEEP + 0.1), (9.15, DEEP + 0.1), (9.15, DEEP - 0.22, 0.05), (6.3, DEEP - 0.22, 0.05)], W - 0.12, TAN_DARK, bevel=0.03),
        *stanag(9.0, DEEP - 0.15, BLACK_SOFT, curve=0.9),
        slab('magazine release', [(5.75, DEEP + 0.05), (6.3, DEEP + 0.05), (6.3, DEEP - 0.5, 0.06), (5.85, DEEP - 0.42, 0.06)], 1.3, BLACK, bevel=0.03),
        slab('bolt release', [(8.35, -1.75, 0.06), (9.1, -1.75, 0.06), (9.0, -2.15, 0.08), (8.4, -2.15, 0.08)], W + 0.1, BLACK, bevel=0.03),
        # the grip, raked back toward the butt, a textured panel on each side, its flared base with the hole in it; the trigger
        # ahead of it and the small guard that closes on the grip's front
        slab('grip', [(12.8, MID + 0.02), (14.15, MID + 0.02), (14.02, -2.3, 0.25), (13.62, -3.2, 0.35), (13.45, -4.2, 0.3), (13.55, -5.0, 0.2), (13.82, -5.4, 0.12), (13.8, -5.64, 0.08), (11.52, -5.64, 0.08), (11.5, -5.4, 0.12), (11.85, -4.75, 0.25), (12.45, -2.6, 0.3)], 1.0, TAN, bevel=0.12),
        *side('grip texture', [(12.85, -2.0, 0.1), (13.85, -2.0, 0.1), (13.4, -3.3, 0.2), (13.25, -4.6, 0.2), (12.0, -4.6, 0.2), (12.4, -2.9, 0.2)], 1.0, TAN_DARK, proud=0.03, tex='grip'),
        slab('grip base', [(11.5, -5.44), (13.82, -5.44), (13.8, -5.68, 0.06), (11.52, -5.68, 0.06)], 1.12, TAN_DARK, bevel=0.04),
        pin('grip base hole', 12.65, -5.56, 0.16, 1.2, '#0d0c0a', 'polymer'),
        slab('trigger guard', [(15.25, MID + 0.02), (15.6, MID + 0.02), (15.55, -2.3, 0.3), (15.2, -2.78, 0.3), (13.6, -2.95), (13.75, -2.55), (15.0, -2.47, 0.2), (15.25, -2.1, 0.15)], 0.5, TAN, bevel=0.06),
        slab('trigger', [(14.45, MID), (14.72, MID), (14.78, -1.9, 0.1), (14.95, -2.35, 0.06), (14.75, -2.42), (14.52, -1.95, 0.1)], 0.24, '#8a8b8d', 'metal', bevel=0.02),
        # the safety selector over the grip, the long rounded slot on the body's side ahead of it
        pin('safety', 12.95, -0.45, 0.3, W + 0.12, BLACK, 'polymer'),
        slab('safety lever', [(12.95, -0.6, 0.06), (13.75, -0.75, 0.08), (13.75, -0.5, 0.08), (12.95, -0.3, 0.06)], W + 0.16, BLACK, bevel=0.02),
        left('side slot', [(14.4, 0.1, 0.45), (16.4, 0.1, 0.45), (16.4, 1.1, 0.45), (14.4, 1.1, 0.45)], RECESS, proud=0.025),
        right('charging slot', [(12.6, 1.0, 0.18), (16.9, 1.0, 0.05), (16.9, 1.38, 0.05), (12.6, 1.38, 0.18)], '#2b241a', proud=0.02),
        right('magazine release', [(15.75, -0.58, 0.05), (16.15, -0.58, 0.05), (16.15, -0.18, 0.05), (15.75, -0.18, 0.05)], BLACK, proud=0.1),
        *[right('magazine release rib', [(15.8, u), (16.1, u), (16.1, u + 0.04), (15.8, u)], '#0b0b0c', proud=0.12) for u in (-0.48, -0.38, -0.28)],
        # the handguard: a rectangle with a flat underside and a rounded top front corner, its row of oval slots, a textured strip
        # the handguard: its upper half black, the rail's housing with windows cut in it; its lower half tan, flat underneath,
        # a rounded nose at the front, a row of small holes along it (the right-side reference photograph)
        slab('handguard housing', [(16.7, TOP), (23.0, TOP), (23.0, -0.05), (16.7, -0.05)], 1.36, BLACK, bevel=0.06),
        *[s for z in [17.6 + 0.75 * i for i in range(7)] for s in side('housing window', [(z, 0.3, 0.05), (z + 0.45, 0.3, 0.05), (z + 0.45, 0.9, 0.05), (z, 0.9, 0.05)], 1.36, '#070707', proud=0.02)],
        slab('handguard', [(16.7, 0.05), (23.0, 0.05), (23.45, -0.15, 0.25), (23.45, HG, 0.3), (16.7, HG)], 1.45, TAN, bevel=0.12),
        *seam('handguard joint', [(16.73, TOP - 0.05), (16.73, MID + 0.05)], W, SEAM, thick=0.05),
        *seam('handguard edge', [(16.8, -0.15), (22.9, -0.15)], 1.45, SEAM, thick=0.03),
        *[s for z in [17.4 + 0.5 * i for i in range(11)] for s in side('handguard hole', [(z, -0.78, 0.1), (z + 0.24, -0.78, 0.1), (z + 0.24, -0.4, 0.1), (z, -0.4, 0.1)], 1.45, SLOT, proud=0.02)],
        *side('handguard panel', [(21.3, -0.85, 0.05), (22.5, -0.85, 0.05), (22.5, -0.35, 0.05), (21.3, -0.35, 0.05)], 1.45, TAN_DARK, proud=0.025, tex='grip'),
        pin('front sling cup', 22.4, -0.75, 0.2, 1.52, '#2a2a2b'),
        # the charging handle in its slot under the rail on the left, its knob standing out
        left('charging slot', [(16.9, 1.05), (22.2, 1.05), (22.2, 1.38), (16.9, 1.38)], '#2b241a', proud=0.02),
        left('charging handle', [(16.6, 0.95, 0.1), (17.9, 0.95, 0.12), (17.9, 1.48, 0.1), (16.6, 1.48, 0.1)], BLACK, proud=0.22),
        pin('charging knob', 17.45, 1.22, 0.24, 0.5, '#1a1b1c', 'polymer', x=W / 2 + 0.35),
        # the top rail and the irons, standing up for the irons, folded under an optic
        *picatinny('top rail', 8.6, 22.4, TOP - 0.05, 2.25, 0.86, BLACK),
        *flipup_rear(9.0, 2.2, 3.9, BLACK, 'iron'),
        *flipup_front(20.8, 2.2, 3.75, BLACK, 'iron'),
        *folded('rear sight, folded', 8.9, 2.2, BLACK, 'optic'),
        *folded('front sight, folded', 20.7, 2.2, BLACK, 'optic'),
        # the barrel out of the handguard, the birdcage with its slots and open bore
        tube('barrel', 23.1, 24.85, 0.33, STEEL, tex='blast'),
        tube('flash hider', 24.8, L, 0.42, BLACK, r1_=0.41, bore=0.16),
        slab('flash hider slot', [(25.0, -0.07), (25.95, -0.07), (25.95, 0.07), (25.0, 0.07)], 0.9, '#060606', 'metal', bevel=0.005),
        slab('flash hider slot', [(25.0, -0.45), (25.95, -0.45), (25.95, 0.45), (25.0, 0.45)], 0.14, '#060606', 'metal', bevel=0.005),
    ]
    return O([
        ('lengthIn', fig(L, basis)),
        ('parts', [fig(p, basis) for p in parts]),
        ('optic', fig(O([('along', 13.0), ('up', 2.25)]), f'{LOOK}: the X95 carries its small red dot over the body\'s middle, on the top rail (2.25 in over the bore, scopeMount)')),
        ('behind', fig(O([('body', TAN), ('rail', BLACK)]), f'{LOOK}: seen from behind along its top, the X95 is a desert tan body under a black rail')),
    ])


RIFLES = {'iwi-x95': x95}


def sar():
    L = 26.1
    basis = f'{LOOK}, and reference photographs of Tavor SARs from both sides, the cleanest measured on a grid at about 32 pixels to the inch from its overall length (one polymer body level on top from the butt pad to the nose under a full-length rail; a deep heel behind the magazine well, its front sloped, the well shallower, its rear lip hanging lower than its front, a shallower middle over the grip; a forend hanging lower than the middle, its front face raked back to a small lip, with slanted finger grooves on a raised panel, a round button and a screw ring; a grip raked well back on a foot that rises toward the rear, joined to a long trigger-guard bar from the forend, the trigger close ahead of the grip; four slanted oval vents over the grip; the ejection-port cover and plates on the right; a charging handle standing out at the front; a short barrel with a ported brake); its overall length {L} in is the maker\'s for the 16.5 in barrel (IWI US, Tavor SAR, https://iwi.us/firearms/tavor-sar/, search text, read 2026-12-15) and the other proportions are scaled to it from the photographs; the width is drawn as the X95\'s (Dan judged the X95 about 20% too thick before it was narrowed). A drawing figure, not a measurement'
    W = 1.52
    B, B2, DK, HOLE = '#202123', '#2a2b2e', '#141415', '#08080a'
    TOP, HEEL, WELL, MID, FORE = 1.55, -4.29, -2.64, -1.25, -1.95
    left = lambda name, pts, c, proud=0.05, tex=None, w=W: slab(name, pts, proud, c, x=w / 2 + proud / 2 - 0.005, bevel=0.012, tex=tex)
    right = lambda name, pts, c, proud=0.05, tex=None, w=W: slab(name, pts, proud, c, x=-(w / 2 + proud / 2 - 0.005), bevel=0.012, tex=tex)
    parts = [
        # the body: level on top from the butt pad to the nose; underneath, a deep heel behind the magazine well, the well
        # shallower, square to the bore at its front, a shallower middle over the grip, and the forend hanging lower again
        slab('body', [(0.85, HEEL, 0.1), (0.85, 1.4), (1.05, TOP, 0.15), (21.85, TOP), (22.35, 0.5, 0.15), (22.05, -0.7, 0.2), (21.62, -1.65, 0.1), (21.48, -2.02, 0.06), (21.2, -1.66, 0.1), (19.9, -1.6, 0.3), (17.6, FORE),
                      (16.4, FORE), (16.3, MID, 0.15), (9.07, MID, 0.1), (9.0, WELL, 0.05), (7.15, WELL, 0.1), (6.4, -3.2, 0.15), (5.3, -3.2, 0.1), (5.05, -2.9, 0.1),
                      (3.8, -2.9, 0.1), (2.0, HEEL, 0.3)], W, B, bevel=0.12),
        *seam('body seam', [(21.9, 0.5), (16.5, 0.5), (15.9, 0.0), (9.6, 0.0)], W, DK, thick=0.035),
        *seam('stock seam', [(9.4, 1.0), (1.0, 1.0)], W, DK, thick=0.035),
        *seam('heel ridge', [(3.9, -1.0), (1.5, -3.8)], W, DK, thick=0.035),
        *seam('well ridge', [(9.4, -2.35), (7.1, -2.35), (6.3, -2.95)], W, DK, thick=0.035),
        slab('butt pad', [(0, HEEL + 0.02, 0.1), (0.85, HEEL + 0.02), (0.85, 1.5), (0.6, 1.5, 0.1), (0, 0.25, 0.1)], W + 0.04, '#151516', bevel=0.08),
        *[slab('butt pad groove', [(0.08, u), (0.78, u), (0.78, u + 0.05), (0.08, u + 0.05)], W + 0.08, HOLE, bevel=0.005) for u in (-3.3, -2.3, -1.3, -0.3)],
        # the ejection-port covers, the right side's small plate with its dots and the bracket below; pin heads, the badge
        right('ejection port cover', [(5.3, -0.47, 0.08), (8.7, -0.47, 0.08), (8.7, 0.2, 0.08), (5.3, 0.2, 0.08)], DK, proud=0.06),
        right('cover plate', [(4.2, -0.4, 0.05), (5.3, -0.4, 0.05), (5.3, 0.1, 0.05), (4.2, 0.1, 0.05)], DK, proud=0.06),
        *[pin('cover plate dot', z, -0.15, 0.06, W + 0.18, '#3a3b3d') for z in (4.5, 4.85)],
        right('cover bracket', [(6.6, -2.0, 0.04), (7.8, -2.0, 0.04), (7.8, -1.5, 0.04), (6.6, -1.5, 0.04)], DK, proud=0.05),
        *side('side slot', [(5.2, -2.25, 0.05), (5.4, -2.25, 0.05), (5.4, -1.35, 0.05), (5.2, -1.35, 0.05)], W, HOLE, proud=0.02),
        left('ejection port cover', [(5.3, -0.47, 0.08), (8.7, -0.47, 0.08), (8.7, 0.2, 0.08), (5.3, 0.2, 0.08)], DK, proud=0.06),
        *[pin('pin head', z, u, 0.13, W + 0.06, '#18191b') for z, u in ((1.25, 0.47), (9.2, -1.65), (8.45, -2.33), (6.5, -2.42), (1.8, -4.1), (10.3, 0.2))],
        *[pin('screw head', z, u, 0.27, W + 0.07, '#18191b') for z, u in ((5.3, -2.73), (3.8, -2.6), (2.55, -1.9))],
        pin('badge', 1.6, -0.55, 0.3, W + 0.05, B2, 'polymer'), pin('badge face', 1.6, -0.55, 0.22, W + 0.09, '#323336', 'metal'),
        # the magazine well's lip, the magazine (the X95's, curving gently forward), the bolt release at the well's front,
        # the magazine release paddle behind it
        slab('magazine well lip', [(7.1, WELL + 0.1), (9.05, WELL + 0.1), (9.05, WELL - 0.15, 0.05), (7.1, WELL - 0.15, 0.05)], W - 0.12, B2, bevel=0.03),
        *stanag(9.0, WELL - 0.1, B2, curve=0.9),
        slab('bolt release', [(9.07, MID - 0.05), (9.3, MID - 0.05), (9.3, -2.55, 0.06), (9.1, -2.7, 0.06)], 0.5, DK, bevel=0.03),
        slab('magazine release', [(3.85, -2.85), (5.1, -2.85), (4.9, -3.45, 0.08), (4.6, -3.5, 0.08)], 1.1, DK, bevel=0.03),
        # the grip, raked well back, its stippled sides, a notch under the trigger finger; the foot under it rising toward the
        # rear; the long trigger-guard bar from the forend down to the foot's front, its slot; the trigger close ahead of the grip
        slab('grip', [(12.7, MID + 0.02), (14.4, MID + 0.02), (14.3, -1.75, 0.08), (14.32, -2.08, 0.08), (14.0, -2.32, 0.1), (13.76, -3.07, 0.3), (13.54, -3.85, 0.3),
                      (13.2, -4.7, 0.15), (12.9, -4.9), (11.75, -5.0, 0.25), (11.63, -4.1, 0.3), (11.86, -3.2, 0.3), (12.17, -2.42, 0.3), (12.55, -1.6, 0.2)], 1.05, B, bevel=0.12),
        *side('grip texture', [(12.85, -1.7, 0.1), (13.85, -2.5, 0.15), (13.35, -4.35, 0.2), (11.95, -4.6, 0.2), (12.05, -3.2, 0.2)], 1.05, B2, proud=0.03, tex='grip'),
        slab('grip foot', [(11.7, -4.75, 0.2), (13.1, -4.82), (14.4, -5.12, 0.1), (14.72, -5.4), (14.66, -6.02, 0.12), (11.85, -5.1, 0.2), (11.6, -4.9, 0.2)], 1.15, B, bevel=0.08),
        slab('trigger guard', [(16.6, MID - 0.05), (17.6, FORE + 0.02), (14.66, -6.0), (14.3, -5.0)], 0.5, B, bevel=0.06),
        *side('guard slot', [(16.6, -2.58, 0.05), (16.8, -2.58, 0.05), (14.95, -5.2, 0.05), (14.75, -5.2, 0.05)], 0.5, HOLE, proud=0.02),
        slab('trigger', [(15.2, MID), (15.47, MID), (15.55, -1.8, 0.1), (15.85, -2.22, 0.06), (15.65, -2.3), (15.28, -1.9, 0.1)], 0.24, DK, 'metal', bevel=0.02),
        # the safety lever on the grip's top; the four slanted oval vents above the grip; the round button ahead of them
        pin('safety', 13.6, -1.2, 0.22, W + 0.12, DK, 'polymer'),
        slab('safety lever', [(13.5, -1.2, 0.05), (13.72, -1.2, 0.05), (13.72, -2.1, 0.08), (13.5, -2.05, 0.08)], W + 0.2, DK, bevel=0.02),
        *[s for z in (12.3, 13.08, 13.86, 14.64) for s in side('vent', [(z + 0.2, 0.06, 0.13), (z + 0.55, 0.06, 0.13), (z + 0.35, 0.78, 0.13), (z, 0.78, 0.13)], W, HOLE, proud=0.02)],
        pin('round button', 16.2, 1.12, 0.33, W + 0.08, B2, 'polymer'), pin('round button face', 16.2, 1.12, 0.2, W + 0.12, DK, 'polymer'),
        # the forend under the barrel: its front face raked back to a small lip hanging at the front, its underside sweeping down
        # to the guard bar; a raised panel whose top runs level and whose back curves down into the bar, slanted finger grooves
        # on it, the big round button and the screw ring ahead of it; two ridges and the charging slot above
        *side('forend panel', [(21.7, -0.22, 0.2), (20.6, -0.3), (17.45, -0.34, 0.3), (17.15, -0.85, 0.3), (17.5, FORE + 0.15), (21.15, -1.5, 0.2), (21.85, -0.9, 0.2)], W, B2, proud=0.04, tex='grip'),
        *seam('forend panel edge', [(21.9, -0.22), (20.6, -0.3), (17.45, -0.34), (17.15, -0.85), (17.5, FORE + 0.1)], W + 0.08, DK, thick=0.04),
        *[s for z in (17.6, 18.15, 18.7, 19.25, 19.8) for s in seam('forend groove', [(z, -0.62), (z + 0.45, -1.5)], W + 0.06, HOLE, thick=0.05)],
        pin('forend button', 20.6, -0.56, 0.28, W + 0.1, '#1a1b1c', 'polymer'), pin('forend button ring', 20.6, -0.56, 0.4, W + 0.05, DK, 'polymer'),
        pin('forend screw', 21.8, -0.25, 0.14, W + 0.1, '#1a1b1c', 'polymer'), pin('forend screw ring', 21.8, -0.25, 0.25, W + 0.05, DK, 'polymer'),
        *seam('forend ridge', [(21.7, 0.6), (17.0, 0.6)], W, DK, thick=0.03),
        *seam('forend ridge', [(21.7, 0.4), (17.0, 0.4)], W, DK, thick=0.03),
        *side('charging slot', [(16.6, 0.7, 0.13), (21.3, 0.7, 0.05), (21.3, 1.08, 0.05), (16.6, 1.08, 0.13)], W, HOLE, proud=0.02),
        # the charging handle standing out at the front, the top rail and the irons, the barrel and its ported brake
        right('charging handle', [(21.4, 0.75, 0.05), (22.3, 0.85, 0.1), (22.35, 1.45, 0.1), (21.5, 1.5, 0.05)], DK, proud=0.3),
        *picatinny('top rail', 7.8, 22.0, TOP - 0.1, 2.05, 0.86, DK),
        *flipup_rear(7.9, 2.0, 3.6, DK, 'iron'),
        *flipup_front(20.3, 2.0, 3.5, DK, 'iron'),
        *folded('rear sight, folded', 7.85, 2.0, DK, 'optic'),
        *folded('front sight, folded', 20.2, 2.0, DK, 'optic'),
        tube('barrel', 21.8, 25.0, 0.22, STEEL, tex='blast'),
        tube('muzzle brake', 24.95, L, 0.37, '#1b1c1e', bore=0.15),
        *[tube('brake groove', z, z + 0.1, 0.38, HOLE) for z in (25.2, 25.45, 25.7)],
    ]
    return O([
        ('lengthIn', fig(L, basis)),
        ('parts', [fig(p, basis) for p in parts]),
        ('optic', fig(O([('along', 11.5), ('up', 2.05)]), f'{LOOK}: an optic on the SAR sits on its top rail over the grip (the rail drawn at 2.05 in over the bore from the reference photographs; the game\'s mount heights are scopeMount\'s)')),
        ('behind', fig(O([('body', B), ('rail', DK)]), f'{LOOK}: seen from behind along its top, the SAR is all matte black')),
    ])


def bcm():
    R = 9.0  # the lower receiver's back end, where the buffer tube enters
    L = round(R + 6.4 + 16 + 2.1, 2)
    basis = f'{LOOK}: the BCM carbine as described there (a flat-topped AR-15, a continuous top rail to the end of a long slim round handguard with rows of keyhole-shaped slots, an inch or two of barrel and a slotted flash hider past it, flip-up irons at the rail\'s ends, a short angled foregrip near the handguard\'s front, a six-position stock with a sloped toe, a 30-round ribbed polymer magazine, matte black); the 16 in barrel is the rifle\'s (barrelIn), measured from the bolt face 6.4 in ahead of the lower receiver\'s back end; the top rail 1.21 in over the bore is the carbine\'s scopeMount figure; the stock drawn half extended; the other proportions are an AR-15\'s by eye, no photograph of this carbine having been given. A drawing figure, not a measurement'
    B, B2, M, HOLE = '#1d1e20', '#28292c', '#26272a', '#0a0a0b'
    W = 0.9  # the receivers' width
    r = lambda pts: [(q[0] + R, q[1]) + tuple(q[2:]) for q in pts]
    right = lambda name, pts, c, f='metal', proud=0.05, w=W: slab(name, r(pts), proud, c, f, x=-(w / 2 + proud / 2 - 0.005), bevel=0.012)
    left = lambda name, pts, c, f='metal', proud=0.05, w=W: slab(name, r(pts), proud, c, f, x=w / 2 + proud / 2 - 0.005, bevel=0.012)
    parts = [
        # the six-position stock on its buffer tube: a flat spine on top, the underside stepping down to a sloped toe, its pad
        tube('buffer tube', 6.6, R + 0.2, 0.58, M, y=0.25, seg=28),
        *[tube('buffer tube notch', z, z + 0.12, 0.59, HOLE, y=0.25) for z in (7.2, 7.55, 7.9, 8.25)],
        slab('stock', [(0.55, -4.0, 0.15), (0.55, 0.95, 0.15), (6.9, 0.95, 0.3), (7.25, 0.45, 0.15), (7.2, -0.4, 0.15), (6.8, -0.75, 0.2), (3.6, -0.95, 0.4), (2.6, -1.9, 0.4), (1.55, -4.05, 0.25)], 1.6, B, bevel=0.14),
        *seam('stock seam', [(1.0, 0.4), (6.6, 0.4)], 1.6, HOLE, thick=0.03),
        slab('stock lock lever', [(5.3, -0.92), (6.5, -0.8), (6.45, -1.1, 0.08), (5.4, -1.2, 0.08)], 0.6, B2, bevel=0.03),
        pin('sling loop', 1.3, -0.35, 0.18, 1.7, M), pin('sling loop bore', 1.3, -0.35, 0.1, 1.74, HOLE),
        slab('butt pad', [(0, -3.95, 0.15), (0.6, -4.0), (0.6, 0.95), (0, 0.9, 0.15)], 1.64, '#141415', bevel=0.08),
        *[slab('butt pad groove', [(0.08, u), (0.52, u), (0.52, u + 0.05), (0.08, u + 0.05)], 1.68, HOLE, bevel=0.005) for u in (-3.0, -2.0, -1.0, 0.0)],
        # the upper receiver: its body, flat top under the rail, the charging handle at its back, the ejection port and its cover,
        # the brass deflector and the forward assist on the right
        slab('upper receiver', r([(0, -0.62), (7.0, -0.62), (7.0, 0.85), (0.2, 0.85, 0.05), (0, 0.7)]), W, M, 'metal', bevel=0.05),
        slab('charging handle', r([(-0.75, 0.42, 0.05), (0.25, 0.42), (0.25, 0.88), (-0.75, 0.88, 0.08)]), 0.75, B, 'metal', bevel=0.04),
        slab('charging handle latch', r([(-0.75, 0.48, 0.05), (-0.25, 0.48), (-0.25, 0.85), (-0.75, 0.85, 0.05)]), 1.25, B, 'metal', bevel=0.04),
        right('ejection port', [(2.6, -0.42, 0.05), (5.2, -0.42, 0.05), (5.2, 0.32, 0.05), (2.6, 0.32, 0.05)], HOLE, proud=0.03),
        right('ejection port cover', [(2.5, -0.5, 0.05), (5.3, -0.5, 0.05), (5.3, -0.1, 0.05), (2.5, -0.1, 0.05)], B2, proud=0.06),
        right('brass deflector', [(4.9, 0.3, 0.1), (5.7, 0.3, 0.05), (5.7, 0.85), (5.2, 0.85, 0.15)], M, proud=0.28),
        tube('forward assist', R + 5.6, R + 6.6, 0.24, M, y=0.45, x=-0.45),
        pin('forward assist button', R + 6.15, 0.45, 0.2, 0.62, B2, x=-0.55),
        # the lower receiver: its body, the magazine well with its flared mouth, the trigger guard, the pins and controls
        slab('lower receiver', r([(0.15, -0.62), (7.35, -0.62), (7.45, -1.05, 0.1), (7.45, -2.85), (4.75, -2.85), (4.65, -1.45), (2.85, -1.45), (2.75, -1.2), (0.9, -1.2, 0.2), (0.15, -0.95, 0.15)]), W, M, 'metal', bevel=0.05),
        slab('magazine well mouth', r([(4.6, -2.55), (7.55, -2.55), (7.6, -2.95, 0.05), (4.55, -2.95, 0.05)]), W + 0.12, M, 'metal', bevel=0.03),
        slab('trigger guard', r([(2.7, -1.42), (4.7, -1.42), (4.7, -2.0, 0.1), (2.95, -2.0, 0.1), (2.75, -1.8)]), 0.55, B, bevel=0.04, holes=[r([(3.0, -1.5, 0.1), (4.55, -1.5, 0.05), (4.55, -1.85, 0.05), (3.1, -1.85, 0.1)])]),
        slab('trigger', r([(3.3, -1.1), (3.55, -1.1), (3.6, -1.5, 0.08), (3.75, -1.8, 0.05), (3.55, -1.86), (3.38, -1.5, 0.08)]), 0.22, '#3a3b3d', 'metal', bevel=0.02),
        pin('takedown pin', R + 0.55, -0.8, 0.12, W + 0.08, B2), pin('pivot pin', R + 7.05, -0.85, 0.12, W + 0.08, B2),
        pin('hammer pin', R + 2.35, -0.95, 0.08, W + 0.06, B2), pin('trigger pin', R + 3.35, -0.95, 0.08, W + 0.06, B2),
        pin('safety', R + 1.5, -0.95, 0.24, W + 0.14, B2), slab('safety lever', r([(1.5, -1.05, 0.05), (2.3, -1.15, 0.08), (2.3, -0.9, 0.08), (1.5, -0.83, 0.05)]), W + 0.18, B2, bevel=0.02),
        right('magazine catch', [(4.25, -1.35, 0.1), (4.6, -1.35, 0.1), (4.6, -1.0, 0.1), (4.25, -1.0, 0.1)], B2, proud=0.12),
        left('bolt catch', [(4.2, -1.3, 0.05), (4.75, -1.3, 0.05), (4.75, -0.75, 0.1), (4.35, -0.75, 0.1)], B2, proud=0.1),
        # the grip, raked back, its finger groove and stippled sides
        slab('grip', r([(1.25, -1.15), (2.75, -1.15), (2.55, -1.9, 0.2), (2.1, -2.7, 0.2), (2.15, -3.05, 0.15), (1.6, -4.35, 0.2), (1.3, -4.75, 0.15), (0.05, -4.65, 0.2), (0.75, -2.4, 0.3)]), 1.02, B, bevel=0.12),
        *side('grip texture', r([(1.35, -1.6), (2.4, -1.6), (1.95, -2.75), (1.45, -4.2), (0.35, -4.2), (0.95, -2.4)]), 1.02, B2, proud=0.03, tex='grip'),
        # the magazine (the Tavors', curving gently forward)
        *stanag(R + 7.4, -2.85, B2, curve=0.9),
        # the handguard: long, slim and round, rows of keyhole slots on its sides, the rail continuous along its top
        tube('handguard', R + 7.0, R + 20.3, 0.82, B, 'metal', y=0.12, seg=32),
        tube('handguard nut', R + 7.0, R + 7.4, 0.85, M, y=0.12, seg=32),
        tube('handguard end', R + 20.1, R + 20.3, 0.84, M, y=0.12, seg=32),
        *[pin('keyhole', R + z, u, 0.16, 1.7, HOLE) for z in (8.6, 10.4, 12.2, 14.0, 15.8, 17.6) for u in (0.42, -0.42)],
        *[slab('keyhole slot', r([(z + 0.1, u - 0.09), (z + 0.95, u - 0.09), (z + 0.95, u + 0.09), (z + 0.1, u + 0.09)]), 1.62, HOLE, 'metal', bevel=0.01) for z in (8.6, 10.4, 12.2, 14.0, 15.8, 17.6) for u in (0.42, -0.42)],
        *picatinny('top rail', R, R + 20.3, 0.82, 1.21, 0.84, M),
        slab('foregrip', r([(16.2, -0.62), (19.2, -0.62), (19.05, -1.05, 0.15), (17.1, -1.85, 0.3), (16.25, -1.3, 0.3)]), 0.95, B, bevel=0.12),
        *side('foregrip texture', r([(16.6, -0.85), (18.7, -0.85), (17.15, -1.55, 0.2), (16.55, -1.2, 0.2)]), 0.95, B2, proud=0.03, tex='grip'),
        # the irons, standing up for the irons, folded under an optic
        *flipup_rear(R + 0.2, 1.17, 2.75, B, 'iron'),
        *flipup_front(R + 18.6, 1.17, 2.7, B, 'iron'),
        *folded('rear sight, folded', R + 0.15, 1.17, B, 'optic'),
        *folded('front sight, folded', R + 18.5, 1.17, B, 'optic'),
        # the barrel past the handguard, its gas block hidden; the slotted flash hider
        tube('barrel', R + 20.2, R + 22.4, 0.3, STEEL, tex='blast'),
        tube('flash hider', R + 22.35, L, 0.38, B, r1_=0.37, bore=0.15),
        slab('flash hider slot', [(R + 22.7, -0.06), (L - 0.15, -0.06), (L - 0.15, 0.06), (R + 22.7, 0.06)], 0.8, HOLE, 'metal', bevel=0.005),
        slab('flash hider slot', [(R + 22.7, -0.4), (L - 0.15, -0.4), (L - 0.15, 0.4), (R + 22.7, 0.4)], 0.12, HOLE, 'metal', bevel=0.005),
    ]
    return O([
        ('lengthIn', fig(L, basis)),
        ('parts', [fig(p, basis) for p in parts]),
        ('optic', fig(O([('along', R + 4.5), ('up', 1.21)]), f'{LOOK}: an optic on the carbine sits on the flat-top over the receiver (the rail 1.21 in over the bore, scopeMount)')),
        ('behind', fig(O([('body', B), ('rail', M)]), f'{LOOK}: seen from behind along its top, the carbine is matte black')),
    ])


WALNUT, WALNUT_DARK, CHECKER = '#8f5a36', '#6e4329', '#4f301b'


def checker(name, poly, w, c, gap=0.13, ang=33.0, thick=0.03):
    """Fine checkering cut inside a convex outline: two sets of thin lines crossing at +-ang degrees to the bore, clipped to the outline."""
    import math
    out = []
    for sgn in (1, -1):
        dx, dy = math.cos(math.radians(ang)), sgn * math.sin(math.radians(ang))
        nx, ny = -dy, dx
        offs = [px * nx + py * ny for px, py in poly]
        k = math.ceil(min(offs) / gap)
        while k * gap < max(offs):
            o = k * gap
            t0, t1 = -1e9, 1e9
            ok = True
            for (ax, ay), (bx, by) in zip(poly, poly[1:] + poly[:1]):  # Cyrus-Beck clip against each edge (outline counter-clockwise)
                ex, ey = bx - ax, by - ay
                inx, iny = -ey, ex
                p0x, p0y = o * nx, o * ny
                num = (p0x - ax) * inx + (p0y - ay) * iny
                den = dx * inx + dy * iny
                if abs(den) < 1e-12:
                    if num < 0: ok = False
                    continue
                t = -num / den
                if den > 0: t0 = max(t0, t)
                else: t1 = min(t1, t)
            k += 1
            if not ok or t1 - t0 < 0.08: continue
            ax_, ay_ = o * nx + dx * t0, o * ny + dy * t0
            bx_, by_ = o * nx + dx * t1, o * ny + dy * t1
            hx, hy = nx * thick / 2, ny * thick / 2
            out.append(slab(name, [(ax_ - hx, ay_ - hy), (bx_ - hx, by_ - hy), (bx_ + hx, by_ + hy), (ax_ + hx, ay_ + hy)], w, c, 'wood', bevel=0.003, tex='smooth'))
    return out


def vepr54():
    L = 42.6
    basis = f'{LOOK}: the Vepr in 7.62x54R as photographed side-on, measured on a grid laid over a photograph of its right side at 33.2 pixels to the inch (the whole rifle, butt to muzzle, taken as {L} in): a walnut thumbhole stock whose comb drops about an inch from the receiver to the heel, the hole about 2.8 in long behind a raked grip with a checkered panel and a black oval grip cap, a black vented recoil pad; the black AK-pattern receiver, tall and with a pointed rear, its rear sight block on the forend\'s rear; a walnut forend about 10 in long with a long pointed checkered panel on its lower half; a long exposed barrel to an AK front sight with side ears; a short nearly straight box magazine. Its barrel for the shooting is the rifle\'s (barrelIn); proportions are read from the photograph to about a tenth of an inch. A drawing figure, not a measurement'
    K, RW = '#1c1d1f', 1.3
    right = lambda name, pts, c, w=RW, proud=0.04, f='metal': slab(name, pts, proud, c, f, x=-(w / 2 + proud / 2 - 0.005), bevel=0.01)
    left = lambda name, pts, c, w=RW, proud=0.04, f='metal': slab(name, pts, proud, c, f, x=(w / 2 + proud / 2 - 0.005), bevel=0.01)
    hole = [[8.2, -3.3, 0.75], [9.1, -2.05, 0.55], [11.15, -2.05, 0.45], [11.72, -2.6, 0.3], [11.55, -3.6, 0.3], [11.05, -4.55, 0.45], [9.4, -4.6, 0.65]]
    stock = slab('stock', [(0.6, -6.38), (0.6, -1.36), (11.2, -0.36), (12.41, -1.72), (13.92, -1.72), (13.92, -1.9), (13.37, -3.22, 0.3), (12.71, -4.43, 0.4), (12.2, -5.55, 0.3), (9.9, -5.6), (7.6, -5.65, 1.0), (5.2, -5.98, 1.2), (1.4, -6.38, 0.2)], 1.7, WALNUT, 'wood', bevel=0.3)
    stock['holes'] = [hole]
    grip_panel = [(11.6, -4.95), (12.4, -4.95), (12.98, -2.95), (12.18, -2.95)]
    fore_panel = [(23.8, -0.42), (24.6, -0.88), (29.3, -0.88), (30.1, -0.42), (29.3, 0.04), (24.6, 0.04)]
    parts = [
        stock,
        slab('grip cap', [(9.85, -5.5), (12.25, -5.45, 0.2), (11.7, -6.12, 0.3), (10.4, -6.15, 0.3)], 1.5, '#141414', bevel=0.12),
        slab('recoil pad', [(0, -6.36, 0.3), (0, -1.38, 0.3), (0.72, -1.34), (0.72, -6.4)], 1.76, '#151515', bevel=0.12),
        *[slab('recoil pad vent', [(0.14, u), (0.58, u), (0.58, u + 0.55, 0.2), (0.14, u + 0.55, 0.2)], 1.8, '#050505', bevel=0.02) for u in (-5.75, -4.95, -4.15, -3.35, -2.55)],
        slab('recoil pad spacer', [(0.66, -6.39), (0.66, -1.35), (0.76, -1.34), (0.76, -6.4)], 1.72, '#0e0e0e', bevel=0.02),
        slab('sling swivel', [(5.0, -5.95), (5.45, -6.0), (5.55, -6.55, 0.15), (4.95, -6.5, 0.15)], 0.24, '#2f3033', 'metal', bevel=0.03),
        slab('grip panel', grip_panel, 1.72, WALNUT_DARK, 'wood', bevel=0.01),
        *checker('grip checkering', grip_panel, 1.74, CHECKER),
        # the receiver: tall, with its pointed rear, dust cover, rivets and controls
        slab('receiver', [(11.2, -0.36), (12.41, 0.75), (20.2, 0.98), (21.5, 0.98), (21.5, -1.57), (13.92, -1.72), (12.41, -1.72)], RW, '#232426', 'metal', bevel=0.06),
        slab('dust cover', [(12.6, 0.45), (20.2, 0.6), (20.2, 1.02, 0.15), (13.2, 0.93, 0.3), (12.6, 0.8)], 1.24, '#1f2022', 'metal', bevel=0.1),
        slab('dust cover seam', [(12.6, 0.42), (20.2, 0.57), (20.2, 0.62), (12.6, 0.47)], RW + 0.05, '#101011', 'metal', bevel=0.005),
        slab('front trunnion', [(19.4, -1.58), (21.5, -1.58), (21.5, 0.62), (19.4, 0.62)], 1.37, '#202123', 'metal', bevel=0.05),
        slab('rear sight block', [(20.2, 0.45), (22.8, 0.45), (22.8, 1.05, 0.15), (21.0, 1.25, 0.2), (20.2, 1.3, 0.2)], 0.95, K, 'metal', bevel=0.05),
        slab('rear sight leaf', [(21.4, 1.0), (22.75, 1.05), (22.75, 1.3, 0.1), (21.4, 1.6, 0.15)], 0.6, '#151517', 'metal', bevel=0.02),
        slab('rear sight slider', [(22.0, 1.15), (22.3, 1.15), (22.3, 1.58), (22.0, 1.6)], 0.78, '#151517', 'metal', bevel=0.02),
        slab('trigger guard', [(13.95, -1.6), (16.35, -1.6), (16.35, -3.2, 0.3), (13.85, -3.2, 0.2), (13.85, -2.9), (16.0, -2.9), (16.0, -1.6)], 0.42, K, 'metal', bevel=0.04),
        slab('trigger', [(14.45, -1.65), (14.75, -1.65), (14.95, -2.3, 0.15), (14.75, -2.75), (14.55, -2.3)], 0.24, '#141516', 'metal', bevel=0.03),
        slab('magazine release', [(16.0, -1.6), (16.5, -1.6), (16.5, -4.0, 0.1), (16.15, -4.1, 0.1)], 0.6, K, 'metal', bevel=0.03),
        slab('magazine', [(16.5, -1.55), (19.95, -1.55), (20.25, -4.3, 0.2), (16.75, -4.4, 0.2)], 0.95, '#1b1c1e', 'metal', bevel=0.07),
        slab('magazine floor plate', [(16.7, -4.2), (20.35, -4.12), (20.4, -4.45, 0.1), (16.72, -4.52, 0.1)], 1.0, '#141416', 'metal', bevel=0.04),
        *side('magazine rib', [(17.0, -1.9), (17.3, -1.9), (17.45, -4.0), (17.15, -4.0)], 0.95, '#232427', f='metal', proud=0.03),
        *side('magazine rib', [(19.2, -1.9), (19.5, -1.9), (19.75, -4.0), (19.45, -4.0)], 0.95, '#232427', f='metal', proud=0.03),
        right('safety lever', [(13.2, -0.55, 0.15), (13.9, -0.7), (19.4, 0.05), (19.4, 0.35), (14.1, -0.15), (13.2, -0.15, 0.15)], '#18191b', proud=0.06),
        right('safety lever tab', [(19.0, 0.05), (19.65, 0.06), (19.65, -0.2), (19.0, -0.12)], '#18191b', proud=0.1),
        right('ejection port', [(16.8, 0.05), (19.3, 0.05), (19.3, 0.5), (16.8, 0.5)], '#0b0b0c', proud=0.015),
        right('charging handle', [(19.6, 0.06), (20.15, 0.06), (20.15, 0.44), (19.6, 0.44)], '#2a2b2e', proud=0.55),
        left('side scope rail', [(14.6, -0.4), (19.8, -0.4), (19.8, 0.3), (14.6, 0.3)], '#17181a', proud=0.16),
        *[pin('rivet', a, u, 0.075, RW + 0.06, '#2f3033') for a, u in ((13.3, -1.0), (13.3, -1.4), (19.8, -1.3), (20.35, -1.3), (20.9, -1.3), (19.8, -0.6), (20.9, -0.6))],
        *[pin('trigger pin', a, -0.95, 0.09, RW + 0.07, '#2c2d30') for a in (14.2, 15.1, 15.8)],
        pin('selector pivot', 13.2, -0.35, 0.17, RW + 0.12, '#18191b'),
        # the wood forend with its long pointed checkered panel
        slab('forend', [(21.36, -1.57), (21.36, 0.45), (22.8, 0.45), (22.8, 1.14), (30.6, 1.14, 0.3), (31.15, 0.5, 0.3), (31.45, 0.2, 0.15), (31.45, -1.1, 0.25), (31.1, -1.42, 0.2), (26.0, -1.5)], 1.75, WALNUT, 'wood', bevel=0.32),
        slab('forend retainer', [(21.2, -1.62), (21.5, -1.62), (21.5, 0.5), (21.2, 0.5)], 1.8, K, 'metal', bevel=0.04),
        slab('forend panel', fore_panel, 1.77, WALNUT_DARK, 'wood', bevel=0.01),
        *checker('forend checkering', fore_panel, 1.79, CHECKER),
        slab('sling swivel', [(29.8, -1.45), (30.25, -1.45), (30.3, -2.0, 0.15), (29.75, -2.0, 0.15)], 0.22, '#2f3033', 'metal', bevel=0.03),
        tube('barrel', 31.2, 41.1, 0.38, STEEL, tex='blast'),
        tube('front sight sleeve', 41.0, 42.25, 0.46, K),
        slab('front sight tower', [(40.95, 0.3), (41.85, 0.3), (41.7, 1.6, 0.1), (41.1, 1.6, 0.1)], 0.42, K, 'metal', bevel=0.04),
        slab('front sight ear', [(40.95, 0.6), (41.85, 0.6), (41.75, 1.84, 0.2), (41.05, 1.84, 0.2)], 0.1, K, 'metal', x=0.27, bevel=0.02),
        slab('front sight ear', [(40.95, 0.6), (41.85, 0.6), (41.75, 1.84, 0.2), (41.05, 1.84, 0.2)], 0.1, K, 'metal', x=-0.27, bevel=0.02),
        slab('front sight post', [(41.35, 1.5), (41.47, 1.5), (41.47, 1.85), (41.35, 1.85)], 0.08, '#111112', 'metal', bevel=0.01),
        tube('muzzle nut', 42.2, L, 0.43, '#232426', r1_=0.4, bore=0.17),
    ]
    return O([
        ('lengthIn', fig(L, basis)),
        ('parts', [fig(p, basis) for p in parts]),
        ('optic', fig(O([('along', 17.0), ('up', 2.0)]), f'{LOOK}: in the game it wears the BugBuster 3-9x from its record, over the receiver on its side mount (the rail 2 in over the bore, scopeMount)')),
    ])


def ak_parts(stock_parts, mag, grip_c, front, handguard, muzzle, extra=()):
    """What the two AK-pattern Veprs share: the receiver with its ribbed dust cover, the trigger guard, the grip, the rear sight block."""
    K, K2 = '#1d1e20', '#28292c'
    return [
        *stock_parts,
        slab('receiver', [(10.6, -1.25), (20.8, -1.25), (20.8, 0.7), (19.6, 0.9, 0.3), (11.0, 0.85, 0.5), (10.6, 0.3)], 1.25, '#232426', 'metal', bevel=0.08),
        *ribs('dust cover rib', 11.8, 19.0, 1.4, 0.25, 0.55, 0.95, 1.1, K2, 'metal'),
        slab('selector', [(14.5, 0.1), (19.2, -0.05), (19.2, 0.3), (14.5, 0.35)], 1.36, '#141415', 'metal', bevel=0.02),
        slab('trunnion', [(20.7, -1.25), (22.7, -1.25), (22.7, 0.72), (20.7, 0.72)], 1.2, '#202123', 'metal', bevel=0.06),
        slab('rear sight', [(20.7, 0.7), (22.6, 0.7), (22.6, 1.1), (21.7, 1.55), (20.9, 1.4)], 0.95, K, 'metal', bevel=0.05),
        slab('grip', [(12.3, -1.2), (13.8, -1.2), (13.5, -1.9), (12.85, -4.85, 0.4), (11.35, -4.75, 0.4), (11.8, -2.0)], 1.15, grip_c, bevel=0.18),
        slab('trigger guard', [(13.7, -1.2), (16.6, -1.2), (16.6, -2.3, 0.3), (13.6, -2.3, 0.2), (13.6, -2.0), (16.25, -2.0), (16.25, -1.2)], 0.45, K, 'metal', bevel=0.04),
        slab('trigger', [(14.7, -1.25), (15.0, -1.25), (15.2, -1.95), (14.95, -2.0)], 0.25, K, 'metal', bevel=0.03),
        mag, *handguard, *front, *muzzle, *extra,
    ]


def vepr762():
    L = 38.2
    basis = f'{LOOK}: the Vepr in 7.62x39 as photographed from its left side, measured on a grid at about 30.8 pixels to the inch (the whole rifle, butt to muzzle, taken as {L} in): a triangular side-folding stock of black tube and strut with a gray foam sleeve on its top tube and a deep curved butt plate; a tall black receiver with a Picatinny rail along its top cover; a gray pistol grip raked back, the trigger guard meeting its front (Dan); a black handguard with slots along its side and a short top rail, an angled foregrip under it; an exposed gas tube and gas block ahead of it; the AK front sight with side ears and a slotted cylindrical muzzle brake; a deeply curved 30-round magazine, the most curved in the set (it was out of the rifle in the photograph, so it is drawn to the AK pattern). Its barrel is the rifle\'s (barrelIn, 16.3 in); proportions are read from the photograph to about a tenth of an inch. A drawing figure, not a measurement'
    K, K2, KR, GRAY, RW = '#1d1e20', '#28292c', '#232426', '#434548', 1.25
    right = lambda name, pts, c, w=RW, proud=0.04, f='metal': slab(name, pts, proud, c, f, x=-(w / 2 + proud / 2 - 0.005), bevel=0.01)
    left = lambda name, pts, c, w=RW, proud=0.04, f='metal': slab(name, pts, proud, c, f, x=(w / 2 + proud / 2 - 0.005), bevel=0.01)
    parts = [
        # the folding stock: butt plate, top tube with its foam sleeve, the strut, the hinge
        slab('butt plate', [(0, -4.6, 0.3), (0, 0.2, 0.2), (1.25, 0.2), (1.6, -0.35, 0.2), (1.25, -3.9, 0.3), (0.9, -4.62, 0.2)], 1.5, K, bevel=0.12),
        *ribs('butt plate grip', 0.05, 0.45, 0.32, 0.12, -4.2, -0.4, 1.53, '#0e0e0f'),
        slab('stock top bar', [(1.2, -0.38), (4.8, -0.25), (4.8, 0.12), (1.2, 0.15)], 0.75, K, 'metal', bevel=0.08),
        tube('stock tube', 4.6, 10.3, 0.33, K, y=-0.06),
        tube('cheek sleeve', 4.75, 9.25, 0.78, GRAY, 'polymer', y=-0.06, r1_=0.76),
        slab('stock strut', [(1.3, -4.25), (1.6, -3.75), (10.35, -0.6), (10.35, -1.1)], 0.7, K, 'metal', bevel=0.08),
        slab('hinge', [(10.2, -1.05), (11.25, -1.05), (11.25, 0.62), (10.2, 0.62)], 1.42, K, 'metal', bevel=0.06),
        pin('hinge pin', 10.7, 0.35, 0.14, 1.5, '#2c2d30'),
        # the receiver with its railed top cover
        slab('receiver', [(11.2, -0.9), (22.9, -0.9), (22.9, 1.45), (12.0, 1.45), (11.2, 1.0)], RW, KR, 'metal', bevel=0.06),
        slab('top cover', [(11.6, 1.1), (21.0, 1.2), (21.0, 1.62, 0.15), (12.2, 1.6, 0.25), (11.6, 1.4)], 1.18, '#1f2022', 'metal', bevel=0.1),
        *picatinny('top cover rail', 12.2, 20.0, 1.5, 1.9, 0.86, K),
        slab('rear sight block', [(20.95, 1.4), (22.9, 1.4), (22.9, 1.8), (21.9, 2.05, 0.15), (20.95, 1.95)], 0.95, K, 'metal', bevel=0.05),
        slab('peep sight', [(20.2, 1.85), (20.75, 1.85), (20.75, 2.45, 0.1), (20.2, 2.45, 0.1)], 0.7, '#151517', 'metal', bevel=0.03, only='iron'),
        slab('front trunnion', [(21.2, -0.9), (22.9, -0.9), (22.9, 1.42), (21.2, 1.42)], 1.32, '#202123', 'metal', bevel=0.05),
        slab('magazine well', [(16.4, -0.95), (19.6, -0.95), (19.6, -1.2), (16.4, -1.2)], 1.05, K, 'metal', bevel=0.03),
        # Dan: the trigger guard meets the grip ("Still doesn't meet on the 762.39"): its bottom bar runs back into the grip's front
        # face (at 13.3 to 13.4 in along at the bar's height) and ends buried inside the grip, so no gap shows from either side
        slab('trigger guard', [(16.45, -0.85), (16.45, -2.35, 0.3), (12.95, -2.35), (13.05, -2.05), (16.1, -2.05), (16.1, -0.85)], 0.42, K, 'metal', bevel=0.04),
        slab('trigger', [(15.0, -0.9), (15.3, -0.9), (15.5, -1.55, 0.15), (15.3, -1.95), (15.1, -1.55)], 0.24, '#141516', 'metal', bevel=0.03),
        slab('magazine release', [(16.2, -0.9), (16.6, -0.9), (16.6, -2.25, 0.08), (16.25, -2.3, 0.08)], 0.6, K, 'metal', bevel=0.03),
        slab('grip', [(12.0, -0.85), (13.85, -0.85), (13.7, -1.4), (12.25, -4.75, 0.3), (12.0, -4.95, 0.2), (10.4, -4.85, 0.25), (10.55, -4.3), (11.5, -1.6)], 1.15, GRAY, bevel=0.18),
        *side('grip texture', [(12.2, -1.8), (13.2, -1.8), (12.0, -4.4), (11.0, -4.4)], 1.15, '#3a3c3f', proud=0.03, tex='grip'),
        slab('magazine', [(16.6, -0.9), (19.45, -0.9), (20.25, -3.5), (22.3, -7.3, 0.35), (19.85, -8.45, 0.35), (18.0, -4.2)], 0.95, K2, bevel=0.1),
        *side('magazine rib', [(17.1, -1.3), (17.4, -1.3), (18.3, -4.1), (18.0, -4.2)], 0.95, '#323337', proud=0.03),
        *side('magazine rib', [(19.0, -1.3), (19.3, -1.3), (20.2, -3.8), (19.9, -3.9)], 0.95, '#323337', proud=0.03),
        right('safety lever', [(12.4, -0.2, 0.15), (13.1, -0.35), (19.6, 0.55), (19.6, 0.85), (13.3, 0.2), (12.4, 0.2, 0.15)], '#18191b', proud=0.06),
        right('ejection port', [(17.2, 0.55), (19.7, 0.55), (19.7, 1.0), (17.2, 1.0)], '#0b0b0c', proud=0.015),
        right('charging handle', [(19.9, 0.55), (20.5, 0.55), (20.5, 0.95), (19.9, 0.95)], '#2a2b2e', proud=0.55),
        left('side scope rail', [(14.4, 0.1), (19.8, 0.1), (19.8, 0.8), (14.4, 0.8)], '#17181a', proud=0.16),
        *[pin('rivet', a, u, 0.075, RW + 0.06, '#2f3033') for a, u in ((12.0, -0.3), (12.0, -0.65), (21.6, -0.65), (22.2, -0.65), (21.6, 0.0), (22.2, 0.0))],
        *[pin('trigger pin', a, -0.4, 0.09, RW + 0.07, '#2c2d30') for a in (14.0, 15.6)],
        pin('selector pivot', 12.4, 0.0, 0.17, RW + 0.12, '#18191b'),
        # the handguard with its side slots and top rail, the foregrip, the gas tube and the front end
        slab('handguard', [(22.9, -0.4), (27.4, -0.4), (27.4, 1.6, 0.15), (22.9, 1.6)], 1.65, K, bevel=0.15),
        *[side('handguard slot', [(a, 0.25), (a + 1.05, 0.25), (a + 1.05, 0.55), (a, 0.55)], 1.65, '#08080a', proud=0.02)[i] for a in (23.25, 24.55, 25.85) for i in (0, 1)],
        *picatinny('handguard rail', 23.1, 27.2, 1.55, 1.8, 0.75, K),
        slab('foregrip', [(26.1, -0.38), (21.9, -0.38), (22.2, -1.0, 0.3), (22.5, -2.9, 0.3), (23.0, -3.1, 0.25), (23.6, -2.6, 0.4), (25.4, -1.0, 0.4), (26.1, -0.8, 0.2)], 0.9, K, bevel=0.22),
        *ribs('foregrip ridge', 22.9, 25.6, 0.45, 0.14, -1.25, -0.95, 0.98, '#141416'),
        tube('gas tube', 27.3, 30.8, 0.26, K, y=0.95),
        tube('gas block', 30.4, 31.5, 0.46, K, y=0.3),
        tube('barrel', 27.3, 36.0, 0.31, STEEL, tex='blast'),
        tube('front sight sleeve', 34.6, 35.75, 0.42, K),
        slab('front sight tower', [(34.65, 0.3), (35.7, 0.3), (35.55, 1.6, 0.1), (34.85, 1.6, 0.1)], 0.42, K, 'metal', bevel=0.04),
        slab('front sight ear', [(34.65, 0.6), (35.7, 0.6), (35.6, 2.0, 0.2), (34.8, 2.0, 0.2)], 0.1, K, 'metal', x=0.27, bevel=0.02),
        slab('front sight ear', [(34.65, 0.6), (35.7, 0.6), (35.6, 2.0, 0.2), (34.8, 2.0, 0.2)], 0.1, K, 'metal', x=-0.27, bevel=0.02),
        slab('front sight post', [(35.1, 1.5), (35.22, 1.5), (35.22, 1.9), (35.1, 1.9)], 0.08, '#111112', 'metal', bevel=0.01),
        tube('muzzle brake', 35.9, L, 0.44, K, bore=0.18),
        *[slab('brake slot', [(a, 0.12), (a + 0.38, 0.12), (a + 0.38, 0.47), (a, 0.47)], 0.1, '#0a0a0b', 'metal', x=s * 0.38, bevel=0.01) for a in (36.25, 36.85, 37.45) for s in (1, -1)],
    ]
    return O([
        ('lengthIn', fig(L, basis)),
        ('parts', [fig(p, basis) for p in parts]),
        ('optic', fig(O([('along', 16.5), ('up', 1.9)]), f'{LOOK}: its optic sits on the top cover\'s rail over the receiver (the rail drawn at 1.9 in over the bore, the game\'s mount height, scopeMount)')),
    ])


def ak74_mag(rear_top, top, c, rib_c, depth=2.35, R=10.5, sweep=36.0, n=14):
    """A standard 30-round AK-74-pattern magazine, curving forward: its front and rear edges are arcs about one centre ahead of
    it (the rear the outer arc, depth inches farther out), so the curve runs smoothly from the well to the floor plate; the
    floor plate across the arcs' ends; a raised rib along the spine and the reinforcing ridge round its top; the feed lips'
    step into the well. rear_top: the magazine's rear edge at the well, top: the well's bottom (up)."""
    import math
    cx, cy = rear_top + depth + R, top  # the centre the arcs turn about, level with the well, ahead of the magazine
    arc = lambda r, t: (cx + r * math.cos(math.radians(180 + t)), cy + r * math.sin(math.radians(180 + t)))
    ts = [sweep * i / n for i in range(n + 1)]
    front = [arc(R, t) for t in ts]
    rear = [arc(R + depth, t) for t in ts]
    body = front + [arc(R + 0.15, sweep + 0.6), arc(R + depth - 0.1, sweep + 1.2)] + rear[::-1][1:]
    body[-1] = rear[0]
    parts = [slab('magazine', [(x, y) for x, y in body], 0.95, c, bevel=0.12)]
    # the floor plate: a thicker band across the arcs' ends, its toe standing proud at the front
    e0, e1 = sweep - 1.6, sweep + 1.3
    plate = [arc(R - 0.1, e0), arc(R + depth + 0.08, e0), arc(R + depth + 0.08, e1 + 0.3), arc(R - 0.15, e1)]
    parts.append(slab('magazine floor plate', plate, 1.03, c, bevel=0.06))
    # the spine's raised rib down each side, close to the rear edge, and the ridge round the top below the lips
    rib = [arc(R + depth - 0.55, t) for t in ts[1:-1]] + [arc(R + depth - 0.3, t) for t in ts[1:-1]][::-1]
    parts += side('magazine spine rib', rib, 0.95, rib_c, proud=0.035, bevel=0.02)
    ridge = [arc(R + 0.05, 1.2), arc(R + depth - 0.05, 1.2), arc(R + depth - 0.05, 3.4), arc(R + 0.05, 3.4)]
    parts += side('magazine top ridge', ridge, 0.95, rib_c, proud=0.035, bevel=0.02)
    parts += side('magazine front rib', [arc(R + 0.2, t) for t in ts[2:-2]] + [arc(R + 0.42, t) for t in ts[2:-2]][::-1], 0.95, rib_c, proud=0.03, bevel=0.02)
    return parts


def vepr545():
    L = 38.0
    basis = f'{LOOK}: the Vepr in 5.45x39 (FM-AK74-11) as photographed from its left side, measured on a grid laid over a sharp side-on photograph at about 47.8 pixels to the inch (the whole rifle, butt to muzzle, taken as {L} in): a straight fixed black stock, its top level from the receiver to the butt and its underside sloping down to the butt; a tall black receiver; a dark gray pistol grip raked back, the trigger guard meeting its front (Dan); a dark gray two-piece handguard, the lower deep with three slots along its side and ribs below them and a rounded nose, the upper over the gas tube; the gas tube bare ahead of it to the gas block; the AK\'s hooded front post and a slotted muzzle brake; the rear sight block on the receiver\'s front. The magazine is a standard curved 30-round AK-74-pattern one (Dan: "standard 30 round mag"), its front and rear edges arcs about one centre so the curve runs smoothly; in that photograph it wore a shorter one. Its barrel is the rifle\'s (barrelIn, 16.3 in); proportions are read from the photograph to about a tenth of an inch. A drawing figure, not a measurement'
    K, K2, KR, GRAY, RW = '#1d1e20', '#28292c', '#232426', '#55585b', 1.25  # the photograph's furniture: a mid gray, plainly lighter than the black receiver
    right = lambda name, pts, c, w=RW, proud=0.04, f='metal': slab(name, pts, proud, c, f, x=-(w / 2 + proud / 2 - 0.005), bevel=0.01)
    left = lambda name, pts, c, w=RW, proud=0.04, f='metal': slab(name, pts, proud, c, f, x=(w / 2 + proud / 2 - 0.005), bevel=0.01)
    parts = [
        # the fixed stock: its comb level from the receiver, rounded over at the heel; its underside sweeping from the wrist down to
        # the toe; edges well rounded (Dan, on the rejected drawing: "a little cartoonish and blocky")
        slab('stock', [(0.5, -3.45, 0.35), (0.5, 0.2, 0.35), (1.0, 0.38, 0.3), (11.2, 0.6), (11.2, -1.74), (10.6, -1.8, 0.4), (8.0, -2.2, 1.5), (3.0, -3.1, 1.5), (1.2, -3.5, 0.4)], 1.55, K, bevel=0.32),
        slab('butt plate', [(0, -3.47, 0.2), (0, 0.35, 0.2), (0.6, 0.38), (0.6, -3.52)], 1.62, '#141415', 'metal', bevel=0.08),
        slab('butt trap door', [(0.05, -2.7), (0.55, -2.7), (0.55, -1.0), (0.05, -1.0)], 1.66, '#18191a', 'metal', bevel=0.02),
        *side('stock panel', [(2.2, -0.3), (9.8, -0.2), (9.8, -1.0), (2.8, -2.3, 0.3), (2.2, -2.3, 0.3)], 1.55, '#18191b', proud=0.025),
        slab('sling loop', [(1.6, -0.35), (2.4, -0.35), (2.4, 0.05), (1.6, 0.05)], 1.7, '#2a2b2e', 'metal', bevel=0.03),
        slab('receiver', [(11.1, -1.74), (22.6, -1.74), (22.6, 0.75), (11.4, 0.6)], RW, KR, 'metal', bevel=0.06),
        slab('dust cover', [(11.5, 0.45), (21.9, 0.6), (22.1, 0.85, 0.25), (12.3, 0.85, 0.4), (11.5, 0.75, 0.2)], 1.18, '#1f2022', 'metal', bevel=0.12),
        *ribs('dust cover rib', 12.4, 21.0, 1.45, 0.25, 0.55, 0.84, 1.2, K2, 'metal'),
        slab('dust cover tab', [(11.2, 0.5), (11.6, 0.5), (11.6, 0.76), (11.2, 0.68)], 0.42, '#1f2022', 'metal', bevel=0.03),
        slab('front trunnion', [(21.3, -1.74), (22.6, -1.74), (22.6, 0.72), (21.3, 0.72)], 1.32, '#202123', 'metal', bevel=0.05),
        slab('rear sight block', [(22.5, 0.55), (24.5, 0.55), (24.5, 1.0), (23.4, 1.3, 0.15), (22.5, 1.2)], 0.95, K, 'metal', bevel=0.05),
        slab('rear sight leaf', [(22.8, 1.05), (24.2, 0.95), (24.2, 1.1), (22.8, 1.35)], 0.55, '#151517', 'metal', bevel=0.02),
        # Dan: the trigger guard meets the grip: its bottom bar runs back into the grip's front face and ends inside the grip
        slab('trigger guard', [(18.4, -1.7), (18.4, -3.0, 0.3), (15.55, -3.0), (15.65, -2.7), (18.05, -2.7), (18.05, -1.7)], 0.42, K, 'metal', bevel=0.04),
        slab('trigger', [(16.9, -1.75), (17.2, -1.75), (17.4, -2.3, 0.15), (17.2, -2.55), (17.0, -2.3)], 0.24, '#141516', 'metal', bevel=0.03),
        slab('magazine release', [(18.25, -1.75), (18.75, -1.75), (18.75, -3.0, 0.08), (18.3, -3.05, 0.08)], 0.6, K, 'metal', bevel=0.03),
        # the gray polymer grip (the photograph's), raked back: a straight front, a palm swell at the back, a flat base with a lip
        slab('grip', [(13.9, -1.7), (16.2, -1.7), (16.15, -2.3, 0.3), (15.75, -3.6, 0.6), (15.3, -5.4, 0.6), (15.25, -6.05, 0.25), (15.05, -6.25, 0.15),
                      (13.2, -6.2, 0.2), (13.05, -5.85, 0.3), (13.15, -5.0, 0.8), (13.6, -3.6, 0.9), (13.75, -2.5, 0.5), (13.65, -2.0, 0.3)], 1.2, GRAY, bevel=0.3),
        *side('grip texture', [(14.45, -2.7, 0.2), (15.55, -2.7, 0.2), (15.05, -4.9, 0.3), (14.95, -5.55, 0.2), (13.6, -5.55, 0.2), (13.75, -4.5, 0.4), (14.2, -3.4, 0.3)], 1.2, '#4c4f52', proud=0.03, tex='grip'),
        slab('grip base lip', [(13.1, -6.0), (15.2, -6.0), (15.25, -6.3, 0.1), (13.1, -6.28, 0.1)], 1.26, '#4c4f52', bevel=0.06),
        *ak74_mag(18.85, -1.7, K2, '#303135'),  # Dan: "standard 30 round mag", with real curve in it
        right('safety lever', [(12.0, -0.6, 0.15), (12.7, -0.75), (20.3, 0.0), (20.3, 0.3), (12.9, -0.2), (12.0, -0.2, 0.15)], '#18191b', proud=0.06),
        right('ejection port', [(17.8, 0.0), (20.3, 0.0), (20.3, 0.45), (17.8, 0.45)], '#0b0b0c', proud=0.015),
        right('charging handle', [(20.5, 0.0), (21.1, 0.0), (21.1, 0.4), (20.5, 0.4)], '#2a2b2e', proud=0.55),
        left('side scope rail', [(15.0, -0.5), (20.4, -0.5), (20.4, 0.2), (15.0, 0.2)], '#17181a', proud=0.16),
        *[pin('rivet', a, u, 0.075, RW + 0.06, '#2f3033') for a, u in ((11.8, -0.8), (11.8, -1.3), (21.5, -1.4), (22.1, -1.4), (21.5, -0.75), (22.1, -0.75))],
        *[pin('trigger pin', a, -1.0, 0.09, RW + 0.07, '#2c2d30') for a in (15.1, 16.6)],
        pin('selector pivot', 12.0, -0.4, 0.17, RW + 0.12, '#18191b'),
        # the gray two-piece handguard, the bare gas tube and the front end
        # the lower handguard: a straight top under the upper, its underside curving gently up to a rounded nose, edges well rounded
        slab('lower handguard', [(22.6, 0.56), (22.6, -1.62), (23.1, -1.78, 0.4), (27.4, -1.74, 1.6), (29.2, -1.15, 0.8), (29.55, -0.25, 0.5), (29.35, 0.45, 0.3), (28.9, 0.56, 0.2)], 1.7, GRAY, bevel=0.34),
        slab('handguard retainer', [(22.45, -1.8), (22.75, -1.8), (22.75, 0.6), (22.45, 0.6)], 1.75, '#18191b', 'metal', bevel=0.04),
        *[s for a in (23.3, 24.95, 26.6) for s in side('handguard slot', [(a, -0.22, 0.14), (a + 1.05, -0.22, 0.14), (a + 1.05, 0.08, 0.14), (a, 0.08, 0.14)], 1.7, '#0b0b0c', proud=0.02, bevel=0.01)],
        *[s for a in (23.4, 24.25, 25.1, 25.95, 26.8, 27.65) for s in seam('handguard groove', [(a, -0.62), (a - 0.03, -1.5)], 1.7, '#45474a', thick=0.05)],
        slab('upper handguard', [(24.35, 0.55), (28.75, 0.55), (28.9, 0.78, 0.15), (28.4, 1.1, 0.4), (25.1, 1.2, 0.5), (24.4, 1.05, 0.25)], 1.3, GRAY, bevel=0.3),
        tube('gas tube', 28.5, 31.6, 0.3, K, y=0.8),
        tube('gas block', 31.0, 32.0, 0.48, '#1c1d1f', y=0.3),
        tube('barrel', 29.0, 36.5, 0.31, STEEL, tex='blast'),
        tube('front sight sleeve', 35.2, 36.45, 0.42, '#1c1d1f'),
        slab('front sight', [(35.3, 0.3), (36.3, 0.3), (36.15, 1.6, 0.1), (35.45, 1.6, 0.1)], 0.42, '#1c1d1f', 'metal', bevel=0.04),
        slab('front sight hood', [(35.35, 1.1), (36.25, 1.1), (36.25, 2.03, 0.3), (35.35, 2.03, 0.3)], 0.7, '#1c1d1f', 'metal', bevel=0.04),
        tube('muzzle brake', 36.4, L, 0.4, '#1c1d1f', r1_=0.38, bore=0.17),
        *[slab('brake port', [(a, -0.15), (a + 0.38, -0.15), (a + 0.38, 0.15), (a, 0.15)], 0.1, '#0a0a0b', 'metal', x=s * 0.35, bevel=0.01) for a in (36.65, 37.2) for s in (1, -1)],
        slab('brake slot', [(37.5, 0.1), (37.85, 0.1), (37.85, 0.41), (37.5, 0.41)], 0.3, '#0a0a0b', 'metal', bevel=0.01),
    ]
    for q in parts:
        if q['name'] == 'front sight hood': q['holes'] = [[[35.5, 1.25], [36.1, 1.25], [36.1, 1.85], [35.5, 1.85]]]
    return O([
        ('lengthIn', fig(L, basis)),
        ('parts', [fig(p, basis) for p in parts]),
        ('optic', fig(O([('along', 17.0), ('up', 1.9)]), f'{LOOK}: an optic on it would sit on a side-mounted riser over the receiver (1.9 in over the bore, scopeMount)')),
    ])


OD, OD_DARK = '#565a3b', '#474a30'


def rem22():
    L = 36.5  # the 597 Heavy Barrel's overall length (model 80877: Gritr Sports, https://gritrsports.com/remington-597-22-lr-165in-rifle-80877, and The Truth About Guns' review, https://www.thetruthaboutguns.com/gun-review-remington-597-heavy-barrel/, read 2026-12-17)
    basis = f'{LOOK}: the Remington semi-automatic .22 (the 597 heavy barrel) as in the maker\'s product picture Dan sent on 17 Dec (reference photographs): a one-piece synthetic sporter stock, olive drab as the rifle is (Dan, 18 Dec; the picture shows the gray model), with a curved pistol-grip wrist, a straight comb and a deep forend ending about 28 in from the butt, a black receiver, a heavy straight barrel with a plain crowned muzzle, the magazine flush ahead of the trigger guard. Every outline is traced from that picture at its own scale (36.5 in overall over the picture\'s 1,024 pixels, 28.05 pixels to the inch) and checked by laying the drawing over it (scripts/reference-diff.py); its barrel is the rifle\'s (barrelIn, 16.5 in). A drawing figure, not a measurement'
    K = '#1d1e20'
    G = OD  # the stock's olive drab: the rifle is olive drab (Dan, 18 Dec: "Mine is olive drab in real life"); the maker's picture
    # the outline is traced from shows the gray model, so its color is not his rifle's. The shade is the olive drab used before for
    # this rifle, an estimate with no picture of his rifle to sample
    parts = [
        # the one-piece olive-drab sporter stock, traced from the picture: the comb rising from the butt to its nose at 8.6 in, a dip,
        # the wrist rising into the receiver's rear; under it the butt's straight underline running up to a rounded pistol-grip
        # swell (lowest at 10 in), the grip's front sweeping up into the trigger guard, the belly level under the action and the
        # deep forend tapering to a rounded tip at 28 in, its top just under the barrel
        slab('stock', [(0.55, -1.45, 0.15), (8.6, -0.62, 0.45), (9.5, -1.08, 0.35), (10.3, -1.1, 0.4), (11.0, -0.48, 0.35), (11.8, 0.12, 0.25), (12.25, 0.0), (12.4, -0.22),
                       (20.6, -0.22), (27.55, -0.25, 0.15), (27.95, -0.5, 0.3), (27.85, -1.0, 0.3), (27.4, -1.28, 0.3), (24.0, -1.42, 1.0),
                       (21.0, -1.6, 1.0), (18.0, -1.78, 0.6), (13.0, -1.86, 0.2), (12.3, -1.92, 0.4), (11.5, -2.14, 0.5), (11.0, -2.6, 0.45),
                       (10.65, -3.75, 0.4), (10.1, -4.18, 0.3), (9.3, -4.0, 0.5), (8.2, -3.4, 0.6), (1.0, -6.06, 0.3), (0.55, -5.85, 0.15)],
             1.65, G, bevel=0.32),
        slab('butt pad', [(0.0, -1.75, 0.2), (0.6, -1.45), (0.6, -5.88), (0.05, -5.72, 0.2)], 1.72, '#161617', bevel=0.12),
        slab('butt pad spacer', [(0.55, -1.47), (0.65, -1.44), (0.65, -5.9), (0.55, -5.87)], 1.69, '#0c0c0d', bevel=0.02),
        pin('sling stud', 3.6, -5.0, 0.12, 0.4, '#2c2d30'), pin('sling stud', 26.4, -1.36, 0.12, 0.4, '#2c2d30'),
        # the black receiver, round-topped, from the wrist to the barrel; its grooved top, the ejection port and bolt handle
        slab('receiver', [(12.1, -0.22), (20.6, -0.22), (20.6, 0.3, 0.15), (19.0, 0.55, 0.6), (12.6, 0.6, 0.3), (12.1, 0.3, 0.3)], 1.05, K, 'metal', bevel=0.2),
        *seam('scope groove', [(12.8, 0.45), (18.8, 0.45)], 1.05, '#0b0b0c', thick=0.04),
        slab('ejection port', [(13.6, 0.05), (17.4, 0.05), (17.4, 0.42), (13.6, 0.42)], 1.08, '#0b0b0c', 'metal', bevel=0.01),
        slab('bolt handle', [(17.0, 0.08), (17.3, 0.08), (17.3, 0.4), (17.0, 0.4)], 1.6, '#2e2f31', 'metal', bevel=0.05),
        pin('receiver pin', 12.9, 0.0, 0.07, 1.1, '#2c2d30'), pin('receiver pin', 17.0, 0.0, 0.07, 1.1, '#2c2d30'),
        # the black trigger guard (a loop deepest at its rear, running into the grip's front), the trigger, the magazine release
        # lever ahead of the guard and the flush magazine
        slab('trigger guard', [(12.8, -1.86), (12.75, -2.5, 0.35), (13.6, -2.92, 0.5), (14.5, -2.85, 0.5), (15.05, -2.2, 0.3), (15.05, -1.86),
                               (14.8, -1.86), (14.8, -2.15, 0.2), (14.35, -2.62, 0.3), (13.7, -2.68, 0.3), (13.05, -2.4, 0.25), (13.05, -1.86)], 0.42, K, bevel=0.05),
        slab('trigger', [(13.45, -1.86), (13.7, -1.86), (13.65, -2.2, 0.15), (13.45, -2.55), (13.35, -2.5), (13.5, -2.2)], 0.25, K, 'metal', bevel=0.03),
        slab('magazine release', [(15.15, -1.55), (15.95, -1.55), (15.95, -1.95, 0.05), (15.2, -1.95, 0.05)], 1.72, K, bevel=0.03),
        slab('magazine', [(16.15, -1.8), (17.4, -1.8), (17.4, -2.3, 0.06), (16.15, -2.3, 0.06)], 1.2, K, bevel=0.05),
        # the heavy barrel, straight, floated over the forend; the plain crown
        tube('barrel', 20.5, L - 0.15, 0.31, K, seg=32),
        tube('crown', L - 0.15, L, 0.31, '#2a2b2d', r1_=0.29, bore=0.11, seg=32),
        slab('rear sight', [(23.0, 0.22), (23.8, 0.22), (23.8, 0.62), (23.0, 0.62)], 0.5, K, 'metal', bevel=0.03, only='iron'),
        slab('front sight', [(35.6, 0.22), (36.1, 0.22), (35.95, 0.75), (35.75, 0.75)], 0.28, K, 'metal', bevel=0.03, only='iron'),
    ]
    return O([
        ('lengthIn', fig(L, basis)),
        ('parts', [fig(p, basis) for p in parts]),
        ('optic', fig(O([('along', 15.8), ('up', 0.45)]), f'{LOOK}: its compact black scope sits in low rings on the receiver\'s grooved top, as in the maker\'s picture (0.45 in over the bore, scopeMount.ownScope)')),
    ])


RIFLES.update({'iwi-tavor-sar': sar, 'bcm-ar15': bcm, 'molot-vepr-54r': vepr54, 'ak-762': vepr762, 'ak-545': vepr545, 'remington-22': rem22})


def main(ids):
    p = ROOT / 'data' / 'rifles.json'
    d = json.loads(p.read_text(), object_pairs_hook=O)
    for i in ids:
        d[i]['drawing'] = RIFLES[i]()
    p.write_text(json.dumps(d, indent=1, ensure_ascii=False) + '\n')


if __name__ == '__main__':
    main(sys.argv[1:] or list(RIFLES))
