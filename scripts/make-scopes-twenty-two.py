#!/usr/bin/env python3
"""range-day-twenty-two: builds the Vortex Razor HD Gen III 6-36x56 and Nightforce ATACR 7-35x56 F1 collection
records (kind 'drawn' reticles) and splices them into data/sights.json after the Leupold record.
Usage: python3 make_scopes.py /home/user/range-day/data/sights.json"""
import json, sys, re

READ = "2026-11-29"

# ---- Vortex ------------------------------------------------------------------------------------------------
V_PAGE = "https://vortexoptics.com/razor-hd-gen-iii-6-36x56+reticle-EBR-7D~MOA"
V_SHEET = "https://vortexoptics.widen.net/view/pdf/amyackybkd/VTX_M-00312-0_RZR_HD-G3_EBR-7D_MOA_RS_P_RM_WEB.pdf"
V_MOUNT = "https://vortexoptics.com/precision-extended-cantilever-mount-34-mm-2022.html"

def vp(value, note):
    return {"value": value, "source": {"url": V_PAGE, "read": READ, "note": "the maker's page for part RZR-63601 (Razor HD Gen III 6-36x56 FFP, EBR-7D MOA), read directly this session, its specification for the EBR-7D (MOA) reticle: " + note}}

SHEET_INTRO = ("Vortex's reticle manual \"EBR-7D MOA RETICLE\" (M-00312-0), linked from the maker's page for RZR-63601, page 5, "
               "\"Reticle Subtensions\" (\"Subtensions measured in MOA.\"; page 4: \"the listed MOA subtensions of the EBR-7D MOA "
               "reticle are valid at all magnification levels\"), downloaded and read as a picture: ")

def vs(value, note):
    return {"value": value, "source": {"url": V_SHEET, "read": READ, "note": SHEET_INTRO + note}}

def vscale(value, note):
    return {"value": value, "source": {"url": V_SHEET, "read": READ, "note": SHEET_INTRO + note + " Read by scale on the sheet's drawing, rendered at 600 dots per inch, where one minute of angle is 19.75 pixels between neighboring numbered hashes (4 minutes = 79 pixels); the sheet prints no figure for it."}}

RED, INK = "red", "ink"

