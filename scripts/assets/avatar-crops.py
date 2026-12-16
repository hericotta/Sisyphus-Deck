#!/usr/bin/env python3
"""Bake round-avatar crops from full-size art.

Every entry of avatarFaces in data/assets/card-focus.json (a face box cx, cy, s
as fractions of its art) is cut here instead of in the browser: the face box
becomes 60% of a SIZE x SIZE square, centred across and 60% down, the framing
/customization uses. The site then loads the small file
(static/cards/avatar/{group}-{Base}.webp) rather than a 600x800 card or a
multi-MB CG.

The art is the entry's `src` (full art on R2) when it has one, else the repo
card crop (group card / tidemarkCard) or the Affinity CG on R2 (favorCg).

    python3 -I scripts/assets/avatar-crops.py
"""
import io
import json
import os
import subprocess

from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'static', 'cards', 'avatar')
SIZE, FACE, CY = 160, 0.6, 0.6
R2 = 'https://pub-c8b63c2a5d9646dbafb27caeb7e4dccc.r2.dev/'
LOCAL = {'card': 'static/cards/{}.webp', 'tidemarkCard': 'static/cards/tm/{}.webp'}


def main():
    faces = json.load(open(os.path.join(ROOT, 'data', 'assets', 'card-focus.json')))['avatarFaces']
    os.makedirs(OUT, exist_ok=True)
    for group, entries in faces.items():
        if not isinstance(entries, dict):
            continue
        for base, box in entries.items():
            src = box.get('src') or (R2 + f'{base}_FavorCG_HQ.png' if group == 'favorCg' else None)
            if src:
                raw = subprocess.run(['curl', '-sS', '--fail', '-m', '180', src], capture_output=True, check=True).stdout
                im = Image.open(io.BytesIO(raw)).convert('RGBA')
            else:
                im = Image.open(os.path.join(ROOT, LOCAL[group].format(base))).convert('RGBA')
            scale = FACE * SIZE / (box['s'] * im.width)
            im = im.resize((max(1, round(im.width * scale)), max(1, round(im.height * scale))), Image.LANCZOS)
            out = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
            out.paste(im, (round(SIZE / 2 - box['cx'] * im.width), round(SIZE * CY - box['cy'] * im.height)), im)
            path = os.path.join(OUT, f'{group}-{base}.webp')
            out.save(path, 'WEBP', quality=86, method=6)
            print(path, os.path.getsize(path))


if __name__ == '__main__':
    main()
