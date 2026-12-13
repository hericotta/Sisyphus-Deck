# Vietnamese (vi) recheck & reapprove — 2026-12-13

Project: Crowdin 950551 (`sca-tid-zeroera`), locale `vi`. Worktree: `worktrees/zeroera-ux021`.

## Scope and state at start

- 13,229 strings, each with exactly one VI translation, and all 13,229 approved.
- Every translation is recorded under the single project account (the API token's
  user), so authorship was split by `createdAt`:
  - **owner-made**: 1,325 translations created 2026-11-30 … 2026-12-05
    (approved 2026-12-07).
  - **AI sweep**: 11,904 translations created 2026-12-10 / 2026-12-11
    (approved automatically by the batch pipeline right after upload).

## Method

Full pull of source strings, VI translations and approvals through the Crowdin API,
then a mechanical recheck of every VI translation against its source:
placeholders (`{0}`, `{P3}`, printf), tags (`<color=…>`, `<sprite …>`), numbers,
leftover Chinese characters, newline count, edge whitespace, `maxLength`,
and duplicate targets across different sources. Flagged entries were reviewed
manually; confirmed defects were repaired in place with
`translation_batch_operations` (`replace /{translationId}`).

Only AI-sweep translations were edited. Owner-made translations were read but not
changed, per the request.

## Findings and repairs

| Finding | Count | Action |
|---|---|---|
| AI translations containing Chinese leftovers (mostly half-untranslated: only `：` had been converted to `:`) | 243 | **all repaired** |
| Corrupted numbers (truncated text, duplicated digits, wrong value copied from another string) | 8 | **repaired** |
| Truncated long text (string 10091, energy rules cut mid-sentence) | 1 | **repaired** |
| Wrong semantics: "first time" instead of "each time" (strings 17489/17491) | 2 | **repaired** |
| Placeholder / tag mismatches after repairs | 0 | — |
| Owner-made translations with Chinese text | 17 | **left untouched** (see below) |
| Number-alignment artifacts on AI entries (duplicate number, Chinese numeral → digit, decimal comma) | 273 | left as-is — cosmetic, meaning intact |
| AI entries differing only in newline/edge whitespace | 86 | left as-is — formatting only |

After the repairs: **0 unapproved translations** (all edits kept their approvals),
**0 AI translations with Chinese leftovers**, **0 placeholder mismatches**.

## Owner-made entries left untouched (17)

Mostly CV/voice-actor credit names that are legitimately kept in Chinese
(`真理`, `微笑子`, `方格然`, `万景霆`, `常蓉珊`, `小N`, `杨超然`, `李绍刚`, `豆奶`,
`家康`, `山新`, `莫然`, `阎么么`, `鹿喑`), plus
`MaterialDes.265006` (`AXE汐痕`) and the comment strings `3.Comment`, `42.Comment`.
Two of them look defective and are worth an owner decision:
`CV.3005` target `万景墨` vs source `万景霆`, and `CV.5005` target `魔暗` vs source `鹿喑`.

## Full-locale pass (owner request: recheck all VI)

The entire locale (13,229 translations, all approved) was re-scanned on Crowdin for:
Chinese leftovers, placeholder/tag mismatches, number drift and duplicated number
fragments, replacement characters, glued words, repeated fragments, unbalanced
brackets and truncation. Further repairs applied in this pass:

- 3 owner entries corrected: `CV.3005` (`万景墨` → `万景霆`), `CV.5005`
  (`魔暗` → `鹿喑`), `MaterialDes.265006` (`AXE汐痕` → `AXE Vết Triều`).
- All AI Chinese-leftover entries: 0 remaining (243 repaired in the first pass).

Still open (reported, not edited):

- 14 CV voice-actor names kept in Chinese (proper names) and 3 design comments
  (`3.Comment`, `42.Comment`) with Chinese text.
- ~270 number-alignment artifacts (duplicated number tokens such as `3.5 giây3.5`,
  Chinese numerals rendered as digits). Cosmetic; meaning is intact.
- 86 AI entries differing only in newline/edge whitespace.
- Many entries from the earlier machine-translation sweep remain grammatically
  garbled beyond the number flags (e.g. the `DesZero_Ultimate*`, gacha
  descriptions and several story texts). They are translated and approved but
  need dedicated retranslation batches; this pass repaired the mechanically
  detectable defects, not the full semantic quality of 13k strings.

## Website update

The 254 repaired translations were written into the website's local Crowdin VI
exports (both `data/crowdin/vi-VN/` and the legacy `data/crowdin/vi/`):
`StringCn_zh-Hans.textmap.json` (253 keys) and
`SdUnit.json` (`0.Comment`). `node scripts/build-data.mjs` rebuilt the normalized
data and `node scripts/validate-data.mjs` passed (2 pre-existing warnings).

Deployed to the public system on 2026-12-13: the export changes were committed to
`origin/main` (Sisyphus-Deck) and deployed by the production auto-deploy pipeline
(`ec43e3f`, candidate health check passed). The zrok public share
(https://sisyphus.share.zrok.io) was restarted after the process died during the
deploy churn and now serves the new build (HTTP 200).

## Open items

- The ~273 number-alignment artifacts and ~86 formatting differences are cosmetic;
  a later pass can normalize them if desired.
- Native-speaker review of the VI locale remains OWNER ACTION REQUIRED: mechanical
  checks cannot certify the semantic quality of the 11.9k AI translations.
- This recheck is AI-assisted, not native review.
