# Project Context — Sisyphus · ZeroERA Database

> Onboarding snapshot: 2026-12-17. Verified against `origin/main` `51f5201` and the
> live R2 bucket. Companion documents: [ARCHITECTURE.md](ARCHITECTURE.md),
> [DATA_DICTIONARY.md](DATA_DICTIONARY.md), [ASSET_R2_PIPELINE.md](ASSET_R2_PIPELINE.md),
> [DEVELOPMENT_STATUS.md](DEVELOPMENT_STATUS.md), [AGENT_HANDOFF.md](AGENT_HANDOFF.md).

## 1. Identity

**Sisyphus — ZeroERA Database** is a community database and wiki for the game
**Thủy Triều Đỏ: ZeroERA (赤潮零纪元)**. It collects, normalizes, cross-links and
publishes the game's world, characters, Tidemark cards (SubCard system), equipment,
items, enemies, stages, story/lore, systems and localization into a single
searchable, structured read model.

- Repository: `https://github.com/hericotta/Sisyphus-Deck` (public, default branch `main`).
- Package name in `package.json`: `scarlet-tide-wiki` (historical; the product name is Sisyphus).
- Languages: Vietnamese (`vi`) and English (`en`) targets, Simplified Chinese (`zh`) source, and
  Japanese (`ja`) and Russian (`ru`), which the game does not have and this repository writes itself
  ([`JAPANESE.md`](JAPANESE.md), [`RUSSIAN.md`](RUSSIAN.md));
  content keys are `zh-Hans` TextMap keys.
- No user accounts, no admin console, no write API, no database server. The site is a
  read-only SSR application over generated JSON.

## 2. Goals and principles

These principles are the project's identity and must be preserved:

1. **Data-driven** — every page reads structured normalized JSON generated from immutable
   source files. No hand-typed game facts in Svelte components.
2. **Accuracy first / provenance** — every entity keeps `provenance {sourceFile, sourceTable,
   originalId/row}` and its `raw` row. Untranslated text stays Chinese with a fallback badge.
   Translations are never fabricated.
3. **Completeness** — cover every table and entity the supplied sources contain.
4. **Consistency** — JSON database, registries, generated read model and UI must agree.
5. **Scalability** — new tables/entities should flow through `scripts/build-data.ts` and
   `src/lib/server/data.ts`, not ad-hoc pages.
6. **Preservation** — do not delete or rewrite working features while evolving them.
7. **Maintainability** — small, validated steps with reproducible commands.
8. **Transparency** — mark verified vs unverified vs inferred data.

## 3. History at a glance

- Repository created 2026-12-06. `main` has 552 commits and 206 PRs; main contributors
  `claude` (agent commits), `hericotta`, `github-actions[bot]`.
- Early December: data pipeline, localization (Crowdin + secondary + legacy TextMap),
  Rust validation tool (`tools/zeroera`), Termux self-hosting with auto-deploy watcher.
- Dec 9–14: localization governance, multi-locale registry experiments (later reverted to
  en + vi on Dec 14, commit `3b07af8`), design system, UI refinements.
- Dec 15–17: large UI expansion (Ship's Bridge shell, character/tidemark/equipment
  redesigns, `/abyss`, `/gacha`, `/planner`, `/compare`, deck-battle, cabin-live, shops,
  etc.), official-site visual motifs, R2 asset expansion (item/skill icons, voice lines,
  BGM, outfits, full-body art, farewell photos), 3–48 merged PRs per day.
- A separate autonomous QA branch (`qa/ai-qa-agent`, 6 commits "feat(qa): phase 1..6")
  exists locally in `~/ScarletTide-Wiki` and is **not merged** into `main`. Its Markdown
  reports (`QA_*.md`) live only on that branch.

## 4. Ecosystem and access status

| Component | Location | Access verified this onboarding |
| --- | --- | --- |
| GitHub | `hericotta/Sisyphus-Deck` | **PASS** — `gh` authenticated as `hericotta`; PRs, runs, deploy statuses read |
| Vercel | current product domain `https://sisyphus-ze.vercel.app` (confirmed by owner 2026-12-17); legacy stale URL `https://sisyphus-deck-nguyenducanh7208-5986.vercel.app` | **PASS** — public HTTP serves current `51f5201` build (routes, title, `lang="en"`, entry hash match; QA probe 10/10); dashboard, build logs, env vars, domains **BLOCKED** (no Vercel CLI/token on this host) |
| Railway | GitHub integration `railway-app[bot]` ("Deployed to Railway", env `magnificent-hope / production`) | **NOT VERIFIED** — deployment records visible through GitHub; public URL unknown/not documented |
| Netlify | site `sisyphusdeck` (`netlify.toml` in repo) | **DORMANT** — owner decision 2026-12-19: `sisyphus-ze.vercel.app` is the only production domain; Netlify is ignored, never deploy or probe |
| Cloudflare R2 | bucket `zeroera-assets`, account `3478f2ed71c91d9101439bc17afe0315`; public base `https://pub-c8b63c2a5d9646dbafb27caeb7e4dccc.r2.dev` | **PASS (read-only)** — SigV4 keys in `~/.config/zeroera/r2.env`; live ListObjectsV2 works (965 objects, 287.7 MB). No writes performed. |
| Crowdin | project `sca-tid-zeroera`, id `950551` | **NOT USED** — auto-sync removed by owner decision 2026-12-19; checked-in mirrors are the final corpus, owner updates by hand |
| Local Termux production | auto-deploy watcher + supervisor, `127.0.0.1:3001` | **PASS** — running; local deploy state `origin/main` `51f5201` at 11:11Z; public tunnel `https://sisyphus.share.zrok.io` is the configured `ORIGIN` |

