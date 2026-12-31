# Assets: Cloudflare R2 only

> Updated 2026-12-17 during onboarding. Verified against the live bucket
> `zeroera-assets` (read-only listing, 2026-12-17T11:12Z) and `origin/main` `51f5201`.
> Companion docs: [PROJECT_CONTEXT.md](PROJECT_CONTEXT.md),
> [ARCHITECTURE.md](ARCHITECTURE.md), [DATA_DICTIONARY.md](DATA_DICTIONARY.md).

The website loads every piece of game art from the public Cloudflare R2 bucket
`zeroera-assets` (portraits, skill icons, character/Tidemark splashes, outfits, full-body
art, farewell photos, scenes, item and enemy icons, voice lines, BGM).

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
- Forbidden commands/scripts: `scripts/assets/r2-upload.ts`, or any ad-hoc upload.
- Do not upload website assets (`static/`, placeholders, OG image) to R2.
- Do not delete local assets. Asset import direction is strictly **R2 → website**.
- Listing via the Cloudflare API or public HTTP GET is allowed.

The repository ships no game images. `static/` holds only:

- `favicon.svg`;
- generated card crops under `static/cards/**`;
- `static/og/<language>.jpg` (link previews, one per language);
- `static/audio/bgm-{red-tide,endless-voyage}.m4a` (locally served BGM copies).

`tests/assets.test.mjs` enforces:

- no other game images under `static/`;
- source code never references a `/assets/` path literal;
- every registry URL is an R2 URL;
- registry md5 matches the R2 object etag.

## Live bucket inventory

Snapshot after the 612346.xyz import (2026-12-17T22:35Z, read-only listing):
**2,835 objects, 500,082,068 bytes (~500 MB), 0 zero-byte objects.**

| Prefix | Objects | Contents |
| --- | ---: | --- |
| `voice/` | 545 | `voice/{Hero}_{Line}.mp3` |
| `spine/` | 507 | 168 Spine rigs (atlas + skeleton + texture page) — no viewer yet |
| `audio/` | 282 | SFX (`Sfx_*`) imported from the archive — unused |
| `icons/` | 242 | `icons/{Icon}.webp` (UI/item/skill icons) |
| `head/` | 221 | character head avatars — unused |
| `roles/` | 137 | class/role icons (large) — unused |
| `activity/` | 120 | event illustrations — unused |
| `other/` | 120 | badges, rings, misc UI art — unused |
| `textures3d/` | 120 | 3D/UI textures — unused |
| `ui/` | 120 | UI panels and backgrounds — unused |
| root (flat) | 112 | splashes, skill icons, etc. (see naming below) |
| `scenes/` | 86 | `scenes/AVG_SCENE_*` and named backgrounds → story chapter backgrounds |
| `live2d/` | 79 | 16 Live2D models (moc3, textures, motions) — no viewer yet |
| `skins/` | 46 | `skins/Skin_List_{Base}_{n}.webp` → `hero.outfits[].imageSrc` |
| `bgm/` | 26 | archive BGM tracks (only `Bgm_Character.mp3` is wired into the player) |
| `role/` | 22 | role icons (small) — unused |
| `cg/` | 19 | `cg/avg_cg_*` — unused |
| `tachie/` | 16 | `tachie/{Base}.webp` → `hero.assets.fullBodySrc` |
| `photos/` | 8 | `photos/farewell_photo_{Base}.webp` → `hero.assets.photoSrc`; the other photos come from the packages |
| `ambient/` | 5 | ambient loops — unused |
| `fx/` | 2 | effect images — unused |

Placeholder coverage (2026-12-22): characters and Tidemarks have 100% image
coverage, so their SVG placeholders are no longer reached. The remaining
placeholders are 101/279 skills and 69 of the 165 items of the game: no R2 object exists
for those icon names (verified against `media-registry.json` and
`skill-icon-registry.json`), so they cannot be filled from the current bucket.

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
| `r2-objects.json` | Listing snapshot (4,362 objects, 2026-12-31), and under `packages` how many files each unpacked game package has |
| `splash-registry.json` | schemaVersion 2; 83 assets by role (`character-static`, `character-dynamic`, `character-favor-cg`, `character-photo`, `tidemark-static`, `tidemark-dynamic`) and the 898 objects no naming rule covers (`unmapped`) |
| `skill-icon-registry.json` | **38 icons** |
| `media-registry.json` | sections: `icons` 723, `voice` 672, `bgm` 53, `ambient` 5, `audio` 380, `scenes` 108, `cg` 19, `skins` 53, `tachie` 17, `photos` 23, `head` 244, `roles` 146, `role` 22, `other` 120, `activity` 275, `ui` 305 |
| `card-focus.json` | face boxes the card crops are framed by: heroes 26, tidemarks 16, story figures 0 |

