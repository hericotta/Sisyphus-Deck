# ZeroERA — Complete Source Code Inventory (Phase 1)

Generated: 2026-12-10 · Basis: `git ls-files` (609 tracked files) + recursive filesystem inspection
Working tree: `~/worktrees/zeroera-ux021` @ `22f6d2d` (= `origin/main`), clean.

> Classification is descriptive only. **No file was modified, moved, renamed or deleted** while
> producing this inventory.

---

## 1. Repository composition

### 1.1 Tracked files by top-level directory

| Directory | Files | Category |
|---|---:|---|
| `data/` | 205 | Source inputs + localization data (generated output is gitignored) |
| `src/` | 111 | **Production source** (SvelteKit app) |
| `docs/` | 66 | Documentation |
| `qa/` | 64 | Test infrastructure (Playwright harness + baselines) |
| `static/` | 46 | Static assets (splash art, placeholders, favicon) |
| `scripts/` | 42 | Build / data / ops / localization / asset scripts |
| `tests/` | 25 | Unit & integration tests (`node:test`) |
| `tools/` | 20 | Rust toolchain (`tools/zeroera/`) |
| `contracts/` | 10 | JSON Schema contracts (v1) |
| `.github/` | 7 | CI/CD workflows + CODEOWNERS |
| root configs | 11 | `package.json`, `vite.config.ts`, `tsconfig.json`, `netlify.toml`, `crowdin.yml`, `.env.example`, `.gitignore`, `README.md`, `PROGRESS.md`, `.runtime/.gitignore`, `config/domain.example.env` |
| **Total** | **609** | |

### 1.2 Tracked files by extension

| Ext | Count | Role |
|---|---:|---|
| `.json` | 216 | source tables (156), contracts, localization, fixtures, manifests |
| `.mjs` | 94 | scripts + tests |
| `.md` | 78 | documentation |
| `.svelte` | 61 | components + route views |
| `.ts` | 46 | app source, configs, types |
| `.png` / `.webp` / `.svg` | 39 / 16 / 10 | static assets |
| `.rs` | 16 | Rust toolchain |
| `.yml` | 7 | CI/CD + crowdin config |
| `.sh` | 6 | ops/hosting scripts |
| other | ~18 | `.js`, `.toml`, `.zip`, `.xliff`, `.html`, `.css`, `.lock`, `.example`, `.env`, `.gitignore` |

### 1.3 Total tracked size

`158,072,313` bytes (~151 MB) tracked. Dominated by:
- `static/assets/splash/*` — ~130 MB (16 animated WebP + 19 PNG derivatives; largest
  `OdaySub1_idle.webp` = 9.93 MB, `Coviello_idle.webp` = 7.28 MB).
- `data/source/*` — ~14 MB (156 game tables + the 5.7 MB `…ZeroERA_vi.xliff`).
- `data/reference/ZEROERA_CLOUDFLARE_PAGES_DIST_v30.zip` — 3.5 MB (reference archive only).

---

## 2. Classification of files

| Category | Location | Notes |
|---|---|---|
| **Production source** | `src/**` (111 files) | SvelteKit routes, components, lib, server |
| **Generated data** | `data/normalized/*.json` (16 files, **gitignored**) | produced by `npm run data:build` |
| **Static assets** | `static/**` (46) | splash art (35), placeholders (9), favicon, `static/data` |
| **Build artifacts** | `build/`, `.svelte-kit/`, `.netlify/` | **gitignored**, present on disk |
| **Test fixtures** | `tests/fixtures/*.json` (3), `qa/baselines/visual/termux/*.png` (15) | |
| **Scripts** | `scripts/**` (42) | data build, validation, assets, crowdin, localization, ops, tunnels |
| **Documentation** | `docs/**` (66) + `README.md`, `PROGRESS.md`, `qa/*.md` (5) | |
| **Configuration** | root configs + `.github/workflows/*` + `qa/config` + `config/` | |
| **Temporary / runtime** | `qa/.runtime/**` (chromium profiles), `qa/reports/**`, `.runtime/`, `node_modules`, `qa/node_modules` | **all gitignored** |
| **Legacy / reference** | `data/reference/*`, `data/secondary/legacy-dist-v30/` | archived reference inputs, not consumed at runtime |
| **Rust toolchain** | `tools/zeroera/**` (20) + `contracts/v1/**` (10) | parallel read-only pipeline; not in HTTP path |