vortex_parts = [
    {"t": "dot", "d": vs(0.1, "\"∅=.1 (Center dot)\": the dot at the center.")},
    # the main line: red and hashed every minute out to 16, black and hashed every half minute to 28.5, then a plain line
    {"t": "line", "axis": "h", "from": vs(0, "the main line starts at the center dot."), "to": vs(28.5, "\"28.5\": from the center to the end of the hashed main line."), "w": vs(0.1, "\".1\": the fine line's width (marked on the post above; the hashed lines are drawn the same)."), "mirror": True, "c": RED, "redTo": vs(16, "the red part of the line ends at the hash numbered 16; the rest of the scale is black.")},
    {"t": "line", "axis": "h", "from": vs(28.5, "\"28.5\": the plain line begins where the scale ends."), "to": {"value": 400, "estimate": "the line runs to the edge of the view; 400 minutes is past the widest view of any scope in the game."}, "w": vs(0.2, "\".2\": the width of the plain outer line at 9 and 3 o'clock."), "mirror": True, "c": INK},
    {"t": "hashes", "axis": "h", "from": vs(1, "the first hash, one minute out (\"1\": one minute between two neighboring hashes)."), "to": vs(15, "the last odd minute before 16."), "every": vs(2, "\"1\": one minute between two neighboring hashes on the red scale; these are the odd minutes, every other one."), "length": vs(0.5, "\".5\": the length of a minute hash (marked on the post above, the same red scale)."), "offset": vscale(-0.25, "the odd-minute hashes stand on the upper side of the line only, the line at their foot."), "w": vs(0.1, "\".1\": the fine line's width."), "mirror": True, "c": RED},
    {"t": "hashes", "axis": "h", "from": vs(2, "the even minutes between the numbered ones."), "to": vs(14, "the last even minute before 16."), "every": vs(4, "every 4 minutes from 2: 2, 6, 10, 14."), "length": vscale(1.0, "the hashes at 2, 6, 10 and 14 cross the line, about one minute from end to end."), "offset": vs(0, "they cross the line."), "w": vs(0.1, "\".1\"."), "mirror": True, "c": RED},
    {"t": "hashes", "axis": "h", "from": vs(4, "the numbered hashes, 4, 8, 12, 16."), "to": vs(16, "the last numbered red hash."), "every": vs(4, "numbered every 4 minutes."), "length": vs(1.25, "\"1.25\": the numbered hash, across the line (marked at 16 on the post above)."), "offset": vs(0, "across the line."), "w": vs(0.1, "\".1\"."), "mirror": True, "c": RED},
    {"t": "hashes", "axis": "h", "from": vs(16.5, "the black scale beyond 16."), "to": vs(27.5, "the last half-minute hash before 28."), "every": vs(1, "\".5\": half a minute between two neighboring hashes on the black scale; these are the half minutes, one a minute."), "length": vscale(0.4, "the half-minute hashes, one side of the line."), "offset": vscale(0.2, "the half-minute hashes hang below the main line."), "w": vs(0.1, "\".1\"."), "mirror": True, "c": INK},
    {"t": "hashes", "axis": "h", "from": vs(17, "the odd minutes of the black scale."), "to": vs(27, "the last odd minute."), "every": vs(2, "every other minute."), "length": vscale(0.5, "the odd-minute hashes, one side."), "offset": vscale(0.25, "below the line."), "w": vs(0.1, "\".1\"."), "mirror": True, "c": INK},
    {"t": "hashes", "axis": "h", "from": vs(18, "18, 22 and 26."), "to": vs(26, "the last."), "every": vs(4, "every 4 minutes."), "length": vs(0.75, "\".75\": the hash at the even minutes between the numbered ones (marked on the post above)."), "offset": vs(0.375, "below the line, its foot on it."), "w": vs(0.1, "\".1\"."), "mirror": True, "c": INK},
    {"t": "hashes", "axis": "h", "from": vs(20, "the numbered black hashes, 20, 24, 28."), "to": vs(28, "the last numbered hash."), "every": vs(4, "numbered every 4."), "length": vs(1.5, "\"1.5\": the numbered hash on the black scale (marked at 28 on the post above)."), "offset": vs(0, "across the line."), "w": vs(0.1, "\".1\"."), "mirror": True, "c": INK},
    {"t": "labels", "axis": "h", "from": vs(4, "the numbers 4, 8 ... 28 above the main line."), "to": vs(28, "the last number, 28."), "every": vs(4, "numbered every 4 minutes."), "h": {"value": 0.9, "estimate": "the sheet prints no size for its numbers; on its drawing a number stands about 0.9 minute high (17 pixels at 19.75 to the minute)."}, "offset": {"value": -1.4, "estimate": "the numbers stand above the main line, their middle about 1.4 minutes above it on the sheet's drawing."}, "mirror": True, "c": INK},
    # the post above: red, hashed every minute to 16; black, hashed every half minute to 28.5; then the fine line to the edge
    {"t": "line", "axis": "v", "from": vs(0, "the post starts at the center."), "to": vs(28.5, "the hashed post above ends level with the main line's scale, \"28.5\"."), "w": vs(0.1, "\".1\"."), "dir": "up", "c": RED, "redTo": vs(16, "red to the hash numbered 16.")},
    {"t": "line", "axis": "v", "from": vs(28.5, "where the scale above ends."), "to": {"value": 400, "estimate": "to the edge of the view."}, "w": vs(0.1, "\".1\": the fine line above the scale, marked at 12 o'clock."), "dir": "up", "c": INK},
    {"t": "hashes", "axis": "v", "from": vs(1, "a hash every minute up the red post."), "to": vs(15, "the last unnumbered red minute."), "every": vs(1, "every minute."), "length": vs(0.5, "\".5\": the minute hash on the red post, across it."), "offset": vs(0, "across the post."), "w": vs(0.1, "\".1\"."), "dir": "up", "c": RED, "skipEvery": vs(4, "the numbered minutes carry the long hash instead.")},
    {"t": "hashes", "axis": "v", "from": vs(4, "4, 8, 12, 16."), "to": vs(16, "the last."), "every": vs(4, "every 4."), "length": vs(1.25, "\"1.25\": the numbered hash at 16, and so at each numbered minute."), "offset": vs(0, "across."), "w": vs(0.1, "\".1\"."), "dir": "up", "c": RED},
    {"t": "hashes", "axis": "v", "from": vs(16.5, "the black scale above 16."), "to": vs(27.5, "the last half minute below 28."), "every": vs(1, "every minute, at the half minutes."), "length": vscale(0.4, "the half-minute hashes stand to the left of the post."), "offset": vscale(-0.2, "to the left."), "w": vs(0.1, "\".1\"."), "dir": "up", "c": INK},
    {"t": "hashes", "axis": "v", "from": vs(17, "odd minutes."), "to": vs(27, "the last."), "every": vs(2, "every other minute."), "length": vscale(0.5, "the odd-minute hashes stand to the right of the post."), "offset": vscale(0.25, "to the right."), "w": vs(0.1, "\".1\"."), "dir": "up", "c": INK},
    {"t": "hashes", "axis": "v", "from": vs(18, "18, 22, 26."), "to": vs(26, "the last."), "every": vs(4, "every 4."), "length": vs(0.75, "\".75\": the hash at the even minutes between the numbered ones, to the right of the post."), "offset": vs(0.375, "to the right."), "w": vs(0.1, "\".1\"."), "dir": "up", "c": INK},
    {"t": "hashes", "axis": "v", "from": vs(20, "20, 24, 28."), "to": vs(28, "the last, the bar at the top of the scale."), "every": vs(4, "every 4."), "length": vs(1.5, "\"1.5\": the bar at 28 at the top of the scale, and so at 20 and 24."), "offset": vs(0, "across."), "w": vs(0.1, "\".1\"."), "dir": "up", "c": INK},
    {"t": "labels", "axis": "v", "from": vs(4, "the numbers 4, 8, 12, 16 beside the red post."), "to": vs(16, "the last number on the post above."), "every": vs(4, "every 4."), "h": {"value": 0.9, "estimate": "as the main line's numbers."}, "offset": {"value": 1.4, "estimate": "to the right of the post, as drawn on the sheet."}, "dir": "up", "c": INK},
    # the post below: red and hashed every minute to 36, then black to 38, then the fine line to the edge
    {"t": "line", "axis": "v", "from": vs(0, "from the center."), "to": vs(38, "\"38\": from the main line to the end of the post's scale below."), "w": vs(0.1, "\".1\"."), "dir": "down", "c": RED, "redTo": vscale(36, "the red part ends at the last row, 36.")},
    {"t": "line", "axis": "v", "from": vs(38, "where the scale below ends."), "to": {"value": 400, "estimate": "to the edge of the view."}, "w": {"value": 0.2, "estimate": "the sheet marks the outer line's width at 9 o'clock (\".2\") and not at 6 o'clock; the post below is drawn as that line."}, "dir": "down", "c": INK},
    {"t": "hashes", "axis": "v", "from": vs(1, "a hash every minute down the red post."), "to": vs(35, "the last unnumbered minute above 36."), "every": vs(1, "every minute."), "length": vs(0.5, "\".5\": the minute hash, as on the post above."), "offset": vs(0, "across."), "w": vs(0.1, "\".1\"."), "dir": "down", "c": RED, "skipEvery": vs(4, "the rows of dots stand at every 4 minutes.")},
]

