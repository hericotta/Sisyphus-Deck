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

## Session tally (resumable queue)

Vietnamese edits applied live on Crowdin across this overhaul:

- 243 half-untranslated AI strings fully translated.
- 8 corrupted number strings, 1 truncated rules text, 2 wrong-semantics
  strings, 2 insurance descriptions rebuilt.
- 4 owner entries corrected (`CV.3005`, `CV.5002`, `CV.5005`,
  `MaterialDes.265006`).
- 19 more entries fully rewritten in HoYoverse-style VI (Zero/Yongzhou
  ultimates and attacks, Igna's Daimo ultimate series with corrected
  `11 m`/`3 m` units, Rydon's daily schedule, Opray's plush-toy story).

At the last queue check the next candidates (`DesIgna_Ultimate_*`,
`UI.SDeck.Desc.Fang`, `UI.SDeck.Desc.Sacador`) were already correct, so the
queue continues from the next corrupted set. Every edit is an in-place replace:
13,229 approvals remain, 0 unapproved.

### Resume batch after handoff (2026-12-13)

15 AI-sweep UI/gacha strings retranslated in HoYoverse-style VI, in place by
translation id: `Gacha.GachaDescription11` (64913), `Gacha.GachaDescription2`
(64915), `UI.Login.PasswordRuleHint` (56105),
`UI.LemonKitchen.Goods.DonutClock.Desc` (55589),
`UI.LemonKitchen.Goods.Slots.Desc` (55625),
`UI.LemonKitchen.Goods.StarLights.Desc` (55629),
`UI.TDGame.Hex.Recruit.Desc` (63525), `UI.TDGame.Hex.Recruit.Desc2` (63527),
`UI.TDGame.Hex.ScorpionFever.Desc` (63549), `UI.TDGame.Hex.Execute.Desc`
(63363), `UI.TDGame.Hex.Execute.Desc2` (63365), `UI.TDGame.Hex.GateTrap.Desc`
(63411), `UI.TDGame.Hex.GateTrap.Desc2` (63413), `UI.TDGame.LoanRule` (63853),
`UI.HeroWarehouse.Synergy.Base` (55323).

- Readback: 15/15 exact, 0 `U+FFFD`, 0 Han, number multiset equal to source,
  newline counts preserved. Locale still 100% translated and approved.
- None of these keys are in the website exports, so no website sync was needed.
- Next queue head (score order, after this batch, `*.Comment` skipped):
  `HeroStory.5007_5`, `HeroStory.5002_3`, `SubCardStory.300501`,
  `HeroStory.4002_4`, `HeroStory.5007_4`, `HeroStory.4002_3`,
  `HeroStory.3001_3`, `SubCardStory.500501`, `DesFang_Ultimate_1`,
  `UI.TDGame.Hex.ArmorPierce.Desc`.

### Second resume batch (2026-12-13)

5 AI-sweep entries fully retranslated in HoYoverse-style VI:
`HeroStory.5007_5` (52499), `HeroStory.5002_3` (52459),
`SubCardStory.300501` (52667), `SubCardStory.500501` (52695),
`UI.TDGame.Hex.ArmorPierce.Desc` (63245).

- Readback: 5/5 exact, 0 `U+FFFD`, 0 Han, number multiset equal to source
  (Chinese-spelled numerals kept as words), newline counts preserved.
  Remaining repeat-word hits are intentional Vietnamese reduplication
  (`tách tách`, `dần dần`, `mãi mãi`), not MT duplication.
- `DesFang_Ultimate_1` was inspected and left untouched: owner-made entry that
  is already correct (only `2s`/`7m` unit notation triggered the score).
- None of these keys are in the website exports; no website sync needed.
- Locale still 100%: 13,228/13,228 phrases approved.
- Next queue head: `HeroStory.4002_4`, `HeroStory.5007_4`,
  `HeroStory.4002_3`, `HeroStory.3001_3`, then `42.Comment`/`32.Comment`
  design notes (skip in early rounds).

### Third resume batch (2026-12-13)

4 HeroStory fragments fully retranslated in HoYoverse-style VI:
`HeroStory.4002_4` (52409), `HeroStory.5007_4` (52497),
`HeroStory.4002_3` (52407), `HeroStory.3001_3` (52359).

- Readback: 4/4 exact, 0 `U+FFFD`, 0 Han, number multisets and newline counts
  preserved. Locale still 13,228/13,228 approved.
- The pre-write validation gate caught three self-generated `U+FFFD`
  corruptions in my own long drafts (4011, 4059) before any write; each was
  retyped with `\u` escapes for the fragile `à`/`ậ` words and applied
  individually after passing.
- None of these keys are in the website exports; no website sync needed.
- Next queue head: `42.Comment` and `32.Comment` (design notes, skipped in
  early rounds), then `Gacha.GachaDescription12` (2815) and
  `HeroStory.5007_3` (4159).

