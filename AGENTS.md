# AGENTS.md — Working agreement for Sisyphus / ZeroERA Database

Read this before changing anything. It is the entry point for every AI agent or developer
picking up this repository.

## Start here

1. Read `docs/PROJECT_CONTEXT.md` (identity, principles, non-negotiable decisions).
2. Read `docs/DEVELOPMENT_STATUS.md` (current health, known bugs, priorities).
3. Read `docs/AGENT_HANDOFF.md` (what the previous session did and what is next).
4. Skim `docs/ARCHITECTURE.md`, `docs/DATA_DICTIONARY.md`, `docs/ASSET_R2_PIPELINE.md`.
5. For anything touching translations/UI wording, read `docs/CLAUDE_WORK_REVIEW.md` and the
   seven skills in `.agents/skills/*/SKILL.md` first.
6. Check `git log --oneline -10` and `git status`. Never assume docs are newer than code:
   `data/normalized/meta.json` (after `npm run data:build`) is the numeric source of truth.
7. Read `CLAUDE.md` for owner-requested removals that must not be restored (Skills,
   Audio Archive, Image Gallery — removed 2026-12-22), and for the Equipment system page, which
   is back since 2026-12-29 but has no entry in the sidebar.

## Project in one paragraph

Sisyphus — ZeroERA Database is a community database/wiki for **Thủy Triều Đỏ: ZeroERA**.
It is a read-only SvelteKit 3 / Svelte 5 / TypeScript / Tailwind 4 SSR app
(`@sveltejs/adapter-node` locally, `adapter-vercel` / `adapter-netlify` for hosting) that
renders generated JSON from `data/normalized/`. Data is built from immutable game sources in
`data/source/` and `data/secondary/` by `scripts/build-data.ts`. Game art is served from
the public Cloudflare R2 bucket `zeroera-assets`; the repository ships no game images.
There is no admin console, database server, or write API.

## Non-negotiable rules

### Data
- Never edit `data/source/*` or `data/secondary/*`; they are hash-pinned by `SHA256SUMS`.
  Corrections are applied by the data build (`scripts/lib/texts.ts`, `scripts/lib/textmap.ts`)
  and documented in `localization.json`.
- Never fabricate translations, names, stats, or relationships. Missing data is shown as
  missing (Chinese fallback badge). Provenance (`provenance`, `viSource`, `enSource`) stays.
- Never show a note on the site that names 612346.xyz or says a text comes from a fan archive
  (owner decision, 2026-12-22; see `CLAUDE.md`). Where such data comes from is recorded in
  `docs/ARCHIVE_612346_INTEGRATION.md` and in the header of `data/archive-overlay/*.json`.
- Normalized JSON (`data/normalized/*.json`) is generated and git-ignored. Change the
  generator, not the output. A fresh checkout must run `npm run data:build` first.
- `scripts/validate-data.ts` hard-codes exact record counts. If a change legitimately
  changes counts, update the validator in the same commit and say why.

### Assets and Cloudflare R2
- R2 bucket `zeroera-assets` is **read-only for agents**. No PUT, DELETE, overwrite, rename.
  Do not run `scripts/assets/r2-upload.ts`.
- Import direction is R2 → website registries → normalized data. Never upload website files
  back to R2.
- Do not add game images under `static/`; only derived UI crops are allowed
  (`static/cards/**`, `static/og/<language>.jpg`, `static/favicon.svg`,
  `static/audio/bgm-*.m4a` listed in `src/lib/bgm.svelte.ts`). `tests/assets.test.mjs` enforces it.
- Any asset reference change must be reversible and verified against the live object.

### Secrets
- Credentials live outside the repo: `~/.config/zeroera/r2.env` (R2 S3 keys),
  `.env` (local runtime).
  Never print, log, commit, or paste values; refer to variable **names** only.
- No tokens or private keys in source, docs, tests, fixtures, or commit messages.

### Git and deployment
- Work on a branch or worktree; never push directly to `main`, force-push, reset shared
  history, or delete branches without approval.
