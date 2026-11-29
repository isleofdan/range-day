#!/usr/bin/env python3
"""range-day-twenty-two: builds the Zero Compromise Optic ZC527 5-27x56 (MOA) collection record, its reticle a
'drawn' kind, and splices it into data/sights.json after the Nightforce record.
Usage: python3 scripts/make-zco-twenty-two.py data/sights.json MOUNT.json
MOUNT.json holds the mount: {"name": ..., "fits": ["picatinny"], "centerOverRailIn": {value, source|estimate}}."""
import json, sys

READ = "2026-11-29"
PAGE = "https://www.zcompoptic.com/en-us/products/sport-le-mil/zc527-en"
SHEET = "https://www.zcompoptic.com/images/downloads/Reticle%20MOA%20ENG.pdf"
DS_NOTE = ("ZCO's datasheet \"ZC527 0.250MOA DATASHEET\" (file ZC527_0250MOA_Datasheet_ENG_web.pdf, 2023, the \"Download Datasheet "
           "MOA\" of the maker's ZC527 page), downloaded by Dan and attached to the session, read as text: ")
RS_NOTE = ("ZCO's sheet \"RETICLE: MOA\" (Reticle MOA ENG.pdf, linked from the maker's downloads), downloaded by Dan and attached to "
           "the session; its table row \"527 + 420 MOA\" read as text and its drawing as a picture: ")


def ds(value, note):
    return {"value": value, "source": {"url": PAGE, "read": READ, "note": DS_NOTE + note}}


def rs(value, note):
    return {"value": value, "source": {"url": SHEET, "read": READ, "note": RS_NOTE + note}}


def rscale(value, note):
    return {"value": value, "source": {"url": SHEET, "read": READ, "note": RS_NOTE + note + " Read by scale on the sheet's drawing, rendered at 400 dots per inch, where one minute of angle is 22.33 pixels between its numbered hashes (24 minutes = 536 pixels); the sheet prints no figure for it."}}


RED, INK = "red", "ink"
W = lambda: rs(0.117, "\"LINE THICKNESS 0.117\".")
parts = [
    {"t": "dot", "d": rs(0.124, "\"CENTER DOT 0.124\"; \"Our floating dot is sized at 0.124 MOA diameter\".")},
    {"t": "line", "axis": "h", "from": rs(0.5, "\"A 0.5\": the open space between the floating dot and the start of each line."), "to": rs(24, "the main line's numbers run to 24, where the heavy posts begin."), "w": W(), "mirror": True, "c": RED},
    {"t": "hashes", "axis": "h", "from": rs(1, "\"F 1\": a hash every minute."), "to": rs(23, "the last odd minute before 24."), "every": rs(2, "\"F 1\" between hashes: the odd ones, every other minute."), "length": rs(0.5, "\"B 0.5\": the odd-minute hash, \"only extend a short distance below\"."), "offset": rs(0.25, "below the line, its foot on it: \"the odd number MOA increments only extend a short distance below\"."), "w": W(), "mirror": True, "c": RED},
    {"t": "hashes", "axis": "h", "from": rs(2, "the even minutes."), "to": rs(24, "to 24."), "every": rs(2, "\"G 2\": two minutes between even hashes."), "length": rs(2, "\"C 2\": the even-minute hash, \"extending above and below the horizontal crosshair\"."), "offset": rs(0, "across the line, as much above as below."), "w": W(), "mirror": True, "c": RED},
    {"t": "labels", "axis": "h", "from": rs(6, "the numbers 6, 12, 18, 24 above the main line."), "to": rs(24, "to 24."), "every": rs(6, "\"Wind and elevation hold numbers are given every 6 MOA\"."), "h": rscale(0.8, "the numbers stand about 0.8 minute high."), "offset": rscale(-2.2, "above the line, clear of the even hashes."), "mirror": True, "c": INK},
    {"t": "post", "side": "h", "from": rscale(24.3, "the heavy posts at 3 and 9 o'clock begin just beyond 24."), "w": rscale(1.0, "the heavy posts, about one minute thick."), "tip": rscale(0.6, "the posts' points."), "c": INK},
    {"t": "line", "axis": "v", "from": rs(0.5, "\"A 0.5\": the open space above the dot."), "to": rscale(24, "the hashed post above runs to 24, where the heavy post begins."), "w": W(), "dir": "up", "c": RED},
    {"t": "hashes", "axis": "v", "from": rs(1, "every minute."), "to": rscale(23, "the last odd minute above."), "every": rs(2, "the odd minutes."), "length": rs(1, "\"D 1\": the odd hash on the vertical, \"only extend one-half MOA to each side\"."), "offset": rs(0, "across."), "w": W(), "dir": "up", "c": RED},
    {"t": "hashes", "axis": "v", "from": rs(2, "the even minutes."), "to": rscale(24, "to 24."), "every": rs(2, "every 2."), "length": rs(2, "\"E 2\": the even hash on the vertical, \"extend left and right of the vertical by one MOA to each side\"."), "offset": rs(0, "across."), "w": W(), "dir": "up", "c": RED},
    {"t": "labels", "axis": "v", "from": rs(10, "the numbers 10 and 20 printed left of the post above."), "to": rs(20, "to 20."), "every": rs(10, "every 10 above the center, as printed."), "h": rscale(0.8, "as the main line's numbers."), "offset": rscale(-2.2, "to the left of the post."), "dir": "up", "c": INK},
    {"t": "line", "axis": "v", "from": rs(0.5, "\"A 0.5\"."), "to": rs(42, "\"The vertical crosshair extends down to 42 MOA\"."), "w": W(), "dir": "down", "c": RED},
    {"t": "hashes", "axis": "v", "from": rs(1, "every minute."), "to": rs(41, "the last odd minute above 42."), "every": rs(2, "the odd minutes."), "length": rs(1, "\"D 1\"."), "offset": rs(0, "across."), "w": W(), "dir": "down", "c": RED},
    {"t": "hashes", "axis": "v", "from": rs(2, "the even minutes."), "to": rs(42, "to 42."), "every": rs(2, "every 2."), "length": rs(2, "\"E 2\"."), "offset": rs(0, "across."), "w": W(), "dir": "down", "c": RED},
    {"t": "labels", "axis": "v", "from": rs(6, "the numbers 6, 12 ... 42 left of the post below."), "to": rs(42, "to 42."), "every": rs(6, "\"every 6 MOA\"."), "h": rscale(0.8, "as the main line's numbers."), "offset": rscale(-2.2, "to the left of the post."), "dir": "down", "c": INK},
    {"t": "line", "axis": "v", "from": rscale(24.3, "the heavy post above begins just beyond 24."), "to": {"value": 400, "estimate": "to the edge of the view."}, "w": rscale(1.0, "about one minute thick."), "dir": "up", "c": INK},
    {"t": "line", "axis": "v", "from": rscale(42.3, "the heavy post below begins just beyond 42."), "to": {"value": 400, "estimate": "to the edge of the view."}, "w": rscale(1.0, "about one minute thick."), "dir": "down", "c": INK},
]

