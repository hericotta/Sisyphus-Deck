# 612346.xyz Archive Integration

> Investigated and prepared 2026-12-17 from this host. Companion docs:
> [ASSET_R2_PIPELINE.md](ASSET_R2_PIPELINE.md), [DEVELOPMENT_STATUS.md](DEVELOPMENT_STATUS.md),
> [CLAUDE_WORK_REVIEW.md](CLAUDE_WORK_REVIEW.md) (the seven localization skills).
> Evidence labels: PASS / FAIL / BLOCKED / NOT TESTED.

## 1. What the archive is

`https://612346.xyz` is a ZeroERA fan archive ("ZEROERA FAN ARCHIVE // 赤潮 · 零纪元",
Chinese only; `/en/` exists for section pages but story pages return 404). It publishes the
game's own material in browsable form:

| Section | Archive content |
| --- | --- |
| Characters | 22 characters with profile, archive chapters, skill level tables, 100-level stat growth, voices, bond dialogues, outfits |
| Scenes | 120 displayed images: 86 scene backgrounds, 18 CG, 16 tachie (home page claims 156 frames) |
| Spine | 168 Spine 4.2 rigs (2 files each + texture page) |
| Audio | 313 BGM / ambient / SFX files |
| Story | 128 chapters, full scripts with speaker names (7,629 lines), backgrounds preserved |
| Live2D | 16 interactive models |
| Assets | 601 icons / textures / UI components |
| Config | Game-table viewer (155 tables, 15,272 rows claimed) |

The footer states "素材版权归 Yomio 所有。仅供学习与保存。" The repository owner
confirmed permission to use the in-game assets (the site already credits the rights
holder). This project keeps the source URL of every imported file for attribution.

The source is recorded here and in the overlay files only. The site shows no note that names
the archive (owner decision, 2026-12-22; see [CLAUDE.md](../CLAUDE.md)).

## 2. What was crawled (PASS)

`scripts/archive/crawl-612346.ts` (read-only, polite 120 ms delay, HTML cached):

