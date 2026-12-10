# ZeroERA — Project Recovery Report (Phase 0)

Generated: 2026-12-10 · Engineer: lead takeover session · Evidence: live repository inspection

This report recovers the verified state of the ZeroERA / Scarlet Tide Wiki project before any
source file is modified. Every claim below is backed by a command executed in this session.

---

## 1. Verified current state

### 1.1 Active environment

| Property | Verified value |
|---|---|
| Working directory | `/data/data/com.termux/files/home/worktrees/zeroera-ux021` (= `~/worktrees/zeroera-ux021`) ✅ confirmed |
| Git repository root | same directory (own worktree checkout, not a subdirectory of `~/ScarletTide-Wiki`) |
| Active branch | `localization/intelligence-20261210` |
| Upstream | `origin/main` |
| HEAD | `22f6d2d355d1bdaf14e6f7d9194047d9029139e8` |
| vs `origin/main` | `0` ahead / `0` behind → **byte-identical to `origin/main`** |
| Remote | `origin` → `https://github.com/hericotta/Sisyphus-Deck.git` (fetch+push) |
| Working tree | **clean** (no modified, staged, or untracked files) |
| Latest commit | `22f6d2d Merge pull request #50 from hericotta/docs/status-post-49` |
| Node.js | `v24.23.0` |
| npm | `12.2.3` |
| pnpm / yarn | not installed (npm is the package manager) |
| OpenCode | `1.17.9` |
| git | `2.56.1` |
| Tracked files | `609` |

> **Conclusion:** the active workspace and branch are exactly as intended. The branch name
> `localization/intelligence-20261210` is misleading only in that it *tracks* `origin/main`; it
> is not "behind" localization work — it **is** `origin/main`, which already contains every merged
> pull request up to #50. See §3 for the divergent-branch analysis.

### 1.2 Baseline verification (measured this session)

| Command | Result |
|---|---|
| `npm test` | **142 tests · 141 pass · 0 fail · 1 skipped** (41.98 s) |
| `npm run check` (svelte-check) | **0 errors · 0 warnings** |
| `data/normalized/` | present, 16 generated files (~20 MB), gitignored |

The build (`npm run build`) was not re-run at the start of this session; it is re-established as a
gate before any refactor batch (see `ENGINEERING_PROGRESS.md`).

---

## 2. Worktree & branch registry (discovery only — nothing merged, reset, deleted, or pruned)

`git worktree list`:

| Path | Branch / HEAD | Notes |
|---|---|---|
| `~/ScarletTide-Wiki` | `recovery/pre-main-sync-20261208` @ `00a2e71` | **53 uncommitted changes — PRESERVE (§4)** |
| `~/.zeroera-production-deploy` | detached @ `22f6d2d` | production deploy checkout |
| `~/.zeroera-worktrees/l10n` | `feat/boot-hardening` @ `87be5f9` | 1 untracked dir (`data/normalized`) |
| `~/.zeroera-worktrees/prod-run` | detached @ `18063fe` | 1 untracked dir (`data/normalized`) |
| `~/worktrees/zeroera-ux021` | `localization/intelligence-20261210` @ `22f6d2d` | **this session** |
| `~/zeroera-gap-wt` | `fix/watcher-fd-diagnostic` @ `8256f0d` | clean |