# rows of dots, every 4 minutes from 4 to 36: a dot every minute, the large dot at every 4
V_ROW_HALF = {4: 8, 8: 12, 12: 12, 16: 16, 20: 16, 24: 20, 28: 20, 32: 24, 36: 24}
for y, half in V_ROW_HALF.items():
    vortex_parts.append({"t": "dots", "y": vs(y, "a row of dots at %d minutes down, numbered %d at both ends." % (y, y)),
        "half": vscale(half, "the row numbered %d runs %d minutes either side of the post." % (y, half)),
        "every": vs(1, "a dot every minute along the row (the rows' spacing matches the main line's hashes above them)."),
        "d": vs(0.15, "\".15\": the small dots."), "boldEvery": vs(4, "the large dots stand at every 4 minutes along the row."),
        "boldD": vs(0.3, "\".3\": the large dots."), "c": INK,
        "label": {"h": {"value": 0.9, "estimate": "as the main line's numbers."}, "gap": {"value": 1.6, "estimate": "the numbers stand about 1.6 minutes beyond the last dot on the sheet's drawing."}}})
vortex_parts.append({"t": "hashes", "axis": "v", "from": vs(4, "each row's mark on the post below."), "to": vs(36, "the last row."), "every": vs(4, "every 4 minutes, at the rows."), "length": vs(1.25, "\"1.25\": the numbered hash, carried by the post at each row."), "offset": vs(0, "across."), "w": vs(0.1, "\".1\"."), "dir": "down", "c": RED})

