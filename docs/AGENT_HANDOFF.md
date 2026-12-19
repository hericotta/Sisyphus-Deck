# Agent Handoff — Sisyphus · ZeroERA Database

> Written 2026-12-17 at the end of onboarding. Read this first, then `AGENTS.md`,
> `docs/PROJECT_CONTEXT.md`, `docs/ARCHITECTURE.md`, `docs/DATA_DICTIONARY.md`,
> `docs/ASSET_R2_PIPELINE.md`, `docs/DEVELOPMENT_STATUS.md`,
> `docs/CLAUDE_WORK_REVIEW.md` (what Claude did in PRs #97–#213 and the seven
> localization skills under `.agents/skills/`).

## 1. Mission & operating principles

Long-term AI engineering agent for `github.com/hericotta/Sisyphus-Deck`
(Sisyphus — ZeroERA Database, a data-driven SvelteKit read-only wiki).

**Preserve → Understand → Verify → Improve → Continue.**

- Do not redesign, re-scope, swap dependencies/framework, or delete working features.
- Never push to GitHub, deploy to production, or change Vercel/Railway/Netlify/DNS/env/
  domains without explicit owner approval. Local commits in a worktree are allowed.
- Never fabricate data or translations; cite the source; keep provenance.
- UI bugs: reproduce before claiming fix. Data bugs: cite source table/key.
- Evidence labels: PASS / FAIL / BLOCKED / NOT TESTED; never equate NOT TESTED with PASS.
- Docs in repo are English Markdown. Chat replies to the owner are Vietnamese.
- SvelteKit 3 conventions: no `svelte.config.js`; adapters in `vite.config.ts`; import
  `#lib` / `#lib/*` (not `$lib`); `src/lib/messages/{en,vi,zh}.ts` must stay
  key-identical.

## 2. Repository / worktree layout on this host

| Path | Role |
| --- | --- |
| `~/ScarletTide-Wiki` | Main clone of `Sisyphus-Deck`; currently on branch `qa/ai-qa-agent`; local `main` is stale; has `qa/node_modules` (Playwright) |
| `~/.zeroera-worktrees/onboarding` | **This onboarding worktree**, branch `docs/onboarding-20261217` from `origin/main` `51f5201`, symlinked `node_modules` + `qa/node_modules` (gitignored) |
| `~/.zeroera-production-deploy` | Old detached worktree (`216d645`) with real `node_modules`/build; runtime state under `.runtime/production/` |
| `~/.zeroera-worktrees/l10n`, `prod-run`, `r2-import-pr62` | Other worktrees |
| `~/yomio-cdn` | Unrelated dead-end CDN recon (0 assets) + APK forensics; not referenced by the website |
| `~/.zeroera-production-deploy/.runtime/production/build` | Served locally at `127.0.0.1:3001` (current `origin/main`, title `Sisyphus · ZeroERA Database`) |

Secrets/config (never print or commit): `~/.config/zeroera/r2.env`,
`~/.config/zeroera-crowdin/agent.env`, repo `.env`. Refer to variable names only
(e.g. `R2_ACCESS_KEY_ID`, `CLOUDFLARE_API_TOKEN`).

## 3. R2 rules (critical)

Bucket `zeroera-assets` via public `https://pub-c8b63c2a5d9646dbafb27caeb7e4dccc.r2.dev/`.

- **Read-only.** No PUT/DELETE/overwrite. Never run `scripts/assets/r2-upload.mjs` or
  `scripts/assets/card-thumbs.py --upload`.
- Never upload website assets to R2; never delete local assets.
- Asset direction is **R2 → website**.
- Listing via Cloudflare API / public HTTP GET is fine.
- Live snapshot 2026-12-17T11:12Z: 965 objects, 287.7 MB, 0 zero-byte; 59 objects
  (`cg/` 19, `scenes/` 40) are live-only vs committed `data/assets/r2-objects.json`
  (906 objects). See `docs/ASSET_R2_PIPELINE.md`.

## 4. Local commits on branch `docs/onboarding-20261217` (NOT pushed)

