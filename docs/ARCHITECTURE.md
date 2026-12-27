# Architecture — Sisyphus · ZeroERA Database

Checked against the code on 2026-12-22 (sections 2, 3 and 5; the rest on 2026-12-17).

## 1. Stack

| Layer | Choice |
| --- | --- |
| Framework | SvelteKit `^3.5.0` (no `svelte.config.js`; adapters configured in `vite.config.ts`) |
| UI | Svelte `^5.60.2`, Tailwind CSS `^4.3.5` (`@tailwindcss/vite`, tokens in `src/app.css`) |
| Language | TypeScript `^6.0.3`, `node:test` for tests |
| Build | Vite `^8.4.1` |
| Adapters | `@sveltejs/adapter-node` (default), `adapter-vercel` (`VERCEL=1`), `adapter-netlify` (`DEPLOY_TARGET=netlify`) |
| Runtime | Node >= 22.18, which runs `.ts` files as they are (CI and hosts use 24) |
| Data | Generated JSON read model in `data/normalized/` (git-ignored) |
| Assets | Public Cloudflare R2 bucket `zeroera-assets` + small derived crops in `static/` |
| Fonts | `@fontsource-variable/noto-sans`, `@fontsource/archivo-black`, declared in `src/fonts.css`; the text fonts and the numerals are preloaded in `src/hooks.server.ts` |
| Other deps | `pinyin-pro` (character CV pinyin) |
| Rust tool | `tools/zeroera` (edition 2024, read-only audit/validation CLI) |

`package.json` `imports` maps `#lib` → `./src/lib` and `#lib/*` → `./src/lib/*`; all code
imports `#lib/...` (not `$lib`).

## 2. Directory map

```text
src/
  app.html, app.css, hooks.server.ts, hooks.client.ts, app.d.ts
  lib/
    components/ (~54 Svelte components: Shell, Sidebar, Topbar, SearchBox, SearchPalette, SplashArt,
                 Portrait, RoleIcon, BgmPlayer, SettingsMenu, Detail*, Entity*, Filter*, Pagination…)
    messages/{vi,en,zh}.ts        UI catalogues (~1,050 keys each, identical key sets)
    server/{data,locale-projection,abyss,story,messages,player,updates}.ts
    *.ts                         format, i18n, languages, language-availability, assets,
                                 search-text, pagination, domain, entity/enum/equipment-display,
                                 attribute-registry, ascension, gacha-calc, gacha-sim, planner, abyss,
                                 theme, bgm.svelte.ts, reading.svelte.ts (story read marks), birthdays,
                                 player (profile cookie), player-name, avatars, transfer-code
  routes/**                     44 pages (see §4)
scripts/
  build-data.ts                  the data build: runs the steps below in order, writes the files
  tsconfig.json                  types of this folder, checked by `npm run check` (tsc -p scripts)
  lib/                           sources, tables, texts, textmap, xliff (loading); records/
                                 (characters, Tidemarks, enemies, stages, story…); systems/
                                 (mode and progression pages); items, drops, search-index, meta…;
                                 game-tables.ts (the fields the build reads of each game table),
                                 types.ts (what the steps hand to each other)
  validate-data.ts               read-model validator (hard-coded counts + invariants)
  validate-skill-descriptions.ts
  smoke-test.ts                  built-server HTTP smoke test (`npm run test:e2e`)
  localization/*                 intelligence, translation layers, language registry, status report
  crowdin/validate-translations.ts  checks the translation files (`npm run test:crowdin`)
  archive/*                      crawl of the fan archive, story and chapter overlays
  security/secret-scan.ts        secret scan of the working tree or the history
  assets/*                       r2-index, r2-upload, card-thumbs, og-image
  operations/*                   Termux supervisor, boot, watchdog, ops-status
  production-auto-deploy.sh      Termux deploy watcher
  zeroera-local-hosting.sh, zeroera-zrok-tunnel.sh, dns/tunnel adapters, checks
data/
  source/                        immutable primary inputs (hash-pinned)
  secondary/                     immutable secondary translations (hash-pinned)
  crowdin/                       the Vietnamese and English text maps, corrected here
  archive-overlay/               story scripts and character chapters of the fan archive
  localization/                  language registry, intelligence, candidates, story literals,
                                 ja/ and ru/ (the Japanese and Russian of the site,
                                 docs/JAPANESE.md, docs/RUSSIAN.md)
  assets/                        R2 listings + registries
  normalized/                    generated read model (git-ignored, 17 files)
  reference/                     reference archive only
tests/                           41 node:test files
qa/                              autonomous Playwright QA harness (separate package)
tools/zeroera/                   Rust CLI (contracts/v1 JSON output)
contracts/v1/                    JSON Schemas for the Rust tool
docs/                            engineering docs (this file among them)
.agents/skills/                  localization/writing skills for agents
security/                        audit, hardening notes, testing, response playbook
.github/workflows/               ci.yml, qa.yml, security.yml (docs/CI.md)
```

