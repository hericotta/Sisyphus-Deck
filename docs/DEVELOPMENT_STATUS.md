# Development Status — Sisyphus · ZeroERA Database

> Onboarding snapshot: 2026-12-17, verified on `origin/main` `51f5201` in worktree
> `~/.zeroera-worktrees/onboarding` (branch `docs/onboarding-20261217`).
> Evidence labels: **PASS** = executed and observed; **FAIL** = executed and failed;
> **BLOCKED** = could not execute/verify; **NOT TESTED** = not run.

## 1. Verification matrix

| Check | Result | Evidence |
| --- | --- | --- |
| `npm run data:build` | **PASS** | 18 files, 27.14 MB written; counts: 156 tables, 14,286 records, 22 characters, 20 tidemarks, 278 skills, 54 equipment, 382 items, 296 source items, 59 enemies, 8 buffs, 168 drops, 72 recipes, 108 stages, 1,214 story, 2,580 search docs; VI usable 10,269/10,396; Crowdin 10,221, reuse 1, legacy 47 |
| `npm run data:validate` | **PASS (2 warnings)** | 33 story records lack VI text; 9 unresolved `Stage.MonsterPreview` |
| `npm run skills:validate` | **PASS** | 0 errors, 0 warnings |
| `npm test` (before fixes) | **FAIL** | 1 failure: `tests/localization-intelligence-multilingual.test.mjs:95` drift in `translation-memory/index.json` (and `coverage.json` drift caused CI failures) |
| Intelligence `--check` after `3c3e482` | **PASS** | `build-intelligence.mjs --check` and `build-multilingual-intelligence.mjs --check` exit 0 |
| `npm test` after fixes | **PASS (1 transient flake, re-run PASS)** | 163 tests: 162 pass, 1 fail — `tests/crowdin-autonomous-pipeline.test.mjs:388` `crowdin agent: fetch failed` (network/latency flake under load). Re-ran the file in isolation → 18/18 PASS. All intelligence drift tests pass after `3c3e482` |
| `npm run check` (svelte-check) | **BLOCKED** | 60 errors `Cannot find module './$types'` caused by symlinked `node_modules` in this worktree + tsconfig extends `$app/tsconfig`; CI type check passes on GitHub. Needs a real local install to confirm |
| QA production probe (`--suite=production --target=production`) | **PASS** | 10/10 PASS vs current product domain `https://sisyphus-ze.vercel.app` (re-verified 2026-12-17; same result previously vs the legacy Vercel URL after `15de128`) |
| QA local suite (`--suite=all --no-production` vs `http://127.0.0.1:3001`) | **FAIL (stale suite)** | Killed by the outer `timeout 900` (exit 124) mid-suite at CHAR-004: 6 PASS, 15 FAIL before cut-off; many functional tests target an older UI — details in §4 |
| Rust tool checks (`tools/zeroera`) | **NOT TESTED** locally | CI "Rust checks" PASS on GitHub |
| Production pages/HTML probe (current product domain) | **PASS** | `https://sisyphus-ze.vercel.app`: `/guide` `/compare` `/planner` `/tidemarks` `/characters` `/characters/5006` all 200, `/api/locale/vi` 303; title `Sisyphus · ZeroERA Database`, `lang="en"`, entry `start.fZtrBAfm.js`; `skins/`, `tachie/`, `voice/` on `/characters/5006` — matches local `51f5201` build |
| Local Termux production server (`127.0.0.1:3001`) | **PASS** | serves `51f5201`: title `Sisyphus · ZeroERA Database`, `lang="en"`, `/planner` `/guide` `/compare` 200, character page has `skins/`, `tachie/`, `voice/` URLs |

## 2. Fixes made during onboarding (local branch `docs/onboarding-20261217`, NOT pushed)

| Commit | Change | Verification |
| --- | --- | --- |
| `3c3e482` | `fix(localization): regenerate stale intelligence artifacts after language registry revert` — regenerated `coverage.json` (removed 209 stale multilingual lines), `translation-memory/index.json`, and `generatedAt`-only updates in `vi-corpus.json`, `vi-style-metrics.json`, `vi-terminology-observations.json`, `candidates/vi-untranslated-candidates.json` via the official generators | both generator `--check` scripts exit 0 |
| `15de128` | `fix(qa): probe /tidemarks instead of the removed /database route` — `qa/src/production/probe.mjs` (PROD-007 → `/tidemarks`; removed dead PROD-009 raw-table probe and `tableName` param), `qa/run-qa.mjs` | `node run-qa.mjs --suite=production --target=production` → 10/10 PASS against live production |

Root cause of `3c3e482`: the language-registry revert (`3b07af8`, 2026-12-14, from
multilingual back to en+vi) left generated intelligence artifacts stale. `ci.yml`
(PR checks) and `qa.yml` (`local-qa`) were failing on the drift tests.

