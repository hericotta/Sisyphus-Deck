# QA Test Plan — Sisyphus-Deck

## 1. Objective

Provide repeatable, evidence-based QA for the Sisyphus-Deck / Scarlet Tide SvelteKit application without mutating production data or exposing secrets. The harness must make failures reproducible, classify them honestly, and hand actionable work to a coding agent.

## 2. Scope

### In scope

- Every page of the site's own navigation (`src/lib/domain.ts`), and the detail pages of characters, equipment, items, enemies, stories, Tidemarks, stages, drops and recipes.
- List filtering, sorting, pagination, empty states, tabs and stable links.
- Detail pages: relationships, level controls, no raw JSON, invalid IDs.
- Global navigation, sidebar, skip link, 404, breadcrumbs, keyboard shortcut, collapse persistence.
- Locales: default English, language switch/persistence, Simplified Chinese, invalid locale and safe redirect.
- Responsive behavior: mobile shell and horizontal overflow.
- HTTP behavior: security headers, and removed routes (admin console, raw tables, JSON search) that must stay 404.
- Automated accessibility heuristics: names, H1 structure, duplicate IDs, image alt, obscured controls.
- Capped UI discovery on desktop and mobile.
- Read-only public production availability probe.

### Out of scope / prohibited

- Imports/uploads, production data writes, migrations.
- Real accounts, real credentials.
- Auth/permission changes, hosting/DNS/domain changes, tunnel recovery, deployments.
- Stress/load/soak testing.
- Pixel-perfect visual regression and full WCAG audit.
- Native mobile apps and WebView shells.

## 3. Targets and environments

| Target | URL | Use |
| --- | --- | --- |
| Local staging | Configurable via `QA_BASE_URL` (example `http://127.0.0.1:3010`) | Full browser, API, discovery and regression suites. |
| CI preview | `http://127.0.0.1:3000` in GitHub Actions | Full local suite with Playwright Chromium. |
| Production | `https://sisyphus-ze.vercel.app` by default, or `QA_PRODUCTION_URL` | Read-only HTTPS availability probe only. |

Local functional browser locale defaults to `en` for stable selectors. Dedicated tests cover `vi` and `zh`.

## 4. Test strategy

1. **Preflight** — verify the local server root and `/characters` return 200; if not, write a blocked report and stop browser tests.
2. **UI discovery** — capped crawl of every navigation page and one detail page of each kind (desktop), plus a mobile pass over the navigation pages. Records route inventory, new routes, DOM anomalies, HTTP failures, console/page errors, broken assets, overflow and accessibility heuristics.
3. **Functional suites** — deterministic Playwright tests grouped by module. Each test gets a fresh browser context, trace on failure, screenshot on failure, console/network monitor.
4. **API/security** — direct HTTP probes with manual redirect control.
5. **Accessibility heuristics** — key pages only; not a substitute for a manual WCAG audit.
6. **Production probe** — root, the main lists, search and one CSS and one JS asset if reachable. Stops after the first failed root request.
7. **Classification** — discovery findings and test failures are classified as confirmed bug, potential bug or test failure requiring triage; production availability is a blocker unless a confirmed P0/P1 is recorded.
8. **Reporting + handoff** — Markdown/JSON, severity, evidence, reproduction, agent task, regression command.
9. **Regression** — rerun the failing test ID first, then the affected suite, then a full local suite.

## 5. Coverage matrix

Data counts are the current local normalized fixtures; they document scale, not exhaustive test coverage.

| Module | Fixture count | Routes | Main suites/cases |
| --- | ---: | --- | --- |
| Characters | 24 | `/characters`, `/characters/[id]` | CHAR-001..005, DET-001, DET-009, DET-011, DET-016 |
| Equipment | 54 | `/equipment`, `/equipment/system`, `/equipment/[id]` | EQUIP-001..003, DET-002, smoke test |
| Items | 357 (162 used by the game) | `/items`, `/items/[slug]` | ITEM-001/002, DET-003, DET-008 |
| Enemies | 59 | `/enemies`, `/enemies/[id]` | ENEMY-001, DET-004 |
| Story | 708 | `/story`, `/story/[id]` | STORY-001, DET-005 |
| Tidemarks | 23 | `/tidemarks`, `/tidemarks/[id]` | TIDE-001, DET-006, DET-014 |
| Stages | 108 | `/stages/[id]` | DET-007 |
| Buffs | 8 | `/abyss` (`/buffs` redirects there) | BUFF-001, PRES-011 |
| Drops | — | `/drops` (addresses of the former packs redirect) | DROP-001 |
| Recipes | 72 (42 recipe / 30 composition) | `/recipes`, `/recipes/[slug]` | RECIPE-001 |
| Search | 2,573 search docs | `/search` | SRCH-001..005 |
| Navigation/shell | — | all pages | NAV-001..009 |
| Locales | vi/zh/en | all pages + `/api/locale/[locale]` | LOC-001..005 |
| Responsive | — | home, lists, details | MOB-001, RSP-001..005 |
| Accessibility | — | key pages | A11Y-001..003 |
| Headers and removed routes | — | `/`, `/search`, `/admin`, `/database`, `/api/*` | API-001, API-004, API-006, API-007 |
| Discovery | 60-page desktop cap + the navigation on mobile | seeded crawl | `DISC-*` generated |
| Production | — | `/`, the main lists, `/search`, CSS and JS assets | `PROD-*` generated |