`scripts/build-data.ts` copies registry URLs into each entity's `assets` (R2 URLs
only; missing slots fall back to placeholders). No `mediaSrc('cg'|'scenes'…)` exists,
so the new `cg/` and `scenes/` objects are not consumed. `scenes/AVG_SCENE_*` IDs appear
in `ShipCabin.json` (`Bg`/`BgNight`) and `HeroState.json` (`BgId`) but are dropped during
`cabinLive` normalization.

### Unpacked game packages

`clean_0.1.3/` and `backfill_0.1.2/` (10,766 files, uploaded on 2026-12-23) and `resources_0.1.3/`
(1,180 files, what the installed app carries itself, first listed on 2026-12-29) are whole game
versions as they came, most of it menu parts and textures. `scripts/assets/r2-packages.ts`
names the 1,084 pictures the site takes from the packages: talent icons, Abyss supports, dungeon and
route pictures, currencies, gifts, the portraits and outfits that were missing, the parts of the
character screen, the signs of the phone, and the pictures of the event pages (breakthroughs, maps,
kitchen, scratch cards, figures, emotes, banners, each event at play, its scenes, the top-up events). A pick
is a cut-out picture (`Sprite/`) unless its `kind` says `Texture2D`. Picks only fill names the
bucket's own folders do not have, unless the pick is `redrawn`. The rest is counted, not listed.

To find pictures a page still lacks, compare the text columns of the game tables with the file
names of the bucket: a column such as `ShipCabin.Bg` or `ResDungeon.Background` names its file.
Pictures no table, text or story script names (menu parts, effects, scenery of the mini-games)
stay unused.

Where several packages hold a file of one name, the site takes the one of the latest package
(`packageAge`, from the date in `increment_YYYYMMDD` or `full_YYYYMMDD`). A pick with `until` stops at
the package of that day: later ones have something else under the name.

**A new package can hold a new picture under an old name.** The site then keeps showing the copy in the
bucket's own folder (`icons/`, `roles/`, `head/`, ...) until a pick with `redrawn` (the date of the package)
replaces it. After an upload, compare the pictures in use with the files of the same name in the new package
and look at the pairs that differ: most are only cut or compressed in another way.

On 2026-12-31 the owner had the 71 pictures of the game package of that day added which the bucket did not
have (`clean_0.1.3/hot_update/increment_20261231/`, the folder is named after the day, the package does not
say its version). 39 more differ from the older files in their bytes only and were left out. The package has
no sound the bucket lacks. The site uses one of the 71, the photo of Yuri.

Later that day the owner supplied the full package of version 0.1.3 and asked for all of it to be put on
the bucket. Only what the bucket did not have was added (12,529 files, 3.1 GB; the bucket has
27,336 objects, 6.5 GB, since), under `clean_0.1.3/hot_update/full_20261231/`
(pictures, sounds, and the game's data objects as JSON) and `spine/` (new skeletons with their atlas and
sheets); nothing was replaced. Left out:

- the program library of the game (`Assembly-CSharp.dll`): its makers forbid passing it on;
- suggestive art and voice lines of characters who look like children: the outfit scenes of the
  Tidemarks 500101, 500201, 500901, 501001, 501101 and 501201, two posters and the crops made of them.
  Do not add them later either;
- objects the unpacking tool could not read (24).

The package has no server tables, so `data/source/game-tables` is unchanged. The full-body art and the
animation of F. (`4009_*.webp`), Yuri (`3008_*.webp`) and Luo Wuyuan (`5009_*.webp`) and the animation of
Farrar (`5012_idle.webp`) are drawn from their skeletons (`Tachie_F`, `Tachie_Yuri`, `Tachie_LuWuyuan`,
`Tachie_Farrar`, animation `idle`).

The game drew some pictures anew under their old names, and the site takes the new ones (`redrawn` in
`r2-packages.ts`): Luo Wuyuan's art and portrait, the round heads of the characters, 26 items (materials of
the classes and talents, Anchor Point, a seed), the list cards of the Tidemarks of KPW-3 and RTW-5, and the
head of the scarecrow. The other pictures in use are the same as in the package, most of them in a lighter
format (the 2560x1080 scenes are 3 MB as PNG and 100 KB as WebP), and stay.