- **Do not push to GitHub or deploy to production without explicit owner approval.** Local
  commits in a worktree are fine.
- A Termux watcher on this host auto-deploys `origin/main` to the local production stack
  (`127.0.0.1:3001`), so merging to `main` is a production action.
- Do not change Vercel/Railway/Netlify settings, environment variables, domains, or DNS.

### Code
- Keep SvelteKit 3 conventions: no `svelte.config.js`; adapters in `vite.config.ts`
  (`DEPLOY_TARGET` / `VERCEL`); use `#lib` / `#lib/*`, not `$lib`.
- UI text goes through `src/lib/messages/{en,vi,ja,ru,zh}.ts` (identical key sets; `t()`/`tf()`).
  All five catalogs must stay structurally identical.
- Languages: the site and `scripts/**` are TypeScript (Node runs the scripts as they are: only syntax
  that can be erased, imports with `.ts`), `tools/zeroera` is Rust, the hosting scripts are bash, and
  `scripts/assets/card-thumbs.py` is Python. A step of the data build says what it takes with
  `Needs<…>` (`scripts/lib/types.ts`); a new field of a game table goes into `scripts/lib/game-tables.ts`.
- Preserve working features; no large refactors or dependency/framework swaps without a
  demonstrated benefit, acceptance criteria, and owner approval.
- Do not hide failures by disabling tests or loosening validators.

### Localization & agent skills

The repo ships seven localization skills under `.agents/skills/`; read the relevant
`SKILL.md` before any translation or terminology change:

- `zeroera-translation-intelligence` — context brief from Chinese source only (never outputs a translation)
- `zeroera-terminology-governance` — observation vs proposal vs Crowdin-approved glossary (749823)
- `zeroera-game-mechanics-writing` — mechanics frame, numbers/conditions/targets/durations preserved
- `zeroera-vietnamese-localization` — VI draft/review against corpus + style evidence
- `zeroera-multilingual-localization` — direct zh→locale, no EN/VI pivot
- `zeroera-localization-lqa` — independent 3-layer validation (technical → semantic → linguistic)
- `zeroera-translation-review` — independent verdict, drift list, escalate when unsure

Hard rules:
- Source of truth is Simplified Chinese (`data/source/StringCn_zh-Hans.textmap.json`).
  Never fabricate or approve translations; never mark an entry approved; never write to
  Crowdin from scripts/agents. Automatic Crowdin sync was removed by owner decision
  (2026-12-19); the checked-in `data/crowdin/*` mirrors are the final corpus and only the
  owner updates them by hand.
- Machine rules: `data/localization/intelligence/quality-rules/zeroera-quality-rules.json`
  (TECH-001…009, SEM-001…005, LING-001…004; weights 30/25/20/15/10; bands <80 reject,
  80–89 revision, 90–94 review, ≥95 high quality; any critical failure = reject).
- The 13 live-confirmed defective approved VI strings in
  `docs/localization/retranslation/vi-retranslation-inventory.md` must never be reused.
- Where text lives: locale mirrors
  `data/crowdin/{en-US,vi-VN}/data/source/StringCn_zh-Hans.textmap.json` (read by
  `scripts/build-data.ts`), UI catalogues `src/lib/messages/{en,vi,ja,ru,zh}.ts`
  (key-identical), all Japanese and Russian texts of the data in `data/localization/ja/`
  (`docs/JAPANESE.md`) and `data/localization/ru/` (`docs/RUSSIAN.md`; the game has neither), story overrides
  `data/localization/story-literal-translations.json`, candidate seeds under
  `data/localization/candidates/` (seed only; full retranslation not done there).
- After touching any TextMap/language data, regenerate
  `data/localization/intelligence/*` with `scripts/localization/build-intelligence.ts`
  and `build-multilingual-intelligence.ts`, verify both `--check` scripts, then `npm test`.
- Some facts inside the skills are stale (they cite 11 enabled locales from 2026-12-10;
  the text maps have only `en` and `vi`, and the site adds its own Japanese and Russian). Verify
  lists/counts against repo data before relying on them.
