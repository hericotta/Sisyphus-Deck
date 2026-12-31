#!/usr/bin/env python3
"""Build the 3:4 list cards of characters and Tidemarks (static/cards).

Sources are public R2 files: the still splash art, else the first frame of the
animated idle, else the character photo (data/assets/splash-registry.json), else
the story figure (Tachie_{name}.png; card-focus.json, "figures"). A
Tidemark without splash art uses the game's own list card
(Role_List_{Base}Sub1_2, "roles" in data/assets/media-registry.json).

Cards are framed on the face so every head has the same size and position:
data/assets/card-focus.json holds one face box per art (centre cx, cy and width
s, as fractions of the source). The box is scaled to FACE_W of the card width
and its centre placed at (FACE_X, FACE_Y). Opaque art (a scene) always covers
the card; cut-out art may leave empty background. Art without a face box falls
back to the top of its visible pixels.

People of the story without a portrait of their own get the head of their
figure (Tachie_{name}.png of the game package, up to 2.4 MB each; card-focus.json, "cast").

Outputs, 600x800 plus a 300x400 copy for srcset:
  static/cards/{Base}.webp      static/cards/sm/{Base}.webp       characters
  static/cards/tm/{Base}.webp   static/cards/sm/tm/{Base}.webp    Tidemarks
and 160x160:
  static/cards/cast/{name}.webp                                   people of the story

    python3 -I scripts/assets/card-thumbs.py              # cards that are missing
    python3 -I scripts/assets/card-thumbs.py Zero Rydon   # redo these (character and Tidemark)
    python3 -I scripts/assets/card-thumbs.py --all
"""
import io
import json
import os
import re
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor

from PIL import Image

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
CARDS = os.path.join(ROOT, 'static', 'cards')
W, H = 600, 800
SMALL = (300, 400)
FACE_W, FACE_X, FACE_Y = 0.36, 0.5, 0.42
# The game's list card has rounded corners and a dark rim: cut this much off each side.
LIST_CARD_INSET = 0.03
CAST_SIZE = 160
R2 = 'https://pub-c8b63c2a5d9646dbafb27caeb7e4dccc.r2.dev'
# Characters whose splash art goes by the ID (r2-index.ts) and whose photo by the name.
ART_BY_ID = {'Yuri': '3008'}
FIGURES = f'{R2}/clean_0.1.3/hot_update/increment_20261204/bundles/commonart_assets_assets/remote/spineasset/tachiespine/Texture2D'


def asset_json(name):
    with open(os.path.join(ROOT, 'data', 'assets', name)) as fh:
        return json.load(fh)


def art_urls():
    """(output sub-directory, base) -> candidate image URLs, best first."""
    registry = asset_json('splash-registry.json')
    by_slot = {}
    for entry in registry['assets']:
        by_slot.setdefault((entry['scope'], entry['base']), {})[entry['mode']] = entry['path']
    out = {}
    for (scope, base), modes in by_slot.items():
        urls = [modes[mode] for mode in ('static', 'dynamic', 'photo') if mode in modes]
        if urls and scope in ('character', 'tidemark'):
            out['tm' if scope == 'tidemark' else '', base] = urls
    sections = asset_json('media-registry.json')['sections']
    for entry in sections['photos'].values():
        base = re.search(r'/farewell_photo_([^/]+)\.\w+$', entry['path'])[1]
        if ('', ART_BY_ID.get(base)) not in out:
            out.setdefault(('', base), [entry['path']])
    for entry in sections['roles'].values():
        match = re.search(r'/Role_List_([^/]+)Sub1_2\.\w+$', entry['path'])
        if match:
            out.setdefault(('tm', match[1]), [entry['path']])
    return out


def load(urls):
    """First readable art among the candidates (a PNG that does not decode has a WebP twin)."""
    tried = []
    for url in urls:
        for candidate in [url] + ([url[:-4] + '.webp'] if url.endswith('.png') else []):
            try:
                body = subprocess.run(['curl', '-sS', '--fail', '-m', '180', candidate], capture_output=True, check=True).stdout
                im = Image.open(io.BytesIO(body))
                im.seek(0)
                return candidate, im.convert('RGBA')
            except Exception as exc:  # broken or missing file: try the next one
                tried.append(f'{candidate}: {exc}')
    raise SystemExit('no readable art:\n  ' + '\n  '.join(tried))


def is_opaque(im):
    """Scene art: at least 90% of the pixels are opaque."""
    return sum(im.getchannel('A').histogram()[241:]) >= 0.9 * im.width * im.height


