# Assets: Cloudflare R2 only

> Updated 2026-12-17 during onboarding. Verified against the live bucket
> `zeroera-assets` (read-only listing, 2026-12-17T11:12Z) and `origin/main` `51f5201`.
> Companion docs: [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md),
> [ARCHITECTURE.md](ARCHITECTURE.md), [DATA_DICTIONARY.md](DATA_DICTIONARY.md).

The website loads every piece of game art from the public Cloudflare R2 bucket
`zeroera-assets` (skill icons, character/Tidemark splashes, outfits, full-body art,
farewell photos, UI icons, voice lines, BGM). It also carries new `cg/` and `scenes/`
objects that are not wired into the app yet (see §6).

```text
https://pub-c8b63c2a5d9646dbafb27caeb7e4dccc.r2.dev/<object key>
```

- Bucket: `zeroera-assets`; S3 API endpoint
  `https://3478f2ed71c91d9101439bc17afe0315.r2.cloudflarestorage.com` (region `auto`).
- Credentials live in `~/.config/zeroera/r2.env` (variable names only:
  `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, endpoint/bucket vars). Never commit
  or print them.

## R2 rules (mandatory)

- **Read-only.** The bucket is the source of truth for art. Do **not** PUT, DELETE,
  or overwrite objects in this repo's workflows.
- Forbidden commands/scripts: `scripts/assets/r2-upload.mjs`,
  `scripts/assets/card-thumbs.py --upload`, or any ad-hoc upload.
- Do not upload website assets (`static/`, placeholders, OG image) to R2.
- Do not delete local assets. Asset import direction is strictly **R2 → website**.
- Listing via the Cloudflare API or public HTTP GET is allowed.

The repository ships no game images. `static/` holds only:

- `favicon.svg`;
- generated UI placeholders in `static/placeholders/` (9 SVGs, made by
  `npm run assets:placeholders`);
- generated card crops under `static/cards/**`;
- `static/og.jpg`;
- `static/audio/bgm-{red-tide,endless-voyage}.m4a` (locally served BGM copies).

`tests/assets.test.mjs` enforces:

- no other game images under `static/`;
- source code never references a `/assets/` path literal;
- every registry URL is an R2 URL;
- registry md5 matches the R2 object etag.

## Live bucket inventory

Snapshot 2026-12-17T11:12Z (read-only listing): **965 objects, 287,743,192 bytes,
0 zero-byte objects**.

| Prefix | Objects | Contents |
| --- | --- | --- |
| `voice/` | 545 | `voice/{Hero}_{Line}.mp3` |
| `icons/` | 185 | `icons/{Icon}.webp` (UI/item icons) |
| root (flat) | 112 | splashes, skill icons, etc. (see naming below) |
| `scenes/` | 40 | `scenes/AVG_SCENE_001..038`, `scenes/Chatroom`, `scenes/CityStreet` — **unused** |
| `skins/` | 39 | `skins/Skin_List_{Base}_{n}.webp` → `hero.outfits[].imageSrc` |
| `cg/` | 19 | `cg/avg_cg_001..010`, `013..019`, `avg_cg_mikololo_01`, `avg_cg_ricochet_01` — **unused** |
| `tachie/` | 16 | `tachie/{Base}.webp` → `hero.assets.fullBodySrc` |
| `photos/` | 8 | `photos/farewell_photo_{Base}.webp` |
| `bgm/` | 1 | `bgm/Bgm_Character.mp3` |

The committed snapshot `data/assets/r2-objects.json` lists **906 objects** (listedAt
`2026-12-17T10:39:21.894Z`). The 59-object delta was uploaded 10:50:30–10:50:40Z on
2026-12-17: `cg/*` (19) and `scenes/*` (40); the repo registries have not been
re-indexed since.

### Flat-key naming rules

Splash art and skill icons sit at the bucket root, not in nested folders:

| Object key pattern | Slot |
| --- | --- |
| `{Base}_FullArt-T.png` / `.webp` | character static splash |
| `{Base}_idle.webp` (animated WebP) | character dynamic splash |
| `{Base}Sub1_FullArt-T.*` | Tidemark static splash |
| `{Base}Sub1_idle.webp` | Tidemark dynamic splash |
| `{Base}Sub1_*` | Tidemark variants |
| `{Base}_FavorCG_HQ.*` | character favor CG still |
| `{SkillID}_{Hero}_{Attack_1\|Attack_2\|Ultimate[_n]}__{Name}__.png` / `.webp` | skill icon |
| `photos/farewell_photo_{Base}.webp` | farewell photo (8) |
| `skins/Skin_List_{Base}_{n}.webp` | outfit image (39) |
| `tachie/{Base}.webp` | full-body standing art (16) |
| `icons/{Icon}.webp` | icon (185) |
| `voice/{Hero}_{Line}.mp3` | voice line (545) |
| `bgm/Bgm_Character.mp3` | BGM track (1) |
| `cg/avg_cg_*.webp` | CG art (19, unused) |
| `scenes/AVG_SCENE_*.webp`, `scenes/Chatroom`, `scenes/CityStreet` | scene backgrounds (40, unused) |

`{Base}` is the hero `DataName` without `_Data`; for example, `Serval_Data` becomes
`Serval`. A Tidemark slot belongs to the first `SubCard` whose `HeroID` is that hero.
When a slot has both a PNG and a WebP, the PNG is used.

## Asset registries (`data/assets/`)

| File | Contents |
| --- | --- |
| `r2-objects.json` | Listing snapshot (906 objects at 10:39Z; stale vs live) |
| `splash-registry.json` | schemaVersion 2; **60 assets** — roles: `character-dynamic` 13, `character-static` 14, `character-favor-cg` 6, `character-photo` 8, `tidemark-dynamic` 6, `tidemark-static` 13; `unmapped` 22 (all `Opray_*.wav`, unknown format) |
| `skill-icon-registry.json` | **38 icons** |
| `media-registry.json` | sections: `icons` 185, `voice` 545, `bgm` 1, `skins` 39, `tachie` 16; `scenes: {}`, `cg: {}` (empty) |
| `card-focus.json` | crop focus points: heroes 20, tidemarks 13, avatarFaces 41 |
| `card-framing.json` | framing: heroes 22, tidemarks 13 |

`scripts/build-data.mjs` copies registry URLs into each entity's `assets` (R2 URLs
only; missing slots fall back to placeholders). No `mediaSrc('cg'|'scenes'…)` exists,
so the new `cg/` and `scenes/` objects are not consumed. `scenes/AVG_SCENE_*` IDs appear
in `ShipCabin.json` (`Bg`/`BgNight`) and `HeroState.json` (`BgId`) but are dropped during
`cabinLive` normalization.

## Refreshing after an upload (by the owner)

```bash
npm run assets:r2-index                 # list bucket, read image headers, rewrite registries
npm run assets:r2-index -- --offline    # rebuild registries from the saved listing only
npm run data:build
```

`scripts/assets/r2-index.mjs` works in three steps:

1. It lists the bucket through the Cloudflare API with `curl`. When
   `CLOUDFLARE_API_TOKEN` is set, it sends that token. A read-only R2 token is enough.
2. It downloads the first 1 KiB of each new or changed object from the public URL and
   reads the format and dimensions. Any object whose header is not a PNG or WebP is
   never linked; for example, an upload that stored only zero bytes.
3. It writes `data/assets/r2-objects.json`, `data/assets/splash-registry.json`
   (plus `unmapped`) and `data/assets/skill-icon-registry.json` — and the
   media registry.

Other asset scripts:

- `scripts/assets/r2-upload.mjs` — **forbidden** (PUTs to R2).
- `scripts/assets/card-thumbs.py` — crops card thumbnails; `--upload` is **forbidden**.
- `scripts/assets/card-sizes.py`, `scripts/assets/avatar-crops.py`,
  `scripts/assets/og-image.mjs`, `scripts/assets/generate-placeholders.mjs` — local
  derivative generators.

## Runtime

- `src/lib/assets.ts` defines `R2_PUBLIC_BASE` (the `r2.dev` URL above) and helpers
  `r2Src()`, `cardSrc()`, `cardSrcset()`. `r2Src()` returns a URL only when it points
  at the bucket.
- `SplashArt.svelte` always shows the still image first. When a character or Tidemark
  has both a still and an animated file, a toggle switches between them. The toggle
  choice is not stored, so every visit starts on the still image.
- Icons are resolved through `mediaSection('icons')`; voice lines through `voice/`.
- Farewell photos have a splash fallback; skins populate `hero.outfits[].imageSrc`;
  `tachie/` populates `hero.assets.fullBodySrc`.
- BGM is played directly by `src/lib/bgm.svelte.ts` (local `static/audio/` copies also
  exist).

## Known gaps / follow-ups

1. **Re-index stale**: 59 live-only objects (`cg/` 19, `scenes/` 40) are not in the
   committed snapshot or registries.
2. **Unused asset families**: `cg/` and `scenes/` have no UI or data wiring;
   `media-registry.json` keeps those sections empty; `cabinLive` drops scene IDs.
3. **`unmapped` 22**: all `Opray_*.wav` audio files — format unsupported by the image
   header probe; needs an audio-specific handling decision if they are to be used.
4. **Stale docs**: older layout paths (`characters/static_splashart/…`,
   `tidemarks/static_splashart_tm/…`, `skills/{basic_attack,skill,ultimate}/…`) no
   longer match the bucket; the live bucket is flat-key (see §Live bucket inventory).
5. **612346.xyz fan archive**: a further 1,871 game files (Spine rigs, Live2D
   models, SFX/BGM, scene backgrounds, head avatars, role icons, UI textures) are
   available there and not yet in the bucket. Tooling, gap table and additive-only
   import rules: [ARCHIVE_612346_INTEGRATION.md](ARCHIVE_612346_INTEGRATION.md).