| Commit | What |
| --- | --- |
| `3c3e482` | Regenerated stale localization intelligence artifacts after the language-registry revert (`3b07af8`): `coverage.json`, `translation-memory/index.json`, `generatedAt`-only in 4 files. Both intelligence `--check` scripts pass |
| `15de128` | Fixed stale QA production probe: `/database` → `/tidemarks`, removed dead `/api/raw` probe (`qa/src/production/probe.mjs`, `qa/run-qa.mjs`). Production probe verified 10/10 PASS |
| `0835812` | Onboarding docs: `PROJECT_CONTEXT`, `ARCHITECTURE`, `DATA_DICTIONARY`, `ASSET_R2_PIPELINE` (rewritten), `DEVELOPMENT_STATUS`, `AGENT_HANDOFF`, root `AGENTS.md`, README banner |
| `e9eb265` | `docs/CLAUDE_WORK_REVIEW.md` + AGENTS/handoff sections adopting the seven localization skills |
| `ce7f208` | Set current product domain `https://sisyphus-ze.vercel.app` in QA workflow, deployment doc, context, status and handoff; legacy Vercel URL documented as stale (not product) |
| `fe083a9` | `scripts/archive/*` tooling + tests: read-only crawl of 612346.xyz, gap report, additive-only R2 importer, `docs/ARCHIVE_612346_INTEGRATION.md` |
| `adf5438` | Importer existence check via range GET (R2 objects API rejects HEAD); refreshed R2 registries after the first import (bucket 965 → 1,077 objects) |
| `5fd55f9` | Story-lines overlay: 49 AVG chapters / 3,246 lines merged from the archive by exact `AvgConfig.FileName`, with `--check` drift guard |

Base: `origin/main` `51f5201`. Push/deploy requires owner approval.

## 5. Verified state (details in `docs/DEVELOPMENT_STATUS.md`)

- **PASS**: `data:build`, `data:validate` (2 warnings), `skills:validate`,
  intelligence `--check` (after `3c3e482`), QA production probe 10/10 (after
  `15de128`), local server `127.0.0.1:3001` serves `51f5201`.
- **FAIL**: QA local functional suite is **stale vs current UI** (removed
  `[data-global-search-trigger]`, `select[name="type"]`, old title, `CHAR-001`
  card selector, old `/assets/splash` and `/api/search` in `api.mjs`); run reached
  only CHAR-004 with 6 PASS / 15 FAIL before outer `timeout 900` killed it (exit 124).
  Not yet fixed.
- **BLOCKED**: `npm run check` locally (symlinked `node_modules` → 60 `$types`
  errors; CI passes on GitHub); Vercel/Railway/Netlify dashboards, logs, env vars,
  domains (no CLI/token on host).
- **PASS (with 1 transient flake)**: `npm test` after the fixes — 163 tests, 162 pass;
  `tests/crowdin-autonomous-pipeline.test.mjs:388` failed once with
  `crowdin agent: fetch failed` under load (46 s) and passed on isolated re-run
  (18/18). Intelligence drift tests pass.
- **NOT TESTED**: Rust tool checks locally (CI passes).

### Production domain (updated 2026-12-17)

The current product domain is **`https://sisyphus-ze.vercel.app`** (confirmed
by the owner). Verified from this host: `/guide`, `/compare`, `/planner`, `/tidemarks`,
`/characters`, `/characters/5006` all 200; title `Sisyphus · ZeroERA Database`;
`lang="en"`; entry `start.fZtrBAfm.js` (matches local `51f5201` build); character page
has `skins/`, `tachie/`, `voice/`; QA production probe **10/10 PASS**.

The old URL `https://sisyphus-deck-nguyenducanh7208-5986.vercel.app` (and git-main alias)
is a legacy project serving a pre-Dec-15 build (`/guide` 404, old title, `lang="vi"`,
entry `start.IXgmNm5w.js`). It is not the product domain; optional cleanup is to redirect
or retire it in the Vercel dashboard. `sisyphus.vercel.app` is a different project.
Termux local prod (`127.0.0.1:3001`, auto-deploy watcher PID 4318) also serves `51f5201`.

## 5b. Claude-era work and localization skills (see `docs/CLAUDE_WORK_REVIEW.md`)