> Never print or commit credential values from `~/.config/zeroera*` or `.env` files.

### Deployment state (updated 2026-12-17)

The current product domain is **`https://sisyphus-ze.vercel.app`** (confirmed
by the owner). Verified from this host on 2026-12-17: HTTP 200 on `/`, `/guide`,
`/compare`, `/planner`, `/tidemarks`, `/characters`, `/characters/5006`; title
`Sisyphus · ZeroERA Database`; `lang="en"`; JS entry `start.fZtrBAfm.js` (same as the
local `51f5201` build); character page references `skins/Skin_List`, `tachie/`, `voice/`;
QA production probe **10/10 PASS**.

The old URL `https://sisyphus-deck-nguyenducanh7208-5986.vercel.app` (and its
`git-main` alias) belongs to a legacy project and serves a pre-Dec-15 build (404 on
`/guide`, `/compare`, `/planner`; old title; `lang="vi"`; entry `start.IXgmNm5w.js`).
It is **not** the product domain; the owner may redirect or disable it in the Vercel
dashboard. Vercel dashboard/logs/env/domains remain unreachable from this host
(no CLI/token). See [DEVELOPMENT_STATUS.md](DEVELOPMENT_STATUS.md).

## 5. Decisions that must not change without approval

- **R2 is the single asset origin.** No game images are committed under `static/`; the only
  local images are derived UI crops (`static/cards/**`, `static/og/<language>.jpg`, placeholder SVGs)
  enforced by `tests/assets.test.mjs`. Never upload from the website back to R2
  (`scripts/assets/r2-upload.ts` exists but must not be run without explicit approval). Never PUT/DELETE/overwrite objects in `zeroera-assets`.
- **No fabricated translations.** Crowdin approved/translated targets first, then
  hash-verified secondary item files, then exact-source-text reuse, then Chinese fallback.
  Conflicts (`DesIgna_Attack_1`, `DesServal_Ultimate_1`, `NameIgna_Attack_1`,
  `NameServal_Ultimate_1`) are excluded, not guessed.
- **Primary sources are immutable.** `data/source/*` and `data/secondary/*` are hash-pinned
  in `SHA256SUMS`; corrections (e.g. `Lưu Phong → Liufeng`, `Yongzhou → Oday`) are applied
  during normalization, never by editing source files.
- **SvelteKit 3 conventions**: no `svelte.config.js` (adapter configured in `vite.config.ts`);
  `#lib` / `#lib/*` package imports instead of `$lib`.
- **No admin console / raw-table browser / write API.** These were intentionally removed;
  `/database`, `/admin`, `/api/raw/*`, `/api/search` are expected to 404.
- **No production mutations from agents** (no pushes to `main`, no Vercel/Railway/Netlify
  config changes, no env/domain changes, no R2 writes) without explicit owner approval.
- **Existing docs are partly stale** — trust code + generated `data/normalized/meta.json`
  first; update docs when facts change (see [DEVELOPMENT_STATUS.md](DEVELOPMENT_STATUS.md)).

## 6. Data and asset sources in the workspace

- `data/source/StringCn_zh-Hans.textmap.json` — 10,396 Chinese localization keys (flat map).
- `data/source/ScarletTide-ZeroEra-GameTables.zip` — extracted to 156 JSON tables (14,286 rows) in
  `data/source/game-tables/ScarletTide-ZeroEra-GameTables/`.
- `data/source/ZeroERA_Items_Original_zh-Hans.json` — 382-row item catalog.
- `data/source/Thủy Triều Đỏ_ ZeroERA_vi.xliff` — Crowdin XLIFF snapshot (13,229 units).
- `data/secondary/*` — hash-verified VI/EN item files and legacy VI TextMap (v30).
- `data/crowdin/{en-US,vi-VN}` — English and Vietnamese text maps, corrected in the repository.
- Cloudflare R2 `zeroera-assets` — live bucket with 965 objects / 287.7 MB across
  `voice/`, `icons/`, root splashes & skill icons, `scenes/`, `skins/`, `cg/`, `tachie/`,
  `photos/`, `bgm/`. See [ASSET_R2_PIPELINE.md](ASSET_R2_PIPELINE.md).

The `~/yomio-cdn` workspace in this environment is an **unrelated dead-end investigation**
(read-only CDN recon of `cdn.yomio.cn` that returned 0 assets) plus APK forensics; nothing in
the website references it.

## 7. How to verify you understand the current state

```bash
git log -1 --oneline                     # expect origin/main 51f5201 or newer
cat data/normalized/meta.json | jq '.counts, .generatedAt'   # after npm run data:build
npm run data:validate
npm run check
npm test
npm run build
```

See `AGENTS.md` for the working agreement and `docs/DEVELOPMENT_STATUS.md` for the current
open issues and priorities.
