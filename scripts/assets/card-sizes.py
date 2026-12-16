#!/usr/bin/env python3
"""Small copies of the list cards for responsive images.

static/cards/{Base}.webp and static/cards/tm/{Base}.webp (600x800, from
card-thumbs.py) are shown in roster tiles about 110-190 CSS px wide, so the
site offers a 300x400 copy in static/cards/sm/ (same sub-path) through srcset
and lets the browser pick the full card only on dense, wide screens.

    python3 -I scripts/assets/card-sizes.py
"""
import glob
import os

from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
CARDS = os.path.join(ROOT, 'static', 'cards')
SM = (300, 400)


def main():
    total = 0
    for path in sorted(glob.glob(os.path.join(CARDS, '*.webp')) + glob.glob(os.path.join(CARDS, 'tm', '*.webp'))):
        rel = os.path.relpath(path, CARDS)
        out = os.path.join(CARDS, 'sm', rel)
        os.makedirs(os.path.dirname(out), exist_ok=True)
        im = Image.open(path).convert('RGBA').resize(SM, Image.LANCZOS)
        im.save(out, 'WEBP', quality=82, method=6)
        total += os.path.getsize(out)
    print('small cards:', total, 'bytes')


if __name__ == '__main__':
    main()
