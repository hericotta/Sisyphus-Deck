#!/usr/bin/env python3
"""Bake round-avatar crops from full-size art.

Entries of avatarFaces in data/assets/card-focus.json that carry `src` (the
original art on R2) with `w`, `h` and a face box (cx, cy, s as fractions of the
art) are cut here instead of in the browser: the face box becomes 60% of a
256x256 square, centred across and 60% down, the framing /customization uses.
The site then loads the small file (static/cards/avatar/{group}-{Base}.webp)
rather than the full art.

    python3 -I scripts/assets/avatar-crops.py
"""
import io
import json
import os
import subprocess

from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
OUT = os.path.join(ROOT, 'static', 'cards', 'avatar')
SIZE, FACE, CY = 256, 0.6, 0.6


def main():
    faces = json.load(open(os.path.join(ROOT, 'data', 'assets', 'card-focus.json')))['avatarFaces']
    os.makedirs(OUT, exist_ok=True)
    for group, entries in faces.items():
        if not isinstance(entries, dict):
            continue
        for base, box in entries.items():
            if 'src' not in box:
                continue
            raw = subprocess.run(['curl', '-sS', '--fail', '-m', '180', box['src']], capture_output=True, check=True).stdout
            im = Image.open(io.BytesIO(raw)).convert('RGBA')
            scale = FACE * SIZE / (box['s'] * im.width)
            im = im.resize((max(1, round(im.width * scale)), max(1, round(im.height * scale))), Image.LANCZOS)
            out = Image.new('RGBA', (SIZE, SIZE), (0, 0, 0, 0))
            out.paste(im, (round(SIZE / 2 - box['cx'] * im.width), round(SIZE * CY - box['cy'] * im.height)), im)
            path = os.path.join(OUT, f'{group}-{base}.webp')
            out.save(path, 'WEBP', quality=86, method=6)
            print(path, os.path.getsize(path))


if __name__ == '__main__':
    main()