- Claude authored 203 commits (116 PRs #97–#213, Dec 14–17) on
  `claude/happy-maxwell-r01biu`: Ship's Bridge UI, ~25 new pages/planners, per-locale
  UI catalogues (`src/lib/messages/*`), VI/EN retranslations written directly into
  `data/crowdin/{en-US,vi-VN}/...textmap.json`, R2 flat-key resync + `static/cards`
  crops, Vercel hosting switch, removal of admin/raw/skills pages.
- Before any translation work, follow the 7 skills in `.agents/skills/*/SKILL.md`
  (pipeline: translation-intelligence → terminology-governance → locale drafting /
  game-mechanics-writing → localization-lqa → translation-review). Rules: zh source
  only, no pivot, never fabricate/approve, never write Crowdin, protect the 13 known
  defective VI strings, preserve placeholders/digits/markup, scoring rules in
  `data/localization/intelligence/quality-rules/zeroera-quality-rules.json`.
- Skills contain stale facts (11 locales vs current en+vi); verify counts/state
  against repo data. After any TextMap/language change regenerate intelligence
  artifacts and run both `--check` scripts + `npm test`.

## 6. Open items & owner decisions needed

1. **Push + merge `fix/review-214-264-20261219`** (9 commits, PR #214–#264 review
   fixes — see `docs/project-knowledge/PR_REVIEW_214_264.md`). Owner approved push/deploy
   2026-12-19, but this host has no GitHub credential/`gh`/netrc: push is
   `fatal: could not read Username for 'https://github.com'`. Owner must provide a PAT
   (then: push → open PR → merge; merge deploys Vercel and triggers the Termux watcher),
   or push from another machine.
2. **Vercel (resolved)**: current product domain is
   `https://sisyphus-ze.vercel.app` (owner-confirmed, verified current).
   Optional cleanup: redirect/retire legacy `sisyphus-deck-…` URL; Vercel remains the
   documented production host.
3. **QA functional suite refresh**: update stale selectors/flows
   (`qa/src/functional/{search,navigation,api,lists,details}.mjs`,
   `qa/src/discovery/ui-discovery.mjs`) to the Ship's Bridge UI; re-run against
   `127.0.0.1:3001`. Also decide whether to merge local `qa/ai-qa-agent` branch.
4. **Open PRs**: #64 Crowdin VI import, #63 R2 asset intelligence, #40 draft —
   review/merge decision. #63/#64 overlap the 9 chapters translated on the fix branch;
   review against them before merging.
5. **Asset gap**: re-run `npm run assets:r2-index` (read-only) to pick up `cg/` +
   `scenes/`, then decide whether to wire them (and `cabinLive` scene IDs) into UI;
   handle 22 `Opray_*.wav` unmapped entries.
6. **Data gaps**: drops join (168 pools `found:false`), 9 stage `MonsterPreview`,
   55 dangling-key story records (88 fields — game-side source gap, not translation),
   127 missing VI keys (zh fallback; proper nouns excluded by policy).
7. **Product/SEO debt**: `/skills` route vs skill docs, search page `localizedLoad`,
   JSON-LD (robots/sitemap/canonical done on the fix branch), linter, hardcoded counts
   in `validate-data.mjs`, `systems.json` / `upcoming.json` validation. Native-reviewer
   pass on the 5 drafted chapter translations per translation-review skill.

## 7. Suggested next session order

1. Provide the owner with a push path (PAT or another machine) for
   `fix/review-214-264-20261219`; after merge, watch the Termux watcher deploy and
   run the QA production probe.
2. If touching data/localization, re-run `npm test` (fresh worktrees need symlinked
   `node_modules` and `qa/node_modules` as noted above).
3. Refresh QA functional tests to current UI (reproduce each failure by reading current
   Svelte markup first; change tests only, not product behavior) and re-run the suite
   with a per-suite approach (avoid a single 15-min timeout).
4. Safe data/asset follow-ups: re-index R2 snapshot (read-only); document/wire `cg/` &
   `scenes/`; investigate drops join and MonsterPreview; story VI gaps are now classified
   by `data:validate` (dangling TextMap keys need game-side source, not translation;
   real-zh gaps are the only ones translatable — using existing translations only).
5. Clean stale docs/counts and add validation for `systems.json` / `upcoming.json`.
6. Always verify with commands and cite evidence labels in status updates.

## 9. Handoff from `feat/ui-l10n-complement-20261219` (2026-12-19)

Branch `feat/ui-l10n-complement-20261219` (from `origin/main` = `abec9a2`):
public `/skills` section restored (list + detail + nav + search), JSON-LD on
entity details, splash mode persistence (`st-splash-mode`), CG background
fallback for story overlays, single breadcrumb landmark + localized labels,
QA expectations aligned with the current UI. Owner-pending decisions recorded
in the i18n triage: enemy career 1–4 and recipe category/mode mappings,
Coin currency wording, `recipes.*`/`tu.pass` VI wording, composite search-title
fallback format (156 English titles), 27 unnamed-stage fallback format,
`/search` localizedLoad adoption (naive wrapping breaks 1,679 snippets).

## 10. Useful commands

```bash
cd ~/.zeroera-worktrees/onboarding
npm run data:build && npm run data:validate && npm run skills:validate
node scripts/localization/build-intelligence.mjs --check
node scripts/localization/build-multilingual-intelligence.mjs --check
npm test

# QA production probe (read-only, against public prod)
cd qa && node run-qa.mjs --suite=production --target=production

# QA local (headless Chromium CDP on 127.0.0.1:9222, server on 127.0.0.1:3001)
QA_BASE_URL=http://127.0.0.1:3001 QA_HTTP_TIMEOUT_MS=30000 \
  node qa/run-qa.mjs --suite=all --no-production

# R2 read-only listing helper (does not print secrets)
set -a; . ~/.config/zeroera/r2.env; set +a
node /data/data/com.termux/files/usr/tmp/opencode/r2-list.mjs
```

Local QA helper: headless Chromium started with
`headless_shell --no-sandbox --disable-gpu --disable-dev-shm-usage --remote-debugging-address=127.0.0.1 --remote-debugging-port=9222 --user-data-dir="$HOME/.cache/qa-chromium" about:blank &`.