### 2.1 Orphaned / potentially orphaned

| Item | Status |
|---|---|
| 5 components in the **other** worktree (`~/ScarletTide-Wiki`, uncommitted): `DataTable`, `DetailTabs`, `ErrorState`, `LoadingState`, `SectionHeader` | **Not present** in this branch; referenced nowhere in that worktree's `src/`. Abandoned experiments — left untouched. |
| `docs/ASSET_AUDIT_AND_REPAIR.md`, `docs/asset-manifest.json`, `docs/asset-derivatives.json`, `docs/asset-validation-report.json` | **Referenced by `README.md`/`PROGRESS.md` but absent in this checkout** (they exist only untracked in `~/ScarletTide-Wiki`). Documentation drift — see recovery report §6. |
| `jekyll-gh-pages.yml` workflow | Present; appears unrelated to the Node app (GitHub Pages Jekyll default). Candidate for review, **not removed**. |

---

## 3. Application architecture inventory

### 3.1 Routes (26 page routes + 3 API endpoints + layout/error)

| Route | List | Detail | Server loader |
|---|:-:|:-:|---|
| `/` (dashboard) | ✓ | — | `+page.server.ts` |
| `/characters` | ✓ | `/characters/[id]` | ✓ / ✓ |
| `/tide-scars` (SubCard) | ✓ | `/tide-scars/[id]` | ✓ / ✓ |
| `/skills` | ✓ | `/skills/[id]` | ✓ / ✓ |
| `/equipment` | ✓ | `/equipment/[id]` | ✓ / ✓ |
| `/items` | ✓ | `/items/[slug]` | ✓ / ✓ |
| `/source-items` | — | `/source-items/[slug]` | ✓ |
| `/enemies` | ✓ | `/enemies/[id]` | ✓ / ✓ |
| `/buffs` | ✓ | `/buffs/[id]` | ✓ / ✓ |
| `/drops` | ✓ | `/drops/[id]` | ✓ / ✓ |
| `/recipes` | ✓ | `/recipes/[slug]` | ✓ / ✓ |
| `/stages` | — | `/stages/[id]` | ✓ |
| `/story` | ✓ | `/story/[slug]` | ✓ / ✓ |
| `/search` | ✓ | — | ✓ |
| `/database` | ✓ | `/database/[table]` | ✓ / ✓ |
| `/admin` (read-only) | ✓ | — | ✓ + 2 form actions |
| `/admin/login` | ✓ | — | ✓ |

**API endpoints** (`+server.ts`):
- `/api/raw/[table]` — raw source-table JSON (ETag/304, path-traversal hardened)
- `/api/locale/[locale]` — locale cookie switch + redirect
- `/api/search` — grouped search over the normalized index (backs `GlobalSearch`)

**Global files:** `src/routes/+layout.server.ts`, `+layout.svelte`, `+error.svelte`,
`src/hooks.server.ts` (locale resolution + security headers), `src/app.css`, `src/app.html`,
`src/app.d.ts`, `src/env.ts`.

### 3.2 Components (`src/lib/components/`, 40 files)

| Group | Components |
|---|---|
| **Shell / nav** | `Sidebar`, `Topbar`, `GlobalSearch`, `LanguageSelector`, `Breadcrumbs`, `DetailBreadcrumb`, `AnchorTabs`, `SectionTabs`, `Pagination` |
| **Page chrome** | `PageHeader`, `DetailHeader`, `SectionTabs`, `EmptyState`, `StatCard`, `StatChips`, `StatList` |
| **Entity display** | `EntityCard`, `EntityGrid`, `EntityPlaceholder`, `ItemDetailView`, `CandidateLinks` |
| **Controls** | `FilterBar`, `ActiveFilterChips`, `RangeControl`, `Icon` |
| **Domain panels** | `SkillPanel`, `TalentPanel`, `TidemarkTalent`, `SplashArt`, `JsonBlock` |
| **i18n / provenance** | `LocalizedText`, `Provenance` |

Shared detail primitives (`DetailHeader`, `DetailBreadcrumb`) are already reused across buffs,
drops, enemies, equipment, recipes, skills, stages, story, items (UX-011/UX-013 delivered).

### 3.3 State management