| Result | Value |
| --- | --- |
| Pages fetched | 343 (home, 8 sections, 22 characters, 128 story chapters, 168 spine atlases, 16 live2d models) |
| Failures | 0 |
| Files inventoried | 2,620 across 18 families |
| Spine models | 168 |
| Live2D models | 16 |
| Story chapters | 128 |
| Story lines parsed | 7,629 (exactly the archive's own declared count) |

Generated outputs (git-ignored): `data/archive/inventory.json`,
`data/archive/story-lines.json`, `data/archive/cache/`.

## 3. Gap against the live R2 bucket (PASS, read-only)

Compared with the live listing (965 objects, 2026-12-17T11:12Z) via
`scripts/archive/import-to-r2.ts`:

- Archive files already in R2: **747** (all 545 voice lines, all 16 tachie, CG,
  40 scenes, most skins and icons).
- Archive files missing from R2: **1,871**.

| Target prefix | Missing | Notes |
| --- | ---: | --- |
| `spine/` | 508 | 168 rigs: atlas + skeleton + texture page |
| `audio/` (SFX) + `bgm/` + `ambient/` | 312 | 25 BGM, 5 ambient, 282 SFX |
| `head/` | 221 | character head avatars (fight/avg/NPC variants) |
| `roles/` + `role/` | 159 | class/role icons |
| `activity/`, `other/`, `textures3d/`, `ui/` | 480 | archive asset viewer (120 each) |
| `live2d/` | 79 | files of the 16 models |
| `icons/` | 57 | UI/item icons not yet in R2 |
| `scenes/` | 46 | scene backgrounds not yet in R2 |
| `skins/` | 7 | `Skin_Display_*` variants (R2 has the `Skin_List_*` equivalent) |
| `fx/` | 2 | effect images |

Not game material, excluded: `misc/reward-qr.png` (donation QR) and `brand/logo.webp`.

Measured/estimated volume (HEAD sampling): scenes ≈ 292 KB each → 46 ≈ 13 MB;
audio page 313 files ≈ 49.5 MB; asset viewer ≈ 106 KB mean → ≈ 51 MB;
spine/live2d are the heavy part (one Rydon skeleton is 720 KB; a Live2D texture is
~2.9 MB) and are estimated at several hundred MB. A full import is roughly 1 GB,
well inside the R2 free tier.

## 4. Information gaps (data, not files)

- **Story scripts**: local `story.json` has 83 AVG summary records with empty `lines`;
  the archive has 128 chapters with 7,629 speaker-tagged lines. Mapping archive chapter
  numbers to `AvgConfig` IDs is not 1:1 (local IDs are sparse: 1…40213). The archive
  reader does expose the exact game file name per chapter (`data-chapter="01before.csv"`),
  so a match is possible only when that name equals `AvgConfig.FileName` exactly.
  The archive also serves one JSON per script at `/zeroera/story/<FileName>.json`.
  Implemented (see §5a): **all 83 local AVG records / 4,785 lines** matched exactly
  by file name; nothing is guessed.
- **Character profile extras**: 10 of the 22 characters had no (or a nearly empty)
  profile card in this build's TextMap. `data/archive-overlay/character-profile.json`
  fills their 90 rows (birthplace, faction, ability, identity, likes…) from the archive,
  with VI/EN translations. The game's own card wins over `rows`; `laterRows` hold the facts the
  later build changed and win over the card. A row the archive leaves unknown stays unknown (`scripts/lib/profile.ts`, `tests/profile.test.mjs`).
- **Config viewer**: the archive serves the tables and texts of a later build. `data/source/`
  stays immutable; what differs comes in as an overlay on top of it (§5b).
- **Visual assets with no local consumer**: spine, live2d, SFX, role icons, archive UI
  textures. Importing them to R2 does not by itself add a feature; each needs a UI wiring
  decision (see `ASSET_R2_PIPELINE.md`).

## 5. Tooling added

| File | Purpose |
| --- | --- |
| `scripts/archive/lib.ts` | Pure parsers: story lines/meta, asset URL extraction, file-path extraction, family/key mapping, Spine atlas textures, Live2D file refs |
| `scripts/archive/crawl-612346.ts` | Read-only crawl → `data/archive/inventory.json` (+ `--story` → `story-lines.json`) |
| `scripts/archive/import-config.ts` | Tables of the later build → `data/archive-overlay/game-tables.json` |
| `scripts/archive/import-to-r2.ts` | Dry-run gap report; `--download` stages files with sha256; `--upload --confirm I_UNDERSTAND` writes only missing keys (HEAD before PUT, never overwrite, never delete) |
| `tests/archive-612346.test.mjs` | 8 offline tests of the parsers and key mapping |

npm scripts: `archive:crawl`, `archive:config`, `archive:story-overlay`, `archive:import`.

## 5a. Story-lines overlay (implemented, PASS)

- `crawl-612346.ts --scripts` fetches `/zeroera/story/<AvgConfig.FileName>.json` for the
  union of the 83 local AvgConfig names and the 86 reader chapters (119 of 120 fetched;
  one reader-only Chinese-named test script is 404). Each JSON has
  `{file, slug, code, title, bg, bgFile, bgm, lines:[{type, speaker, text, bg, sprites}]}`;
  `sprites` are the figures on screen, `dim` marks those who are not talking.
- `scripts/archive/build-story-overlay.ts` keeps only exact `FileName` matches against
  `AvgConfig` (with the rows of the later build) and writes `data/archive-overlay/story-lines.json`
  (committed; **75 chapters, 3,978 lines**, plus `bg`/`bgFile`/`bgm` references). A line
  carries `bg` only where the background changes and `art`, the sprite of the one
  figure who is lit.
- `data/archive-overlay/story-edits.json` holds what the game's own script files (CSV, read on
  2026-12-28) say differently from the archive's copy: 37 scripts, 126 lines in, 84 lines out.
  The archive keeps only the first option of a choice and runs the answers to all options
  together; the game's files have every option and where each one leads. They also correct slips
  of the pen and tell parts of `3001ps` and `3002bb` anew. The builder applies them
  (`scripts/archive/story-edits.ts`) and throws when a line it should take out is not there.
  Where the options of a choice lead to different lines, `branch` (1, 2…) stands on the option and
  on its answers (13 choices in 10 scripts); options that all lead to the next line have none.
- `data/archive-overlay/story-game.json` holds the game's own files of the package of 2026-12-31:
  the 15 scripts that it has in another version (`chapters`, 1,246 lines; six at the start of the main
  story are written anew) and 19 that are new (`newChapters`, 1,279 lines). A script stands in one of the
  two files only: the builder leaves out what stands here, and `scripts/lib/story-files.ts` reads both.
  No table names the new ones yet, so each says itself where it belongs: `event` (nine chapters of the
  spring event, `A1N01ps` … `A1N15ps`), `affinity` (character and level, from the file name) or `arc`
  (`01002008bb`), with the TextMap keys of its title and summary. Eleven scripts begin in a scene whose
  picture is in no source, and the music of eight chapters of the event is missing too. One script
  (`LuWuyuanHobbyLevel2`) has not been added.
- `extraChapters` in `story-lines.json` holds the 26 scripts `01001001bb` … `01002009ps` that are not in `story-game.json`: another version of
  the opening, set in Atlas, that no table names. `scripts/lib/atlas-arc.ts` gives them
  ids, places (`1-1` … `2-9`) and titles; the titles are this site's own. The builder takes
  out their colour tags and unifies `{{Player}}` and `领航者`. Only the scenes on deck have a
  picture and none of their music is on the bucket. The same list gives `TutorialSequenceAvg1` and `TutorialSequenceAvg2`
  (6 lines, no scene of their own) an id and a title; they stand among the unused scripts of `/story`.