## 3. Request and data flow

```text
data/source + data/secondary + data/crowdin + data/localization + data/assets
        │
        ▼  node scripts/build-data.ts
data/normalized/*.json (17 files, ~26 MB; slimLocalized() of scripts/lib/localized.ts
        │  leaves out translations that repeat vi/en), and split/: characters and story as
        │  a list plus one file per record, which is what the server reads of these two
        │  readJson() at runtime: DATA_DIR or ./data/normalized (module-level Map cache)
        ▼
src/lib/server/data.ts ──► +page.server.ts ──► localizedLoad() / forLocale()
        │                       (one language per page, no internal fields)
        ▼
src/routes/**/+page.svelte  ◄── client helpers (display(), t(), foldText, paginate…)
        │
        └─ browser loads images/audio from https://pub-c8b63c2a5d9646dbafb27caeb7e4dccc.r2.dev/...
           and local derived crops under /cards/**
```

- Every route is SSR on demand (`ssr`/`prerender` are not customized).
- `src/hooks.server.ts`: resolves `locals.locale` from the `locale` cookie (validated against
  `languages.json`, fallback `defaultLocale()` → `en` if available), rewrites `%lang%` and
  injects `og:title`/`twitter:title`, sets security headers (`nosniff`, `X-Frame-Options: DENY`,
  `Referrer-Policy: strict-origin-when-cross-origin`, `Permissions-Policy`, HSTS, and a
  basic CSP for answers that are not pages) and
  `cache-control: private, no-cache, must-revalidate` + `vary: cookie`; 301s `/tide-scars*`
  to `/tidemarks*`.
- `vite.config.ts` holds the CSP of pages: scripts only from the site itself, inline scripts by
  hash, images and sound also from the R2 bucket. A new outside host, or an inline script or
  handler, has to be added there; the smoke test and the QA crawl fail when the policy blocks
  something a page needs. Vercel preview deployments keep the basic CSP because of the toolbar.
- `src/lib/server/locale-projection.ts`: `forLocale(value, locale)` projects localized
  `{key, zh, translations:{…}, vi, en}` shapes to the active locale (memoized WeakMap) and
  `localizedLoad(fn)` feeds page loads with `locals.locale`.
- `src/lib/player.ts`, `src/lib/server/player.ts`: the visitor's profile, a name and one of the
  game's avatars. It is the cookie `player` (`"14.Minh"`, HttpOnly, Lax, 400 days from the last
  visit); nothing is stored on the server. `localizedLoad` puts the name into the page data where
  a text means the player (`src/lib/player-name.ts` has the rules; where the word is the office,
  as in "become the Navigator", it stays) and the avatar on records with `player: true`.
  Without a profile the data goes out unchanged. A page whose texts must keep the game's word
  passes `{ names: false }` (search, news).
- `src/lib/planner-store.ts` (upgrade plans, owned materials, highest dungeon floors) and
  `src/lib/checklist.svelte.ts` (achievements, tasks and the other rewards of `/resource-totals`
  ticked off) keep their data in `localStorage` only.
- `src/lib/transfer-code.ts`: the profile, the read marks, the upgrade plan with the owned
  materials and the ticked entries as a text for another browser. Made and read in the browser only.
- `src/lib/server/updates.ts`: the announcements and the devlog. To add one, put an entry at the
  top of its list, in all five languages; the home page shows the first of each list.
  `src/lib/news-read.ts` and `NewsPopup.svelte`: the newest announcement opens in a window once,
  over the first page a visitor opens. The layout load sends it only while the cookie does not
  name it, and the code of the window is loaded only then. On `/announcements` every entry has a
  button that opens its window again; that does not touch the cookie. An announcement with a
  `theme` gets a window with decorations of its own (`christmas`: `ChristmasScene.svelte`); one with
  `contact` shows the links of `src/lib/contact.ts` below its text (`ContactLinks.svelte`).
