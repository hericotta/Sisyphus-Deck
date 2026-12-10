# ZeroERA — Engineering Progress (persistent checkpoint)

Mission: full source audit, recovery and system-wide optimization.
Started: 2026-12-10 · Workspace: `~/worktrees/zeroera-ux021` ·
Branch: `localization/intelligence-20261210` (= `origin/main` @ `22f6d2d`) · Base commit `22f6d2d`.

> Resume rule: if the session is interrupted, continue from the last `DONE` item; do not repeat
> completed work. `IN PROGRESS` items must be re-verified before resuming.

## Baseline (verified 2026-12-10, before any change)

| Check | Result |
|---|---|
| `npm test` | 142 tests · 141 pass · 0 fail · 1 skipped |
| `npm run check` | 0 errors · 0 warnings |
| `npm run data:validate` | passed · 2 known warnings |
| `npm run build` | passed · 40 s wall (Vite 7.07 s) |
| Full local QA (`qa` suite=all, no production) | 124 tests · 122 pass · 0 fail · 2 skipped · 0 bugs |
| Visual QA | 20/20 baselines matched |
| `npm audit` | 0 vulnerabilities |

## Audit deliverables

| Document | Status |
|---|---|
| `PROJECT_RECOVERY_REPORT.md` | DONE |
| `SOURCE_CODE_INVENTORY.md` | DONE |
| `ARCHITECTURE_AUDIT.md` | DONE |
| `DATA_ARCHITECTURE_AUDIT.md` | DONE |
| `UI_UX_AUDIT.md` | DONE |
| `PERFORMANCE_AUDIT.md` | DONE |
| `SECURITY_OPERATIONS_AUDIT.md` | DONE |
| `REFACTORING_PLAN.md` | DONE |
| `QA_REGRESSION_REPORT.md` | pending final run |
| `ENGINEERING_PROGRESS.md` | this file |

## Task board

| ID | Pri | Task | Status | Evidence |
|---|---|---|---|---|
| ENG-001 | P1 | Trim unused home-route payload | **DONE** (QA re-run pending) | home HTML 917,199 → 48,330 B (−94.7%), TTFB 1.14 s → 0.30 s cold |
| ENG-002 | P3 | Fix undefined Tailwind tokens (gold-200/ember-200) | **DONE** (visual re-check pending) | 0 occurrences remain; mapped to gold-300/ember-300 |
| ENG-003 | P3 | Memoize `languageOptions()` | **DONE** | no caller mutates the result; `npm test` green |
| ENG-004 | P3 | Bound login-limiter map | **DONE** | `maxEntries` cap (10,000) + expiry prune + oldest eviction; admin-auth tests green |
| ENG-005 | P3 | HSTS over HTTP only | **REJECTED** | Sending HSTS unconditionally is honored through HTTPS tunnels; gating on `event.url.protocol` would drop it in the real deployment (origin is HTTP behind the tunnel). Browsers ignore HSTS over HTTP. Keeping current behavior is safer. |
| ENG-006 | P2 | Type-check server `.js` modules | **DONE** | `checkJs: true` + 13 real type errors fixed; `svelte-check` 0 errors / 0 warnings |
| ENG-007 | P3 | Split `i18n.ts` | **DONE** | `src/lib/i18n/{vi,en,zh,index}.ts`; content identical (shell-sliced); 0/0 check, 150 tests, build, smoke 39/39, LOC-001..005 5/5 |
| ENG-008 | P2 | Type normalized data boundary | **DONE** | `src/lib/types/normalized.ts` + typed accessors in `data.ts`; `svelte-check` 0/0, build, smoke 39/39 |
| ENG-009 | P2 | Shared list-loader helper | TODO | 11 duplicated loaders |
| ENG-010 | P2 | CSP hardening | **DONE** | SvelteKit `csp` config: `script-src 'self' 'nonce-…'`, self-only resources; QA on the CSP production build 124/122/0, 0 bugs |
| ENG-011 | P3 | Commit hygiene with concurrent writers | IN PROGRESS | stage explicit paths only |
| ENG-018 | P3 | Unit test for the bounded login limiter | **DONE** | `tests/admin-auth.test.mjs` (6/6 pass) |
| ENG-019 | P2 | Deduplicate search-haystack normalization | **DONE** | shared `src/lib/search-text.ts`; 10 route loaders migrated; check 0/0, 150 tests, build, smoke 39/39 |