There is **no store library** (no Svelte stores, no Redux/Zustand). State ownership is:
- **Server-owned:** all list/detail data via `+page.server.ts` load functions → `src/lib/server/data.ts`.
- **URL-owned:** filters, pagination, locale, search query live in the query string / cookie.
- **Local component state:** Svelte 5 runes (`$state`, `$derived`, `$effect`) inside components
  (e.g. `GlobalSearch` dialog open state, `Sidebar` collapse, `LanguageSelector` open).
- **Locale:** cookie → `hooks.server.ts` → `+layout.server.ts` → `i18n.t()`.

This is a sound, idiomatic SvelteKit pattern (no unnecessary global state).

### 3.4 Utilities / services / registries (`src/lib/`, 9 modules + `src/lib/server/`, 5)

| Module | Lines | Purpose |
|---|---:|---|
| `i18n.ts` | **1,916** | UI dictionary (vi/en/zh), `t()` / `tf()` / `isLocale()` — **largest file in repo (88 KB)** |
| `format.ts` | 246 | locale-aware value/birthday/number formatting |
| `assets.ts` | 184 | splash-asset naming/manifest resolution |
| `languages.ts` | 144 | dynamic language registry (Crowdin-driven) |
| `enum-display.ts` | 131 | enum → localized label (UX-020) |
| `attribute-registry.ts` | 124 | field/id → localized name + unit (UX-020) |
| `entity-display.ts` | ~70 | entity presentation helpers (UX-021) |
| `navigation.ts` | ~40 | nav model |
| `pagination.ts` | ~40 | pagination math |

**Server-only (`src/lib/server/`):**
| Module | Lines | Purpose |
|---|---:|---|
| `import-analysis.js` | 290 | sandboxed JSON/ZIP dry-run analysis (no disk writes) |
| `rust-operations.js` | 274 | whitelisted Rust operation runner (`execFile`, no shell) |
| `admin-auth.js` | 213 | scrypt verify, HMAC sessions, login limiter |
| `data.ts` | 238 | normalized-data access + caching |
| *(plus `hooks.server.ts`)* | — | locale + security headers |

### 3.5 Styling & design system

- **Tailwind CSS 4** via `@tailwindcss/vite` + a single `src/app.css` (373 lines) holding the
  ZeroERA theme tokens (dark `#0d0f14` background, crimson accents `#c41d3b/#e2334f/#ff5a74`,
  Archivo Black display font).
- Design-system documentation: `docs/DESIGN_SYSTEM_ZEROERA.md`, `docs/ui-ux/design-system.md`.
- No CSS-in-JS, no component library dependency.

---

## 4. Data subsystem inventory

```
data/
  source/        161 tracked files — immutable primary inputs
    game-tables/   156 extracted tables (JSON)
    SHA256SUMS     primary manifest
    *.xliff        Crowdin XLIFF (5.7 MB vi)
  secondary/       5 tracked — hash-verified translation inputs + SHA256SUMS
    legacy-dist-v30/  (tracked in other worktree; legacy archive)
  crowdin/         27 tracked — per-locale Crowdin sync state (en, en-US, vi, vi-VN)
  localization/    7 tracked — candidates + intelligence layer
  assets/          4 tracked
  reference/       1 tracked — UI reference archive (3.5 MB zip)
  normalized/      16 generated files (GITIGNORED) — the frontend read model
```

**Normalized read model (16 files, ~20 MB on disk):** `meta.json`, `tables-index.json`,
`characters.json` (5.3 MB), `tidemarks.json` (2.0 MB), `skills.json`, `equipment.json`,
`items.json`, `source-items.json`, `enemies.json` (3.2 MB), `buffs.json`, `drops.json`,
`recipes.json`, `stages.json`, `story.json` (2.35 MB), `search-index.json` (1.6 MB),
`localization.json` (3.16 MB).

---

## 5. Build, scripts, CI/CD, tests

### 5.1 Build configuration
- `vite.config.ts` — adapter-node default, adapter-netlify via `DEPLOY_TARGET`, `#lib` aliases.
- `tsconfig.json` — extends `.svelte-kit/tsconfig.json`, `#lib/*` paths.
- `package.json` — 46 npm scripts (build, data, assets, rust, crowdin, ops, host, test).
- `netlify.toml`, `crowdin.yml`, `config/domain.example.env`.