- Not used: `3002ab`, `3010ab`, `3015ab` (the same lines as `3004ab`, `3012ab`, `3016ab`),
  the copies and the test scripts.
- `scripts/lib/story-scripts.ts` turns them into the lines, cast, scenes, music and place
  (stage or affinity level) of the matching AVG records; see `story.json` in
  `DATA_DICTIONARY.md`. A name keeps the portrait of the sprite lit most often for it, a
  hidden name ("？？？") links to nobody, and pictures come from the bucket or stay empty.
  Translations come from `data/localization/story-literal-translations.json`; a line without
  one shows its Chinese text.
- The merge is optional and reversible: delete the overlay file (or don't commit it) and
  the build output is unchanged.
- `node scripts/archive/build-story-overlay.ts --check` fails on drift.
- Verified: `data:build` PASS (all 83 AVG records then carried 4,785 lines),
  `data:validate` PASS with the same 2 warnings, 28/28 targeted tests PASS.

## 5b. Tables and texts of the later build

`data/source/` holds the build of 2026-11-25. Two committed overlays lift it to the later build
the archive serves:

- `data/archive-overlay/game-tables.json` (46 tables) lists changed fields, new rows and new
  tables. `npm run archive:config -- --fetch` downloads the tables and rebuilds it, `--check`
  compares. Notes of the developers and layout fields are left out. `scripts/lib/tables.ts`
  applies it, so every reader of `loadTables()` sees the later build.
- `data/archive-overlay/game-texts.json` (about 1,800 texts) is edited by hand: a text the later
  build changed or added, with its Vietnamese and English. A changed text that is also in
  `data/source` has its translation in the Crowdin text maps instead.
- Rows the later build merged or closed (three character stories) are kept, so nothing the site
  already showed is lost.

To take a newer build: fetch, read the diff, add the missing texts to `game-texts.json`, then
`npm run data:build && npm test`. A test fails for any text the site would show untranslated.

## 6. Safety rules for this import

1. R2 writes are additive only: a key that exists is skipped (fresh HEAD check),
   no overwrite, no delete, no rename.
2. Uploads require `CLOUDFLARE_API_TOKEN` with R2 edit rights **provided by the owner**
   and `--confirm I_UNDERSTAND`. The token is never printed or written to files.
3. The archive is fetched read-only, one request at a time with a delay.
4. Every imported object keeps `source URL → target key → size → sha256` in
   `data/archive/import-manifest.json`.
5. `data/source/` and `data/secondary/` are never modified; the archive cannot
   overwrite the project's authoritative data.
6. Attribution to the archive and the rights holder stays in the docs and manifest.

## 7. Proposed execution order

| Step | Scope | Needs owner |
| --- | --- | --- |
| 1 | Stage small families (`scenes`, `icons`, `skins`, `fx`, `head`, `roles`, `role`) | No (read-only download) |
| 2 | Upload staged files to R2 | Yes: R2 edit token |
| 3 | Re-index (`npm run assets:r2-index`) and rebuild (`npm run data:build`) | No |
| 4 | Wire new families into the UI (scene backgrounds, avatars, role icons) | Design decision |
| 5 | Story-lines overlay: match 128 archive chapters to local AVG records with evidence, then merge with provenance | Design decision |
| 6 | Spine + Live2D (largest, needs a viewer feature) | Scope decision |

## 8. Commands

```bash
# crawl (cached; add --refresh to re-fetch)
npm run archive:crawl -- --story

# gap report against a fresh live listing
npm run assets:r2-index            # refresh data/assets/r2-objects.json (read-only)
npm run archive:import

# stage a family (no credentials needed)
npm run archive:import -- --families scenes,icons,skins,fx --download

# upload only after the owner provides the R2 edit token
CLOUDFLARE_API_TOKEN=… npm run archive:import -- --upload --confirm I_UNDERSTAND
```

## 9. Status

- Crawl: **PASS** (343 pages, 0 failures, 2,620 files, 128 chapters / 7,629 lines).
- Gap report: **PASS** (1,871 missing vs the live bucket).
- Staging: **PASS** - first batch 112 files staged with sha256.
- Upload to R2: **PASS (first batch)** - 112 objects added (scenes 46, icons 57,
  skins 7, fx 2); bucket grew 965 → 1,077 objects; registries refreshed
  (`icons 242`, `scenes 86`, `skins 46`); `data:build` PASS.
- Remaining families (1,759 files: spine, live2d, audio, head, roles, activity,
  other, textures3d, ui): in progress / pending scope.
- Story-lines overlay: **PASS** - 83 chapters, 4,785 lines, exact FileName matches.
- Spine/Live2D consumption in the UI: **NOT TESTED** - no viewer yet.
