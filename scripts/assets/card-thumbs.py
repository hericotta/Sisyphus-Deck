#!/usr/bin/env python3
"""Build uniform still card art for the character list and upload it to R2.

Source per hero (all from the R2 bucket): the still splash
(characters/static_splashart/{Base}_FullArt-T.png) when there is one, else the
first frame of the animated idle (characters/dynamic_splashart/{Base}_idle.webp).

Each card is a face + upper-body portrait: the face centre (data/assets/card-focus.json,
hand-set per hero) sits at 50% across / 28% down and the waist near the bottom, so
every hero shows the same head size. Heroes without a focus entry are estimated from
the visible-pixel box. Written as a 600x800 WebP to characters/card/{Base}.webp. r2-index.mjs maps that prefix to
the `card` slot; the list page prefers it over the full splash.

It also writes data/assets/card-framing.json: per hero, the source URL, its size,
the visible-pixel box and the head/torso centre (source pixels). The list page
uses it to frame the full splash the same way while no card WebP is on R2.

    python3 -I scripts/assets/card-thumbs.py                    # framing JSON only
    python3 -I scripts/assets/card-thumbs.py static/cards       # + card WebPs the site serves at /cards/
    python3 -I scripts/assets/card-thumbs.py OUT_DIR            # + card WebPs elsewhere
    python3 -I scripts/assets/card-thumbs.py OUT_DIR --upload   # + PUT to R2 (needs R2 write)

Upload goes through the Cloudflare API with curl (the proxy or
CLOUDFLARE_API_TOKEN supplies auth).
"""
import io
import json
import os
import subprocess
import sys
import urllib.parse

from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
ACCOUNT_ID = os.environ.get('R2_ACCOUNT_ID', '3478f2ed71c91d9101439bc17afe0315')
BUCKET = os.environ.get('R2_BUCKET', 'zeroera-assets')
W, H = 600, 800
FACE_X, FACE_Y, WAIST_Y = 0.5, 0.28, 0.92
FOCUS = json.load(open(os.path.join(ROOT, 'data', 'assets', 'card-focus.json')))['heroes']


def curl(args, data=None):
    cmd = ['curl', '-sS', '--fail-with-body', '-m', '120', *args]
    token = os.environ.get('CLOUDFLARE_API_TOKEN')
    if token and any(a.startswith('https://api.cloudflare.com/') for a in args):
        cmd += ['-H', f'Authorization: Bearer {token}']
    return subprocess.run(cmd, input=data, capture_output=True, check=True).stdout


def sources():
    reg = json.load(open(os.path.join(ROOT, 'data', 'assets', 'splash-registry.json')))
    by_base = {}
    for entry in reg['assets']:
        if entry.get('scope') != 'character':
            continue
        by_base.setdefault(entry['base'], {})[entry['mode']] = entry['path']
    return {base: modes.get('static') or modes.get('dynamic') for base, modes in by_base.items()}


def frame(url):
    im = Image.open(io.BytesIO(curl([url])))
    im.seek(0)
    return im.convert('RGBA')


def measure(im):
    """Visible box and head/torso centre x, in source pixels."""
    alpha = im.getchannel('A').point(lambda a: 255 if a > 24 else 0)
    box = alpha.getbbox()
    band_h = max(1, int((box[3] - box[1]) * 0.4))
    band = alpha.crop((box[0], box[1], box[2], box[1] + band_h)).reduce(4)
    px = band.load()
    total = weighted = 0
    for x in range(band.width):
        col = sum(1 for y in range(band.height) if px[x, y])
        total += col
        weighted += x * col
    cx = box[0] + (weighted / total * 4 if total else (box[2] - box[0]) / 2)
    return list(box), round(cx, 1)


def focus(base, im, box, cx):
    """Face centre (fx, fy) and waist line (wy) in source pixels."""
    f = FOCUS.get(base)
    if f:
        return f['fx'] * im.width, f['fy'] * im.height, f['wy'] * im.height
    bh = box[3] - box[1]
    return cx, box[1] + 0.08 * bh, box[1] + 0.45 * bh


def card(im, fx, fy, wy):
    scale = (WAIST_Y - FACE_Y) * H / (wy - fy)
    im = im.resize((max(1, round(im.width * scale)), max(1, round(im.height * scale))), Image.LANCZOS)
    out = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    out.paste(im, (round(W * FACE_X - fx * scale), round(H * FACE_Y - fy * scale)), im)
    buf = io.BytesIO()
    out.save(buf, 'WEBP', quality=84, method=6)
    return buf.getvalue()


def upload(key, body):
    url = (f'https://api.cloudflare.com/client/v4/accounts/{ACCOUNT_ID}/r2/buckets/{BUCKET}/objects/'
           + urllib.parse.quote(key))
    res = json.loads(curl(['-X', 'PUT', '-H', 'Content-Type: image/webp', '--data-binary', '@-', url], body))
    if not res.get('success'):
        raise SystemExit(f'upload failed for {key}: {res.get("errors")}')


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    out_dir = args[0] if args else None
    do_upload = '--upload' in sys.argv
    if out_dir:
        os.makedirs(out_dir, exist_ok=True)
    framing = {}
    for base, url in sorted(sources().items()):
        if not url:
            continue
        im = frame(url)
        box, cx = measure(im)
        fx, fy, wy = focus(base, im, box, cx)
        framing[base] = {'src': url, 'animated': '/dynamic_splashart/' in url, 'w': im.width, 'h': im.height,
                         'fx': round(fx, 1), 'fy': round(fy, 1), 'wy': round(wy, 1)}
        print(f'{base}: face ({fx:.0f}, {fy:.0f}) waist {wy:.0f}')
        if out_dir:
            body = card(im, fx, fy, wy)
            open(os.path.join(out_dir, f'{base}.webp'), 'wb').write(body)
            if do_upload:
                upload(f'characters/card/{base}.webp', body)
    path = os.path.join(ROOT, 'data', 'assets', 'card-framing.json')
    with open(path, 'w') as fh:
        json.dump({'generatedBy': 'scripts/assets/card-thumbs.py', 'heroes': framing}, fh, indent=1)
        fh.write('\n')


if __name__ == '__main__':
    main()
