# AGENTS.md — Working agreement for Sisyphus / ZeroERA Database

Read this before changing anything. It is the entry point for every AI agent or developer
picking up this repository.

## Start here

1. Read `docs/PROJECT_CONTEXT.md` (identity, principles, non-negotiable decisions).
2. Read `docs/DEVELOPMENT_STATUS.md` (current health, known bugs, priorities).
3. Read `docs/AGENT_HANDOFF.md` (what the previous session did and what is next).
4. Skim `docs/ARCHITECTURE.md`, `docs/DATA_DICTIONARY.md`, `docs/ASSET_R2_PIPELINE.md`.
5. Check `git log --oneline -10` and `git status`. Never assume docs are newer than code:
   `data/normalized/meta.json` (after `npm run data:build`) is the numeric source of truth.

## Project in one paragraph

Sisyphus — ZeroERA Database is a community database/wiki for **Thủy Triều Đỏ: ZeroERA**.
It is a read-only SvelteKit 3 / Svelte 5 / TypeScript / Tailwind 4 SSR app
(`@sveltejs/adapter-node` locally, `adapter-vercel` / `adapter-netlify` for hosting) that
renders generated JSON from `data/normalized/`. Data is built from immutable game sources in
`data/source/` and `data/secondary/` by `scripts/build-data.mjs`. Game art is served from
the public Cloudflare R2 bucket `zeroera-assets`; the repository ships no game images.
There is no admin console, database server, or write API.

## Non-negotiable rules

### Data
- Never edit `data/source/*` or `data/secondary/*`; they are hash-pinned by `SHA256SUMS`.
  Corrections are applied in `scripts/build-data.mjs` (and documented in `localization.json`).
- Never fabricate translations, names, stats, or relationships. Missing data is shown as
  missing (Chinese fallback badge). Provenance (`provenance`, `viSource`, `enSource`) stays.
- Normalized JSON (`data/normalized/*.json`) is generated and git-ignored. Change the
  generator, not the output. A fresh checkout must run `npm run data:build` first.
- `scripts/validate-data.mjs` hard-codes exact record counts. If a change legitimately
  changes counts, update the validator in the same commit and say why.

### Assets and Cloudflare R2
- R2 bucket `zeroera-assets` is **read-only for agents**. No PUT, DELETE, overwrite, rename.
  Do not run `scripts/assets/r2-upload.mjs` or `card-thumbs.py --upload`.
- Import direction is R2 → website registries → normalized data. Never upload website files
  back to R2.
- Do not add game images under `static/`; only derived UI crops are allowed
  (`static/cards/**`, `static/og.jpg`, `static/placeholders/*.svg`, `static/favicon.svg`,
  `static/audio/bgm-*.m4a` listed in `src/lib/bgm.svelte.ts`). `tests/assets.test.mjs` enforces it.
- Any asset reference change must be reversible and verified against the live object.

### Secrets
- Credentials live outside the repo: `~/.config/zeroera/r2.env` (R2 S3 keys),
  `~/.config/zeroera-crowdin/agent.env` (Crowdin), `.env` (local runtime).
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
- UI text goes through `src/lib/messages/{en,vi,zh}.ts` (identical key sets; `t()`/`tf()`).
  All three catalogs must stay structurally identical.
- Preserve working features; no large refactors or dependency/framework swaps without a
  demonstrated benefit, acceptance criteria, and owner approval.
- Do not hide failures by disabling tests or loosening validators.

## Commands

```bash
npm install
npm run data:build        # verify hashes, regenerate data/normalized/ (18 files)
npm run data:validate     # counts, links, provenance, localization invariants
npm run skills:validate
npm run check             # svelte-kit sync + svelte-check
npm test                  # node --test tests/*.test.mjs (needs data:build)
npm run build             # adapter-node build
npm run test:e2e          # spawn built server, HTTP smoke checks
node scripts/localization/build-intelligence.mjs --check
node scripts/localization/build-multilingual-intelligence.mjs --check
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

- `README.md`, `docs/TRANSLATION_POLICY.md`, `docs/SELF_HOSTING.md`,
  `docs/localization/operational-status.md`, `data/crowdin/sync-status.json` contain stale
  numbers/routes (see `docs/DEVELOPMENT_STATUS.md`).
- The QA harness (`qa/src/functional/search.mjs`, `navigation.mjs`, `api.mjs`,
  `ui-discovery.mjs`) still targets removed UI (old search dialog selectors, `/database`,
  `/api/search`, `/api/raw`). The production probe was fixed on this branch.
- `data/localization/intelligence/*` derived artifacts must be regenerated whenever
  `languages.json`, the XLIFF or Crowdin exports change (two scripts, both have `--check`).
- Vercel production is serving a stale build (see `docs/DEVELOPMENT_STATUS.md`); local
  `origin/main` build is current.

## Where things live

| Need | Path |
| --- | --- |
| Routes and pages | `src/routes/**` (+`+page.server.ts`, `+server.ts`) |
| Shared UI | `src/lib/components/*.svelte` |
| Formatting / helpers | `src/lib/*.ts` |
| Server data access | `src/lib/server/data.ts`, `locale-projection.ts`, `abyss.ts`, `messages.ts` |
| Normalization | `scripts/build-data.mjs` (3.7k lines), `scripts/validate-data.mjs` |
| Localization | `scripts/localization/*`, `scripts/crowdin/*`, `data/localization/*`, `data/crowdin/*` |
| Assets | `scripts/assets/*`, `data/assets/*`, `src/lib/assets.ts`, `docs/ASSET_R2_PIPELINE.md` |
| Tests | `tests/*.test.mjs`, `scripts/smoke-test.mjs`, `qa/` |
| CI/CD | `.github/workflows/{ci,qa,crowdin-*}.yml`, `vercel.json`, `netlify.toml` |
| Self-hosting | `scripts/production-auto-deploy.sh`, `scripts/operations/*`, `docs/SELF_HOSTING.md` |
| Rust audit tool | `tools/zeroera/` (`cargo test`, `npm run rust:parity`) |
| Agent skills | `.agents/skills/*/SKILL.md` |