- `src/lib/server/data-changelog.ts`: the data changelog at `/changelog` - what each new game
  build brought into the resources, with per-part file counts and sizes verified from a SHA-256
  diff. Entries carry their text in all five languages and name their source; the page renders
  the numbers, it never types them.
- `src/lib/server/data.ts`: synchronous cached JSON reads; exports getters for meta, tables
  index, systems, characters, tidemarks, upcoming, equipment, items, redirects, enemies,
  buffs, recipes, stages, story, search index, localization, raw tables (unused
  legacy exports remain). `search()` ignores accents (`src/lib/search-text.ts`), needs every
  word of the query, and ranks matches in the name first, then by entity type.
- `forLocale()` also drops the fields in `SERVER_ONLY_FIELDS` (`raw`, `provenance`,
  developer comments), so they never reach the browser (`tests/payload.test.mjs`).
- `src/lib/server/story.ts`: reading order of the story scripts (by chapter, by character,
  unused ones) and the lines of a script grouped by speaker.
- `src/hooks.client.ts`: when a page's JavaScript fails to load (weak connection, new
  deployment), the page is fetched from the server again, at most once in ten seconds.
- No database, no ORM, no server session store, no client data fetching.

## 4. Routes (all under `src/routes`)

| Area | Routes |
| --- | --- |
| Home | `/` |
| Characters | `/characters`, `/characters/[id]`, API `GET /characters/[id]/story` (localized story chapters, `private, no-cache`) |
| Tidemarks | `/tidemarks`, `/tidemarks/[id]` |
| Equipment | `/equipment`, `/equipment/[id]` |
| Items | `/items` (the 162 items of the game by group; `?tab=names` lists 195 names it does not use yet), `/items/[slug]` (sources, uses, choices of a box) |
| Enemies / combat | `/enemies`, `/enemies/[id]` |
| Drops / recipes | `/drops` (one overview of who gives what), `/recipes` (tabs recipe/compose), `/recipes/[slug]` |
| Stages / story | `/stages`, `/stages/[id]`, `/story` (table of contents; a filtered list with `q`, `kind` or `page`), `/story/[slug]` (reader for scripts, chapter page, or a single entry) |
| Search | `/search` |
| Planning | `/compare` (≤4 ids + level), `/planner` (plans and owned materials in localStorage, `?add=hero:5001,tidemark:300101`) |
| Abyss | `/abyss`, `/abyss/[route]`, `/abyss/[route]/[season]` |
| Systems pages | `/achievements`, `/tasks`, `/cabin-live`, `/top-up`, `/customization`, `/deck-battle`, `/expedition`, `/gacha`, `/guide`, `/laimont-kitchen`, `/life`, `/phone`, `/piece-blocks`, `/player-level`, `/resource-dungeons`, `/resource-totals`, `/shops` |
| Redirects (301) | `/buffs`, `/buffs/[id]`, `/features` → `/abyss`; `/source-items*` and `/items/itemdb-*` → the item's page, `/drops/[id]` → the stage or enemy that uses the pack (`redirects.json`); `/tide-scars*` → `/tidemarks*` (hooks) |
| Profile and news | `/profile` (form actions `save` and `remove`), `/announcements`, `/devlog`, `/changelog` |
| Locale API | `GET /api/locale/[locale]` — validates, sets `locale` cookie, sanitized 303 redirect |

Removed on purpose (must stay 404): `/admin*`, `/database*`, `/api/raw/*`, `/api/search`,
`/skills*`, `/audio`, `/gallery`, `/equipment/system`. The owner removed the Skills,
Equipment system, Audio Archive and Image Gallery sections on 2026-12-22 (see `CLAUDE.md`).
Skills are shown inline on character and enemy pages only.

## 5. Data build pipeline (summary)

`scripts/build-data.ts` runs the steps in order and hands each one the results it needs:

1. Verifies `data/source/SHA256SUMS` (5 files) and `data/secondary/SHA256SUMS` (3 files)
   (`scripts/lib/sources.ts`).
2. Loads the tables (`tables.ts`) and texts (`texts.ts`) with the overlays of the later build
   (`data/archive-overlay/game-tables.json`, `game-texts.json`), the item catalog, Crowdin exports, language registry
   (`data/localization/languages.json`), and asset registries (`data/assets/*`).
