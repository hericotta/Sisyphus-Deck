# Localization QA Rules

Project: Sisyphus-Deck / ScarletTide-Wiki · Crowdin 950551 · locales EN, VI
(first-class), all other configured languages (best effort).

## 1. Severity model

| Level | Meaning | Examples | Action |
|---|---|---|---|
| P0 | Breaks gameplay or corrupts lore/identity | wrong number in a multiplier, swapped character name, target placeholder lost | fix immediately |
| P1 | Wrong meaning, wrong relationship, major terminology | mistranslated condition, wrong skill name, Chinese left in an EN/VI string | fix in batch |
| P2 | Unnatural, inconsistent voice, MT syntax | word-by-word Chinese order, wrong register | fix in batch |
| P3 | Punctuation, spacing, capitalization | `，` in VI, `100%%`, glued words | fix in sweep |

## 2. Automated checks (mechanical evidence)

`scripts/localization/qa-audit.mjs` over the committed exports checks:
empty, echo, leftover Chinese, replacement characters, placeholders, tags,
number multiset, unbalanced brackets, glued words, repeated fragments,
duplicate targets.

The Crowdin MCP audit additionally checks per string:

- placeholder / tag multiset vs source
- number multiset vs source (missing, added, duplicated)
- newline count and edge whitespace vs source
- `U+FFFD`
- Han characters in the target
- fullwidth Chinese punctuation in EN/VI
- forbidden name variants from
  `docs/localization/narrative/NAMING_CONVENTIONS.md` §6 (e.g. `Pilot`/`pilot`,
  `Momo`, `Grugged Mod`, `Haiming`, `Viren`, `Qiling`, `Velin`, `Sevilin`,
  `Opule`, `Andoni`, `Esailun`, `Sisyphos`, `Mikolo`, `triều đỏ`)
- target equals source (only a defect when the source is natural language)

## 3. Allowed / false positives

Do **not** "fix":

- identifier-like sources (`AbyssBuffDes.90001`, `SubCardinfo.500501`) whose
  target is the identifier by design;
- `MAX`, `LEVEL`, `SKILL`, `ULTIMATE`, `STORY`, `ITEMS`, `TOTAL`, `bonus`,
  `EXP MAX` - intentional English UI labels in VI;
- `【】`-formatted hero info templates;
- `？？？` for unknown values;
- Chinese CV/voice-actor names and design comments - owner content;
- platform names (`Hao You Kuai Bao`);
- bracket "imbalance" inherited from a truncated source (`(发送消耗`);
- number-word renderings (`một lần` for `1`, `hai` for `两`) - record as a
  style choice, not an error.

## 4. Semantic review protocol

For every string in a batch:

1. Read the Chinese source **fully**.
2. Read the current EN and VI.
3. Classify the defect (P0-P3) and name the cause.
4. Rewrite only if the defect is demonstrable.
5. Cross-check EN and VI against each other.
6. Re-run the mechanical gate.
7. Write.
8. Read back and compare exactly.
9. Scan for `U+FFFD`.
10. Log the change in the recheck file.

## 5. Write safety (Crowdin)

- Apply with `translation_batch_operations` in place by **translation id**
  (`replace /{translationId}`), which preserves approvals and history.
- Never use a string id as the path.
- Never overwrite an entry whose current `createdAt` is newer than the text you
  audited; re-fetch before writing.
- Owner-made entries: only clear defects (wrong name, Chinese leftover), never
  restyling.
- If the gate rejects a draft, write nothing and fix the draft - never bypass.

## 6. Repository sync

- Patch exports key-level only; never copy a whole export file over `main`.
- Detect the JSON format from the original document before mutating; require a
  byte-identical round-trip of the untouched file.
- After patching: `node scripts/build-data.mjs`, then
  `node scripts/validate-data.mjs`.
- Keep `ResourceDes.801003` (secondary-source key) in the VI textmap.

## 7. Deployment verification

- The Crowdin sync workflow runs every 30 minutes (`cron 7,37 * * * *`) and
  commits approved translations to `main`.
- The production watcher deploys `origin/main`.
- Verify with `production-auto-deploy.sh status`: `upToDate=true`,
  `lastBuildResult=success`, `lastHealthCheck=pass`, `localProductionHttp=200`.
- Verify the public URL returns HTTP 200.
- Never claim deployment success without those checks.

## 8. Regression checks

- Re-run the full-locale scan after each working block: placeholder mismatch
  count, Han split by owner/AI, number categories, unapproved count, `U+FFFD`.
- Keep a SKIP set (in `VI_RECHECK_2026-12-13.md`) so the same entries are not
  re-reviewed every session.
- Any new forbidden variant goes into the glossary **and** the QA rules.