Local branch registry: **40 local branches**, **51 remote-tracking branches**. Many are already
merged into `main`; several docs/* and ui/* branches are fully merged (0 unique commits).

### 2.1 Divergent branches with commits NOT in `main`

| Branch | Unique commits | Assessment |
|---|---|---|
| `feat/dynamic-localization` | `d4647d3`, `be60254` | **Superseded.** Diff vs main shows main's `LanguageSelector.svelte`, `languages.ts` and `language-registry.mjs` are *more* advanced (main adds keyboard focus model, `tick`, trigger handling the branch lacks). Dynamic language selection is already delivered in main (`docs/localization/language-selector-dynamic-sync-report.md`). |
| `feat/crowdin-data-integration` | `c2bf0f3` | **Superseded.** Its `build-data.mjs` removes the `loadCrowdinTranslations` import and inlines an older `loadCrowdinTextMap`; main already uses the newer `scripts/localization/crowdin-translations.mjs`. |
| `feat/zeroera-ui-redesign` | `a8ef9c7` | **Superseded / historical.** Its homepage+grid retheme predates the merged UX-020/UX-021 presentation layer and the current design system. |

No divergent branch was merged during this mission. These three are recorded as historical; they
require no action unless a reviewer wants a specific hunk revived.

---

## 3. Project identity & architecture (recovered)

**Identity:** ZeroERA / Scarlet Tide Wiki (`scarlet-tide-wiki`, v0.1.0) — a database-first wiki for
the game *Thủy Triều Đỏ: ZeroERA*, built from immutable game tables, Chinese TextMap, and
hash-verified secondary/Crowdin translation inputs.

**Stack (verified from `package.json`, `README.md`):**

| Layer | Version |
|---|---|
| SvelteKit | `^3.5.0` |
| Svelte | `^5.60.2` (Svelte 5 runes) |
| TypeScript | `^6.0.3` |
| Vite | `^8.4.1` |
| Tailwind CSS | `^4.3.5` |
| Adapters | `adapter-node` (default), `adapter-netlify` (opt-in via `DEPLOY_TARGET`) |
| Runtime | Node.js 24 |
| Import alias | `#lib` / `#lib/*` (no `$lib`; no `svelte.config.js` — adapter configured in `vite.config.ts`) |
| Read model | generated JSON under `data/normalized/` (16 files) |

**Key subsystems:**

- **Data pipeline** — `scripts/build-data.mjs` (source-hash verified → normalized JSON),
  `scripts/validate-data.mjs`, Rust parallel toolchain under `tools/zeroera/` (10 contract schemas
  in `contracts/v1/`, parity checked by `scripts/check-rust-parity.mjs`).
- **Localization** — Crowdin XLIFF primary, secondary JSON, exact-text reuse, legacy layers;
  `scripts/localization/*`, `data/crowdin/*`, `data/localization/intelligence/*`.
- **UI** — SvelteKit routes (25 route dirs), shared components under `src/lib/components/`,
  semantic presentation registries (`attribute-registry.ts`, `enum-display.ts`, `entity-display.ts`).
- **Admin** — read-only `/admin` with optional scrypt+HMAC auth (`src/lib/server/admin-auth.js`).
- **Ops** — Termux supervisor/boot/watchdog scripts, Cloudflare/zrok tunnel adapters,
  `scripts/operations/*`, `scripts/zeroera-local-hosting.sh`.
- **QA** — Playwright harness under `qa/` (discovery, functional, api, admin, visual, production
  probe), `.github/workflows/{ci,qa,crowdin-*}.yml`.

**Documentation:** 60+ docs already exist (`docs/`, `docs/localization/`, `docs/ui-ux/`,
`docs/operations/`). `PROGRESS.md` (39 KB) logs Phases 0–11 but **stops before** the recent
localization-intelligence, UX-013/020/021, domain-portability and ops-hardening work — those live
in `docs/localization/*`, `docs/ui-ux/*` and merge commits #34–#50.

---

## 4. Uncommitted changes that MUST be preserved

The `~/ScarletTide-Wiki` worktree (branch `recovery/pre-main-sync-20261208` @ `00a2e71`) has
**53 uncommitted changes** (27 modified, 26 untracked):

- **Modified:** `.gitignore`, `data/secondary/SHA256SUMS`, `src/app.css`, and 24 static splash assets.
- **Untracked:** `qa/`, `.github/workflows/{crowdin-agent,qa}.yml`, `data/operations/`,
  `data/secondary/legacy-dist-v30/`, `docs/ASSET_AUDIT_AND_REPAIR.md`, `docs/asset-*.json`,
  `scripts/crowdin/agent-request.mjs`, and **5 orphaned components** —
  `DataTable.svelte`, `DetailTabs.svelte`, `ErrorState.svelte`, `LoadingState.svelte`,
  `SectionHeader.svelte`.

**Finding:** those 5 components are referenced **nowhere** in that worktree's `src/` and are not
git-tracked — they are abandoned experiments, not active WIP. They are **not** present in the
current branch either. **Action: leave untouched.** This mission does not operate in that worktree.

> ⚠️ No `git reset --hard`, `git clean -fd`, force-push, worktree deletion, or production write was
> performed. The other worktrees were only read (`git status`, `git log`, `git diff`).

### 4.1 Concurrent changes observed in THIS worktree (preserve)

The working tree was clean at session start. At 12:46 (during this session) 13 files changed:

- `scripts/localization/build-candidate-seed.js` (+79/−4): Vietnamese correction entries and
  comma-decimal digit normalization for `TECH-002`.
- `data/localization/candidates/{de,en,fr,id,it,ja,ko,pt-PT,ru,th,vi}/manifest.json` (+2 lines each:
  `correctionCount`, `correctionTechnicalFailures`).
- `data/localization/candidates/vi/candidates.json` (+177 lines of corrected candidates).

At ~12:48 the concurrent session **committed** them as `90abf0c feat(localization): correct the
remaining seven confirmed VI defects (batch 2)` and added
`tests/localization-intelligence-multilingual.test.mjs`; `origin/main` also advanced to `77f3b03`
during the session. None of this session's files were included in that commit (verified with
`git show --name-only 90abf0c`).

Live ops processes (`production-auto-deploy.sh run`, `zeroera-supervisor.sh`, the production Node
server, zrok supervisor) are also running on this device; no production write was performed by
this session. Because the repository is under active concurrent development, stage explicit paths
when committing.

---

## 5. Important completed work (evidence-backed)

- **Data integrity:** 156 tables / 14,286 records; hash-verified primary + secondary sources;
  deterministic normalization; provenance on every record (`docs/DATA_INTEGRITY_REPORT.md`).
- **Localization:** 10,237/10,396 TextMap keys with VI; Crowdin→secondary→reuse→legacy precedence;
  documented `Lưu Phong → Liufeng`, `Yongzhou → Oday` corrections; no fabricated translations.
  Vietnamese intelligence layer merged in PR #49.
- **Rust migration (Phases 1–11):** source verify/inventory/schema-detect/validate/normalize/
  version-diff/assets/localization-audit + TS operation runner; `cargo fmt/clippy/test` green;
  TypeScript remains authoritative for entity generation.
- **UI/UX:** UX-001…UX-013, UX-020, UX-021 delivered (semantic presentation, global search
  `Ctrl+K`, character `SectionTabs`, detail headers/breadcrumbs, data freshness, a11y fixes).
  Backlog tracked in `docs/ui-ux/improvement-backlog.md`.
- **QA:** autonomous Playwright harness (`qa/`), 59 static cases, visual baselines (Termux),
  bug classifier, CI workflows; latest run recorded under `qa/reports/`.
- **Ops/security:** local hosting + Cloudflare tunnel auto-recovery, response hardening headers,
  admin auth (scrypt + HMAC sessions + throttling), domain-portability layer (PR #46).
- **Verification:** `npm test` 141/141 pass, `svelte-check` 0/0 (measured this session).

---

## 6. Incomplete work, technical debt, known bugs, blockers

**From backlog (`docs/ui-ux/improvement-backlog.md`):**
- UX-005 **BLOCKED** — skill icons are placeholders (no verified skill assets supplied).
- UX-011 **IN PROGRESS** — detail-page vocabulary/layout still varies across module families.
- UX-014…UX-019 **NEW** — changelog view, detail primitives, filter-bar consistency, image lazy
  policy, spacing polish, motion tokens.
- UX-020 **IN PROGRESS** — element/career/stage/attribute-id mappings BLOCKED on verified sources.

**From `README.md` / `PROGRESS.md` known limitations:** no official EN localization; no canonical
VI master; 12 characters without splash art; 5 empty tables; 9 unresolved `Stage.MonsterPreview`
refs; item IDs only unique per `(id, type)`; stateless admin sessions; in-memory login throttle;
no admin CRUD/rollback/change-log; `PROGRESS.md` not updated past Rust Phase 11.

**Cross-documentation drift (debt):**
- `README.md` references `docs/ASSET_AUDIT_AND_REPAIR.md` (exists only as *untracked* in the other
  worktree — **absent here**), `docs/asset-manifest.json`, `docs/asset-derivatives.json` (absent).
- `PROGRESS.md` verification numbers (34–41 tests) are stale vs the current 142-test suite.
- `README.md` "nothing has been pushed" is stale — `origin` exists and `main` is at `22f6d2d`.

**No active regressions found:** baseline test + type-check are green.

---

## 7. Recommended execution order

1. **Phase 1** — complete source inventory → `SOURCE_CODE_INVENTORY.md`.
2. **Phase 2** — architecture & code-quality audit → `ARCHITECTURE_AUDIT.md`.
3. **Phase 3** — data & localization integrity audit → `DATA_ARCHITECTURE_AUDIT.md`.
4. **Phase 4** — frontend/UI/UX audit (with browser evidence) → `UI_UX_AUDIT.md`.
5. **Phase 5** — performance baseline + audit → `PERFORMANCE_AUDIT.md`.
6. **Phase 8** — security & operations audit → `SECURITY_OPERATIONS_AUDIT.md`.
7. **Phase 6** — prioritized refactoring plan → `REFACTORING_PLAN.md`.
8. **Phase 7** — QA/regression run against the existing harness → `QA_REGRESSION_REPORT.md`.
9. **Phase 9** — implement low-risk high-value fixes in batches → `ENGINEERING_PROGRESS.md`.
10. **Phase 10** — final acceptance with measured evidence.

Audit phases (1–5, 8) are read-only and may run in parallel; refactoring/implementation (6, 7, 9)
is serialized after the audit so every change has a baseline.
