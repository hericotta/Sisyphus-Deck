# Development status

State of 2026-12-22. Counts change with the data: `data/normalized/meta.json` has the current
ones after `npm run data:build`.

## Running

- Production is <https://sisyphus-ze.vercel.app>, the only product domain. Vercel deploys every
  merge to `main`.
- All checks of [`CI.md`](CI.md) pass on `main`. The browser suite follows the current
  interface; a new page is crawled as soon as it is in the menu (`src/lib/domain.ts`), and a
  case that names a control has to change together with that control.
- A watcher on the owner's Termux host also builds `main` ([`SELF_HOSTING.md`](SELF_HOSTING.md)).
- Netlify builds a preview of each pull request; the owner does not use it for production.

## Known gaps

**In the game's own files** (nothing to fix here until a newer version arrives)

- 55 story records have text keys the files never contained; they get neutral labels.
- 9 stages name an enemy that has no record (`Stage.MonsterPreview`).
- 5 tables are empty: `Activity`, `Blueprint`, `EquipLevelUP`, `SkinVoice`, `VoiceFestival`.
- Enemies outside the field battles drop nothing: their pack is made of pools that do not exist.
- Cooking recipes list no ingredients.
- Some icons are in no source; [`ASSET_R2_PIPELINE.md`](ASSET_R2_PIPELINE.md) lists them.

**In this project**

- 6,058 keys have no Vietnamese text and would show Chinese with a badge (after the
  2026-12-31 text refresh the text map has 19,468 keys, 13,406 with Vietnamese).
- The game tables are of 2026-12-28, the texts of 2026-12-31. The package of that day has no tables: stats,
  levels, rewards and shops of what is new (Farrar, Yuri, the spring event) are not known yet.
- Eleven story scripts of that package begin in a scene whose picture is in no source, and eight chapters
  of the spring event have no music (`tests/story-reader.test.mjs` lists the scripts).
- Many of the 960 in-game phone messages (`UI.PhoneChat.*`) still have a weak English
  translation. No page shows them.
- 39 more story scripts of the fan archive (about 1,130 lines) wait for a translation
  ([`ARCHIVE_612346_INTEGRATION.md`](ARCHIVE_612346_INTEGRATION.md)).
- Some pages load large pictures on phones (`/expedition` 2.9 MB): the bucket has no smaller
  versions.
- The language is a cookie, so a page has one address for all languages and no `hreflang`.
- `scripts/validate-data.ts` holds exact counts: a change of the data changes them too.
- `spine/`, `live2d/`, `textures3d/` and `fx/` in the bucket have no viewer.
- Pull requests #40, #63 and #64 are older than the current structure and still open.