def face_box(entry, im):
    """Face box centre and width in source pixels."""
    if entry:
        return entry['cx'] * im.width, entry['cy'] * im.height, entry['s'] * im.width
    alpha = im.getchannel('A').point(lambda a: 255 if a > 24 else 0)
    left, top, right, bottom = alpha.getbbox() or (0, 0, im.width, im.height)
    height = bottom - top
    return (left + right) / 2, top + 0.1 * height, 0.1 * height


def frame(im, scale, x, y):
    im = im.resize((max(1, round(im.width * scale)), max(1, round(im.height * scale))), Image.LANCZOS)
    out = Image.new('RGBA', (W, H), (0, 0, 0, 0))
    out.paste(im, (round(x), round(y)), im)
    return out


def list_card(im):
    """The game's own list card, without its rim, covering the 3:4 box."""
    dx, dy = im.width * LIST_CARD_INSET, im.height * LIST_CARD_INSET
    im = im.crop((round(dx), round(dy), round(im.width - dx), round(im.height - dy)))
    scale = max(W / im.width, H / im.height)
    return frame(im, scale, (W - im.width * scale) / 2, (H - im.height * scale) / 2)


def face_card(im, focus):
    cx, cy, s = face_box(focus, im)
    scale = FACE_W * W / s
    cover = is_opaque(im)
    if cover:
        scale = max(scale, W / im.width, H / im.height)
    x, y = W * FACE_X - cx * scale, H * FACE_Y - cy * scale
    if cover:  # keep the crop inside the picture
        x = min(0, max(W - im.width * scale, x))
        y = min(0, max(H - im.height * scale, y))
    return frame(im, scale, x, y)


def build(job):
    (subdir, base), urls, focus = job
    url, im = load(urls) if urls else (f'/Tachie_{base}.png', story_figure(base, focus))
    card = list_card(im) if '/Role_List_' in url else face_card(im, focus)
    sizes = []
    for size, folder in ((None, CARDS), (SMALL, os.path.join(CARDS, 'sm'))):
        path = os.path.join(folder, subdir, f'{base}.webp')
        os.makedirs(os.path.dirname(path), exist_ok=True)
        (card if size is None else card.resize(size, Image.LANCZOS)).save(path, 'WEBP', quality=84 if size is None else 82, method=6)
        sizes.append(os.path.getsize(path))
    return f'{os.path.join(subdir, base)}: {url.rsplit("/", 1)[1]} {im.width}x{im.height} -> {sizes[0]} + {sizes[1]} bytes'


def story_figure(name, spec):
    """A figure of the story. The sheets were squeezed to powers of two: stretch them back first."""
    _, im = load([f'{FIGURES}/Tachie_{name}.png'])
    x, y, w, h = spec['box']
    im = im.resize(spec['sheet'], Image.LANCZOS).crop((x, y, x + w, y + h))
    return im.transpose(Image.Transpose.ROTATE_270) if spec.get('turned') else im


def cast_head(job):
    """The head of a story figure."""
    name, spec = job
    im = story_figure(name, spec)
    left, top, side = (round(part * im.width) for part in spec['head'])
    path = os.path.join(CARDS, 'cast', f'{name}.webp')
    os.makedirs(os.path.dirname(path), exist_ok=True)
    im.crop((left, top, left + side, top + side)).resize((CAST_SIZE, CAST_SIZE), Image.LANCZOS).save(path, 'WEBP', quality=84, method=6)
    return f'cast/{name}: {os.path.getsize(path)} bytes'


def main():
    argv = sys.argv[1:]
    names = {arg for arg in argv if not arg.startswith('--')}
    focus = asset_json('card-focus.json')
    jobs = []
    for (subdir, base), urls in sorted(art_urls().items()):
        missing = not os.path.exists(os.path.join(CARDS, subdir, f'{base}.webp'))
        if base in names or (not names and (missing or '--all' in argv)):
            jobs.append(((subdir, base), urls, focus['tidemarks' if subdir else 'heroes'].get(base)))
    for base, spec in focus['figures'].items():
        missing = not os.path.exists(os.path.join(CARDS, f'{base}.webp'))
        if base != '_comment' and (base in names or (not names and (missing or '--all' in argv))):
            jobs.append((('', base), None, spec))
    heads = []
    for name, spec in focus['cast'].items():
        missing = not os.path.exists(os.path.join(CARDS, 'cast', f'{name}.webp'))
        if name != '_comment' and (name in names or (not names and (missing or '--all' in argv))):
            heads.append((name, spec))
    # The public address answers 429 to too many requests at once, for visitors of the site as well.
    with ThreadPoolExecutor(4) as pool:
        for line in [*pool.map(build, jobs), *pool.map(cast_head, heads)]:
            print(line)
    print(f'{len(jobs)} cards and {len(heads)} heads written')


if __name__ == '__main__':
    main()