vortex = {
    "name": "Vortex Razor HD Gen III 6-36x56, first focal plane, EBR-7D MOA",
    "kind": "scope",
    "model": "Vortex Razor HD Gen III 6-36x56 FFP, EBR-7D MOA reticle, part RZR-63601 (the 34 mm tube; Vortex's page lists the scope as RZR-63600 with the reticle chosen, RZR-63601 the EBR-7D MOA). The brief's leads (quarter-minute clicks, 25 minutes a turn, 120 minutes of elevation, a view 20.5 to 3.5 feet wide) match the maker's page.",
    "collection": True,
    "clickMoa": vp(0.25, "\"Adjustment Graduation: 1/4 MOA\"."),
    "windageClickMoa": vp(0.25, "\"Adjustment Graduation: 1/4 MOA\", the same for both turrets."),
    "clicks": vp(240, "\"Max Elevation Adjustment: 120 MOA\": 60 each way from the middle, 240 quarter-minute clicks."),
    "windageClicks": vp(105, "\"Max Windage Adjustment: 52.5 MOA\": 26.25 each way, 105 quarter-minute clicks."),
    "zoom": {"low": vp(6, "6-36x56."), "high": vp(36, "6-36x56, the top of the zoom.")},
    "fovFtAt100": {"low": vp(20.5, "\"Field of View: 20.5' - 3.5' @ 100 yds\", at 6x."), "high": vp(3.5, "the same line, at 36x.")},
    "tubeMm": vp(34, "\"Tube Size: 34mm\"."),
    "reticle": {
        "kind": "drawn",
        "focalPlane": "first",
        "about": "The EBR-7D MOA: a fine crosshair with a center dot; the main line hashed every minute in red out to 16, numbered every 4, then every half minute in black to 28.5; the post above the same to 28.5; below, nine rows of dots every 4 minutes to 36, a dot every minute and a large one every 4, the rows widening downward; the post below hashed every minute to 38. Every mark from Vortex's subtension page; the marks the page draws but gives no figure for (the hashes at 2, 6, 10 and 14, the half-minute hashes, how wide each row runs, the numbers' size) read by scale on its drawing or estimated, each figure saying which.",
        "parts": vortex_parts,
    },
    "mount": {
        "name": "Vortex Precision Extended Cantilever Mount, 34 mm (CM-534)",
        "fits": ["picatinny"],
        "centerOverRailIn": {"value": 1.574, "source": {"url": V_MOUNT, "read": READ, "note": "the maker's page, read directly this session: \"Center Scope Height | 1.574\"\" and \"positions the center of the riflescope tube at a height of 1.574” (40mm) from the base\"; \"Tube Size | 34mm\"."}},
    },
    "adjustWords": "The turrets: elevation on top (with its zero stop), windage on the right, a quarter minute of angle a click, 25 minutes a turn.",
}

# ---- Nightforce ----------------------------------------------------------------------------------------------
N_PAGE = "https://www.nightforceoptics.com/riflescopes/atacr/atacr-7-35x56-f1"
N_SHEET = "https://www.nightforceoptics.com/content/files/downloads/0323_NF_MOAXT_Reticle-Sheet.pdf"
N_RET = "https://www.nightforceoptics.com/reticles/moa-xt"
N_MOUNT = "https://www.nightforceoptics.com/riflescope-accessories/mounts/x-treme-duty-ultralite-unimount-titanium-alloy"
N_CONV = "https://www.scheels.com/p/4747-A221/"