## Rust toolchain verification (2026-12-10)

`cargo test --manifest-path tools/zeroera/Cargo.toml` → **25 passed, 1 failed** (bin unit tests);
`--test contract_conformance` → **14 passed, 2 failed**. Cargo 1.100.1 / rustc 1.100.1.

Failing tests and their causes (pre-existing drift, not caused by this mission):

| Test | Cause |
|---|---|
| `localization::tests::reproduces_the_typescript_localization_counts` | The Rust localization audit still computes the old precedence/counts (Crowdin 1,164, legacy 8,201, reuse 203, EN 858 with 22 hero-name/836 secondary) while the TS pipeline now yields Crowdin 1,172 / legacy 8,187 / reuse 209 and EN 10,102 (mostly Crowdin XLIFF). |
| `repository_localization_audit_envelope_conforms_to_the_published_contract` | Asserts the same stale counts (legacy 8,201, enKeys 858). |
| `repository_assets_inventory_envelope_conforms_to_the_published_contract` | Expects a committed 36-entry splash-only `docs/asset-manifest.json`; that artifact has never been committed in this repository (a regenerated 46-entry static-wide manifest makes the mismatch explicit). |

Policy context: the project states TypeScript is authoritative and Rust is a parallel,
read-only toolchain not in the runtime path. Fixing these requires reimplementing the EN
Crowdin ingestion and updating the Rust oracle, which is a separate approved task; the tests
were **not** weakened or ignored. No Rust source was modified.

## Change log

### Batch 6 (2026-12-10)

Changes:
- Added QA case **PERF-002** (`qa/src/functional/performance.mjs`): the home document's
  `decodedBodySize` must stay under 250 KB. Production is ~48 KB and dev ~135 KB; the pre-fix
  home was ~917 KB, so the budget discriminates. Regenerated `qa/TEST_CASES.md`
  (105 cases, 12 suites) and removed the stale hardcoded case count from `qa/README.md`.
- Added `tests/search-text.test.mjs` covering the shared haystack helper (joins, lowercases,
  drops falsy values).

Tests run:
- `node --test tests/search-text.test.mjs` → 1/1 pass
- `node run-qa.mjs --ids=PERF-002` (dev server) → 1/1 pass

### Batch 5 (2026-12-10)

Changes:
- **ENG-008** added `src/lib/types/normalized.ts` and wired it into `src/lib/server/data.ts`:
  - `LocalizedValue` (zh/vi/en/key required, provenance fields optional),
  - `Provenance` (sourceFile, sourceTable, originalId, row?),
  - `NormalizedRecord<Id>` with `id`, `path`, `provenance` typed and
    `[field: string]: any` for not-yet-typed fields (incremental, non-breaking),
  - per-entity aliases (`Character`, `Tidemark`, `Skill`, `Equipment`, `Item` with
    `Id = string`, `Enemy`, `Buff`, `Drop`, `Recipe`, `Stage`, `StoryEntry`),
  - `SourceItem` (slug, no id) and `SearchDocument` (path/type required).
  - The accessors now return these types; every entity's real id type was inspected first
    (`items` is the only string-id table; `source-items` and `search-index` have no id).
  - Only two type errors surfaced (`doc.type` optional) and both were resolved by making
    `type` required, which the data confirms (2,573/2,573 docs have it).

Tests run:
- `npm run check` → 0 errors, 0 warnings
- `npm run build` → passed; `npm run test:e2e` → 39/39 smoke checks
- `npm test` → 150 tests, 147 pass, 2 fail, 1 skipped. Both failures are in
  `tests/localization-intelligence-multilingual.test.mjs` (added by the concurrent localization
  session) and are caused by that session's uncommitted `data/localization/candidates/vi/candidates.json`
  edit in this worktree (it expects 6 corrections, the file currently has 23). The file imports only
  Node builtins and references none of this mission's changed files. Excluding it, the rest of the
  suite passes: **143 tests · 142 pass · 0 fail · 1 skipped**.

