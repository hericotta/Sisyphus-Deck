#!/usr/bin/env python3
"""Build the portrait list cards for characters and Tidemarks.

Sources (all from the R2 bucket, via data/assets/splash-registry.json):
  character  still splash, else the first frame of the animated idle
  tidemark   still Tidemark art, else the first frame of its animated idle
A still that does not decode (e.g. a truncated PNG) falls back to the WebP of
the same name, then to the animated idle.

Each card is a 600x800 face + upper-body portrait: the face centre sits at
50% across / 28% down and the "waist" line at 92% down, so faces line up and
heads have a similar size. Face (fx, fy) and waist (wy) are hand-set per art in
data/assets/card-focus.json as fractions of the source image; `cover: true`
(scene art with a background) keeps the crop inside the picture. Entries
without a focus fall back to the visible-pixel box.

Outputs:
  data/assets/card-framing.json   per-art size + focus in source pixels
  OUT_DIR/{Base}.webp             character cards  (site: /cards/{Base}.webp)
  OUT_DIR/tm/{Base}.webp          Tidemark cards   (site: /cards/tm/{Base}.webp)

    python3 -I scripts/assets/card-thumbs.py                  # framing JSON only
    python3 -I scripts/assets/card-thumbs.py static/cards     # + the cards the site serves
    python3 -I scripts/assets/card-thumbs.py OUT_DIR --upload # + PUT to R2 (needs an R2 write token)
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
FOCUS = json.load(open(os.path.join(ROOT, 'data', 'assets', 'card-focus.json')))
# registry scope, focus/framing key, output subdir, R2 key prefix
KINDS = [
    ('character', 'heroes', '', 'characters/card/'),
    ('tidemark', 'tidemarks', 'tm', 'tidemarks/card/'),
]


def curl(args, data=None):
    cmd = ['curl', '-sS', '--fail-with-body', '-m', '120', *args]
    token = os.environ.get('CLOUDFLARE_API_TOKEN')
    if token and any(a.startswith('https://api.cloudflare.com/') for a in args):
        cmd += ['-H', f'Authorization: Bearer {token}']
    return subprocess.run(cmd, input=data, capture_output=True, check=True).stdout


def sources(scope):
    reg = json.load(open(os.path.join(ROOT, 'data', 'assets', 'splash-registry.json')))
    by_base = {}
    for entry in reg['assets']:
        if entry.get('scope') == scope:
            by_base.setdefault(entry['base'], {})[entry['mode']] = entry['path']
    return {base: [u for u in (m.get('static'), m.get('dynamic')) if u] for base, m in by_base.items()}


def open_first_frame(url):
    im = Image.open(io.BytesIO(curl([url])))
    im.seek(0)
    return im.convert('RGBA')


def load(urls):
    """First readable art among the candidates (still, its .webp twin, animated)."""
    tried = []
    for url in urls:
        candidates = [url] + ([url[:-4] + '.webp'] if url.endswith('.png') else [])
        for candidate in candidates:
            try:
                return candidate, open_first_frame(candidate)
            except Exception as exc:  # broken or missing file: try the next one
                tried.append(f'{candidate}: {exc}')
    raise SystemExit('no readable art:\n  ' + '\n  '.join(tried))


def measure(im):
    """Visible box and head/torso centre x, in source pixels."""
    alpha = im.getchannel('A').point(lambda a: 255 if a > 24 else 0)
    box = alpha.getbbox() or (0, 0, im.width, im.height)
    band_h = max(1, int((box[3] - box[1]) * 0.4))
    band = alpha.crop((box[0], box[1], box[2], box[1] + band_h)).reduce(4)
    px = band.load()
    total = weighted = 0
    for x in range(band.width):
        col = sum(1 for y in range(band.height) if px[x, y])
        total += col
        weighted += x * col
    cx = box[0] + (weighted / total * 4 if total else (box[2] - box[0]) / 2)
    return list(box), cx


def focus(entry, im):
    """Face centre (fx, fy), waist line (wy) in source pixels, and the cover flag."""
    if entry:
        return entry['fx'] * im.width, entry['fy'] * im.height, entry['wy'] * im.height, bool(entry.get('cover'))
    box, cx = measure(im)
    bh = box[3] - box[1]
    return cx, box[1] + 0.08 * bh, box[1] + 0.45 * bh, False


def card(im, fx, fy, wy, cover):
    scale = (WAIST_Y - FACE_Y) * H / (wy - fy)
    if cover:
        scale = max(scale, W / im.width, H / im.height)
    x = W * FACE_X - fx * scale
    y = H * FACE_Y - fy * scale
    if cover:  # keep the crop inside the picture
        x = min(0, max(W - im.width * scale, x))
        y = min(0, max(H - im.height * scale, y))
    im = im.resize((max(1, round(im.width * scale)), max(1, round(im.height * scale))), Image.LANCZOS)
    out = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    out.paste(im, (round(x), round(y)), im)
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
    framing = {'generatedBy': 'scripts/assets/card-thumbs.py'}
    for scope, key, subdir, r2_prefix in KINDS:
        target = os.path.join(out_dir, subdir) if out_dir else None
        if target:
            os.makedirs(target, exist_ok=True)
        framing[key] = {}
        for base, urls in sorted(sources(scope).items()):
            if not urls:
                continue
            url, im = load(urls)
            fx, fy, wy, cover = focus(FOCUS.get(key, {}).get(base), im)
            framing[key][base] = {'src': url, 'animated': '_idle.webp' in url, 'w': im.width, 'h': im.height,
                                  'fx': round(fx, 1), 'fy': round(fy, 1), 'wy': round(wy, 1)}
            if cover:
                framing[key][base]['cover'] = True
            print(f'{scope} {base}: face ({fx:.0f}, {fy:.0f}) waist {wy:.0f}{" cover" if cover else ""}')
            if target:
                body = card(im, fx, fy, wy, cover)
                with open(os.path.join(target, f'{base}.webp'), 'wb') as fh:
                    fh.write(body)
                if do_upload:
                    upload(f'{r2_prefix}{base}.webp', body)
    with open(os.path.join(ROOT, 'data', 'assets', 'card-framing.json'), 'w') as fh:
        json.dump(framing, fh, indent=1)
        fh.write('\n')


if __name__ == '__main__':
    main()
