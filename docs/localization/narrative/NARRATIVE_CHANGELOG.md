# Narrative Localization Changelog

Append-only history of the narrative document set and of terminology
decisions that affect narrative. Newest entries first.

## 2026-12-14 · VoiceDes EN batch 6

- `EN_NARRATIVE_REVIEW.md`: added §14 with 48 `VoiceDes` strings (Rydon 24,
  Igna 24). All proposed; none applied.
- Two EN-missing strings in the batch (`VoiceDes.300212`, `300213`), both with
  a proposed EN from the Chinese.
- No Crowdin writes. VoiceDes is 288/504 reviewed.

## 2026-12-14 · VoiceDes EN batch 5

- `EN_NARRATIVE_REVIEW.md`: added §13 with 48 `VoiceDes` strings (Piece 24
  grouped, Ricochet 24). All proposed; none applied.
- No Crowdin writes. VoiceDes is 240/504 reviewed.

## 2026-12-14 · VoiceDes EN batch 4

- `EN_NARRATIVE_REVIEW.md`: added §12 with 48 `VoiceDes` strings (Opray 24,
  Liufeng 24). All proposed; none applied.
- No EN-missing strings in this batch.
- No Crowdin writes. VoiceDes is 192/504 reviewed.

## 2026-12-14 · VoiceDes EN batch 3

- `EN_NARRATIVE_REVIEW.md`: added §11 with 48 `VoiceDes` strings (Serval 24,
  Laimont 24). All proposed; none applied.
- Two EN-missing strings in the batch (`VoiceDes.400516`, `400517`), both with
  a proposed EN from the Chinese.
- No Crowdin writes. VoiceDes is 144/504 reviewed.

## 2026-12-14 · VoiceDes EN batch 2

- `EN_NARRATIVE_REVIEW.md`: added §10 with 48 `VoiceDes` strings (Paracel 24,
  Severin 24). All proposed; none applied.
- One more EN-missing string in the batch (`VoiceDes.500416`), with a proposed
  EN from the Chinese.
- No Crowdin writes. VoiceDes is 96/504 reviewed.

## 2026-12-14 · VoiceDes EN batch 1

- `EN_NARRATIVE_REVIEW.md`: added §9 with 48 `VoiceDes` strings (Zero 24,
  Fang 24), each with the current problem and a proposed rewrite. All proposed;
  none applied.
- Found 2 EN-missing strings in the batch (`VoiceDes.500209`, `500222`); both
  have proposed EN from the Chinese.
- No Crowdin writes. VoiceDes is 48/504 reviewed.

## 2026-12-14 · CabinLine EN complete (batches 3-4)

- `EN_NARRATIVE_REVIEW.md`: added §7 (Severin 11, Ricochet 11) and §8 (60
  generic lines). With batches 1-2 this covers all 150 `CabinLine` keys.
- All entries are proposals with current text, defect and rewrite; none was
  applied.
- No Crowdin writes. Next EN families: `VoiceDes` and `PlayEventLine`.

## 2026-12-14 · CabinLine EN batch 2

- `EN_NARRATIVE_REVIEW.md`: added §6 with 45 `CabinLine` strings (Piece 10,
  RTW-5 11, Opray 12, Haiming 12), each with the current EN, the defect and a
  proposed rewrite. All proposed; none applied.
- No Crowdin writes. CabinLine remaining: Severin 16, Ricochet 11, 55 generic.

## 2026-12-14 · CabinLine EN batch 1

- `EN_NARRATIVE_REVIEW.md`: added §5 with 23 `CabinLine` strings (Zero 12,
  Fang 11), each with the current EN, the defect and a proposed rewrite. All
  proposed; none applied.
- No Crowdin writes. The next batches are the other speaker groups
  (Piece, RTW-5, Opray, Haiming, Severin, Ricochet) and the generic lines.

## 2026-12-14 · EN `Outlier` sweep applied

- Applied 10 EN translation edits on Crowdin by translation id
  (`translation_batch_operations`): `HeroDes.4007`, `HeroDes.5007`,
  `HeroStory.5006`, `HeroStory.5006_3`, three achievement descriptions,
  `UI.Formation.SelectHeroTip`, `UI.Gacha.MultiUp.Guarantee`, `UI.Main.Outlier`.
- Each edit was computed from the live text and verified by reversing the
  replacements: the result differed only in the intended fragments.
- Revert pairs are logged in `data/localization/crowdin-narrative-replacements.json`
  under `batchEdits`.
- `HeroStory.5006` keeps its high-quality prose; only `Distorted` became
  `Outlier`.

## 2026-12-14 · EN `Outlier` sweep list

- Added §4 to `EN_NARRATIVE_REVIEW.md`: grammar-aware EN edits for 11 strings
  still using `disorder(s)` / `Distorted` for 失序者, across `HeroDes.4007`,
  `HeroDes.5007`, `HeroStory.5006`, `HeroStory.5006_3`, three achievement
  descriptions and three UI strings. Not applied.