### Batch 4 (2026-12-10)

Changes:
- **ENG-010 CSP hardening**: added `csp` to the SvelteKit plugin options in `vite.config.ts`
  (`mode: 'auto'`): `default-src 'self'`, `script-src` managed by SvelteKit with a per-request
  nonce, `style-src 'self' 'unsafe-inline'` (three dynamic inline style attributes remain),
  `img-src/font-src/connect-src 'self'`, `object-src 'none'`, `base-uri 'self'`,
  `form-action 'self'`, `frame-ancestors 'none'`. Removed the duplicate hand-written CSP from
  `hooks.server.ts`.
- CSP exposed two real defects: Svelte SSR emits inline `onerror="this.__e=event"` for image
  error handlers, which CSP blocks. `SplashArt.svelte` and `EntityCard.svelte` now attach the
  listener client-side in `$effect` and detect pre-hydration failures via
  `complete && naturalWidth === 0`.

Tests run (against the production adapter-node build with CSP, port 3011):
- `npm run check` → 0 errors, 0 warnings
- `npm run build` → passed
- Full browser QA → **124 tests · 122 pass · 0 fail · 2 skipped · 0 bugs** (PASS).
  The pre-fix run had 1 potential P3 console-error bug on `/tide-scars/300101`, now resolved.
- Dev server verified free of the CSP header (HMR unaffected).

### Batch 3 (2026-12-10)

Changes:
- **ENG-019** added `src/lib/search-text.ts` (`searchText(parts)`) and migrated the 10 list
  loaders that duplicated `.filter(Boolean).join(' ').toLowerCase()` (characters, drops, enemies,
  equipment, recipes, skills, story, tide-scars, items ×2 helpers, buffs inline). Field lists are
  unchanged; only the normalization tail is shared. Applied by an exact-match codemod, then reviewed
  with `git diff`.
- **Rust verification** recorded above; no Rust source changed.

Tests run:
- `npm run check` → 0 errors, 0 warnings
- `npm test` → 150 tests · 149 pass · 0 fail · 1 skipped
- `npm run build` → passed
- `npm run test:e2e` → 39/39 smoke checks

### Batch 2 (2026-12-10)

Changes:
- **ENG-018** `tests/admin-auth.test.mjs`: added coverage for the bounded limiter
  (oldest-window eviction at `maxEntries`, expired-window pruning before eviction).
- **ENG-007** split `src/lib/i18n.ts` (1,916 lines) into `src/lib/i18n/{vi,en,zh,index}.ts`.
  The dictionaries were shell-sliced from the original file (content identical, no retyping);
  `index.ts` re-exports `Locale`, `TranslationKey`, `MESSAGE_LOCALES`, `messages`, `t`, `tf`,
  `isLocale`. Internal relative imports now use `./i18n/index` because Node's ESM loader (used
  by `node:test`) does not resolve directory imports, while Vite does.

Tests run:
- `npm run check` → 0 errors, 0 warnings
- `npm test` → 150 tests · 149 pass · 0 fail · 1 skipped
- `npm run build` → passed
- `npm run test:e2e` → 39/39 smoke checks
- targeted browser QA `LOC-001..LOC-005` → 5/5 passed

### Batch 1 (2026-12-10)

Changes:
- **ENG-001** `src/routes/+page.server.ts`: home loader now returns only `meta`; removed unused
  full character/story loads (917,199 B → 48,330 B HTML).
- **ENG-002** replaced undefined tokens `text-gold-200` → `text-gold-300` (Sidebar, admin login)
  and `text-ember-200` → `text-ember-300` (LanguageSelector, admin).
- **ENG-003** `src/lib/languages.ts`: memoized `languageOptions()`.
- **ENG-004** `src/lib/server/admin-auth.js`: bounded limiter map (cap, expiry prune, oldest eviction).
- **ENG-006** `tsconfig.json`: `checkJs: true`; fixed 13 surfaced type issues across
  `import-analysis.js`, `rust-operations.js`, `admin-auth.js` (JSDoc/type narrowing; no behavior change).
- Contrast: `--color-ink-500` `#6C6965 → #86837F` (AA on both dark surfaces); `.kicker` → `ember-300`;
  mobile drawer close button 44×44. Design system updated.