zco = {
    "name": "Zero Compromise Optic ZC527 5-27x56, first focal plane, MOA",
    "kind": "scope",
    "model": "Zero Compromise Optic ZC527 5-27x56, the quarter-minute model (datasheet \"ZC527 0.250MOA\"), with ZCO's MOA reticle (its sheet's row \"527 + 420 MOA\"). The MOA version the brief asked for; no fall-back to the MPCT1 mil reticle was needed.",
    "collection": True,
    "clickMoa": ds(0.25, "\"Click value MOA /100m 0.250\"."),
    "windageClickMoa": ds(0.25, "\"Click value MOA /100m 0.250\", both turrets."),
    "clicks": ds(240, "\"Elevation adjustment MOA /100m 120\": 60 each way from the middle, 240 quarter-minute clicks."),
    "windageClicks": ds(136, "\"Windage adjustment MOA /100m 68\": 34 each way, 136 quarter-minute clicks."),
    "zoom": {"low": ds(5, "\"Magnification 5-27\"."), "high": ds(27, "the top of the zoom.")},
    "fovFtAt100": {"low": ds(21, "\"Field of view (ft/100Yds.) 21-4.5\", at 5x."), "high": ds(4.5, "the same line, at 27x.")},
    "tubeMm": ds(36, "\"Main tube diameter (mm) 36 mm\"."),
    "reticle": {
        "kind": "drawn",
        "focalPlane": "first",
        "about": "ZCO's MOA reticle: a floating center dot; red lines hashed every minute, the even minutes long and across, the odd short (below the main line, either side of the post); numbers every 6; heavy black posts beyond 24 at 3, 9 and 12 o'clock and beyond 42 at 6 o'clock. Every width and hash from ZCO's sheet; the posts' thickness and the numbers' size read by scale on its drawing.",
        "parts": parts,
    },
    "adjustWords": "The turrets: elevation on top and windage on the right, both locking, a quarter minute of angle a click, turning counterclockwise.",
}


def main(path, mount_path):
    zco["mount"] = json.load(open(mount_path))
    text = open(path, encoding="utf8").read()
    data = json.loads(text)
    if "zco-zc527-5-27" in data:
        raise SystemExit("already there")
    keys = list(data.keys())
    after = keys[keys.index("nightforce-atacr-7-35-f1") + 1] if keys.index("nightforce-atacr-7-35-f1") + 1 < len(keys) else None
    body = json.dumps(zco, indent=1, ensure_ascii=False)
    body = "\n".join((" " + line) if i else line for i, line in enumerate(body.split("\n")))
    block = ' "zco-zc527-5-27": ' + body
    if after:
        i = text.index('\n "%s": ' % after)
        text = text[:i + 1] + block + ",\n" + text[i + 1:]
    else:
        i = text.rstrip().rindex("}")
        text = text[:i].rstrip() + ",\n" + block + "\n}\n"
    json.loads(text)
    open(path, "w", encoding="utf8").write(text)
    print("written")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