- Observation: `HeroStory.5006` is one of the best EN strings in the corpus;
  only the term `Distorted` needs changing there.
- `Disorderly Ability` (失序能力) is a different term and is not part of the
  sweep.

## 2026-12-14 · Crowdin updates applied

The owner authorized live updates and decided `失序者` VI = `Kẻ Dị Biệt`
(EN `Outlier` was already decided).

**Applied on Crowdin (project 950551)**

`replace_text_in_translations`, limited to reviewed translation ids:
**246 translations updated** (VI 60, EN 186).

- VI: `Sisyphos`→`Sisyphus` 16; `Viren`→`Velen` 7; `Qiling`→`Zero-Alignment`
  15 (3 era strings `Qiling nguyên niên` / `Năm đầu Qiling` excluded);
  `Hài Ảnh Miêu`→`Shadow of Terror` 14; `Miêu Cua`→`Shadow of Terror` 3;
  `Mikolo`→`Mikololo` 1 (only where not followed by a letter);
  `triều đỏ`→`Thủy Triều Đỏ` 3; `Kẻ Mất Thứ Tự`→`Kẻ Dị Biệt` 1.
- EN: `pilot`/`Pilot`→`Navigator` 104; `Momo`→`Meow` 29 (`Momo sauce`
  excluded); ship variants→`Sisyphus` 8; Severin variants→`Severin` 23;
  `Opule`→`Opray` 11; `Andoni`/`Andonie`→`Anthony` 8; `Esailun`→`Erselun` 2;
  `Grugged Mod`→`Shadow of Terror` 1.

**Revert log:** `data/localization/crowdin-narrative-replacements.json`
(replacement id per operation; use `revert_translation_replacement`).

**Not changed:** the 26 prose rewrites in `EN_NARRATIVE_REVIEW.md` and the
10 letter VI drafts are still proposals awaiting native review. The committed
exports are now stale relative to Crowdin and must be re-synced before the
next audit.

## 2026-12-14 · `失序者` EN term = `Outlier`

- Owner decision: EN `Outlier` for 失序者.
- `NARRATIVE_GLOSSARY.md` updated. `EN_NARRATIVE_REVIEW.md` (`AvgSummary.2001ps`)
  now uses `Outlier` instead of the earlier `Aberrant` proposal.
- VI remains a conflict: `Kẻ Mất Trật Tự` 12, `Kẻ Dị Biệt` 1, plus the typo
  `Kẻ Mất Thứ Tự` in `UI.Main.Outlier`.
- Cross-surface defect recorded in `NARRATIVE_QA_REPORT.md`: `UI.Main.Outlier`
  has EN `Disordered by` (should be `Outlier`). Other UI strings use
  `disordered partners/person`, `disorders`.
- `Disorderly Ability` (失序能力) is still a proposal, not an owner decision.

## 2026-12-14 · Apply tooling, letter VI drafts, EN summary review

**Added**

- `scripts/localization/apply-narrative-fixes.mjs` and
  `npm run localization:narrative-apply`: dry run by default. `--write` applies
  key-level patches to the committed exports, skips any string that no longer
  matches the reviewed `before`, writes atomically and keeps a timestamped
  backup. Dry-run result: EN 241 applicable, VI 26, 0 conflicts, 0 missing.
- `data/localization/narrative-letter-candidates.json`: Vietnamese proposals
  for all 10 letters (not approved, not uploaded, not applied).
- `EN_NARRATIVE_REVIEW.md`: all 26 `AvgSummary` EN strings reviewed and
  rewritten as proposals; terminology flags `Aberrant` and
  `Disorderly Ability` recorded.
- `package.json`: `localization:narrative-apply` script.

**Not changed**

- No export, source table or Crowdin entry was written. The apply script ran in
  dry-run mode only.

## 2026-12-14 · Severin variants expanded

Scanning the EN narrative for Severin-like tokens found four more variants of
`西维林`: `Sevillein` 1, `Sevillin` 2, `Sivelin` 2, `Svilin` 1. The
`FIX-EN-SEVERIN` candidate rule now covers them. Regenerated
`data/localization/narrative-fix-candidates.json`: **267 candidates, all
`safe`** (was 264). All 267 match the current exports in the apply dry run
(EN 241, VI 26), 0 conflicts.

## 2026-12-14 · Owner decisions completed

The owner selected the remaining forms: `Navigator` (领航者 EN), `Calamity`
(灾祸 EN), `Shadow of Terror` (骇影喵), `Thủy Triều Đỏ` (赤潮 VI),
`Sisyphus` (西西弗斯号 VI default; `tàu Sisyphus` allowed as a descriptive
phrase) and `Erselun` (厄赛仑).

