# ZeroERA — QA & Regression Report (Phase 7)

Generated: 2026-12-10 · Workspace `~/worktrees/zeroera-ux021` · Browser: headless Chromium 158
(Termux) over CDP 9222 · Harness: existing `qa/` Playwright suite (reused, not replaced).

---

## 1. Existing QA system (inspected, not rebuilt)

| Layer | Mechanism | Files |
|---|---|---|
| Unit / integration | `node:test` | 24 files in `tests/` |
| Production smoke | built adapter-node server + HTTP checks | `scripts/smoke-test.mjs` (39 checks) |
| Auth smoke | built server with generated scrypt hash + HMAC secret | `scripts/auth-smoke-test.mjs` (9 checks) |
| Browser / E2E | Playwright harness: discovery, functional, api, admin, visual, production probe | `qa/` (59 static cases, 5 viewports) |
| Data validation | normalized-model + provenance + hash checks | `scripts/validate-data.mjs` |
| Rust | 26 unit + 16 contract tests | `tools/zeroera` |
| CI | `ci.yml`, `qa.yml`, `crowdin-*.yml` | `.github/workflows/` |

The harness already covers every critical route family: home, characters, items/source items,
enemies, story, database, search, admin login and admin dry-runs, plus navigation, locales,
responsive behaviour and accessibility.

## 2. Baseline (before this mission's changes)

| Suite | Result |
|---|---|
| `npm test` | 142 tests · 141 pass · 0 fail · 1 skipped |
| `npm run check` | 0 errors · 0 warnings |
| `npm run data:validate` | passed · 2 known warnings |
| Full local QA (`--suite=all --no-production`) | **124 tests · 122 pass · 0 fail · 2 skipped · 0 blocked · 0 bugs** |
| Visual QA | 20/20 baselines matched |
| Discovery | 40 pages (34 desktop + 6 mobile) · **0 anomalies** |
| `npm audit` | 0 vulnerabilities |

The 2 skipped QA cases are `ADM-002`/`ADM-003` because admin auth is not configured in the QA environment (honest skip, not disabled tests).

## 3. After this mission's changes

| Suite | Result | Verdict |
|---|---|---|
| `npm run check` (`checkJs: true` now) | **0 errors · 0 warnings** | PASS |
| `npm test` | **149 tests · 148 pass · 0 fail · 1 skipped** | PASS |
| `npm run build` | passed (30 s wall) | PASS |
| `npm run test:e2e` (production smoke) | **39/39 checks** | PASS |
| `npm run test:auth` | **9/9 checks** | PASS |
| Visual QA (after intentional colour-token change, baselines regenerated + reviewed) | **20/20** | PASS |
| Full local QA (final run) | **124 tests · 122 pass · 0 fail · 2 skipped · 0 blocked · 0 bugs** | PASS |

Run scope by batch (all against the Vite dev server unless noted):
- **Batch 1** (home payload, contrast, tokens, checkJs, limiter, memoization): full QA 124 tests
  (40 pages discovered, 0 anomalies) + visual 20/20 after the intentional baseline refresh.
- **Batch 2** (`i18n.ts` split, limiter test): targeted locale QA `LOC-001..005` → 5/5, plus
  `svelte-check` 0/0, 150 unit tests, build and 39/39 production smoke.
- **Batch 3** (shared haystack helper): `svelte-check` 0/0, 150 unit tests, build and 39/39
  production smoke (the smoke test renders every list route through the changed loaders).
- **Batch 4** (CSP hardening): full browser QA against the **CSP-enabled production build** →
  124 tests · 122 pass · 0 fail · 2 skipped · **0 bugs**. The first CSP run surfaced 1 potential
  P3 console error (blocked inline `onerror`); after moving the two image error handlers
  client-side, the rerun reported 0 potential bugs.

The Rust toolchain (not in the runtime path) was also compiled and tested:
**25/26 unit and 14/16 contract tests pass**; the three failures are pre-existing drift documented
in `ENGINEERING_PROGRESS.md` (stale localization counts, never-committed asset manifest).

Notes:
- The test count grew from 142 to 149 because another session committed localization work
  (`90abf0c`) in this worktree during the mission; both runs were green.
- No test was disabled, weakened or skipped to obtain a passing result.
- The colour-token change intentionally alters rendered pixels, so the Termux visual baselines
  were regenerated with `QA_VISUAL_UPDATE=1` (the documented workflow for an approved design
  change) and then verified by a normal compare run.

## 4. Bugs found and fixed during this mission

| Bug | Evidence | Fix |
|---|---|---|
| Home route serialized 869 KB of unused character/story data | HTML 917,199 B → 48,330 B after fix | `src/routes/+page.server.ts` returns only `meta` |
| Six undefined Tailwind tokens emitted no colour | `grep` + built-CSS inspection | mapped to defined tokens |
| `ink-500` text below WCAG AA | measured 3.15:1 / 3.51:1 | token lightened to `#86837F` (4.56:1 / 5.08:1) |
| 13 latent type errors in unchecked server JS | surfaced by `checkJs: true` | JSDoc types + narrowing, no behaviour change |

No regression was found in any suite.

## 5. Coverage gaps (honest)

- Authenticated admin CRUD, production writes, uploads/imports and stress testing are **not tested**.
- Cross-browser parity is **not tested** (Chromium only).
- Core Web Vitals (LCP/INP/CLS) are **not measured** in this environment.
- The production probe was not run in this session (it targets an external URL; no production
  interaction was authorised).

---

## Verification commands

```text
npm run check                     0 errors, 0 warnings
npm test                          149 tests, 148 passed, 0 failed, 1 skipped
npm run build                     passed
npm run test:e2e                  39 checks passed
npm run test:auth                 9 checks passed
QA_BASE_URL=http://127.0.0.1:3010 node run-qa.mjs --suite=all --no-production
QA_BASE_URL=http://127.0.0.1:3010 node run-qa.mjs --suite=visual
```