### Fourth resume batch (2026-12-13)

- `HeroStory.5007_3` (4159, tid 52495) fully retranslated; readback exact,
  0 `U+FFFD`, 0 Han, numbers/newlines preserved.
- `HeroStory.4003_4` (4073, tid 52421) fully retranslated; readback exact,
  0 `U+FFFD`, 0 Han, numbers/newlines preserved. Dialogue uses ASCII quotes
  after the `「` glyph corrupted twice in my own draft; source line structure
  (78 lines incl. space-only separators) mapped 1:1.
- `Gacha.GachaDescription12` (2815) skipped: owner-made (2026-12-02), already
  high quality; only note is `0,8%`/`2,8%` decimal commas vs the source dots -
  owner decision, not restyled.
- Locale still 13,228/13,228 approved.
- Next queue head: `HeroStory.4003_6` (4077), `HeroStory.4001_5` (4051),
  `HeroStory.4002_5` (4063), then the long full-chapter entries
  (`HeroStory.5007`, `HeroStory.4003`, `HeroStory.4002`, ...).
- Technique note: for long drafts, map the source's own line array and write
  fragile Vietnamese glyphs as `\u` escapes; validate before every write.

### Fifth resume batch (2026-12-13)

3 more story fragments fully retranslated: `HeroStory.4003_6` (4077, tid
52425, Heming/Liufeng), `HeroStory.4001_5` (4051, tid 52399, Serval/Tyr),
`HeroStory.4002_5` (4063, tid 52411, Opray on the Sisyphus).

- Readback: 3/3 exact, 0 `U+FFFD`, 0 Han, numbers/newlines preserved. One
  pre-write corruption (`đến`) was caught in the 4077 draft and retried with an
  escape; 4051/4063 passed first try.
- Terminology aligned on `Zero-Alignment` (verified against the VI export; no
  `Qiling` form exists there), `Người Dẫn Lối`, `Tyr`, `Serval`, `Lenna`.
- Locale still 13,228/13,228 approved.
- Next queue head: `HeroStory.5007` (4155), `HeroStory.4003` (4067),
  `HeroStory.4002` (4055) - the long full-chapter entries.

### Sixth resume batch (2026-12-13) - full chapters

- `HeroStory.4003_5` (4075, tid 52423): Heming's backstory fully
  retranslated; readback exact, 0 `U+FFFD`, 0 Han.
- `HeroStory.5007` (4155, tid 52491): full chapter assembled from the
  already-approved fragments 5007_3/4/5 (spliced at source offsets
  361/1078/1868) plus newly translated report preamble and epilogue.
  13,173 chars, 139 lines; readback exact, 0 `U+FFFD`, 0 Han.
- `HeroStory.4003` (4067, tid 52415): full chapter assembled from
  4003_4/5/6 (offsets 1365/2596/4032) plus newly translated mermaid-legend
  and infirmary preamble. 15,922 chars; readback exact, 0 `U+FFFD`,
  0 Han.
- All three passed first try with the source-line mapping + `[[ ]]` ->
  `「」` conversion + `\u` escapes for fragile words.
- Locale still 13,228/13,228 approved.
- `HeroStory.4002` (4055) is NOT a simple splice: fragment 4002_5 does not
  match the full chapter (the chapter is a revised version), only 4002_3/4
  align (offsets 506/1370).

### Seventh resume batch (2026-12-13)

`HeroStory.4002` (4055, tid 52403) fully retranslated: prefix (Opray's primary
school essay) + 4002_3 + 4002_4 spliced at offsets 506/1370 + the 2,258-char
tail (Opray on the Sisyphus, the communication device, Liufeng). 13,491 chars;
readback exact, 0 `U+FFFD`, 0 Han, numbers/newlines preserved.

- Note: an early alignment probe mistakenly computed the tail from the
  non-matching 4002_5 span (index -1); the correct tail was re-fetched from
  offset 2189 before translation.
- Locale still 13,228/13,228 approved.
- Next queue head: `HeroStory.5002` (4107), `HeroStory.4001` (4043),
  `HeroStory.5005` (4131), `HeroStory.3001` (4007).

### Eighth resume batch (2026-12-13) - HeroStory.5002

- `HeroStory.5002_2` (4109, tid 52457), `_4` (4113, 52461), `_5` (4115,
  52463), `_6` (4117, 52465): all four fully retranslated (the remaining old
  MT fragments of the chapter). Readback exact, 0 `U+FFFD`, 0 Han.
- `HeroStory.5002` (4107, tid 52455): assembled from all five fragments
  (5002_2..6, offsets 0/370/1067/1823/2985, no tail), 13,821 chars; readback
  exact, 0 `U+FFFD`, 0 Han, numbers/newlines preserved.
