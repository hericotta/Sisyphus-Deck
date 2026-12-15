# Assets: Cloudflare R2 only

The website loads every piece of game art from the public Cloudflare R2 bucket
`zeroera-assets`. That covers character and Tidemark splash art and skill icons.

```text
https://pub-c8b63c2a5d9646dbafb27caeb7e4dccc.r2.dev/<object key>
```

The repository ships no game images. `static/` holds only two things:

- `favicon.svg`;
- the generated UI placeholders in `static/placeholders/`, made by `npm run assets:placeholders`.

`tests/assets.test.mjs` fails in three cases:

- any other image is added under `static/`;
- source code references a `/assets/` path;
- a registry entry is not an R2 URL.

## Bucket layout and naming rules

| Object key | Slot |
| --- | --- |
| `characters/static_splashart/{Base}_FullArt-T.png` (or `.webp`) | character still |
| `characters/dynamic_splashart/{Base}_idle.webp` (animated WebP) | character animated |
| `tidemarks/static_splashart_tm/{Base}Sub1_FullArt-T.png` (or `.webp`) | Tidemark still |
| `tidemarks/dynamic_splashart_tm/{Base}Sub1_idle.webp` (animated WebP) | Tidemark animated |
| `skills/{basic_attack,skill,ultimate}/{SkillID}_*.png` (or `.webp`) | skill icon |

`{Base}` is the hero `DataName` without `_Data`; for example, `Serval_Data` becomes `Serval`.

A Tidemark slot belongs to the first `SubCard` whose `HeroID` is that hero.

When a slot has both a PNG and a WebP, the PNG is used.

## Refreshing after an upload

```bash
npm run assets:r2-index                 # list bucket, read image headers, rewrite registries
npm run assets:r2-index -- --offline    # rebuild registries from the saved listing only
npm run data:build
```

`scripts/assets/r2-index.mjs` works in three steps:

1. It lists the bucket through the Cloudflare API with `curl`. When `CLOUDFLARE_API_TOKEN` is set, it sends that token. A read-only R2 token is enough.
2. It downloads the first 1 KiB of each new or changed object from the public URL and reads the format and dimensions. Any object whose header is not a PNG or WebP is never linked; for example, an upload that stored only zero bytes.
3. It writes three files:
   - `data/assets/r2-objects.json`: the listing snapshot.
   - `data/assets/splash-registry.json`: the slots, plus an `unmapped` list giving the reason each file was skipped.
   - `data/assets/skill-icon-registry.json`.

`scripts/build-data.mjs` copies the registry URLs into each entity's `assets`.

- It accepts R2 URLs only.
- A slot with no readable file falls back to a placeholder.

## Runtime

- `src/lib/assets.ts` provides `r2Src()`. It returns a URL only when the URL points at the bucket.
- `SplashArt.svelte` always shows the still image first.
- When a character or Tidemark has both a still and an animated file, a toggle switches between them.
- The toggle choice is not stored, so every visit starts on the still image.
