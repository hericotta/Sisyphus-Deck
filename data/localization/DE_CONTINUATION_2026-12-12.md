# German (de) localization continuation — 2026-12-12

Project: Crowdin 950551, locale `de`. Worktree: `worktrees/zeroera-ux021`, branch
`localization/intelligence-20261210`.

## Why the previous session stopped

The OpenCode session `ses_da1041e2fffeZNEhuHCsW4w1ML` had no workspace bound
(`workspace_id` empty) and the provider rejected every turn with
`AI.Error.Authentication: Workspace selection is required` (HTTP 403). A network
transport error (`getaddrinfo ENOTFOUND opencode.ai`) preceded it. This is an
OpenCode/provider configuration error, not a repository error. This continuation
session runs fine.

## State at the start of this continuation

- Live Crowdin `de`: 851 / 13,228 phrases translated, 850 approved (23%).
- Local TM `data/localization/intelligence/translation-memory/de.jsonl`: 819 entries
  (719 seeded from live approvals, 100 from `ai-zh-de-batchA`).
- Skip list `/data/data/com.termux/files/usr/tmp/opencode/de-skips.json`: 8,251 unique
  source texts with no translation, extracted from `de-dry-all.log`.
- Helper scripts in `/data/data/com.termux/files/usr/tmp/opencode/`:
  `de-extract-skips.py`, `de-chunk.py`, `de-append-tm.py`, `de-seed-tm.mjs`.

## Work done in this continuation

Two chunks translated into German, appended to the TM and applied to Crowdin
(translation created with `addToTm`, then approved; all validated for placeholders,
numbers and tags before upload):

- Batch B (`ai-zh-de-batchB`): 60 texts -> 63 strings. 63/63 approved.
- Batch C (`ai-zh-de-batchC`): 60 texts -> 94 strings. 94/94 approved.

TM is now 939 entries. Live `de` is now 1,008 / 13,228 translated, 1,007 approved.

## How to continue

1. `python3 /data/data/com.termux/files/usr/tmp/opencode/de-chunk.py 0 60` lists the
   next 60 untranslated source texts (skips already in TM).
2. Translate them, write `{sourceText: german}` JSON, and run
   `python3 /data/data/com.termux/files/usr/tmp/opencode/de-append-tm.py <file> ai-zh-de-batchN`.
3. Build `sourceText -> [crowdinStringId]` from `data/localization/batches/de/batch-*.json`.
4. Apply through the Crowdin MCP tools (the shell has no `CROWDIN_PERSONAL_TOKEN`):
   `translation_batch_operations` (op `add`, path `/-`, value
   `{stringId, languageId:"de", text, addToTm:true}`) for strings without an existing
   translation, then `add_approval` for each created translation id. Skip stringIds
   that already have a `de` translation.

## Caveats

- These are AI (skills-based) translations, not native-speaker reviewed. Native review
  remains OWNER ACTION REQUIRED.
- Terminology is aligned with existing approved German (Partner, Affection-Stufe,
  Max.-Level, Erfolg, Ausrüstung, Set) and prior ZeroERA term proposals (Tidal Scars,
  Abyss-Reich, Navigator).
- The worktree has extensive uncommitted localization changes from earlier work; none
  was committed in this continuation.

## Continuation 2 (same day)

- Batches D, E, F translated locally into the TM (300 more source texts; TM now 1,239 entries).
- The owner supplied a Crowdin PAT for this run; it is used only as an inline env var for
  `sweep-batches.sh` and is not stored in the repository or config.
- Background sweeps launched with the project pipeline: `de 6 9` and `de 10 13`
  (`process-batch.mjs`: validate, upload, readback, LQA, approve). Check
  `data/localization/batches/de/sweep.log` for results.
- Register decision: informal `du`, because the Chinese source addresses the player with
  `你` throughout (the locale profile's "Siezen default" applies only when the product voice
  is not explicitly informal). Recorded for native review.

## Continuation 3 (2026-12-13)

- TM now 1,694 German entries (chunks B-T translated). Background sweep `de 14-265` finished
  (batch 265, `SWEEP DONE`): ~3,300 strings completed from the TM, 51 failed across restarted runs.
- Live de progress after the sweep: about 1,900 / 13,228 translated and approved.
- Remaining backlog: about 7,380 unique source texts. Resume with `de-chunk.py 0 60`.
- VI was re-synced on 2026-12-13 (100% approved) and the site data rebuilt.
- Website bug audit on `~/ScarletTide-Wiki`: 12 fixes applied (i18n + UI), uncommitted;
  `npm run check` clean, 2 pre-existing unrelated test failures.

## Website UI redesign (2026-12-13)

- Installed design skills: `web-design-guidelines` (vercel-labs) and `ui-design` (uxpilot) in ~/.agents/skills.
- Game IA source of truth: StringCn_zh-Hans.textmap.json namespaces (UI.PhoneChat, UI.TDGame, UI.SDeck,
  UI.Dorm, UI.Equip, ... plus VoiceName/Des, HeroStory, Material, StageName/Des, ...) and the 156
  GameTables files.
- A redesign spec is being written to /data/data/com.termux/files/usr/tmp/opencode/ui-redesign-spec.md
  (game-domain sitemap, home concept, component changes, tokens, localization constraints, phases).
- Constraints for implementation: keep i18n catalogs + registry-driven locale switcher + Localized
  entity names; do not touch the data pipeline, API endpoints or admin import logic.
