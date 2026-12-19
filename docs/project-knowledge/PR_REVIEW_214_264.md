# PR Review #214–#264 — Scarlet Tide Wiki wave

**Reviewer:** lead (DeepSeek Harness), with the repo's seven localization skills.
**Review date:** 2026-12-19 (Asia/Saigon). **Base:** `4cfe3a0` (`main`, merge of PR #264).
**Branch:** `fix/review-214-264-20261219` (local only; not pushed — AGENTS.md requires owner approval to push/deploy).
**Scope:** the 51 merged PRs after Claude's final PR #213, i.e. the STW wave of 17–18 December 2026: 41 `l10n/*`, 6 `feat/*`, 2 `assets/*`, 2 `docs/*`.
**Evidence standard:** PASS / FAIL / BLOCKED / NOT TESTED per AGENTS.md.

## 1. Method

1. Re-read all seven skill files (`.agents/skills/*/SKILL.md`) and `docs/AGENT_HANDOFF.md`.
2. Re-derived per-PR inventory from git (merge commits `51f5201..4cfe3a0`) and the API-cached PR list.
3. Ran the repo's own verification: `data:build`, `data:validate`, `npm test`, `npm run check`, `npm run build`.
4. Ran skill-level checks against the wave's outputs: completeness of `story-literal-translations.json`
   and `character-story-translations.json`, technical LQA scan (TECH-001/002/003/004/005), key parity of the
   three UI catalogs, defective-string reuse scan, and source-key resolution against the shipped TextMap.

## 2. Verdict summary

| Dimension | Verdict | Evidence |
|---|---|---|
| Conventional commits / branch-per-task | PASS | All 51 PR titles conventional (`feat(l10n)`, `feat(web)`, `chore(assets)`, `docs(...)`); one branch per task; merge commits preserve branch history. |
| PR-body verification lines (Claude workflow) | PASS (sampled) | #264 body: "data:build PASS, tests 12/12 PASS, intelligence --check PASS" (Vietnamese, check-line pattern). |
| Story archive translation completeness | PASS | `story-literal-translations.json`: 4,907 entries, 0 missing `vi`, 0 missing `en` (#253 completes all 83 chapters; #256 closes the last untranslated line). |
| Character-chapter translation completeness | FAIL → FIXED | 31/40 chapter-levels translated; 9 left by the wave's end (see D-1). |
| Technical LQA (placeholders/numbers/script) | PASS | Story-literal scan: 0 placeholder mismatch, 0 Han-in-target, 0 empty; all digit diffs are the canonical "0能量 → Zero Energy / Năng Lượng Zero" spelling. `tests/story-literal.test.mjs` PASS. |
| Defective-string hygiene | PASS | None of the 13 live-confirmed defective approved VI strings appears in any in-repo translation layer. |
| UI catalog key parity | PASS | `src/lib/messages/{en,vi,zh}.ts` all 1,069 keys, identical sets, 0 missing values. |
| Source-key hygiene (dangling keys) | FAIL → FIXED (reporting) | 55 story records (88 title/text/line fields) carry `HobbyStoryDes.*`, `AvgSummary.4001ps+`, `VoiceName.*`, `VoiceDes.*` keys that the shipped TextMap does not contain; the site rendered raw keys as content (D-3) and the validator under-classified them (D-2). The missing source text is a game-side gap (D-10). |
| CI gating of the wave's data PRs | FAIL → FIXED | `ci.yml` never runs `data:build`/`data:validate` and carries a false comment about an untracked secondary file (D-4). |
| Rendered-content translation gaps | PASS | Only 5 keys render with no VI (proper nouns/Latin: `AXE`, `kinsen`, `……`) and 3 with no EN; nothing to translate without fabricating (D-13). |
| QA fallback correctness | FAIL → FIXED | `qa/config/qa.config.mjs` falls back to the dead `sisyphus.share.zrok.io` when no URL is configured (D-5). |
| Dead admin artifacts | FAIL → FIXED | Orphan `ADMIN_*` env vars, a dead `admin.*` UI-catalog block, and a stale admin comment remain after the admin console removal (D-6). |
| Docs freshness (README) | FAIL → FIXED | README still cites stale counts (2,573 search docs vs 2,580 actual), "Vietnamese (vi, default)" (default is `en`), removed `/api/raw` behavior, and a 528-record story gap that no longer exists (D-7). |
| SEO basics | FAIL → FIXED | No `robots.txt`, no sitemap for the ~2,400 detail pages (D-8). |

## 3. Workflow compliance (against Claude's era, PRs #97–#213)

The wave follows Claude's workflow well:

- **Branch per task, small PRs** — 51 PRs over ~31 hours, 41 of them single-purpose `l10n` batches of 1–6 chapters. Matches the Claude-era cadence (median merge seconds after open).
- **Conventional commits** — every title is conventional; body reports verification lines (see #264 above).
- **Self-verification** — bodies cite `data:build` + `tests` + `intelligence --check`, the same triple Claude reported.
- **No squash** — the wave uses merge commits exclusively (Claude's era mixed squash). Histories are therefore preserved; the cost is 51 extra merge commits and 118 commits for what squash would compress. This is a style deviation, not a defect.
- **Skill alignment** — #215 updated the skill files' repository-state sections to the current `en`/`vi` target list (no stale 11-locale claims remain; verified by grep).

The one real workflow regression versus the Claude era: **CI no longer validates data on PRs**.
`ci.yml` deliberately runs only 11 self-contained test files and skips `data:build`/`data:validate`/`npm test`
based on a comment claiming `data:build` needs an untracked secondary file — false since #214 tracked the
input (the daily `qa.yml` proves it by running `data:build` + `data:validate` successfully in CI). Every l10n
PR of the wave therefore merged on author-local verification only. Fixed in this branch (D-4).

## 4. Skills-based findings

### 4.1 translation-intelligence — context discovery

- **PASS** for all translated content: the wave translated only text whose zh exists (archive script lines, AvgConfig summaries whose keys resolve). No lore was invented; provenance (`story-literal` source labels) is preserved in build output.
- **BLOCKED** (source-side, not a translation defect): 55 story records' `SummaryKey`/`TitleKey`/`DesKey` columns (88 fields) reference TextMap keys the shipped `StringCn_zh-Hans.textmap.json` does not contain (game-table rows `AvgConfig` 29–34/41–47/50 and 40013/40053/40093/40133/40141/40173/40213, `Voice` 501001–501024 + 500226, `NPCVoice` 101–123). The skill's failure-handling rule applies: report blocked with the exact missing keys — see D-10 and the new validator output.

### 4.2 terminology-governance — consistency

- **PASS**: "0能量" is rendered canonically as "Zero Energy" (EN) / "Năng Lượng Zero" (VI) across all 4,907 entries; the test encodes this convention. The wave's VI keeps the established corrections (`Lưu Phong → Liufeng`, `Yongzhou → Oday`). Sibling-chapter terminology is reused (e.g. 3006 family: 督安部 → Sở An Ninh / Security Bureau, 粮食券 → phiếu lương thực / food vouchers, 维多利亚 → Victoria).
- **FAIL → FIXED (D-15)**: the 3007 chapters (hero 咏昼) render the hero's name as "Yongzhu" (EN) / "Vịnh Trú" (VI) instead of the Crowdin-approved canonical identifier "Oday" (`characters.json`, source `crowdin`; the repo's own `Yongzhou → Oday` correction policy). Normalized to "Oday" in `3007:2/4/5` on this branch and required in the new 3007 chapters.
- **PASS**: no reuse of the 13 defective approved strings (`docs/localization/retranslation/vi-retranslation-inventory.md`) — grep over `data/localization/`, `data/archive-overlay/`, `src/lib/messages/` found zero hits for the distinctive fragments.

### 4.3 game-mechanics-writing — N/A / PASS

The wave touches narrative text only (no skill/combat description strings). Numbers inside chapters are preserved (test-enforced canonicalization), including dates spelled as month names in EN.

### 4.4 vietnamese-localization / multilingual-localization — quality

- Sampled read-through of translated chapters (e.g. `3006:2`): natural VI word order, register matches the newspaper-frame → dialogue-frame shifts of the source; EN drafted directly from zh with no VI pivot. PASS on the sampled set.
- Deterministic LQA (TECH-001…005 via `tests/story-literal.test.mjs`): PASS for all entries.

### 4.5 localization-lqa — machine checks

Baseline run on this branch (`data:build` then full suite):

| Check | Result |
|---|---|
| `data:build` | PASS (18 files, meta counts reproduced) |
| `data:validate` | PASS (2 warnings: the under-classified story warning + staging note) |
| `tests/story-literal.test.mjs` | PASS (4,907 + 31 entries) |
| `npm test` | 157/173 PASS; **16 failures, all in `tests/production-watcher.test.mjs`** — environmental on this host (Termux `bash` shim; `${BASH_SOURCE[0]}` unset), identical to the documented audit finding, not a regression from the wave |
| `npm run check` / `npm run build` | PASS |

### 4.6 translation-review — independent pass

- The 9 untranslated character chapters (D-1) are completed on this branch through the skills pipeline: 5 new translations (context from sibling chapters, draft candidates under `data/localization/candidates/`) and 4 chapter-1s assembled verbatim from the same hero's sibling translations (each hero's chapter 1 is the exact `\n\n`-join of its chapters 2..N, verified programmatically). Everything passes machine LQA via the story-literal test. They are **drafts for owner review, not approvals** (no Crowdin write, no approved status).

## 5. Defect register

| ID | Defect | Origin | Disposition |
|---|---|---|---|
| D-1 | 9 of 40 archive character-chapter levels untranslated at wave end: 5 need new prose (`3006:4`, `3007:3`, `4004:5`, `4004:6`, `5010:6`) and 4 are exact concatenations of already-translated sibling chapters (`3006:1`, `3007:1`, `4004:1`, `4006:1`) | #257–#264 ended at 31/40 (stated in #264 body) | **Fixed this branch** — 5 chapters drafted via skills into `data/localization/candidates/`; 4 chapter-1s assembled verbatim from sibling translations (no new wording); merged into `character-story-translations.json`; machine-LQA passed |
| D-2 | Validator story warning is an OR-condition: reports only the 33 records with no VI anywhere; hides 21 avg-summary dangling keys, 34 voice dangling keys, 3 by-design null chapter bodies, 10 by-design letter fallback titles | `validate-data.mjs:346` | **Fixed this branch** — classified reporting (source-key gap vs translation gap vs by-design) |
| D-3 | Dangling keys render as page content ("VoiceName.501001" as title, "AvgSummary.4001ps" as body) | #249/#254/#253 data rows | **Fixed this branch** — build falls back to `voice #id` / `npc voice #id` titles and drops key-shaped text |
| D-4 | `ci.yml` skips data validation with a false comment; data-heavy l10n PRs merge on author-local verification only | pre-wave CI config | **Fixed this branch** — ci.yml now runs `data:build` + `data:validate` + full `npm test` |
| D-5 | QA production-URL fallback is the dead `sisyphus.share.zrok.io` | QA config | **Fixed this branch** — falls back to `sisyphus-ze.vercel.app` |
| D-6 | Orphan admin artifacts: `.env.example` `ADMIN_PASSWORD_HASH`/`ADMIN_SESSION_SECRET`, dead `admin.*` catalog block (3 files), stale admin comment in `data.ts` | admin removal (#214) | **Fixed this branch** — removed |
| D-7 | README stale counts, default locale, raw-table lines, story-gap number | wave churn | **Fixed this branch** — updated to `meta.json` numbers |
| D-8 | No `robots.txt` / `sitemap.xml` | never existed | **Fixed this branch** — added both |
| D-9 | 22 root WAVs in R2 outside the audio-library registry | R2 imports (#217/#220/#242) | **Owner decision** — R2 is read-only for agents; registry reorganization needs authorization (roadmap R8) |
| D-10 | Shipped TextMap lacks 88 keys (55 story records) the game tables reference (summaries/voice names) | game data itself | **Owner decision** — needs updated game source or an owner-sanctioned "unknown" label; validator now reports the exact keys |
| D-11 | QA harness targets removed UI (`/database`, `/api/search`, `/api/raw`, old search selectors); `qa.yml` red | pre-wave | **Not fixed this branch** — large harness overhaul; owner decision (roadmap R2/R7) |
| D-12 | Crowdin mirrors: 181 EN / 178 VI values identical to source | Crowdin export | **No action** — 0 of these keys render on the site (verified by walking all normalized JSON) |
| D-13 | 5 rendered keys without VI (proper nouns `AXE`, `kinsen`, `……`) | game data | **No action** — proper-noun policy; nothing to translate without fabricating |
| D-14 | 16/16 `production-watcher` test failures | environment | **Not a code defect** — Termux host shell; PASS in CI on ubuntu runners |
| D-15 | Hero 3007 (咏昼) rendered as "Yongzhu"/"Vịnh Trú" in chapters `3007:2/4/5` instead of the Crowdin-approved canonical "Oday" (repo correction policy: `Yongzhou → Oday`) | #258/#261/#263 chapters | **Fixed this branch** — siblings normalized to "Oday" (vi+en); new 3007 chapters use "Oday" |
| D-16 | Localization-intelligence artifacts drifted: wave PRs edited language data without regenerating `data/localization/intelligence/source-context/index.json`, so the reproducible-build test failed | #257–#264 language churn | **Fixed this branch** — regenerated via `build-multilingual-intelligence.mjs` (+519 indexed entries); both `--check` scripts green |
| D-17 | Orphaned Crowdin auto-sync machinery after the sync removal (owner decision 2026-12-19): 3 workflows, 6 `scripts/crowdin/*` pipeline scripts, watchdog + agent shell, 5 package.json entries, 5 tests spawning deleted scripts; `ops-status.mjs` and `zeroera-supervisor.sh` still invoked the deleted watchdog | pre-wave ops stack | **Fixed this branch** — all removed; `validate-translations.mjs` (corpus check) kept with its real deps `language-registry.mjs`/`crowdin-translations.mjs` (initially mis-flagged as orphaned, restored); ops-status/supervisor watchdog hooks removed; `docs/CROWDIN.md` deleted; README/Netlify rows dropped |

## 6. Fixes implemented on this branch

All changes are on `fix/review-214-264-20261219` (local commits; nothing pushed).

1. **Translation complement (D-1)**: `data/archive-overlay/character-story-translations.json` +9 chapter entries (vi/en): 5 drafted through the seven-skill pipeline by three parallel agents using sibling-chapter terminology, 4 assembled verbatim from sibling chapters, all machine-LQA'd via `tests/story-literal.test.mjs`.
2. **Validator accuracy (D-2)**: `scripts/validate-data.mjs` — story coverage warning replaced with three classes: records whose title/text is an unresolved source key, records with zh text but no VI, and by-design nulls; counts + ID lists.
3. **Dangling-key rendering guard (D-3)**: `scripts/build-data.mjs` — key-shaped title/text fall back to `voice #id` / `npc voice #id` / null instead of rendering raw keys; no zh or translation data changed.
4. **CI gating (D-4)**: `.github/workflows/ci.yml` — false comment removed; PR checks now run `npm run data:build`, `npm run data:validate`, full `npm test`.
5. **QA fallback (D-5)**: `qa/config/qa.config.mjs` — zrok fallback → `https://sisyphus-ze.vercel.app`.
6. **Admin cleanup (D-6)**: `.env.example` (2 vars removed), `src/lib/messages/{en,vi,zh}.ts` (dead `admin.*` block removed, keys stay identical), `src/lib/server/data.ts` comment.
7. **README refresh (D-7)**: counts from `meta.json`, default locale `en`, removed raw-table/api lines, corrected story coverage.
8. **SEO (D-8)**: `static/robots.txt` + `src/routes/sitemap.xml/+server.ts` (top-level pages + entity detail pages, read-only, from normalized data); both canonicalize to `https://sisyphus-ze.vercel.app` (owner directive: only production domain).
9. **Terminology (D-15)**: hero-name normalization in `character-story-translations.json` (`3007:2/4/5` → "Oday") plus the reported VI omission defect in `3007:5` (restored the missing lines with exact zh parity).
10. **Intelligence regeneration (D-16)**: `data/localization/intelligence/source-context/index.json` rebuilt; `build-intelligence.mjs --check` and `build-multilingual-intelligence.mjs --check` both pass.
11. **Crowdin auto-sync removal (D-17, owner directive)**: deleted 3 workflows (`crowdin-sync/agent/autonomous`), 6 `scripts/crowdin/*` pipeline scripts, `scripts/operations/crowdin-schedule-watchdog.mjs`, `scripts/localization-sync-agent.sh`, 5 package.json script entries, `docs/CROWDIN.md`; deleted 5 orphaned tests; removed watchdog dispatch from `scripts/operations/zeroera-supervisor.sh` and watchdog/status fields from `scripts/operations/ops-status.mjs` (default public URL now the Vercel domain). Kept corpus validation (`tests/crowdin-validation.test.mjs`, `scripts/crowdin/validate-translations.mjs`, `data/crowdin/*`).
12. **Test hygiene**: `tests/operations-supervisor.test.mjs` rewritten without watchdog references; `tests/assets.test.mjs` allowlist extended for `static/robots.txt` (plain-text SEO file, not a game image).

## 7. Verification record (after all fixes)

| Command | Result |
|---|---|
| `npm run data:build` | PASS — 18 files, 31.68 MB; 10,269/10,396 VI usable keys |
| `npm run data:validate` | PASS — 2 warnings: 55 dangling-key story records (88 fields, game-side gap) |
| `npm run skills:validate` | PASS — 0 errors, 0 warnings |
| `npm run check` | PASS — 0 errors, 0 warnings |
| `npm test` | 133 tests: 117 PASS, 16 FAIL — all 16 in `production-watcher` suite, environmental on this Termux host (its `bash` shim has no `${BASH_SOURCE[0]}`); PASS in CI on ubuntu |
| `npm run build` | PASS — adapter-node, no asset > 25 MB |
| `npm run test:e2e` | PASS — 59 HTTP smoke checks |
| `build-intelligence.mjs --check` | PASS |
| `build-multilingual-intelligence.mjs --check` | PASS |

## 8. Remaining work — owner decisions

- **R2/R4**: D-9 (22 WAVs) and D-10 (88 missing source keys) both need game-side input or owner authorization.
- **R2**: QA harness overhaul (D-11) before `qa.yml` can go green; decide whether QA stays required for PRs.
- **R7**: zrok tunnel references remain in the self-hosting stack (`scripts/operations/zeroera-supervisor.sh`, `scripts/tunnel-adapter.mjs`, `docs/SELF_HOSTING.md`) — kept intentionally as local self-hosting is not a production domain; say the word to strip them.
- **R6/R8**: open PRs #63/#64 overlap this work (Crowdin VI import, R2 asset intelligence); review against the 9 chapters translated here before merging them.
- **D-1 leftovers**: the 5 new chapter translations are drafts — recommend one native-reviewer pass per the translation-review skill before they are considered stable.
- **Push/deploy**: branch is ready to push; merging to `main` deploys Vercel automatically and triggers the Termux watcher. Owner approval was given (2026-12-19); GitHub credentials for this host are still missing (see delivery report).

## Appendix — 51-PR inventory

| PR | Title | Branch | Merged (UTC) | Merge |
|---|---|---|---|---|
| #214 | docs(onboarding): reference docs, QA/localization fixes and 612346 archive integration | `docs/onboarding-20261217` | 2026-12-17 13:21 | `c047732` |
| #215 | feat(l10n): translate the first archive story chapter (vi/en), align agent skills | `l10n/archive-story-vi-en` | 2026-12-17 13:49 | `2a933d5` |
| #216 | feat(l10n): translate archive chapters 02 before/after (vi/en) | `l10n/archive-story-vi-en-2` | 2026-12-17 14:36 | `ed76e1a` |
| #217 | chore(assets): re-index R2 after importing archive material | `assets/archive-batch-2-3` | 2026-12-17 14:49 | `5818305` |
| #218 | feat(l10n): translate archive chapter 03 before (vi/en) | `l10n/archive-story-vi-en-3` | 2026-12-17 14:52 | `7857f68` |
| #219 | feat(story): show archive chapter backgrounds from R2 scenes | `feat/story-backgrounds` | 2026-12-17 14:59 | `5621e40` |
| #220 | feat(l10n): translate archive chapter 03 after; re-index R2 audio | `l10n/archive-story-vi-en-4` | 2026-12-17 15:27 | `4f4a2c5` |
| #221 | feat(l10n): translate archive chapter 04 before (vi/en) | `l10n/archive-story-vi-en-5` | 2026-12-17 15:37 | `4ae0af1` |
| #222 | feat(l10n): translate archive chapters 04 after and 05 (vi/en) | `l10n/archive-story-vi-en-6` | 2026-12-17 15:44 | `7cbfc87` |
| #223 | feat(l10n): translate archive chapter 06 before (vi/en) | `l10n/archive-story-vi-en-7` | 2026-12-17 15:50 | `97af0c8` |
| #224 | feat(l10n): translate archive chapters 10 before/after (vi/en) | `l10n/archive-story-vi-en-8` | 2026-12-17 16:06 | `c10fe8f` |
| #225 | feat(l10n): translate archive chapter 14 before (vi/en) | `l10n/archive-story-vi-en-9` | 2026-12-17 16:17 | `fac5904` |
| #226 | feat(l10n): translate archive chapter 18 before (vi/en) | `l10n/archive-story-vi-en-10` | 2026-12-17 16:24 | `5aa21ff` |
| #227 | feat(l10n): translate archive chapter 19 before (vi/en) | `l10n/archive-story-vi-en-11` | 2026-12-17 16:28 | `5e81fd6` |
| #228 | feat(l10n): translate archive chapter 20 before (vi/en) | `l10n/archive-story-vi-en-12` | 2026-12-17 16:35 | `a5e9c52` |
| #229 | feat(l10n): translate archive chapter 1001ps (vi/en) | `l10n/archive-story-vi-en-13` | 2026-12-17 16:48 | `0efbfe1` |
| #230 | feat(l10n): translate archive chapter 1002ab (vi/en) | `l10n/archive-story-vi-en-14` | 2026-12-17 17:04 | `b97a71c` |
| #231 | feat(l10n): translate archive chapter 1002bb (vi/en) | `l10n/archive-story-vi-en-15` | 2026-12-17 17:15 | `afb5660` |
| #232 | feat(l10n): translate archive chapter 1003ps (vi/en) | `l10n/archive-story-vi-en-16` | 2026-12-17 17:26 | `d3e6930` |
| #233 | feat(l10n): translate archive chapter 1005ps (vi/en) | `l10n/archive-story-vi-en-17` | 2026-12-17 17:33 | `1b09f03` |
| #234 | feat(l10n): translate archive chapter 1007bb (vi/en) | `l10n/archive-story-vi-en-18` | 2026-12-17 17:39 | `7523eff` |
| #235 | feat(l10n): translate archive chapter 1009ab (vi/en) | `l10n/archive-story-vi-en-19` | 2026-12-17 17:44 | `459df41` |
| #236 | feat(l10n): translate archive chapter 2001ps (vi/en) | `l10n/archive-story-vi-en-20` | 2026-12-17 17:51 | `349b33c` |
| #237 | feat(l10n): translate archive chapter 2004ps (vi/en) | `l10n/archive-story-vi-en-21` | 2026-12-17 18:13 | `35eb635` |
| #238 | feat(l10n): translate archive chapter 2008ps (vi/en) | `l10n/archive-story-vi-en-22` | 2026-12-17 21:54 | `ce42538` |
| #239 | feat(l10n): translate archive chapters 2009bb, 2012ab and 2012bb (vi/en) | `l10n/archive-story-vi-en-23` | 2026-12-17 22:11 | `ab0f6f2` |
| #240 | feat(l10n): translate archive chapter 2013ab (vi/en) | `l10n/archive-story-vi-en-24` | 2026-12-17 22:16 | `1097b5a` |
| #241 | feat(l10n): translate archive chapter 2014ps (vi/en) | `l10n/archive-story-vi-en-25` | 2026-12-17 22:31 | `18ee3b7` |
| #242 | chore(assets): re-index R2 after importing archive spine and live2d | `assets/archive-spine-live2d` | 2026-12-17 22:39 | `5e362bd` |
| #243 | feat(l10n): translate archive chapter 3001ps (vi/en) | `l10n/archive-story-vi-en-26` | 2026-12-17 22:52 | `6760a70` |
| #244 | docs(assets): record the current R2 inventory and placeholder coverage | `docs/r2-inventory-current` | 2026-12-17 23:14 | `da0aaa5` |
| #245 | feat(l10n): translate six archive chapters (vi/en, 194 lines) | `l10n/archive-story-vi-en-27` | 2026-12-17 23:28 | `8fe1bd8` |
| #246 | feat(l10n): translate six archive hobby chapters (vi/en, 198 lines) | `l10n/archive-story-vi-en-28` | 2026-12-18 12:37 | `dfe8bd0` |
| #247 | feat(l10n): translate six more archive hobby chapters (vi/en, 231 lines) | `l10n/archive-story-vi-en-29` | 2026-12-18 13:11 | `2efe427` |
| #248 | feat(l10n): translate six archive hobby chapters level 1 (vi/en) | `l10n/archive-story-vi-en-30` | 2026-12-18 13:33 | `1582282` |
| #249 | feat(web): NPC voice playback, R2 BGM library, and six more translated chapters | `feat/audio-and-six-chapters` | 2026-12-18 13:53 | `5537240` |
| #250 | feat(l10n): translate six archive hobby chapters (vi/en, 309 lines) | `l10n/archive-story-vi-en-31` | 2026-12-18 14:17 | `13f1b2e` |
| #251 | feat(l10n): translate six more archive chapters (vi/en, 349 lines) | `l10n/archive-story-vi-en-32` | 2026-12-18 14:45 | `20f3015` |
| #252 | feat(l10n): translate six archive chapters (vi/en, 523 lines) | `l10n/archive-story-vi-en-33` | 2026-12-18 15:15 | `bd1ac37` |
| #253 | feat(l10n): complete the archive story translation (all 83 chapters, vi/en) | `l10n/archive-story-complete` | 2026-12-18 15:35 | `46b5e27` |
| #254 | feat(web): audio archive page for every R2 voice line, track and sound effect | `feat/audio-archive-page` | 2026-12-18 15:50 | `8c1680f` |
| #255 | feat(web): image gallery for every R2 asset | `feat/image-gallery` | 2026-12-18 16:03 | `bbe6088` |
| #256 | feat(data): fill the two missing birthdays from the archive and the last untranslated story line | `feat/missing-texts-archive` | 2026-12-18 16:30 | `ba93757` |
| #257 | feat(data): import the 40 missing archive character chapters | `feat/character-story-overlay` | 2026-12-18 17:26 | `d3577b0` |
| #258 | feat(l10n): translate the first six archive character chapters (vi/en) | `l10n/character-chapters-1` | 2026-12-18 17:56 | `489746d` |
| #259 | feat(l10n): translate six more archive character chapters (vi/en) | `l10n/character-chapters-2` | 2026-12-18 19:02 | `5621622` |
| #260 | feat(l10n): translate six more archive character chapters (vi/en) | `l10n/character-chapters-3` | 2026-12-18 19:18 | `8f14b6d` |
| #261 | feat(l10n): six more archive character chapters; production URL to sisyphus-ze.vercel.app | `l10n/character-chapters-4` | 2026-12-18 19:47 | `90216e9` |
| #262 | feat(l10n): translate three more archive character chapters (vi/en) | `l10n/character-chapters-5` | 2026-12-18 20:00 | `3ff3cbf` |
| #263 | feat(l10n): translate three more archive character chapters (vi/en) | `l10n/character-chapters-6` | 2026-12-18 20:07 | `bc8c7bf` |
| #264 | feat(l10n): translate archive character chapter 3006:5 (vi/en) | `l10n/character-chapters-7` | 2026-12-18 20:16 | `4cfe3a0` |