**Changed**

- `NAMING_CONVENTIONS.md`: `厄赛仑` → `Erselun`; ship VI default → `Sisyphus`;
  player role row added in §4; §6 extended with `Pilot`/`pilot` (EN + VI),
  `Shadow of Terror`, `Hài Ảnh Miêu`/`Miêu Cua`, `Esailun`, `triều đỏ`.
- `NARRATIVE_GLOSSARY.md`: core rows updated; §6 extended; §8 now has no open
  decisions.
- `NARRATIVE_LOCALIZATION_AUDIT.md` and `NARRATIVE_QA_REPORT.md`: updated; no
  open blockers remain.
- `ZH_EN_NARRATIVE_STYLE_GUIDE.md`, `ZH_VI_NARRATIVE_STYLE_GUIDE.md`,
  `DIALOGUE_LOCALIZATION_GUIDE.md`, `docs/localization/vietnamese-style-guide.md`
  and `docs/localization/LOCALIZATION_QA_RULES.md`: terminology references
  updated.
- `data/localization/narrative-fix-candidates.json`: regenerated with
  **264 candidates** (added Navigator 154, `Shadow of Terror` EN/VI, `Thủy
  Triều Đỏ` 1, `Erselun` 1).

**Note**

- The `Shadow of Terror` decision supersedes the earlier `Shadowcat` proposal.
- No corpus string or Crowdin entry was changed. Glossary 749823 still has
  0 terms, so none of these decisions is a Crowdin approval.

## 2026-12-14 · Owner name decisions

The owner selected: `Velen`, `Heming`, `Zero-Alignment`, `Paracel`, `Severin`,
`Opray`, `Anthony`, `Piece`.

**Changed**

- `NAMING_CONVENTIONS.md`: `海冥` `Haiming` → `Heming`; `齐零科技`
  `Qiling Technology`/`Công nghệ Qiling` → `Zero-Alignment`; `齐零医疗`
  follows the same stem; the tower note is now a decision; §6 is a
  forbidden-variant table with the new forms.
- `NARRATIVE_GLOSSARY.md`: new status `owner-decided`; `齐零科技` and
  `维伦白塔` updated; forbidden list updated; open decisions reduced to
  `领航者` EN, `灾祸`, `骇影喵`, `赤潮`, `西西弗斯号` VI and `厄赛仑`.
- `NARRATIVE_LOCALIZATION_AUDIT.md` and `NARRATIVE_QA_REPORT.md`: findings
  re-stated against the decisions.
- `scripts/localization/narrative-fix-candidates.mjs`: added Severin, Opray,
  Anthony, Heming, Velen and Zero-Alignment rules. Regenerated
  `data/localization/narrative-fix-candidates.json`: **107 candidates**.

**Corrected**

- The `Piece` vs `Pie` finding is withdrawn: with a word boundary `Pie` is 0;
  the earlier count matched lowercase `pie` (food) or the substring in `Piece`.
- `Severin` has 0 exact EN occurrences; the variants are `Sevilin` 5,
  `Velin`/`West Velin` 9, `Sicvelin` 4, `Siverin` 1.

**Still open**

`领航者` EN (`pilot`/`Navigator`), `灾祸`, `骇影喵` VI, `赤潮` VI,
`西西弗斯号` VI (`Sisyphus`/`tàu Sisyphus`), `厄赛仑` (`Esailun`/`Erselun`).

## 2026-12-14 · Fix candidates and glossary verification

**Added**

- `scripts/localization/narrative-fix-candidates.mjs` and
  `npm run localization:narrative-candidates`.
- `data/localization/narrative-fix-candidates.json`: 64 review candidates
  (EN `Momo` → `Meow` 33, EN ship variants → `Sisyphus` 17, EN
  `Grugged Mod` → `Shadowcat` 1, VI `Sisyphos` → `Sisyphus` 12,
  VI `Mikolo` → `Mikololo` 1). Nothing was applied to the corpus.

**Verified**

- Crowdin glossary 749823 (project 950551) contains **0 terms** as read via MCP
  on 2026-12-14. No narrative term is approved; the status model in
  `NARRATIVE_GLOSSARY.md` is unchanged.

**Excluded on purpose**

- `Viren`/`Velen`, `Heming`/`Haiming`, `Qiling`/`Zero-Alignment`,
  `Scorpion`/`Paracel`, `Sevilin`/`Velin`, `Opule`, `Andoni`, `Pie` - owner
  decisions first.

## 2026-12-14 · Name evidence revised

New evidence overrides the earlier handoff statements:

- **Tower `维伦白塔`.** The earlier note said `Tháp Trắng Viren` appeared only
  in hero infos. In fact: VI `Tháp Trắng Viren` 6 strings (`HeroStory.4005`,
  `4005_2`, `4005_6`, `5004`, `5004_6`, `Heroinfo.4005`), VI `Bạch Tháp Velen`
  2 (`AvgSummary.3005ps`, `3015ab`), EN `Wylenbeta` 1 (`AvgSummary.3005ps`).