- Claude-era conventions (PRs #97–#213, see `docs/CLAUDE_WORK_REVIEW.md`): default site
  locale `en`, per-locale UI catalogues, Sisyphus naming, Ship's Bridge shell, R2-only
  game art with baked crops in `static/cards/`, flat-key R2 naming, no admin/raw pages,
  `/tidemarks` (not `/tide-scars`).

## Commands

```bash
npm install
npm run data:build        # verify hashes, regenerate data/normalized/ (17 files and split/)
npm run data:validate     # counts, links, provenance, localization invariants
npm run skills:validate
npm run check             # svelte-kit sync + svelte-check, then tsc -p scripts
npm test                  # node --test tests/*.test.mjs (needs data:build)
npm run build             # adapter-node build
npm run test:e2e          # spawn built server, HTTP smoke checks
node scripts/localization/build-intelligence.ts --check
node scripts/localization/build-multilingual-intelligence.ts --check
cd qa && node run-qa.mjs --suite=production --target=production   # read-only prod probe
```

Notes for Termux: Node 24 is installed; `npm run check` needs a real (non-symlinked)
`node_modules` in the worktree to resolve `$app/tsconfig` — in a fresh worktree, copy or
install dependencies rather than symlinking if check fails. The QA Playwright harness can
attach to Termux Chromium via CDP (`headless_shell --remote-debugging-port=9222`, see
`qa/README.md`).

## Evidence standard

Every claim in a status report must be one of:

- **PASS** — actually executed and met the requirement (include command/result).
- **FAIL** — executed and failed (include error).
- **BLOCKED** — could not execute (say why: missing credential/access/dependency).
- **NOT TESTED** — not executed.

Never report NOT TESTED as PASS, and never claim a UI fix without reproducing the issue
first. UI changes need a before/after check at desktop and mobile viewports when feasible.

## Current known traps (update this list when fixed)

- `docs/TRANSLATION_POLICY.md`, `docs/SELF_HOSTING.md`,
  `docs/localization/operational-status.md` contain stale
  numbers/routes (see `docs/DEVELOPMENT_STATUS.md`).
- `data/localization/intelligence/*` derived artifacts must be regenerated whenever
  `languages.json`, the XLIFF or Crowdin exports change (two scripts, both have `--check`).
- **Only production domain is `https://sisyphus-ze.vercel.app`** (owner decision
  2026-12-19). All other domains are ignored: the old
  `sisyphus-deck-nguyenducanh7208-5986.vercel.app` Vercel project is legacy and the
  Netlify config is dormant — never deploy or probe them. Canonical URLs in code
  (`static/robots.txt`, `src/routes/sitemap.xml/+server.ts`) use this domain.
  Vercel dashboard is still unreachable from this host (no CLI/token).

## Where things live

| Need | Path |
| --- | --- |
| Routes and pages | `src/routes/**` (+`+page.server.ts`, `+server.ts`) |
| Shared UI | `src/lib/components/*.svelte` |
| Formatting / helpers | `src/lib/*.ts` |
| Server data access | `src/lib/server/data.ts`, `locale-projection.ts`, `abyss.ts`, `messages.ts` |
| Normalization | `scripts/build-data.ts` (order of the steps), `scripts/lib/{records,systems}/*` (the steps), `scripts/validate-data.ts` |
| Localization | `scripts/localization/*`, `scripts/crowdin/*`, `data/localization/*`, `data/crowdin/*` |
| Assets | `scripts/assets/*`, `data/assets/*`, `src/lib/assets.ts`, `docs/ASSET_R2_PIPELINE.md` |
| Tests | `tests/*.test.mjs`, `scripts/smoke-test.ts`, `qa/` |
| CI/CD | `.github/workflows/{ci,qa}.yml`, `vercel.json`, `netlify.toml` |
| Self-hosting | `scripts/production-auto-deploy.sh`, `scripts/operations/*`, `docs/SELF_HOSTING.md` |
| Rust audit tool | `tools/zeroera/` (`cargo test`, `npm run rust:parity`) |
| Agent skills | `.agents/skills/*/SKILL.md` |
