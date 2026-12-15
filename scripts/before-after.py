#!/usr/bin/env python3
# range-day-thirty-five: one picture of a rifle's before and after, side by side, for each state: the close crops gun-looks.mjs
# saves, labeled in plain words, so a person can judge the drawing on a phone.
#   python3 scripts/before-after.py <dir> <rifle-id> <rifle name>
import sys
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

d, rid, name = Path(sys.argv[1]), sys.argv[2], sys.argv[3]
WORDS = {'bench': 'On the bench, head up', 'lean': 'In the shoulder', 'match': 'The match, gun up'}
rows = [s for s in ('bench', 'lean', 'match') if (d / f'{rid}-{s}-before-close.png').exists() and (d / f'{rid}-{s}-after-close.png').exists()]
ims = [[Image.open(d / f'{rid}-{s}-{t}-close.png').convert('RGB') for t in ('before', 'after')] for s in rows]
W = max(a.width for a, _ in ims)
font = ImageFont.load_default(size=28)
pad, head = 16, 46
H = sum(head + max(a.height, b.height) + pad for a, b in ims) + head
out = Image.new('RGB', (W * 2 + pad * 3, H), (245, 243, 238))
g = ImageDraw.Draw(out)
g.text((pad, 8), name, fill=(30, 30, 30), font=font)
y = head
for s, (a, b) in zip(rows, ims):
    g.text((pad, y + 6), f'{WORDS[s]}: before', fill=(90, 90, 90), font=font)
    g.text((W + pad * 2, y + 6), 'after', fill=(140, 40, 20), font=font)
    y += head
    out.paste(a, (pad, y)); out.paste(b, (W + pad * 2, y))
    y += max(a.height, b.height) + pad
out.save(d / f'{rid}-before-after.png')
print(d / f'{rid}-before-after.png')