- **`海冥`.** Registry `Haiming` appears 0 times. VI uses `Heming` in 32
  project-wide strings (including `Heroname.4003` and `DesHeming_*`), EN uses
  `Miniter` in 3.

No form is approved. `NAMING_CONVENTIONS.md`, `NARRATIVE_GLOSSARY.md` and
`NARRATIVE_LOCALIZATION_AUDIT.md` record the evidence and mark each choice as
an owner decision. Earlier entries are kept unchanged (append-only).

## 2026-12-14 · Document set completed

**Added**

- `ZH_EN_NARRATIVE_STYLE_GUIDE.md`
- `ZH_VI_NARRATIVE_STYLE_GUIDE.md`
- `CHARACTER_VOICE_GUIDE.md`
- `DIALOGUE_LOCALIZATION_GUIDE.md`
- `LITERARY_LOCALIZATION_GUIDE.md`
- `CAPITALIZATION_AND_TYPOGRAPHY.md`
- `CULTURAL_ADAPTATION_GUIDE.md`
- `NARRATIVE_GLOSSARY.md`
- `NARRATIVE_LOCALIZATION_AUDIT.md`
- `NARRATIVE_QA_REPORT.md`
- `NARRATIVE_CHANGELOG.md` (this file)
- `scripts/localization/narrative-audit.mjs`
- `data/localization/narrative-audit-report.json` (generated)

**Existing before this entry**

- `NARRATIVE_LOCALIZATION_OVERVIEW.md` (2026-12-13 23:05)
- `NAMING_CONVENTIONS.md` (2026-12-14 02:26)
- `PRONOUNS_AND_HONORIFICS.md` (2026-12-14 02:32)

**Audit results recorded**

- Narrative corpus: 2,950 TextMap keys; EN 2,865; VI 2,949; letters 10/10 EN,
  0/10 VI.
- EN forbidden names: `Momo` × 33, `Grugged Mod` × 1 in narrative (21
  project-wide).
- EN ship variants: `Siphus`, `Sivers`, `Sievers`, `Sisyvers`, `Sissiphus`
  (17 strings).
- VI ship variant: `Sisyphos` × 12.
- Full-width punctuation: EN 69, VI 88.
- Placeholder mismatches: 0; Han characters: 0; `U+FFFD`: 0.
- EN HeroStory coverage: 33/83.

**Decisions recorded as open (owner)**

1. `领航者` EN: `pilot` or `Navigator`.
2. `齐零科技`: `Zero-Alignment` or `Qiling`.
3. `灾祸`: `scourge`, `disaster` or `calamity`.
4. `海冥` VI: `Haiming` or `Heming`.
5. `维伦白塔`: `Velen` or `Viren`.
6. `骇影喵` VI: `Shadowcat` or `Miêu Cua`.
7. `赤潮` VI: `Thủy Triều Đỏ` or `triều đỏ`.

**Corrected in the audit documentation, not in the corpus**

- The forbidden variant `G rugged Mod` does not match the corpus form
  `Grugged Mod`; the QA list must be updated before the check works.
- `NAMING_CONVENTIONS.md` lists `齐零科技` as `Qiling Technology`, but the
  narrative VI corpus uses `Tập đoàn Zero-Alignment` (23) more than `Qiling`
  (16). The registry was not overwritten; the conflict is documented in
  `NARRATIVE_GLOSSARY.md` and the audit.

## Earlier decisions carried into the set

- **2026-12-13 · Canonical VI name corrections.** `Lưu Phong → Liufeng` and
  `Yongzhou → Oday` were applied during normalization (60 occurrences; see
  `PROGRESS.md` Phase 6 and Rust Phase 7). Source files were not modified.
- **2026-12-14 · Tower name.** `Tháp Trắng Viren` (hero info, VI) and
  `Bạch Tháp Velen` (summaries, VI) refer to the same tower. Current project
  decision: `Bạch Tháp Velen` in VI narrative, hero-info string flagged. New
  evidence: `Viren` also appears in `HeroStory.4005_6` (5 strings total) and
  `Velen` in 2. Still `[owner-decision]`.
- **2026-12-14 · Pronoun policy.** Pronouns are relational; the VI matrix is in
  `PRONOUNS_AND_HONORIFICS.md`. The corpus mixes `cậu`/`anh`/`bạn`/`mình`; no
  single system is inferred from frequency.

## Entry template

```md
## YYYY-MM-DD · short title

**Changed**
- file or term: from → to (reason, evidence)

**Added**
- file

**Owner decisions**
- decision requested / decision made
```

Rules: append only; never delete an older entry; a reversal is a new entry that
names the older one.