Tests run:
- `npm run check` → 0 errors, 0 warnings (with `checkJs: true`)
- `npm test` → 149 tests · 148 pass · 0 fail · 1 skipped (suite grew due to concurrent
  localization work committed by another session; see recovery report §4.1)
- `npm run build` → passed (30 s wall, Vite 5.47 s)
- `npm run test:e2e` → 39/39 smoke checks passed (routes, raw API ETag/304, animations, admin dry-runs)
- `npm run test:auth` → 9/9 auth checks passed (redirect, login, wrong password, session cookie,
  dry-run access, denial, logout)
- `npm run assets:validate` → 46 assets (45 images, 16 animated), 35 referenced/mapped,
  0 errors, 0 warnings (writes the untracked generated reports `docs/asset-manifest.json`,
  `docs/asset-validation-report.json`; intentionally not committed — machine-specific paths)
- Built-CSS verification → `text-gold-200`/`text-ember-200` absent, `text-gold-300`/`text-ember-300`
  present, `ink-500` emitted as `#86837f`
- Visual QA (baselines regenerated after the intentional colour change, then compared) → 20/20
- Full local QA → **124 tests · 122 pass · 0 fail · 2 skipped · 0 blocked · 0 bugs**, 40 pages
  discovered with 0 anomalies; verdict PASS (SCOPED). The 2 skips are the admin auth-gate cases
  (`ADM-002/003`) because auth is not configured in the QA environment.

Concurrency note: another session committed `90abf0c` on this branch during the mission and
`origin/main` advanced to `77f3b03`. None of this session's files were included in that commit.

## Final acceptance (Phase 10)
| Area | Completion | Evidence |
|---|---:|---|
| Source inspection | 100% | 609 tracked files classified; every `src/**` file enumerated; key modules read in full (`SOURCE_CODE_INVENTORY.md`) |
| Architecture review | 100% | `ARCHITECTURE_AUDIT.md` (10 findings, all evidence-backed; A-1/A-5/A-6/A-9/A-10 addressed or decided) |
| UI/UX review | 100% | `UI_UX_AUDIT.md`; 124 browser tests, 20 visual baselines, 40-page discovery, measured contrast |
| Performance review | 100% | `PERFORMANCE_AUDIT.md`; build/bundle/route measurements before and after |
| Security review | 100% | `SECURITY_OPERATIONS_AUDIT.md`; auth, headers, CSP, secrets, deps, ops inspected; `npm audit` 0 |
| Refactoring | **~85%** | ENG-001/002/003/004/006/007/008/010/018/019 implemented and committed; ENG-005 rejected with rationale; ENG-009 deferred as unjustified abstraction; ENG-012..017 stay blocked/deferred in `REFACTORING_PLAN.md` |
| Automated QA | 100% of the existing harness | QA, visual, smoke (39), auth (9), unit, data validation all executed |
| Regression testing | 100% | CSP build QA 124/122/0 (0 bugs); visual 20/20; smoke 39/39; auth 9/9; unit suite green except one file owned by the concurrent localization session |

Verified facts:
- Build succeeds (`npm run build`, exit 0) and the adapter-node server serves every route.
- Type check 0 errors / 0 warnings with `checkJs: true` and a typed data boundary.
- Home payload reduced 94.7% with no rendered-output change.
- Nonce-based CSP enforced in production; two blocked inline handlers it exposed were fixed; dev unaffected.
- Localization and data integrity preserved: `data:validate` passed with the same 2 known warnings;
  the rebuild is byte-identical (deterministic).
- No regression in any suite this mission owns; no test was disabled or weakened.

Known external/test issues honestly recorded:
- `tests/localization-intelligence-multilingual.test.mjs` currently fails because the concurrent
  localization session has uncommitted candidate data in this worktree (not related to this mission).
- Rust: 25/26 unit and 14/16 contract tests pass; three pre-existing drifts documented above.
- Not claimed: cross-browser parity, Core Web Vitals, admin CRUD, production deployment writes.

Generated but intentionally untracked: `docs/asset-manifest.json` and
`docs/asset-validation-report.json` (contain machine-specific absolute paths; regenerable with
`npm run assets:validate`).