- One transport error occurred during the 4113 write; the readback confirmed
  nothing had landed, then the retry succeeded.
- Locale still 13,228/13,228 approved.
- Next queue head: `HeroStory.4001` (4043) - fragments 4001_5 (4051) already
  retranslated; check alignment and remaining fragments first.

### Ninth resume batch (2026-12-13) - HeroStory.4001

- `HeroStory.4001_2` (4045, tid 52393): Atlas exile law; leading whitespace of
  the attribution line preserved.
- `HeroStory.4001_3` (4047, 52395), `_4` (4049, 52397), `_6` (4053, 52401):
  all fully retranslated; readback exact, 0 `U+FFFD`, 0 Han.
- `HeroStory.4001` (4043, tid 52391): assembled from 4001_2..6 (offsets
  0/513/1378/2264/3220, no prefix or tail), 12,355 chars; readback exact,
  0 `U+FFFD`, 0 Han, numbers/newlines preserved.
- Locale still 13,228/13,228 approved.
- Next queue head: `HeroStory.5005` (4131) - check which of its fragments are
  retranslated before assembling.

### Tenth resume batch (2026-12-13) - HeroStory.5005

- `HeroStory.5005_2` (4133, tid 52481), `_3` (4135, 52483), `_4` (4137,
  52485), `_5` (4139, 52487), `_6` (4141, 52489): all five fully
  retranslated. Readback exact, 0 `U+FFFD`, 0 Han.
- `HeroStory.5005` (4131, tid 65209): assembled from 5005_2..6 (offsets
  0/294/1001/1936/2967, no prefix or tail), 15,151 chars; readback exact,
  0 `U+FFFD`, 0 Han, numbers/newlines preserved.
- Locale still 13,228/13,228 approved.
- Next queue head: `HeroStory.3001` (4007) - fragments 3001_3 (4011) already
  retranslated; check alignment and remaining fragments first.

### Eleventh resume batch (2026-12-13) - HeroStory.3001

- `HeroStory.3001_4` (4013, tid 52361) and `_5` (4015, 52363): fully
  retranslated (the MT text was truncated mid-sentence). Readback exact,
  0 `U+FFFD`, 0 Han.
- `HeroStory.3001_2` (4009) inspected and skipped: already a complete, correct
  schedule translation.
- `HeroStory.3001` (4007, tid 52355): assembled from 3001_2..5 (offsets
  0/405/1221/2480, no prefix or tail), 11,264 chars; readback exact,
  0 `U+FFFD`, 0 Han.
- Locale still 13,228/13,228 approved.
- Next queue head: `HeroStory.3002` (4017), `HeroStory.5004` (4119),
  `HeroStory.5001` (4095), `HeroStory.4005` (4081).

### Twelfth resume batch (2026-12-13) - HeroStory.3002

- `HeroStory.3002_2` (4019, tid 52367), `_3` (4021, 52369), `_4` (4023,
  52371), `_5` (4025, 52373): all four fully retranslated. Readback exact,
  0 `U+FFFD`, 0 Han.
- `HeroStory.3002` (4017, tid 52365): assembled from 3002_2..5 (offsets
  0/271/1239/2428, no prefix or tail), 10,435 chars; readback exact,
  0 `U+FFFD`, 0 Han.
- Locale still 13,228/13,228 approved.
- Next queue head: `HeroStory.5004` (4119), `HeroStory.5001` (4095),
  `HeroStory.4005` (4081).

### Thirteenth resume batch (2026-12-13) - HeroStory.5004

- `HeroStory.5004_2` (4121), `_3` (4123), `_5` (4127) and `_6` (4129):
  inspected and kept - already fluent, complete translations (their only
  hits are intentional Vietnamese reduplication).