def np_(value, note):
    return {"value": value, "source": {"url": N_PAGE, "read": READ, "note": "the maker's page for the ATACR 7-35x56mm F1, read directly this session, \"Additional Information\": " + note}}

NS_INTRO = ("Nightforce's sheet \"Reticle MOA-XT\" (REV 0323), from the maker's downloads page, \"Available in: ATACR 7-35x56 F1 ...\", "
            "its table \"Reticle Subtensions\" read as text and its drawing as a picture (\"Reticle not to scale\"): ")

def ns(value, note):
    return {"value": value, "source": {"url": N_SHEET, "read": READ, "note": NS_INTRO + note}}

def npos(value, note):
    return {"value": value, "source": {"url": N_SHEET, "read": READ, "note": NS_INTRO + note + " A position read from the numbers printed on the drawing, which the sheet's \"not to scale\" does not change."}}

def nscale(value, note):
    return {"value": value, "estimate": "Nightforce's MOA-XT sheet (" + N_SHEET + ", read " + READ + ") gives no figure for this and says its drawing is not to scale; read against the drawing's own numbered marks: " + note}

nf_parts = [
    {"t": "dot", "d": ns(0.16, "\"B  ∅ 0.16MOA\": the floating center dot.")},
    {"t": "line", "axis": "h", "from": nscale(0.5, "the main line stops short of the center dot, about half a minute either side."), "to": npos(28, "the main line's numbers run to 28 at each end."), "w": ns(0.13, "\"A  0.13MOA\": the line's width (marked on the post above)."), "mirror": True, "c": RED},
    {"t": "hashes", "axis": "h", "from": npos(1, "\"E  1.0MOA\": a hash every minute."), "to": npos(27, "the last odd minute."), "every": ns(2, "\"E  1.0MOA\" between hashes: the odd ones every 2."), "length": ns(0.5, "\"C  0.5MOA\": the short hash."), "offset": nscale(0.25, "the odd-minute hashes hang below the line."), "w": ns(0.13, "\"A\"."), "mirror": True, "c": RED},
    {"t": "hashes", "axis": "h", "from": npos(2, "2, 6, 10 ... 26."), "to": npos(26, "the last."), "every": npos(4, "every 4 from 2."), "length": nscale(1.0, "the even hashes between the numbered ones cross the line, about twice the short hash."), "offset": nscale(0, "across."), "w": ns(0.13, "\"A\"."), "mirror": True, "c": RED},
    {"t": "hashes", "axis": "h", "from": npos(4, "4, 8 ... 28."), "to": npos(28, "the end of the line."), "every": npos(4, "every 4."), "length": ns(2.0, "\"D  2.0MOA\": the long hash."), "offset": nscale(0, "across."), "w": ns(0.13, "\"A\"."), "mirror": True, "c": RED},
    {"t": "labels", "axis": "h", "from": npos(2, "the numbers on the main line, every 2 minutes from 2."), "to": npos(28, "to 28."), "every": npos(2, "\"labels every 2 MOA\" (the maker's reticle page)."), "h": ns(0.51, "\"K  0.51MOA\": the small numbers (2, 6, 10 ...)."), "hBig": ns(0.61, "\"L  0.61MOA\": the large numbers (4, 8, 12 ...)."), "bigEvery": npos(4, "the large numbers stand at every 4."), "offset": nscale(-1.9, "above the main line, clear of the long hashes."), "mirror": True, "c": INK},
    {"t": "post", "side": "h", "from": nscale(29, "the heavy posts' points stand about one minute beyond 28."), "w": ns(2.0, "\"M  2.0MOA\": the heavy post's thickness."), "tip": nscale(2, "the post's point, about two minutes long."), "c": INK},
    {"t": "line", "axis": "v", "from": nscale(0.5, "the post above stops short of the center dot."), "to": npos(12, "the post above ends at its bar numbered 12."), "w": ns(0.13, "\"A  0.13MOA\": the post's width."), "dir": "up", "c": RED},
    {"t": "hashes", "axis": "v", "from": npos(1, "every minute up the post."), "to": npos(11, "the last below 12."), "every": npos(1, "every minute."), "length": ns(1.0, "\"F  1.0MOA\": the hash beside the post."), "offset": nscale(-0.5, "to the left of the post."), "w": ns(0.13, "\"A\"."), "dir": "up", "c": RED, "skipEvery": npos(4, "a dashed bar at every 4.")},
    {"t": "hashes", "axis": "v", "from": npos(4, "4 and 8."), "to": npos(12, "12, the bar at the top."), "every": npos(4, "every 4."), "length": ns(2.0, "\"D  2.0MOA\": the bars across the post at 4, 8 and 12."), "offset": nscale(0, "across."), "w": ns(0.13, "\"A\"."), "dir": "up", "c": RED},
    {"t": "labels", "axis": "v", "from": npos(4, "the numbers 4 to 12 beside the post above."), "to": npos(12, "to 12."), "every": npos(2, "every 2."), "h": ns(0.51, "\"K  0.51MOA\"."), "offset": nscale(-1.6, "to the left of the post."), "dir": "up", "c": INK},
    {"t": "line", "axis": "v", "from": nscale(0.5, "the post below stops short of the center dot."), "to": npos(106, "the grid's numbers run to 106 at the bottom of the sheet's full drawing."), "w": ns(0.13, "\"A\"."), "dir": "down", "c": RED},
    {"t": "hashes", "axis": "v", "from": npos(1, "every minute down the post."), "to": npos(105, "the last."), "every": npos(1, "every minute."), "length": ns(1.0, "\"F  1.0MOA\": the hash beside the post."), "offset": nscale(0.5, "to the right of the post."), "w": ns(0.13, "\"A\"."), "dir": "down", "c": RED, "skipEvery": npos(4, "a dashed bar at every 4.")},
    {"t": "hashes", "axis": "v", "from": npos(4, "every row numbered in large type."), "to": npos(104, "the last."), "every": npos(4, "every 4."), "length": ns(2.0, "\"D  2.0MOA\": the bars across the post at each large-numbered row."), "offset": nscale(0, "across."), "w": ns(0.13, "\"A\"."), "dir": "down", "c": RED},
]

