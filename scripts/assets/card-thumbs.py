#!/usr/bin/env python3
"""Build the portrait list cards for characters and Tidemarks.

Sources (all from the R2 bucket, via data/assets/splash-registry.json): the
still art, else the first frame of the animated idle, else the character photo
(farewell_photo_{Base}). A still that does not decode falls back to the WebP of
the same name, then to the animated idle.

Every card is 600x800 and framed on the face: data/assets/card-focus.json holds
one face box per art (centre cx, cy and width s, as fractions of the source).
The art is scaled so the face box is FACE_W of the card width, and placed so the
box centre sits at (FACE_X, FACE_Y). Heads therefore have the same size and
position on every card. Art with an opaque background (a scene) is kept
covering the whole card; cut-out art may leave empty card background.
Entries without a face box fall back to the top of the visible-pixel box.

Outputs:
  data/assets/card-framing.json   per-art source + size + face box in pixels
  OUT_DIR/{Base}.webp             character cards  (site: /cards/{Base}.webp)
  OUT_DIR/tm/{Base}.webp          Tidemark cards   (site: /cards/tm/{Base}.webp)

    python3 -I scripts/assets/card-thumbs.py                    # framing JSON only
    python3 -I scripts/assets/card-thumbs.py static/cards       # + the cards the site serves
    python3 -I scripts/assets/card-thumbs.py static/cards --hq DIR
        # prefer DIR/{hero|tm}/{Base}.{png|webp} when it is the same art (same aspect
        # ratio) at a higher resolution, e.g. an earlier full-size download from R2
    python3 -I scripts/assets/card-thumbs.py OUT_DIR --upload   # + PUT to R2 (needs an R2 write token)
    python3 -I scripts/assets/card-thumbs.py static/cards --only Zero,Rydon
        # write only these cards (the framing JSON still covers every art)
"""
import glob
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
FACE_W, FACE_X, FACE_Y = 0.36, 0.5, 0.42
FOCUS = json.load(open(os.path.join(ROOT, 'data', 'assets', 'card-focus.json')))
# registry scope, focus/framing key, output subdir, R2 key prefix, --hq subdir
KINDS = [
    ('character', 'heroes', '', 'card/', 'hero'),
    ('tidemark', 'tidemarks', 'tm', 'card/tm/', 'tm'),
]


def curl(args, data=None):
    cmd = ['curl', '-sS', '--fail-with-body', '-m', '180', *args]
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
    return {base: [u for u in (m.get('static'), m.get('dynamic'), m.get('photo')) if u] for base, m in by_base.items()}


def first_frame(im):
    im.seek(0)
    return im.convert('RGBA')


def load(urls):
    """First readable art among the candidates (still, its .webp twin, animated)."""
    tried = []
    for url in urls:
        for candidate in [url] + ([url[:-4] + '.webp'] if url.endswith('.png') else []):
            try:
                return candidate, first_frame(Image.open(io.BytesIO(curl([candidate]))))
            except Exception as exc:  # broken or missing file: try the next one
                tried.append(f'{candidate}: {exc}')
    raise SystemExit('no readable art:\n  ' + '\n  '.join(tried))


def sharper(im, hq_dir, base):
    """A higher-resolution copy of the same art from hq_dir, if there is one."""
    if not hq_dir:
        return im
    for path in glob.glob(os.path.join(hq_dir, f'{base}.*')):
        try:
            other = first_frame(Image.open(path))
        except Exception:
            continue
        same_art = abs(other.width / other.height - im.width / im.height) < 0.01 * im.width / im.height
        if same_art and other.width > im.width:
            im = other
    return im


def opaque(im):
    """Scene art: at least 90% of the pixels are opaque."""
    hist = im.getchannel('A').histogram()
    return sum(hist[241:]) >= 0.9 * im.width * im.height


def face_box(entry, im):
    """Face box centre and width in source pixels."""
    if entry:
        return entry['cx'] * im.width, entry['cy'] * im.height, entry['s'] * im.width
    alpha = im.getchannel('A').point(lambda a: 255 if a > 24 else 0)
    box = alpha.getbbox() or (0, 0, im.width, im.height)
    bh = box[3] - box[1]
    return (box[0] + box[2]) / 2, box[1] + 0.1 * bh, 0.1 * bh


def card(im, cx, cy, s, cover):
    scale = FACE_W * W / s
    if cover:
        scale = max(scale, W / im.width, H / im.height)
    x = W * FACE_X - cx * scale
    y = H * FACE_Y - cy * scale
    if cover:  # keep the crop inside the picture
        x = min(0, max(W - im.width * scale, x))
        y = min(0, max(H - im.height * scale, y))
    im = im.resize((max(1, round(im.width * scale)), max(1, round(im.height * scale))), Image.LANCZOS)
    out = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    out.paste(im, (round(x), round(y)), im)
    buf = io.BytesIO()
    out.save(buf, 'WEBP', quality=84, method=6)
    return buf.getvalue(), scale


def upload(key, body):
    url = (f'https://api.cloudflare.com/client/v4/accounts/{ACCOUNT_ID}/r2/buckets/{BUCKET}/objects/'
           + urllib.parse.quote(key))
    res = json.loads(curl(['-X', 'PUT', '-H', 'Content-Type: image/webp', '--data-binary', '@-', url], body))
    if not res.get('success'):
        raise SystemExit(f'upload failed for {key}: {res.get("errors")}')


def main():
    argv = sys.argv[1:]
    hq = argv[argv.index('--hq') + 1] if '--hq' in argv else None
    only = set(argv[argv.index('--only') + 1].split(',')) if '--only' in argv else None
    args = [a for i, a in enumerate(argv) if not a.startswith('--') and (i == 0 or argv[i - 1] not in ('--hq', '--only'))]
    out_dir = args[0] if args else None
    do_upload = '--upload' in argv
    framing = {'generatedBy': 'scripts/assets/card-thumbs.py'}
    for scope, key, subdir, r2_prefix, hq_sub in KINDS:
        target = os.path.join(out_dir, subdir) if out_dir else None
        if target:
            os.makedirs(target, exist_ok=True)
        framing[key] = {}
        for base, urls in sorted(sources(scope).items()):
            if not urls:
                continue
            url, im = load(urls)
            r2_size = im.size
            im = sharper(im, hq and os.path.join(hq, hq_sub), base)
            cx, cy, s = face_box(FOCUS.get(key, {}).get(base), im)
            cover = opaque(im)
            body, scale = card(im, cx, cy, s, cover)
            k = im.width / r2_size[0]
            framing[key][base] = {'src': url, 'animated': '_idle.webp' in url, 'w': r2_size[0], 'h': r2_size[1],
                                  'cx': round(cx / k, 1), 'cy': round(cy / k, 1), 's': round(s / k, 1), 'cover': cover}
            print(f'{scope} {base}: face ({cx:.0f}, {cy:.0f}) w {s:.0f} of {im.width}x{im.height}'
                  f'{" cover" if cover else ""} upscale {scale:.2f}')
            if target and (only is None or base in only):
                with open(os.path.join(target, f'{base}.webp'), 'wb') as fh:
                    fh.write(body)
                if do_upload:
                    upload(f'{r2_prefix}{base}.webp', body)
    with open(os.path.join(ROOT, 'data', 'assets', 'card-framing.json'), 'w') as fh:
        json.dump(framing, fh, indent=1)
        fh.write('\n')


if __name__ == '__main__':
    main()