## Refreshing after an upload (by the owner)

```bash
npm run assets:r2-index                 # list bucket, read image headers, rewrite registries
npm run assets:r2-index -- --offline    # rebuild registries from the saved listing only
npm run data:build
```

`scripts/assets/r2-index.ts` works in three steps:

1. It lists the bucket through the Cloudflare API with `curl`. When
   `CLOUDFLARE_API_TOKEN` is set, it sends that token. A read-only R2 token is enough.
2. It downloads the first 1 KiB of each new or changed object from the public URL and
   reads the format and dimensions. Any object whose header is not a PNG or WebP is
   never linked; for example, an upload that stored only zero bytes.
3. It writes `data/assets/r2-objects.json`, `data/assets/splash-registry.json`
   (plus `unmapped`) and `data/assets/skill-icon-registry.json` — and the
   media registry.

Other asset scripts:

- `scripts/assets/r2-upload.ts` — **forbidden** (PUTs to R2).
- `scripts/assets/card-thumbs.py` — reads the splash art from the public bucket and
  writes the 3:4 card crops of `static/cards/` (plus `sm/` copies) and, for people of the story
  without a portrait, the 160x160 heads of `static/cards/cast/` (`card-focus.json`, `cast`).
  It never uploads.
- `scripts/assets/og-image.ts` — builds the link-preview images `static/og/<language>.jpg` from the
  running site (its style sheet, texts and drawings) and the splash art of three characters, read
  from the public bucket. Run it again when the name, the mark or the look of the site changes, and
  for a new language. It never uploads.

## Runtime

- `src/lib/assets.ts` defines `R2_PUBLIC_BASE` (the `r2.dev` URL above) and helpers
  `r2Src()`, `cardSrc()`, `cardSrcset()`. `r2Src()` returns a URL only when it points
  at the bucket.
- `SplashArt.svelte` always shows the still image first. When a character or Tidemark
  has both a still and an animated file, a toggle switches between them. The toggle
  choice is not stored, so every visit starts on the still image.
- Icons are resolved through `mediaSection('icons')`; voice lines through `voice/`.
- `scripts/lib/art.ts` turns game names into bucket files (portraits in `head/`, enemy
  heads, outfit and Tidemark images). It returns nothing when a name has no file, so a
  page shows the category placeholder and never a guessed picture.
- `src/lib/page-art.ts` names the scene behind each page banner; `Portrait.svelte`,
  `LinkTile.svelte` and `ItemTiles.svelte` show every portrait and icon tile.
- Farewell photos have a splash fallback; skins populate `hero.outfits[].imageSrc`;
  `tachie/` populates `hero.assets.fullBodySrc`.
- BGM is played directly by `src/lib/bgm.svelte.ts` (local `static/audio/` copies also
  exist).

## Known gaps / follow-ups

1. **Unused asset families**: `spine/` and `live2d/` need a viewer (their runtimes have
   their own licences); `textures3d/` and `fx/` have no use on the site.
2. **`unmapped` 898**: `spine/`, `live2d/`, `textures3d/`, `fx/` and the 22
   `Opray_*.wav` files, which are copies of `voice/`.
3. **No file in the bucket** (every empty picture slot compared with the package of 2026-12-31): the
   art of the Tidemarks 500901, 501001 and
   501101, and of 501201 everything but the portrait (left out on purpose, see above); the
   Reconstruction cuts of 5012 (`synergy_5012_*`); the icon of the speed bump of the tower defense
   (`TollStrip`); the icons of 90 items, most of them blueprints and enhancement
   stones that are not in the game yet; the heads of the enemies 1021, 3112, 3113 and 3128.
4. **Icons without a table**: items that only the texts name have no `Icon` column. `ITEM_ICON` in
   `scripts/lib/items.ts` gives them the file of the same kind and tier, and only where that is certain.
   The signs `icon_personalskills_*` stay unused (the life skills have no names in the table).
5. **Stale docs**: older layout paths (`characters/static_splashart/…`,
   `tidemarks/static_splashart_tm/…`, `skills/{basic_attack,skill,ultimate}/…`) no
   longer match the bucket; the live bucket is flat-key (see §Live bucket inventory).
6. **612346.xyz fan archive**: the import is complete (2,620 files inventoried,
   1,871 imported into R2, 1 source file 404s, archive branding excluded).
   Tooling and additive-only rules:
   [ARCHIVE_612346_INTEGRATION.md](ARCHIVE_612346_INTEGRATION.md).