def nf_half(y):
    if y == 2 or y == 6: return 10
    if y == 4: return 11
    if y <= 16: return 12
    if y == 18: return 14
    return 16

for y in range(2, 107, 2):
    big = y % 4 == 0
    nf_parts.append({"t": "dots", "y": npos(y, "a row of dots %d minutes down, numbered %d at both ends." % (y, y)),
        "half": nscale(nf_half(y), "the row numbered %d runs about %d minutes either side of the post." % (y, nf_half(y))),
        "every": npos(1 if big else 2, "a dot every minute on the rows numbered in large type, every 2 minutes on the rows between." if big else "a dot every 2 minutes on the rows numbered in small type."),
        "d": ns(0.16, "\"H  ∅ 0.16MOA\": the small dots."),
        "boldEvery": npos(4, "\"a bold dot every 4 MOA\" (the maker's reticle page)."),
        "boldD": ns(0.25, "\"G  ∅ 0.25MOA\": the bold dots.") if big else ns(0.16, "\"H\": the rows in small type carry no bold dots."),
        "c": INK,
        "label": {"h": ns(1.22, "\"I  1.22MOA\": the large row numbers.") if big else ns(0.51, "\"J  0.51MOA\": the small row numbers."),
                  "gap": nscale(1.0, "the numbers stand about a minute beyond the row's last dot.")}})