3. Resolves VI/EN translations in `scripts/localization/crowdin-translations.ts` with
   precedence Crowdin → exact-text reuse → legacy-dist-v30 → zh fallback, tracking
   per-key provenance. Deterministic name corrections are applied and counted.
4. Builds the records in `scripts/lib/records/` and the modes in `scripts/lib/systems/`
   (items in `scripts/lib/items.ts`, rewards and drops in `scripts/lib/drops.ts`), then
   `upcoming.json`, `systems.json`, `search-index.json`, `redirects.json`, `tables-index.json`,
   `localization.json` and `meta.json`, which lists how many records each file holds.
5. Writes 17 JSON files to `data/normalized/`.

Details, schemas, counts and gaps: `docs/DATA_DICTIONARY.md`. Validation:
`scripts/validate-data.ts` (exact counts, unique keys, link targets, localization
provenance, source hashes) and `scripts/validate-skill-descriptions.ts`.

## 6. Localization (i18n)

- Content locales: `zh` source + `en`, `vi` (the two configured in `languages.json`) + `ja` and `ru`,
  which the site adds itself (`src/lib/languages.ts`, [`JAPANESE.md`](JAPANESE.md), [`RUSSIAN.md`](RUSSIAN.md)).
  UI catalogues exist for these five; `loadMessages()` falls back to `en`, `t()` falls back locale → en → vi → `"Unverified"`/`"Chưa xác minh"` → `—`.
- Locale state lives in a `locale` cookie, set by `LanguagePicker.svelte` or
  `/api/locale/[locale]`. `defaultLocale()` prefers `en`.
- A link can name its language: `?lang=vi` (`src/lib/link-language.ts`). `hooks.server.ts` obeys it
  when a page is opened and stores it in the cookie; data requests of the app follow the cookie
  only. The root layout keeps the parameter in the address bar, and `og:url` carries it, so a
  copied or shared link opens in the language of the sender. Links inside the site do without it.
  Its preview picture (`og:image`) is `static/og/<language>.jpg`, made by `scripts/assets/og-image.ts`.
- Japanese pages show the readings of difficult kanji: `RubyText.svelte` asks `src/lib/ruby.ts`,
  whose list is loaded in Japanese only. Text between tags goes through `RubyText`.
- `data/localization/intelligence/*` holds observation-layer artifacts (VI corpus 1,370
  segments, style metrics, terminology observations, coverage, translation-memory, quality
  rules, 12 locale profiles) generated by `scripts/localization/build-intelligence.ts` and
  `build-multilingual-intelligence.ts`; both support `--check` (used by tests/CI).
- There is no Crowdin sync: it was removed on 2026-12-19, and the text maps in `data/crowdin`
  are corrected in the repository.
- There is no `hreflang`: links without `?lang=` depend on the cookie.

## 7. Search, filtering, navigation

- Global search: `SearchBox` (a combobox) in the topbar and in the `SearchPalette` modal
  (Ctrl/Cmd+K, Esc, focus trap, scroll lock). While typing it suggests records and pages by name:
  the names come once per language from `/api/names/<locale>` (`src/lib/suggest.ts` ranks them in
  the browser). Enter without a choice, or no JavaScript, submits the GET form to `/search`
  (`?q=&type=&page=`), which also looks through the full texts.
- List pages filter server-side through query params and `paginate(items, page, size)` (sizes
  12–40) using `searchText()`/`foldText()` haystacks; components `FilterBar`,
  `ActiveFilterChips`, `Pagination` (5-page window, `aria-current`), `ListFilter`.
- Navigation domains (`src/lib/domain.ts`): `bridge`, `crew`, `recruit`, `voyage`, `modes`,
  `comms`, `cargo`, `systems`, plus hidden `codex` (`/search`). Sidebar counts come from
  `meta.json`.

## 8. Assets at runtime

- `src/lib/assets.ts`: `R2_PUBLIC_BASE` + `r2Src()` (accepts only bucket URLs), `cardSrc()`
  (R2 URL or repo-local `/cards/...`), `cardSrcset()` (adds `/cards/sm/` 300w).
- `SplashArt.svelte` (still by default, optional toggle to animated WebP, placeholder
  fallback), `Portrait.svelte` (icons and heads in one frame), `RoleIcon.svelte` (class emblems), `BgmPlayer.svelte` +
  `src/lib/bgm.svelte.ts` (3 tracks: two local `static/audio/*.m4a`, one R2
  `bgm/Bgm_Character.mp3`; voice ducking, MediaSession, localStorage).