### 5.2 Scripts (42) by area
| Area | Scripts |
|---|---|
| Data | `build-data.mjs`, `validate-data.mjs`, `validate-skill-descriptions.mjs`, `export-translation-gaps.mjs` |
| Assets | `assets/{scan,classify,manifest,generate-placeholders,lib,r2-sync}.mjs`, `validate-assets.mjs`, `optimize-splash-assets.mjs` |
| Localization / Crowdin | `localization/{build-intelligence,crowdin-translations,language-registry}.mjs`, `crowdin/{preflight,validate-translations,agent-request,autonomous-pipeline,prune-untranslated,sync-languages,write-sync-status}.mjs`, `localization-sync-agent.sh` |
| Ops / hosting | `operations/{ops-status,crowdin-schedule-watchdog,termux-boot-zeroera,zeroera-supervisor}.*`, `zeroera-local-hosting.sh`, `zeroera-zrok-tunnel.sh`, `production-auto-deploy.sh`, `tunnel-adapter.mjs`, `dns-adapter.mjs`, `domain-config.mjs`, `check-{dns-health,domain-portability,public-access,tunnel-health}.mjs` |
| Admin | `hash-admin-password.mjs`, `setup-local-admin-auth.mjs` |
| QA / smoke | `smoke-test.mjs` (e2e), `auth-smoke-test.mjs`, `check-rust-parity.mjs` |

### 5.3 CI/CD (`.github/workflows/`, 6)
| Workflow | Trigger | Purpose |
|---|---|---|
| `ci.yml` | PR, push, dispatch | type-check, data build/validate, unit tests, build |
| `qa.yml` | PR, push, dispatch, schedule | full QA harness + read-only production probe |
| `crowdin-sync.yml` | schedule, dispatch, PR | Crowdin localization sync |
| `crowdin-agent.yml` | dispatch | protected agent request |
| `crowdin-autonomous.yml` | dispatch | autonomous translation agent |
| `jekyll-gh-pages.yml` | push, dispatch | GitHub Pages Jekyll (likely unrelated — review) |

### 5.4 Test infrastructure
- **Unit/integration (`node:test`):** 24 files in `tests/` — data, hashes, translations, pagination,
  presentation-format, entity-display, admin-auth, import-analysis, rust-operations, crowdin-*
  (validation/translations/prune/agent/autonomous), language-registry, localization-intelligence,
  domain-portability, operations-supervisor, production-watcher, asset-pipeline, assets.
- **E2E / smoke:** `scripts/smoke-test.mjs` (39 HTTP checks), `scripts/auth-smoke-test.mjs` (9).
- **Browser QA (`qa/`):** Playwright harness — discovery, functional (navigation/search/modules/
  details/responsive/i18n/accessibility), api, admin, visual (pixelmatch vs Termux baselines),
  production probe; 59 static cases; bug classifier; report generator.
- **Rust:** `tools/zeroera` — 26 unit + 16 contract tests (`cargo test`).

**Baseline measured this session:** `npm test` → 141 pass / 0 fail / 1 skipped;
`svelte-check` → 0 errors / 0 warnings.

---

## 6. Module dependency direction (observed)

```
routes/+page.server.ts ─┐
routes/*/[id]/+page.server.ts ─┼─▶ src/lib/server/data.ts ─▶ data/normalized/*.json
        │                        │
        ▼                        ▼
routes/*/+page.svelte ────▶ src/lib/components/* ────▶ src/lib/{i18n,format,enum-display,
        │                        │                      attribute-registry,entity-display,
        │                        │                      assets,languages,navigation,pagination}
        └────────────────────────┘
hooks.server.ts ──▶ i18n (locale) + security headers
admin/+page.server.ts ──▶ lib/server/{admin-auth,import-analysis}
api/raw ──▶ data/source (contained path)   api/search ──▶ data.ts (search index)
```

Dependency direction is **acyclic and layered**: routes → components → lib; server loaders →
server/data → generated JSON. Server-only code is isolated under `src/lib/server/` and route
`+page.server.ts` / `+server.ts` files (no client import of server modules observed).

---

## 7. Notes for later phases

- `src/lib/i18n.ts` (1,916 lines / 88 KB) is the single largest maintainability hotspot — a full
  three-language dictionary in one module (candidate for splitting, low risk, P3).
- Splash assets dominate repo weight (~130 MB) and initial-page image cost (Phase 5).
- `data/normalized/` is gitignored: any clean checkout must run `npm run data:build` first —
  relevant to CI and deployment reproducibility.
- The Rust toolchain is parallel/read-only and **not** in the runtime path; TypeScript remains
  authoritative for entity generation.
