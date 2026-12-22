# Handover

For the next developer or agent. Rules are in [`AGENTS.md`](../AGENTS.md), pages the owner
removed on purpose in [`CLAUDE.md`](../CLAUDE.md), open gaps in
[`DEVELOPMENT_STATUS.md`](DEVELOPMENT_STATUS.md).

## Before you start

1. `git fetch origin main` and read `git log --oneline -20 origin/main`: more than one agent
   works here, and pull requests are merged several times a day.
2. `npm install && npm run data:build`.
3. Chat with the owner is Vietnamese; code and documents in the repository are English.

## Things that cost time when you do not know them

- `npm run build` does not rebuild the data. After a change to `scripts/build-data.mjs`,
  `scripts/lib/`, the text maps or an overlay run `npm run data:build` first.
- After a change to the text maps or the shape of the data, rebuild the localization artifacts
  in the order given in [`CI.md`](CI.md). If only their timestamps change, restore them.
- Translations are corrected in `data/crowdin/{vi-VN,en-US}`. A Crowdin sync would overwrite
  them; the automatic one was removed on 2026-12-19.
- Texts the owner wrote and established terms are not changed without asking.
- Pages get one language and no internal fields (`src/lib/server/locale-projection.ts`). A new
  field with designers' notes belongs in `SERVER_ONLY_FIELDS`.
- A new outside host, inline script or handler needs an entry in the content security policy
  in `vite.config.ts`, or the page breaks silently in production.
- An ID alone does not identify an item. Use the type as well (`scripts/lib/records/rewards.mjs`).
- Vercel answers scripts and fast browsers with a challenge page (403). Check production with
  one slow browser, a few pages at a time.
- Pictures come from the bucket's lists in `data/assets`. `npm run assets:r2-index` refreshes
  them; it needs a Cloudflare token and only reads.

## Hosts and credentials

The owner's Termux host has the watcher (`scripts/production-auto-deploy.sh`), its supervisor
(`scripts/operations/`) and a tunnel; [`SELF_HOSTING.md`](SELF_HOSTING.md) describes them. Do not
move or rename those scripts without asking: the host calls them by path. Credentials live in
`~/.config/zeroera*` and `.env` on that host and never in the repository.

## Earlier work

- [`CLAUDE_WORK_REVIEW.md`](CLAUDE_WORK_REVIEW.md): pull requests #97–#213 and the seven
  localization skills in `.agents/skills`.
- [`project-knowledge/PR_REVIEW_214_264.md`](project-knowledge/PR_REVIEW_214_264.md): review of
  #214–#264.
- `git log -- docs/AGENT_HANDOFF.md docs/DEVELOPMENT_STATUS.md` has the onboarding reports of
  2026-12-17.
