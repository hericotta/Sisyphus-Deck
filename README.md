# Sisyphus · ZeroERA Database

> **Onboarding note (2026-12-17):** this README predates the Dec 15–17 expansion
> (Ship's Bridge UI, new routes, default locale `en`, asset/voice/BGM expansion) and
> several counts/coverage numbers below are outdated. The current, verified reference
> is in [`docs/PROJECT_CONTEXT.md`](docs/PROJECT_CONTEXT.md),
> [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md),
> [`docs/DATA_DICTIONARY.md`](docs/DATA_DICTIONARY.md),
> [`docs/ASSET_R2_PIPELINE.md`](docs/ASSET_R2_PIPELINE.md),
> [`docs/DEVELOPMENT_STATUS.md`](docs/DEVELOPMENT_STATUS.md) and
> [`docs/AGENT_HANDOFF.md`](docs/AGENT_HANDOFF.md).

A database/wiki for **Thủy Triều Đỏ: ZeroERA**, built from the supplied game tables, Chinese TextMap, item catalog, Crowdin XLIFF, and clearly-labelled secondary translation files.

The project is intentionally database-first: every record keeps its source file, source table, original ID, and source row. Missing translations, unresolved links, empty source tables, and unverified media are shown as such instead of being filled with guessed content.

## Stack

| Layer | Version / choice |
|---|---|
| SvelteKit | `3.5.x` |
| Svelte | `5.60.x` |
| TypeScript | `6.0.x` |
| Vite | `8.4.x` |
| Tailwind CSS | `4.3.x` |
| Adapter | `@sveltejs/adapter-node` |
| Runtime | Node.js 24 |
| Data read model | Normalized JSON under `data/normalized/` |

SvelteKit 3-specific notes:

- There is no `svelte.config.js`; the adapter is configured in `vite.config.ts`.
- `$lib` is not used. The project uses `#lib` / `#lib/*` package imports and matching TypeScript paths.

## Quick start

```bash
npm install
npm run data:build      # verifies hashes and regenerates data/normalized/
npm run data:validate   # validates counts, IDs, links, provenance, and hashes
npm run check           # svelte-check
npm test                # node:test
npm run build           # production build via adapter-node
npm run test:e2e        # spawn the built server and smoke-test routes
npm run dev             # development server
```

`data/normalized/*.json` is generated and ignored by Git. A fresh checkout must run `npm run data:build` before development or production use.

For an adapter-node production preview:

```bash
npm run build
ORIGIN=http://127.0.0.1:4173 BODY_SIZE_LIMIT=8M PORT=4173 HOST=127.0.0.1 node build
```

`ORIGIN` keeps SvelteKit's CSRF origin check aligned with the local HTTP URL. Behind a reverse proxy, configure `ORIGIN` or the adapter-node protocol/host headers instead.

The site has no admin console or raw-table browser: both were removed because readers do not use them. Source tables stay in `data/source/` and the generated read model in `data/normalized/`.

No production deployment is performed by this repository.

Production runs on Vercel (free Hobby plan, auto-deploy from `main`). Other deployment options (Netlify free subdomain, Render/Railway/Fly.io, VPS + Docker + Caddy, or a manual Node service), environment variables, HTTPS, and the difference between a live site and real-time CMS editing are documented in `docs/DEPLOYMENT.md`.

## Routes

| Route | Purpose |
|---|---|
| `/` | Dashboard, source status, module summary, featured characters, story |
| `/characters`, `/characters/[id]` | Characters, stars, levels, skills, resonance, subcards, voices |
| `/tidemarks`, `/tidemarks/[id]` | Tidemark cards (SubCard system), levels, breakthroughs, tiered effects, story |
| `/equipment`, `/equipment/[id]` | Equipment, suits, main attribute references |
| `/items`, `/items/[slug]` | Item catalog and source-item table browser |
| `/source-items/[slug]` | Individual source-table item record |
| `/enemies`, `/enemies/[id]` | Monsters, levels, skills, stage and drop references |
| `/buffs`, `/buffs/[id]` | Buffs and effects |
| `/drops`, `/drops/[id]` | Drop packs, pools, rewards, stages |
| `/recipes`, `/recipes/[slug]` | Recipe and ItemCompose records |
| `/stages/[id]` | Stage detail, preview monsters, drops |
| `/story`, `/story/[slug]` | Story/lore archive |
| `/search` | Global search across normalized entities |
| `/api/locale/[locale]` | Locale cookie switch |

Locales: English (`en`, default), Vietnamese (`vi`), Simplified Chinese (`zh`). The locale is stored in the `locale` cookie and resolved in `hooks.server.ts`.

## UI, accessibility, and performance

- Theme references the public ZeroERA site palette: `#0d0f14` background, crimson accents (`#c41d3b`, `#e2334f`, `#ff5a74`), neutral grays, and a warm off-white. Archivo Black is self-hosted for display headings.
- Responsive dark shell with collapsible desktop sidebar and mobile drawer.
- Mobile drawer closes with `Escape`, locks background scrolling, leaves the tab order when closed, and exposes `aria-expanded` / `aria-controls`.
- Skip-to-content link, visible focus outlines, `aria-current` pagination, reduced-motion support, and horizontally scrollable data tables.
- Sidebar counts and status labels come from normalized metadata and the active locale instead of hardcoded English text.
- Search index text is lowercased once and cached.
- Character pages group skills into Normal Attack, Skill, Ultimate, and Resonance (1–5), with level sliders for character levels and skill scaling where `HeroTalentLevel` data exists.
- Tidemark pages expose level, breakthrough, talent, and tiered-effect sliders from `SubCard*` tables.
- Enemy pages show Unit combat stats, resolved combat skills, and a MonsterGrowth stat slider.
- Vietnamese name corrections (`Lưu Phong → Liufeng`, `Yongzhou → Oday`) are applied deterministically during normalization and recorded in `localization.json`; source files are not modified.
- Splash art is resolved through one manifest-backed naming convention and verified against the original `Zeroera Asset` folder. Sixteen animated WebPs preserve every frame, timing, alpha channel, and infinite-loop metadata; fourteen are display-sized derivatives capped below static-host file limits while the originals remain untouched. Character/Tidemark heroes load eagerly with reduced-motion and broken-image fallbacks.

## Data model

Source inputs are immutable copies. Primary sources are verified from `data/source/SHA256SUMS`; secondary translation inputs are verified from `data/secondary/SHA256SUMS`.

```text
data/
  source/                  immutable primary inputs
    game-tables/           extracted 156 tables
    SHA256SUMS
  secondary/               secondary translation inputs, hash-verified
    game_items_vi.json
    game_items.json
    SHA256SUMS
  reference/               UI reference archive only
  normalized/              generated read models (ignored by Git)
```

Normalized files:

| File | Contents |
|---|---|
| `meta.json` | generation metadata, source verification, counts, localization stats, warnings |
| `tables-index.json` | 156 table inventory with fields, counts, hashes |
| `characters.json` | 22 character dossiers with grouped skills, resonance variants, level/break tables, voices, talents, and linked Tidemarks |
| `tidemarks.json` | 20 Tidemark cards (SubCard system) with levels, breakthroughs, talents, tiered effects, story, and linked characters |
| `skills.json` | 278 skills |
| `equipment.json` | 54 equipment records |
| `items.json` | 382 item-catalog records |
| `source-items.json` | 296 source-table item records |
| `enemies.json` | 59 monsters |
| `buffs.json` | 8 buffs |
| `drops.json` | 168 drop packs |
| `recipes.json` | 42 recipes + 30 ItemCompose records |
| `stages.json` | 108 stages |
| `story.json` | 1,214 story/lore records |
| `search-index.json` | 2,580 search documents |
| `localization.json` | resolved VI map, translation-source map, stats |

Latest verified counts:

- 156 tables / 14,286 source records
- 22 characters, 20 Tidemarks, 278 skills, 54 equipment
- 382 item catalog records, 296 source item records
- 59 enemies, 8 buffs, 168 drops
- 72 recipes, 108 stages, 1,214 story records
- 2,580 search documents

## Localization policy

The translation pipeline is deterministic and does not invent machine translations.

1. **Crowdin XLIFF is the primary source.** Only non-empty, non-conflicting targets whose state is `translated` or `final` and whose source text matches the Chinese TextMap are imported directly.
2. **Secondary sources are used only where Crowdin is missing.** The hash-verified files `game_items_vi.json` and `game_items.json` provide item names, descriptions, and exact source-text matches. Vietnamese is used for VI; the existing English fields are marked as secondary.
3. **Existing translations are reused by exact source text.** If a key has no direct translation but its Chinese text has exactly one translation under another key, that translation is reused and labelled `reuse-crowdin`.
4. **Original Chinese is kept when context is insufficient.** Records without a safe translation show the Chinese text with a `ZH` fallback badge. No translation is fabricated.
5. **Conflicts are not guessed.** Four conflicting TextMap keys are excluded from direct VI import:
   `DesIgna_Attack_1`, `DesServal_Ultimate_1`, `NameIgna_Attack_1`, `NameServal_Ultimate_1`.

Latest coverage:

- 10,269 of 10,396 TextMap keys have a Vietnamese value
- 10,221 direct Crowdin keys, 47 legacy-dist-v30 keys, 1 exact-text reuse key
- 382 item names and 356 item descriptions have secondary VI translations
- 4 VI name occurrences corrected (`Lưu Phong → Liufeng`, `Yongzhou → Oday`) without modifying source files
- 55 story records (88 fields) carry TextMap keys the shipped game source never contained (`VoiceName.*`, `VoiceDes.*`, `HobbyStoryDes.*`, `AvgSummary.4001ps+`). No translation can exist without game-side source; the site shows neutral `voice #id`-style labels instead of raw keys, and `data:validate` lists the exact keys. No story record with real Chinese text lacks Vietnamese.

Translation provenance is exposed in fallback badges, detail-page provenance panels, and `localization.json`.

## Known limitations

- No official English game localization exists. English is limited to `Hero.NameEng` plus clearly-labelled secondary item fields.
- No complete canonical Vietnamese master exists. Crowdin alone covers a small fraction of TextMap keys.
- All art is served from the public Cloudflare R2 bucket `zeroera-assets`; the repository ships none. `npm run assets:r2-index` lists the bucket and writes `data/assets/splash-registry.json` and `skill-icon-registry.json` with public R2 URLs. Slots with no readable file on R2 fall back to a placeholder. Character and Tidemark pages show the still image by default, with a toggle to the animated one when both exist.
- R2 files that match no playable hero or naming rule (Chonglan, LuWuyuan, Preview_Cangqi/Trophy/Tyr, a test JPEG) and unreadable uploads are listed under `unmapped` in the splash registry and are not shown.
- No verified skill/equipment/item/enemy/UI/story/video asset manifest exists because those source assets were not supplied.
- Five source tables are empty: `Activity`, `Blueprint`, `EquipLevelUP`, `SkinVoice`, `VoiceFestival`.
- Nine `Stage.MonsterPreview` references do not resolve to `Monster` records and are marked unresolved.
- Item IDs are not globally unique; item identity is `(id, type)`, and source-item identity is `(table, id)`.
- No formal JSON Schemas exist for all 156 tables; the validator checks the normalized read model and inventory, not every source field.
- A local Git repository has an `origin` remote configured, but nothing has been pushed.

## Verification

Latest local checks:

| Command | Result |
|---|---|
| `npm run data:build` | passed; 18 files, 31.68 MB |
| `npm run data:validate` | passed; 2 warnings (55 dangling-key records carry TextMap keys absent from shipped source — game-side gap, not translation) |
| `npm run check` | 0 errors, 0 warnings |
| `npm test` | 133 tests: 117 passed, 16 failed — all 16 in the production-watcher suite and only under this Android/Termux host, whose `bash` shim lacks `${BASH_SOURCE[0]}`; they pass on CI (ubuntu) |
| `npm run build` | passed; no asset exceeds 25 MB |
| `npm run test:e2e` | 59 HTTP checks passed against the built adapter-node server, including served animation bytes/loop/MIME |
| production smoke test | all major routes returned 200; unknown route returned 404 |

Documentation:

- `docs/DEPLOYMENT.md` — production hosting on Vercel (`vercel.json`) and other options
- `docs/SELF_HOSTING.md` — Termux supervisor, auto-deploy watcher, tunnels, DNS/TLS
- `docs/DESIGN_SYSTEM.md` — palette, typography, layout patterns
- `docs/ASSET_R2_PIPELINE.md` — asset inventory and R2 pipeline
- `docs/SOURCE_INVENTORY.md`, `docs/SOURCE_TABLE_SCHEMA_INVENTORY.md` — game data sources