- `app.html` preconnects to the R2 public host. Full inventory and naming rules:
  `docs/ASSET_R2_PIPELINE.md`.

## 9. Security posture

- Public read-only app: no auth, no sessions, nothing stored on the server. There are three
  cookies: `locale`, `player` (HttpOnly, the visitor's own profile) and `news-seen`, the ids of the
  announcements already shown. The only
  form actions are the two of `/profile`, which set or delete that cookie; SvelteKit refuses them
  from other origins. The name is cleaned on every read and written into pages as text only.
- Security headers from `hooks.server.ts`, the CSP of pages from `vite.config.ts` (see §3). No
  rate limiting. HSTS header is sent regardless of scheme.
- `/api/locale/[locale]` sanitizes the redirect target (must start with `/`, rejects `//`,
  `/\`, `/api/locale*`).
- `.github/workflows`: actions pinned by SHA, `contents: read`, no secrets; CODEOWNERS on workflows.
- Secrets live outside the repo (`.env`, `~/.config/zeroera*/…`).

## 10. Build, CI/CD and deployment

- Local build: `npm run build` → adapter-node output `build/`. `DEPLOY_TARGET=vercel` or
  `VERCEL=1` selects adapter-vercel (runtime `nodejs22.x`); `build:netlify` selects
  adapter-netlify (`netlify.toml` includes the normalized data in the function bundle).
- `vercel.json`: framework `sveltekit`, build command `npm run data:build && npm run build`.
- GitHub Actions: [`CI.md`](CI.md) lists the three workflows and their checks.
- Hosting (see `docs/PROJECT_CONTEXT.md` §4 for status): Vercel is production. Railway deploys via
  its GitHub integration, Netlify site `sisyphusdeck` builds PR previews, and **Termux
  self-hosting**: `scripts/production-auto-deploy.sh` watches `origin/main`, builds a candidate, health-checks it, swaps `.runtime/production/build`
  with rollback (`build.previous-*`), supervised by `scripts/operations/zeroera-supervisor.sh`
  (`127.0.0.1:3001`, `ORIGIN=https://sisyphus.share.zrok.io`, zrok tunnel). Runtime state
  files are JSON without secrets.
- `vercel.json`, `netlify.toml` and Termux runtime all rely on `npm run data:build` running
  before build (normalized JSON and secondary sources are in the repo except
  `data/normalized/`).

## 11. Rust tool and QA harness

- `tools/zeroera` (`#![forbid(unsafe_code)]`): subcommands `source verify|validate`,
  `inventory`, `schema detect`, `normalize tables`, `version diff`, `assets inventory`,
  `localization audit`; emits `contracts/v1` JSON. `npm run rust:parity` compares Rust
  inventory to JS-generated data. TS pipeline remains the producer of normalized data.
- `qa/`: standalone Node package (Playwright) with `run-qa.mjs` suites `discovery`,
  `functional`, `regression`, `production`; config in `qa/config/qa.config.mjs` (5 viewports,
  locales vi/en), reports in `qa/reports/` (git-ignored). See `qa/README.md`.

## 12. Architecture-level debt

- Stale docs: `docs/TRANSLATION_POLICY.md`,
  `docs/SELF_HOSTING.md`, `docs/localization/operational-status.md`
  (outdated counts/routes).
- Orphaned admin-era strings in messages (`admin.*`, `database.*`, `nav.dock*`) and
  `.env.example` (`ADMIN_*`, `npm run admin:hash`); no code uses them.
- Skill records and `search-index.json` still carry `/skills/...` paths even though the
  public section was removed; skills are filtered out of public search at runtime.
- `validate-data.ts` hard-codes counts; `systems.json` and `upcoming.json` are not validated.
- Duplicated `activeBreak()` logic in `routes/compare/+page.server.ts`; unreachable code in
  `routes/tidemarks/+page.server.ts`; unused exports in `src/lib/server/data.ts`.
- `search/+page.server.ts` bypasses `localizedLoad` and mixes raw search-index fields.
- No sitemap/robots/canonical/JSON-LD; HTML is `private, no-cache`.
- No linter script. `tsconfig.json` extends `$app/tsconfig`, so `npm run check` needs the
  worktree's own installed `node_modules` + synced `.svelte-kit`.