nightforce = {
    "name": "Nightforce ATACR 7-35x56 F1, first focal plane, MOA-XT",
    "kind": "scope",
    "model": "Nightforce ATACR 7-35x56mm F1 with the MOA-XT reticle and quarter-minute turrets. The brief left the choice between MOAR and MOA-XT: the MOA-XT is recorded because Nightforce's MOA-XT sheet names this scope (\"Available in: ATACR 7-35x56 F1\") and gives its figures, while neither MOAR sheet lists the 7-35 (the first-focal-plane MOAR sheet of 2017 gives line widths for the 4-16 and 5-25 only), so the MOAR's lines on this scope have no figure. Not the MOAR-T, which in this scope is the second-focal-plane F2. Part number: not read (the maker's page lists the reticles without part numbers).",
    "collection": True,
    "clickMoa": np_(0.25, "\"Click Value: .250 MOA or .1 MRAD\" (the MOA model)."),
    "windageClickMoa": np_(0.25, "\"Click Value: .250 MOA\", both turrets."),
    "clicks": np_(200, "\"Internal Adjustment Range: E: 100 MOA/29 MRAD\": 50 each way from the middle, 200 quarter-minute clicks."),
    "windageClicks": np_(120, "\"W: 60 MOA/17 MRAD\": 30 each way, 120 quarter-minute clicks."),
    "zoom": {"low": np_(7, "\"Magnification Range: 7-35x\"."), "high": np_(35, "the top of the zoom.")},
    "fovFtAt100": {"low": np_(15.0, "\"Field of View (@100 yd/m): 7x: 15.0 ft/5.0 m\"."), "high": np_(3.4, "\"35x: 3.4 ft/1.1 m\".")},
    "tubeMm": np_(34, "\"Body Tube Diameter: 34 mm\"."),
    "reticle": {
        "kind": "drawn",
        "focalPlane": "first",
        "about": "The MOA-XT: a floating center dot; a red main line hashed every minute, numbered every 2 to 28, ending in heavy posts at 3 and 9 o'clock; a short post above to 12; below, a grid of rows every 2 minutes to 106, the rows numbered in large type every 4 with a dot every minute and a bold dot every 4, the rows between with a dot every 2 minutes. Every width, dot and number size from Nightforce's MOA-XT sheet; positions from its printed numbers; what the sheet leaves unmarked (how wide each row runs, where the heavy posts begin, which side a hash hangs) read against the drawing and marked as estimates.",
        "parts": nf_parts,
    },
    "mount": {
        "name": "Nightforce X-Treme Duty Ultralite Unimount, 34 mm, 1.5 in",
        "fits": ["picatinny"],
        "centerOverRailIn": {"value": 1.5, "source": {"url": N_MOUNT, "read": READ, "note": "the maker's page, read directly this session: \"Height: ... 1.125\" | 1.375\" | 1.5\" | 1.44\"\" and \"Diameter: ... 30mm | 34mm\"; \"added security on MIL-STD 1913 rails\". The 1.5 inch height is taken (the 56 mm objective needs the taller mounts). The maker's page does not say what the height is measured to; a retailer's listing of a Nightforce Unimount (" + N_CONV + ") gives \"Height (from top of rail to center of rings)\", the convention used here."}},
    },
    "adjustWords": "The turrets: elevation on top (with its ZeroStop), windage on the right, a quarter minute of angle a click.",
}


def main(path):
    text = open(path, encoding="utf8").read()
    data = json.loads(text)
    for k in ("vortex-razor-6-36", "nightforce-atacr-7-35-f1"):
        if k in data:
            raise SystemExit("already there: " + k)
    # the Leupold record's end in the file's own text: the key after it
    keys = list(data.keys())
    after = keys[keys.index("leupold-mark5hd-5-25") + 1] if keys.index("leupold-mark5hd-5-25") + 1 < len(keys) else None
    def block(key, obj):
        body = json.dumps(obj, indent=1, ensure_ascii=False)
        body = "\n".join((" " + line) if i else line for i, line in enumerate(body.split("\n")))
        return ' "%s": %s' % (key, body)
    new = block("vortex-razor-6-36", vortex) + ",\n" + block("nightforce-atacr-7-35-f1", nightforce)
    if after:
        marker = '\n "%s": ' % after
        i = text.index(marker)
        text = text[:i + 1] + new + ",\n" + text[i + 1:]
    else:
        i = text.rstrip().rindex("}")
        text = text[:i].rstrip() + ",\n" + new + "\n}\n"
    json.loads(text)
    open(path, "w", encoding="utf8").write(text)
    print("written; after key:", after)


if __name__ == "__main__":
    main(sys.argv[1])