Root cause of `15de128`: production probe still probed `/database` and `/api/raw`,
routes removed from the site; failure `BUG-0001 P1 /database 404`.

## 3. Deployment state

- **Current product domain (owner-confirmed 2026-12-17)**:
  `https://sisyphus-ze.vercel.app` — serves the current `51f5201` build.
  Verified from this host: HTTP 200 on `/`, `/guide`, `/compare`, `/planner`,
  `/tidemarks`, `/characters`, `/characters/5006` (`/api/locale/vi` → 303); HTML title
  `Sisyphus · ZeroERA Database`, `lang="en"`, JS entry `start.fZtrBAfm.js` (same as
  local build); `/characters/5006` references `skins/Skin_List`, `tachie/`, `voice/`;
  QA production probe 10/10 PASS (SCOPED).
- **Legacy Vercel URL (not the product domain)**:
  `https://sisyphus-deck-nguyenducanh7208-5986.vercel.app` and its
  `sisyphus-deck-git-main-nguyenducanh7208-5986.vercel.app` alias still serve a
  pre-Dec-15 build (404 on `/guide`, `/compare`, `/planner`; title
  `Tra cứu Scarlet Tide · ZeroERA Database`; `lang="vi"`; no `skins/`, `tachie/`,
  `voice/`, `photos/` URLs; entry `start.IXgmNm5w.js`). Owner may redirect or retire
  it in the Vercel dashboard.
- `sisyphus.vercel.app` is an unrelated different project.
- GitHub status for `51f5201` reports Vercel `success` (10:44:23Z, target
  `https://vercel.com/nguyenducanh7208-5986/sisyphus/FvCJK4pqyr61GKrHcfuesSUUwjCH`).
- GitHub deployment records list `railway-app[bot]` "Deployed to Railway"
  (`magnificent-hope / production`), plus Vercel success and Netlify previews
  (site `sisyphusdeck`). No Railway/Vercel/Netlify CLI or tokens exist on this host —
  dashboard logs, env vars and domains are **BLOCKED** (owner action required).
- **Termux local production**: watcher `production-auto-deploy.sh` (PID 4318) and
  supervisor running; `ORIGIN=https://sisyphus.share.zrok.io`; server on
  `127.0.0.1:3001` serves current `origin/main` (`51f5201`); auto-deploy state
  `.zeroera-production-deploy/.runtime/production/auto-deploy-state.json` records
  `deployedSha 51f5201…` at 11:11:06Z, `lastResult: deployed`, health pass.
- **CI/CD workflows (`.github/workflows/`)**:
  - `ci.yml` — runs on PRs to `main`/`dev`/`zeroera-hosting` and pushes to
    `dev`/`zeroera-hosting`; Node checks + Rust checks. **Does not run on push to `main`.**
  - `qa.yml` — on PR, push to `main`, daily cron 03:00, dispatch; local-qa +
    production-probe on non-PR.
  - `crowdin-sync.yml`, `crowdin-autonomous.yml`, `crowdin-agent.yml`.
  - Last `main` runs were failing on (a) intelligence drift in `localization-intelligence`
    tests (fixed by `3c3e482`), (b) QA local-qa same drift + multilingual drift (fixed),
    (c) production probe `BUG-0001 P1` `/database` 404 (fixed by `15de128`).
- **Open PRs (untouched)**: #64 `feat(i18n): import the 80% Vietnamese Crowdin
  translations` (`chore/crowdin-vi-sync-20261211`), #63 `feat(assets): R2 asset
  intelligence audit and evidence-based mapping` (`task/asset-intelligence-20261211`),
  #40 draft `Fix/post pr30 gap closure`.
- Separate unmerged local branch `qa/ai-qa-agent` in `~/ScarletTide-Wiki` has 6 commits
  (`feat(qa): phase 1..6`) and `QA_*.md` reports; not merged into `main`.

## 4. QA suite state (functional tests are stale vs current UI)

Local run: `qa/run-qa.mjs --suite=all --no-production` against
`http://127.0.0.1:3001` (current `origin/main`). Result: outer `timeout 900` killed
the run (exit 124) while running CHAR-004; before cut-off **6 PASS / 15 FAIL**:

| Test | Result | Observed failure |
| --- | --- | --- |
| NAV-001 | FAIL | expected an older document title; current title `Sisyphus · ZeroERA Database` |
| NAV-002 | FAIL | "Characters sidebar link is not visible" (navigation shell changed to Ship's Bridge) |
| NAV-003..006, NAV-008 | PASS | — |
| NAV-007 | FAIL | waiting for removed `[data-global-search-dialog]` never appears |
| SRCH-001 | FAIL | "Search for Rydon returned no results" — selectors/page structure changed |
| SRCH-002 | FAIL | no `select[name="type"]` in main GET form |
| SRCH-003 | PASS | — |
| SRCH-004 | FAIL | "Expected a full first page of search results, got 0" |
| SRCH-005 | FAIL | submit button is `sr-only` and intercepted by label |
| GS-001..005 | FAIL | `[data-global-search-trigger]` removed (global search dialog replaced by `/search`) |
| CHAR-001 | FAIL | "Expected 22 character cards, got 0" — card DOM/markup changed |
| CHAR-002 | FAIL | click intercepted by sticky topbar (`header.vt-topbar`) |
| CHAR-003 | FAIL | no non-empty options in `main select[name="rarity"]` |
| CHAR-004 onward | NOT TESTED | outer `timeout 900` killed the run mid-test (exit 124) |

Also stale in the QA code (not yet fixed):

- `qa/src/functional/api.mjs` — API-006 expects old `/assets/splash/...`, API-007 old
  `/api/search`; ADM tests expecting `/admin*` 404 are still valid.
- `qa/src/functional/search.mjs`, `navigation.mjs` — old `[data-global-search-trigger]`,
  `[data-global-search-dialog]`, `#global-search-input`.
- `qa/src/discovery/ui-discovery.mjs` — crawls removed `/database`.
- `qa/src/production/probe.mjs` — fixed in `15de128` (10/10 PASS).

Note: production-probe PASS and local functional FAIL are not contradictory — the
probe checks HTTP 200 / key content on a handful of URLs; the functional suite asserts
specific old DOM contracts. Neither validates the newest interactive UX end-to-end.

## 5. Known product / data debt (from audit)

1. **Drops unresolved** — all 168 drop pools are `found:false` with 0 rewards.
2. **Stages** — 9 unresolved `Stage.MonsterPreview` references.
3. **Story VI** — 0 records with zh text and no VI; 55 records (88 fields) carry
   TextMap keys absent from the shipped source (game-side gap, neutral labels
   rendered). Fixed classification on branch `fix/review-214-264-20261219`.
4. **Assets unused** — live R2 `cg/` (19) and `scenes/` (40) not indexed in the repo
   snapshot/registries and not consumed by code; `cabinLive` drops scene IDs;
   `media-registry.json` `cg`/`scenes` sections empty; 22 `Opray_*.wav` unmapped.
5. **Stale R2 snapshot** — 906 committed objects vs 965 live (59 live-only).
6. **Localization** — 127 keys missing VI (zh fallback; proper nouns excluded by
   policy); Crowdin auto-sync removed by owner decision (2026-12-19); `sync-status.json`
   deleted; Crowdin PR #64 unmerged.
7. **Routes** — `/skills` route restored on branch `feat/ui-l10n-complement-20261219`
   (list + detail + nav + search visibility); remaining admin strings removed from
   message files on `fix/review-214-264-20261219`.
8. **i18n** — search page bypasses `localizedLoad`; UI message files
   `src/lib/messages/{en,vi,zh}.ts` must stay key-identical. Search composite
   titles still fall back to English for 156 docs (44 story + 12 enemy +
   100 placeholder skills) awaiting an owner-approved fallback format; 2 VI
   snippets fall back to English.
9. **SEO** — fixed on branch `fix/review-214-264-20261219` (`robots.txt`, sitemap,
   canonical). JSON-LD added on `feat/ui-l10n-complement-20261219`
   (Person/Product/CreativeWork on entity detail pages).
10. **Validation** — hardcoded expected counts in `validate-data.mjs`; permanent
    `verifiedAssets` warning; `systems.json` and `upcoming.json` unvalidated.
11. **Stale docs** — `TRANSLATION_POLICY.md`, `SELF_HOSTING.md`,
    operational-status have outdated counts/routes/coverage.
12. **No linter** configured.
13. **QA** — functional suite stale (see §4); `qa/ai-qa-agent` branch unmerged.

## 6. How to re-run verification locally

```bash
# in ~/.zeroera-worktrees/onboarding (needs real node_modules for check)
npm run data:build
npm run data:validate
npm run skills:validate
npm test
node scripts/build-intelligence.mjs --check
node scripts/build-multilingual-intelligence.mjs --check

# QA production probe (read-only; current product domain)
cd qa && QA_PRODUCTION_URL=https://sisyphus-ze.vercel.app \
  node run-qa.mjs --suite=production --target=production
```

`npm test` result on 2026-12-17: 163 tests, 162 pass, 1 transient failure in
`tests/crowdin-autonomous-pipeline.test.mjs:388` (`crowdin agent: fetch failed`);
re-running that file alone returned 18/18 PASS (not reproducible).