### Representative fixtures

- Character: `/characters/3001` (Rydon).
- Item: `/items/200001`; old address `/source-items/goods-100001`.
- Enemy: `/enemies/1001`.
- Story: `/story/avg-1`.
- Tidemark: `/tidemarks/300101`.
- Stage: `/stages/1001`.
- Equipment: `/equipment/601016`.
- Drops: `/enemies/6011`, `/stages/200301`; old address `/drops/2001011`.
- Recipe: `/recipes/recipe-70001`.
- Search: `/search?q=Rydon`, `/search?q=a`, `/search?q=Rydon&type=character`.

## 6. Discovery policy

- Seeds: every page of the navigation (`src/lib/domain.ts`), two tabs, a search and one detail per module.
- Depth cap: 2; page cap: 60 desktop (default); delay: 300 ms; one new link followed from the content of each page.
- Mobile pass: every page of the navigation.
- Links are normalized and deduplicated; external links are recorded but not fetched.
- Discovery stops enqueueing at the cap and records skipped paths as `crawl-limit`.
- Findings are confirmed only when direct DOM/HTTP/console evidence is available. Ambiguous layout/obscuring findings remain potential.

## 7. Severity and triage

Severity hints: P0 auth bypass/data loss, P1 core flow broken/production unavailable/security control missing, P2 important feature broken/broken main-flow asset, P3 minor UX/layout/a11y/content, P4 cosmetic.

A failed test is **not** automatically a product bug. Triage order:

1. Reproduce with the exact test ID and viewport.
2. Check whether the server is the current repository and the expected build/data.
3. Check whether the selector/assertion is stale (test defect).
4. Check environment/browser/network blockers.
5. Only then classify as a product bug with evidence.

## 8. Entry and exit criteria

### Entry

- Git state inspected and original changes preserved.
- Backups available.
- Local staging is serving the current repository.
- Browser/CDP or Playwright Chromium is available.
- Fixtures/normalized data exist.
- Production target is configured (optional for local-only runs).

### Exit

- Report, bugs, results, coverage, discovery and production probe written.
- Every failed test has a triage status: product bug, test defect or blocker.
- Confirmed bugs have severity, reproduction and evidence.
- Blocked/not-tested areas are explicit.
- Regression command is provided for each agent task.
- No secrets in reports/evidence/Git.
- No commit, push or deploy performed without approval.

## 9. Risks and mitigations

| Risk | Mitigation |
| --- | --- |
| Stale server/worktree on the chosen port | Use a dedicated port; verify markup/title; set `QA_BASE_URL` explicitly. |
| Public tunnel down (502/timeout) | Record production blocker; do not attempt recovery; continue local suites. |
| Test defects misclassified as app bugs | Triage failures; assert semantics; case-insensitive labels; ancestor/visibility handling in discovery. |
| Flaky timing | Fresh context per test, bounded waits, retries only where configured, trace/screenshot on failure. |
| Crawl runaway | Page/depth caps, loop-safe visited set, delay, stop on production failure. |
| ARM64 Termux browser incompatibility | Use system `headless_shell` + CDP; do not force bundled Chromium; CI uses Linux Playwright. |
| Data drift | Record fixture counts; tests use stable first/representative fixtures. |
| Secret leakage | Redaction, no `.env` reads in harness, safe header allowlist, no cookies/auth data in reports. |

## 10. Reporting and regression

- Every run is archived under `qa/reports/runs/<UTC>/` and mirrored to `qa/reports/latest/`.
- Regression: `--ids=<ID>` first, then affected suite, then full local suite.
- Agent handoff: `bugs.json` + `report.md` + `AGENT_WORKFLOW.md`.
- Findings remain open until reproduced as fixed and a regression run is attached.

## 11. Cadence

- Manual: before release or after a risky change.
- CI: manual dispatch and daily scheduled run; artifacts retained 14 days.
- Production: read-only availability probe only, never writes.

## 12. Roles

- **QA harness owner**: keeps selectors, fixtures, caps and reports healthy.
- **Triager**: decides product bug vs test defect vs blocker.
- **Coding agent**: fixes confirmed/triaged issues and runs regression.
- **Human approver**: approves risky changes, real-account use, production actions, commits/pushes/deploys.