- The chapter revision diverged from `HeroStory.5004_4` (4125 no longer
  matches), so the uncovered middle (746 chars, Lorenzo's deathbed scene)
  was newly translated and spliced.
- `HeroStory.5004` (4119, tid 52467): reassembled from 5004_2/3 + new middle
  + 5004_5/6, 12,608 chars; readback exact, 0 `U+FFFD`, 0 Han,
  numbers/newlines preserved.
- Locale still 13,228/13,228 approved.
- Next queue head: `HeroStory.5001` (4095), `HeroStory.4005` (4081),
  `HeroStory.5007` (4155, done) - then the remaining long chapters and
  design comments.

### Fourteenth resume batch (2026-12-13) - HeroStory.5001

- `HeroStory.5001_4` (4101, tid 52449), `_5` (4103, 52451) and `_6` (4105,
  52453): fully retranslated (English leftovers such as `dead`/`silencio`/
  `smile`/`praise` and glued words removed). Readback exact, 0 `U+FFFD`,
  0 Han.
- `HeroStory.5001_2` (4097) and `_3` (4099): inspected and kept - already
  complete, fluent translations.
- `HeroStory.5001` (4095, tid 52443): assembled from 5001_2..6 (offsets
  0/375/1083/1629/2706, no prefix or tail), 11,367 chars; readback exact,
  0 `U+FFFD`, 0 Han, numbers/newlines preserved.
- Locale still 13,228/13,228 approved.
- Next queue head: `HeroStory.4005` (4081), then the remaining long chapters
  (`HeroStory.5007` done; `HeroStory.4002` done) and design comments.

### Fifteenth resume batch (2026-12-13) - HeroStory.4005

- `HeroStory.4005_5` (4089, tid 52437): fully retranslated (the MT text was
  badly garbled). Readback exact, 0 `U+FFFD`, 0 Han. One write was interrupted
  by the harness; readback confirmed nothing landed, then the retry succeeded.
- `HeroStory.4005_2` (4083), `_3` (4085), `_4` (4087), `_6` (4091): inspected
  and kept as acceptable translations.
- `HeroStory.4005` (4081, tid 65213): assembled from 4005_2..6 (offsets
  0/307/1148/2004/2819, no prefix or tail), 14,289 chars; readback exact,
  0 `U+FFFD`, 0 Han, numbers/newlines preserved. The 4087/4091 targets had
  doubled blank lines, so their line skeletons were normalized onto the source
  structure (all text lines preserved 1:1).
- Locale still 13,228/13,228 approved.
- Next queue head: `HeroStory.5002` done; remaining long chapters and design
  comments (`42.Comment`, `32.Comment`, `3.Comment`, ...).

### Sixteenth resume batch (2026-12-13) - short UI strings

27 short AI-sweep UI strings retranslated and verified (all readback exact,
0 `U+FFFD`, 0 Han, numbers preserved):

- Batch A (11): `UI.LemonKitchen.Goods.Feldspar`, `UI.TDGame.HexGuide01`,
  `UI.TDGame.LockedChallenge`, `MonsterSkillDes.200702`,
  `SubCardStory.300201/400301/500101`, `UI.GooseGame.StartTip`,
  `UI.Login.PasswordRule`, `UI.TDGame.EndLocked`,
  `UI.TDGame.Hex.ArmorPierce.Desc2`.
- Batch B (16): `UI.TDGame.ModeLockedShort`, `UI.TDGame.TeamKeepOne`,
  `UI.TDGame.LoanOverdueLine2`, `UI.TDGame.Hex.LastStand.Desc2`,
  `UI.TDGame.Hex.UpgradeRebate.Desc/Desc2`,
  `UI.TDGame.Hex.ScorpionFever.Desc2`, `UI.TDGame.Hex.Explosive.Desc`,
  `UI.TDGame.LevelRules`, `UI.TDGame.Hex.Minefield.Desc`,
  `UI.TDGame.Hex.Decoy.Desc`, `UI.TDGame.HexGuide04`,
  `UI.TDGame.HexGuide01V2`, `UI.LemonKitchen.Goods.Archive`,
  `UI.LemonKitchen.Up.SlotsDesc`, `UI.LemonKitchen.Goods.Cookie.Desc`.
- Remaining: 62 short flagged AI entries at the start of batch B, 35 now left
  (plus long chapters and 34 owner-made entries incl. design comments).

### Seventeenth resume batch (2026-12-13) - short UI strings, part 2

16 more short AI-sweep entries fixed and verified (all readback exact):

`UI.TDGame.Hex.LoneWolf.Desc`, `UI.TDGame.ResetContent`,
`UI.TDGame.Hex.Clearing.Desc/Desc2`, `DesSeverin_Ultimate_4` (minimal fix:
`2,5s` -> `2.5s` and joined to the source's single line),
`UI.LemonKitchen.Goods.CallingCard`, `UI.LemonKitchen.Goods.EnhanceBox`,
`UI.TDGame.StatSlow`, `UI.LemonKitchen.Goods.SubCardUp`,
`UI.TDGame.BossPhase2`, `UI.TDGame.Hex.LastStand.Desc`,
`UI.TDGame.Hex.QuickReload.Desc/Desc2`, `DesFang_Attack_1` (minimal fix:
`1,5s` -> `1.5s`, single line), `UI.TDGame.Hex.ZeroFive.Desc/Desc2`.

- Locale still 13,228/13,228 approved.
- Remaining: 19 short flagged AI entries, plus long chapters and 34
  owner-made entries (design comments, CV credits, owner skill descriptions).

### Eighteenth resume batch (2026-12-13) - worst-first rebuild

The SKIP set is not persisted across sessions, so the queue was rebuilt from
scratch with the documented score (3×duplicated numbers + 2×adjacent repeated
words + glue + 5×Han), then the already-reviewed keys from this document were
excluded by hand.

10 AI-sweep entries fully retranslated in HoYoverse-style VI, in place by
translation id: `HeroStory.5008` (52503), `HeroDes.4007` (59837),
`HeroDes.5007` (59849), `VoiceDes.400524` (46769),
`SubCardStory.400601` (52681), `SubCardStory.400101` (52671),
`SubCardStory.300101` (52659), `VoiceDes.500203` (47207),
`AvgSummary.3015ab` (33471), `HeroDes.5010` (59851).

- Readback: 10/10 exact, 0 `U+FFFD`, 0 Han; placeholder/tag/number multisets
  and newline counts equal to source (validated before every write).
- Locale still 13,228/13,228 approved (100%).
- Name correction: `AvgSummary.3015ab` had `Yongzhou` for 咏昼; the internal
  keys are `DesOday_*` and `validate-data.mjs` rejects `Yongzhou`, so the entry
  now uses `Oday`. The style-guide glossary row was corrected accordingly.
- Website sync: 4 of these keys are in the VI exports. Patched key-level only -
  `vi-VN` textmap (4 keys) and legacy `vi` textmap (`AvgSummary.3015ab`) - with
  a byte-identical format round-trip verified before writing.
  `build-data.mjs` passes.
- `validate-data.mjs` still fails on the two provenance assertions
  (`secondary` 0, `reuse-crowdin` 0). This is pre-existing in this worktree and
  also on `origin/main` (see below), not caused by this batch.
- Deploy: **NOT performed**. `origin/main` `e68cf1d` (Crowdin sync #76) already
  fails the production watcher's data validation with
  `ERROR Expected secondary-source translations`: the sync filled the last VI
  gaps, so no key falls back to the secondary source any more. The watcher
  retries every 300 s; production still serves `aad2dc4` (HTTP 200). The 5-key
  website diff is ready locally but cannot deploy until that assertion is
  resolved.
- Next score-ranked candidates (inspect first - several already look fluent):
  `DesRicochet_Ultimate_5` (53955), `DesRicochet_Ultimate_3` (53949),
  `DesRicochet_Ultimate_4` (53951), `SubCardStory.400701` (52683),
  `DesCoviello_Ultimate_6` (64843).

### Nineteenth resume batch (2026-12-13) - Coviello kit + cleanups

6 entries retranslated/cleaned, in place by translation id:

- `DesCoviello_Ultimate_4` (64839), `_5` (64841), `_6` (64843) and
  `DesCoviello_Attack_2` (64831): the MT had nonsense terms (`bóng bạc tạp`,
  `vật triệu`, `thuwei`) and a dropped numeral; rewritten with the established
  kit terms (`Hạ Màn`, `Con Rối Bom`, `Thành Viên Đoàn Xiếc`, `vật triệu hồi`).
- `9.Text` (52331): glued words (`qua,nhét`, `đónnhé`) and a duplicated `cùng`
  fixed.
- `VoiceDes.300624` (46037): glued `chínhđược`, doubled `luôn luôn`, ASCII
  quotes replaced by `「」`, player addressed as `bạn`.
- Readback 6/6 exact, 0 `U+FFFD`, 0 Han. The number-multiset gate rejected the
  first Coviello drafts (one `1` dropped) before any write.
- Locale still 13,228/13,228 approved.
- Website sync: 5 keys patched into the `vi-VN` textmap (key-level, format
  round-trip verified).
- Deploy: still blocked by the `origin/main` provenance assertion (see the
  eighteenth batch).

### Twentieth resume batch (2026-12-13) - worst entry + glue/garbling repairs

6 entries fixed, in place by translation id:

- `HeroStory.5007_2` (52493): the last un-retranslated fragment of the 5007
  chapter - a Qiling biological-experiment report whose MT was massively
  duplicated. Fully rewritten; all report ids (`QL177321026`, `B362`) and the
  numbered sections preserved.
- `UI.TDGame.HexGuide04V2` (63631): missing words, a duplicated `4`, and the
  Chinese separators `4、8、12` normalized.
- `LetterTemplate.1007` (52629): garbled phrases (`quay nghĩ nghĩ lại`,
  `chiếu chỉ giáo`) rewritten.
- `LetterTemplate.50012000` (52647): same source content as `9.Text`, so the
  already-verified `9.Text` translation was reused.
- `SubCardStory.400201` (52673): Paracel lab scene; garbled clauses repaired
  and the dropped `噼……啪……` onomatopoeia restored.
- `HeroDes.4004` (57713): glued words throughout (`pháo đàivững`, `âm mưa`,
  `rasẽ`...) fixed.
- Readback 6/6 exact, 0 `U+FFFD`, 0 Han; all mechanical gates passed before
  writing.
- Website sync: 6 keys patched into the `vi-VN` textmap (the `LetterTemplate`
  and `SubCard` game tables only hold key references).

Appended to the SKIP set (all inspected in this scan): `SubCardStory.400801`
(65113), `DesIgna_Ultimate_4` (1015), `DesIgna_Ultimate_5` (1017),
`Heroinfo.5002` (64297), `AvgSummary.3015bb` (53135), `SubCardStory.400501`
(52679), `VoiceDes.500424` (47739), `0.Text` (52221), `Certification` (37415),
`DesZero_Ultimate_5` (64907), `DesRicochet_Ultimate_2` (53947).
Deferred for the unit-style pass: `StarDes_4003004` (42205),
`StarDes_5004004` (42235), `StarDes_5001004` (42221).

### SKIP set (inspected, no action needed)

Persisted here so the next session does not re-score them:

- `DesRicochet_Ultimate_3` (53949), `_4` (53951), `_5` (53955): fluent; the
  score comes from unit notation (`3m`, `8s`) and legitimate word repetition.
- `SubCardStory.400701` (52683): fluent.
- `HeroStory.5004_2/3/5/6`, `HeroStory.5001_2/3`, `HeroStory.4005_2/3/4/6`,
  `HeroStory.3001_2`, `DesFang_Ultimate_1`, `Gacha.GachaDescription12`:
  already accepted in earlier batches.
- `StarDes_5002002` (42225), `StarDes_5002004` (42227): deferred, not skipped -
  mostly fluent, but the unit style (`3s`, `7m`, `CD`) should be aligned with
  the `giây` glossary convention in a later polish pass.

### Twenty-first resume batch (2026-12-13) - number-artifact normalization

The documented ~270 cosmetic number leftovers were re-scanned with a stricter
filter (only tokens that exist in the source but appear more often in the
target); 43 true artifacts remain. The worst 12 were fixed with minimal edits:

`SubCardStory.300401` (52665), `UI.TDGame.Hex.Fusion.Desc2` (63407),
`UI.GooseGame.RescueContent` (55043), `UI.TDGame.Hex.Fusion.Desc` (63405),
`UI.TDGame.Hex.DigOut.Desc` (63337), `UI.TDGame.Hex.IceHammer.Desc` (63433),
`UI.TDGame.Hex.IceHammer.Desc2` (63435), `UI.TDGame.IntroEndless` (63739),
`UI.TDGame.Intro9` (63733), `UI.TDGame.StageHint` (64069),
`UI.TDGame.Hex.Arcane.Desc` (63239), `UI.TDGame.Hex.Arcane.Desc2` (63241).

- Readback 12/12 exact, 0 `U+FFFD`, 0 Han; number/placeholder/newline gates
  passed before writing.
- Locale still 13,228/13,228 approved.
- All 12 keys patched into the `vi-VN` textmap.
- 31 true number artifacts remain for the next batch.

### Twenty-second resume batch (2026-12-13) - remaining number artifacts

All 31 remaining true number-duplication artifacts fixed with minimal edits
(readback 31/31 exact, 0 `U+FFFD`, 0 Han), then patched into the `vi-VN`
textmap:

- TDGame: `Hex.Crossfire.Desc/Desc2`, `Hex.Veteran.Desc/Desc2`, `Intro8`,
  `Hex.Explosive.Desc2`, `Hex.AndoniJackpot.Desc2`, `Hex.PiggyBank.Desc/Desc2`,
  `FinePrint`, `Guide10`, `LavaP2`, `Hex.Inhuman.Desc/Desc2`,
  `Hex.HawkEye.Desc/Desc2`, `Hex.EarlyBird.Desc/Desc2`,
  `HexOverdriveBanner`, `LavaShell`, `Hex.Sharpen.Desc`, `FirstWave`.
- Other: `UI.PhoneChat.ScheduleRule`, `UI.PhoneChat.BirthdayGiftHint`,
  `UI.PhoneChat.SectionOccasions`, `UI.PhoneChat.RegenFreeDaily`,
  `UI.PhoneChat.SectionKept`, `UI.LemonKitchen.Goods.CakeSign.Desc`,
  `UI.LemonKitchen.Goods.Notebook.Desc`,
  `UI.LemonKitchen.Goods.DoubleTip.Desc`, `UI.SDeck.CmdWhyCol`.

### Twenty-third resume batch (2026-12-13) - standalone long stories

6 long entries fully retranslated (3 unique texts, each duplicated in a `_2`
key): `HeroStory.3003/_2` (Piece's hidden spots on the ship),
`HeroStory.3004/_2` (RTW-5's daily round with the potted plant), and
`HeroStory.3005/_2` (RPW-3 and Liufeng in the gym). Readback 6/6 exact,
0 `U+FFFD`, 0 Han, newline counts equal to source.

- The number gate rejected the first 3004 draft (RTW-5 named 12× vs 10× in
  the source); the two extra mentions were removed before any write.
- All 6 patched into the `vi-VN` textmap.

### Twenty-fourth resume batch (2026-12-13) - rules texts, diary, two fragments

5 entries fixed, in place by translation id:

- `UI.SDeck.Rules` (58877), `UI.SDeck.StormRules` (58879): defect-level fixes
  on the rules text (glued words, the garbled deck-event list, duplicated
  words); structure and every value kept.
- `HeroStory.4002_2` (52405): Opray's primary-school diary letter - fully
  retranslated.
- `HeroStory.4002_6` (52413): Opray's call with his mother before delivering the
  new comms devices - fully retranslated.
- `HeroStory.5007_6` (52501): Ricochet and Fang in the lab - fully
  retranslated. The source separates lines with single `\n`, kept 1:1.

Readback 5/5 exact, 0 `U+FFFD`, 0 Han; all 5 patched into the `vi-VN` textmap.
One retry was needed for `5007_6`: the newline gate caught `\n\n` where the
source has `\n`, before any write.

`HeroStory.4003_3` (52419) and `HeroStory.5004_4` (52473) were inspected and
kept - already fluent.

### Twenty-fifth resume batch (2026-12-13) - fullwidth-punctuation garbage

A defect-class scan beyond the numeric score (untranslated English leftovers,
underscore glue, Chinese punctuation, escaped tags) over all AI-sweep entries
returned 113 rows; most are design comments with intentional Chinese formatting
or `【】` templates. 5 real UI defects were fixed:

`UI.PhoneChat.FeedbackMore` (56561), `UI.PhoneChat.CommentPh` (56427),
`UI.TDGame.EndOffline` (63055), `UI.TDGame.SkinTitle` (64055),
`UI.TDGame.SkinNone` (64053) - each had garbage fullwidth parentheses appended
to the text; rewritten with ASCII punctuation.

- Readback 5/5 exact, 0 `U+FFFD`, 0 Han; all 5 patched into the `vi-VN` textmap.
- No untranslated English leftovers were found in the scan.

### Twenty-sixth resume batch (2026-12-13) - empty-parenthesis truncations

8 UI strings whose target ended in garbage `()` / `（）` repaired:
`UI.PhoneChat.FeedbackAsk` (56551), `UI.LemonKitchen.BakeHint` (55405),
`UI.LemonKitchen.RestartBody` (55771), `UI.PhoneChat.ErrDiceAi` (56515),
`UI.PhoneChat.ErrInviteStart` (56519), `UI.PhoneChat.ErrMirrorAi` (56521),
`UI.PhoneChat.ErrRegenAi` (56525), `UI.PhoneChat.ErrWhisperAi` (56533).

- Readback 8/8 exact, 0 `U+FFFD`, 0 Han; all patched into the `vi-VN` textmap.

### Twenty-seventh resume batch (2026-12-13) - broken bracket/quote pairs

The offline `qa-audit.mjs` flagged bracket imbalances. 16 strings were
scanned; most are source-side truncations (placeholder prefixes such as
`(发送消耗`), not defects. 7 real ones repaired:
`DesOday_Attack_2` (64879), `UI.Dorm.QuickSetNoItem` (54625),
`UI.LemonKitchen.DrinkTip2` (55449), `UI.TDGame.IntroBody2_4` (63735),
`UI.TDGame.QuipFrost` (63977), `UI.TDGame.TeamStats` (64103),
`UI.TDGame.Hex.AltarWard.Desc` (63227).

- Readback 7/7 exact, 0 `U+FFFD`, 0 Han; all patched into the `vi-VN` textmap.

### Twenty-eighth resume batch (2026-12-13) - duplicate-target cross-check

Scanned for targets shared by different sources (the CV.5002/5005 style of
copy-paste error). Only 3 groups exist; 2 are legitimate (the source texts are
identical), 1 was real: `VoiceDes.500621` (33415) held the text of
`UI.SDeck.Beats.Axe`. Restored from its own source (感受战栗吧！):
“Cảm nhận nỗi run sợ đi!”. Readback exact.

### Twenty-ninth resume batch (2026-12-13) - truncated UI strings

Scanned for targets missing the sentence ending their source has. Of 80 hits,
many end in Chinese punctuation (38 `。` endings are a separate cosmetic
class). 9 genuinely broken UI strings repaired: `UI.Equip.RecRule` (54803),
`UI.GooseGame.ActRules` (54959), `UI.ItemCompose.ConvertAsk` (55351),
`UI.LemonKitchen.ActRules` (55383),
`UI.LemonKitchen.Enemy.Flamethrower.Great` (55475),
`UI.LemonKitchen.Cmt.Bad` (55421), `UI.HeroTalent.TraitTodo` (55189),
`UI.GooseGame.ResultWin` (55063), `UI.GooseGame.ResultLose` (55059).

- Readback 9/9 exact, 0 `U+FFFD`, 0 Han; together with `VoiceDes.500621` all
  10 keys were patched into the `vi-VN` textmap.

### Thirtieth resume batch (2026-12-13) - Chinese full-stop normalization

Scanned AI-sweep non-comment targets containing `。`. `UI.TDGame.UnlockDesc`
(64767) was stopped by the gate because it also had a missing newline and an
English leftover (`Mở unlock`), so it was retranslated with its own source
first. The remaining 39 targets were normalized `。` → `.` (punctuation only),
validated against their sources, applied in two chunks and read back 39/39
exact. The 40 affected export keys were then patched into the `vi-VN` textmap
after checksum verification.

### Thirty-first resume batch (2026-12-13) - truncation suspects

Refined the truncation scan (dangling function word, or target under 60% of the
source length with no ending punctuation). 5 hits; 4 were real:
`UI.LemonKitchen.Enemy.heiqishi.Great` (55505, garbled),
`UI.Loading.Tip.Nova` (55989, had lost "Nova" and the protective-wall clause),
`UI.LemonKitchen.Story.End6.Opt2` (55911, duplicated trailing `Vậy`),
`UI.LemonKitchen.Enemy.heidao.Great` (55503, spacing). Readback 4/4 exact,
all patched into the `vi-VN` textmap. The fifth hit was complete and kept.

### Thirty-second resume batch (2026-12-13) - English leftovers sweep

A broadened English-word sweep over AI-sweep entries surfaced 21 hits; most
are intentional English labels (`MAX`, `LEVEL`, `SKILL`, `ULTIMATE`, `STORY`,
`ITEMS`, `TOTAL`, `bonus`, the platform name). 5 real defects fixed:
`UI.TDGame.Tut10` (64123), `HeroWarehouse.ClassDesc.Career3` (64931,
`capability`), `UI.TDGame.EndRankTitle` (63069, duplicated `Bảng` + `server`),
`UI.TDGame.QuipBig` (63969, `Shield` + duplicated clause),
`UI.TDGame.Hex.LevelOne` (63463, `Max`).

- Readback 5/5 exact, 0 `U+FFFD`, 0 Han; all patched into the `vi-VN` textmap.

### Thirty-third resume batch (2026-12-13) - missing-number triage

Scanned for source digit tokens absent from the target (possible information
loss). 10 rows: 4 were decimal-comma notations (`81,50` etc.) normalized to the
source dot, 1 was a missing cooldown (`DesLiufeng_Attack_1`: `CD: 1,5s.` →
`Hồi chiêu: 1.5 giây.`, also merging a pre-existing newline split the source
does not have), the rest were legitimate word renderings (`một lần` for `1`)
or the intentional `0能量` → `Năng Lượng Zero`.

- Readback 5/5 exact, 0 `U+FFFD`, 0 Han; all patched into the `vi-VN` textmap.

### Thirty-fourth resume batch (2026-12-13) - forbidden name variants

Swept every AI-sweep target for the style guide's forbidden variants:

- 47 entries still used `Tịch Ngân` for 汐痕 → all changed to `Vết Triều`
  (each validated; readback 47/47 exact; all 47 patched into the `vi-VN`
  textmap).
- `Pilot` / `Momo` / `G rugged Mod` / `Lưu Phong`: no hits.
- 6 `Yongzhou` → `Oday` (2 owner entries included - a wrong name is an allowed
  owner fix): `DesOday_Ultimate_4/5`, `HeadString_25`, `Heroname.3007`,
  `Material.213007`, `MaterialDes.213007`.
- The VI export now contains zero `Tịch Ngân`, `Yongzhou` and `Lưu Phong`.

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

## Deploy unblock (2026-12-13)

`origin/main` had been stuck since the Crowdin sync (#76/#80): with every VI key
covered by Crowdin, `validate-data.mjs` asserted `secondary > 0`, and the
production watcher retried every 5 minutes without deploying. Fixed in
`ad527a7` by dropping that assertion (the reuse assertion had already been
removed on main; the secondary source files remain hash-verified and the counts
are still printed). Deployed `ad527a7` to production:

- `upToDate=true`, `lastBuildResult=success`, `lastHealthCheck=pass`,
  `localProductionHttp=200`, public URL `https://sisyphus.share.zrok.io` 200.

## Open items

- The ~273 number-alignment artifacts and ~86 formatting differences are cosmetic;
  a later pass can normalize them if desired.
- Native-speaker review of the VI locale remains OWNER ACTION REQUIRED: mechanical
  checks cannot certify the semantic quality of the 11.9k AI translations.
- This recheck is AI-assisted, not native review.
