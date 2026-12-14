# Narrative QA Report

Project: Sisyphus-Deck / ScarletTide-Wiki · Crowdin 950551 · source zh-CN.
Report date: 2026-12-14 · locales: EN, VI.
Scope: 2,950 narrative TextMap keys and 10 letters.
Evidence: `NARRATIVE_LOCALIZATION_AUDIT.md` and
`data/localization/narrative-audit-report.json`.

## 1. Verdict

**Status: NOT APPROVED.** No native-speaker review and no owner sign-off were
performed. The table below is a screening verdict, not a per-string LQA score.

| Dimension | EN | VI | Basis |
|---|---|---|---|
| Technical integrity (placeholders, tags, encoding) | PASS | PASS | 0 placeholder mismatches, 0 `U+FFFD`, 0 Han |
| Typography | FAIL | FAIL | full-width punctuation 69 / 88 |
| Terminology consistency | FAIL | FAIL | name variants in §3 |
| Coverage | FAIL | FAIL | HeroStory 33/83; letters 0/10 |
| Semantic accuracy | NOT TESTED | NOT TESTED | no full bilingual review |
| Linguistic quality | FAIL (heterogeneous) | REVISION | machine-style EN; VI defects |
| Literary quality | NOT TESTED | NOT TESTED | sample review only |

Screening band (weighted LQA model, 30/25/20/15/10): EN **reject** (<80) as a
corpus; VI **revision** (80–89). The band is a prioritization signal, not an
approval decision (`zeroera-localization-lqa`).

## 2. Severity model

Same as `docs/localization/LOCALIZATION_QA_RULES.md`:

| Level | Meaning | Narrative examples |
|---|---|---|
| P0 | breaks gameplay or lore identity | lost placeholder, wrong speaker, swapped name |
| P1 | wrong meaning, wrong name, Chinese left in target | `Momo`, `Sisyphos`, missing HeroStory |
| P2 | unnatural, inconsistent voice, MT syntax | `Looker`, `this grandfather`, calques |
| P3 | punctuation, spacing, capitalization | `：` in EN/VI, `năngNăng` |

## 3. P1 findings (fix before approval)

1. **EN forbidden names.** `Momo` 33 strings (Piece's meow → `Meow`),
   `Grugged Mod` 1 narrative string (21 project-wide; → `Shadow of Terror`),
   `Severin` variants 19, `Opule` 8, `Andoni` 7, `Esailun` 1.
2. **EN role name.** `pilot` 154 strings → owner decided `Navigator`.
3. **EN ship name.** `Siphus` 6, `Sivers` 5, `Sievers` 4, `Sisyvers` 1,
   `Sissiphus` 1 → `Sisyphus`.
4. **VI ship name.** `Sisyphos` 12 → `Sisyphus`.
5. **EN HeroStory coverage.** 50 of 83 strings have no EN text.
6. **VI letters.** 0 of 10 letters translated.
7. **VI name slips.** `Mikolo` 1 → `Mikololo`; `Miêu Cua` 1 → `Shadow of
   Terror`; `triều đỏ` 1 → `Thủy Triều Đỏ`.

## 4. P2 findings

- **EN character names:** `Scorpion` 20 vs `Paracel` (character references only;
  the creature/item keep `Scorpion`); `Severin` exact 0, variants `Sevilin` 5,
  `Velin`/`West Velin` 9, `Sicvelin` 4, `Siverin` 1; `Opule` 8 vs `Opray`;
  `Andoni` 7 vs `Anthony`. `Piece` vs `Pie` is withdrawn (word-boundary `Pie`
  is 0).
- **VI terminology:** `Qiling` 6 vs `Zero-Alignment`; `Viren` 5 vs `Velen`;
  `Miêu Cua` 1 vs `Shadow of Terror`; `triều đỏ` 1 vs `Thủy Triều Đỏ`.
- **Live update (2026-12-14):** 246 Crowdin translations were updated in place
  for the owner-decided names (VI 60, EN 186), with per-operation replacement
  ids in `data/localization/crowdin-narrative-replacements.json` for revert.
  The committed exports are now stale relative to Crowdin; re-sync before the
  next audit.
- **Cross-surface term (UI, not narrative):** `UI.Main.Outlier` renders
  失序者 as EN `Disordered by` and VI `Kẻ Mất Thứ Tự` (typo for `Kẻ Mất Trật
  Tự`). EN is now owner-decided as `Outlier`; the UI strings
  `disordered partners`, `disordered person`, `disorders` need the same sweep.
  The per-string EN plan is in `EN_NARRATIVE_REVIEW.md` §4.
- **EN lore terms:** `灾祸` is `scourge` 8, `disaster` 7, `calamity` 6; the owner
  chose `Calamity`, but the words need contextual review before a sweep.
- **EN register:** `Looker` for 领航者, `this grandfather` for 本大爷, `Momo
  sauce` for 喵酱, `the Scyvers`-type ship forms.
- **VI calques:** `Sách thượng nói`, `Cửu ngưỡng đại danh`, `chỉ giáo`.
- **VI duplicated words:** `năngNăng`, `ở ở`, `một một`.
- **VI missing word:** `không nhìn hề thấy` → `không hề nhìn thấy`.

## 5. P3 findings

- Full-width punctuation in EN 69 and VI 88 strings (`：`, `，`, `。`).
- Number multiset mismatches: EN 25, VI 67 (mixed intentional and real).
- `U+FFFD`: 0. Han characters: 0. Placeholder mismatches: 0.

## 6. Family-level screening

| Family | Technical | Terminology | Quality | Note |
|---|---|---|---|---|
| AvgSummary | PASS | FAIL | FAIL | EN machine-style; VI good with slips |
| CabinLine | PASS | FAIL | FAIL | EN `Momo`/`Looker`; VI strong |
| HeroStory | PASS | FAIL | FAIL | EN 33/83; one high-quality EN outlier |
| VoiceDes | PASS | FAIL | FAIL | EN 490/504, heavy MT syntax |
| CrewLine / CrewReply | PASS | PASS | REVISION | VI natural; EN shaky |
| TouchLine | PASS | FAIL | FAIL | EN 50/53 |
| Letters | PASS | n/a | FAIL | VI 0/10 |
| Item/skin/blueprint lore | PASS | FAIL | REVISION | name variants |

## 7. Blockers and owner decisions

**None open.** All decisions were resolved by the owner on 2026-12-14:
`Heming`, `Velen`, `Zero-Alignment`, `Paracel`, `Severin`, `Opray`, `Anthony`,
`Piece`, `Navigator`, `Calamity`, `Shadow of Terror`, `Thủy Triều Đỏ`,
`Sisyphus`, `Erselun`.

The decisions are not Crowdin approvals. Glossary 749823 still has 0 terms, and
the corpus has not been changed.

## 8. Required before approval

- [ ] P1 names swept and re-audited.
- [ ] 267 staged name-fix candidates reviewed (`data/localization/narrative-fix-candidates.json`; all 267 are mechanically `safe`, 0 need context review) and applied through the authorized workflow.
- [ ] Full-width punctuation swept.
- [ ] 10 letter VI proposals reviewed (`data/localization/narrative-letter-candidates.json`) and delivered.
- [ ] 26 AvgSummary EN rewrites reviewed (`EN_NARRATIVE_REVIEW.md`) and applied.
- [ ] Missing HeroStory EN and letter VI resolved or explicitly deferred.
- [ ] Native review of a representative sample (≥30 strings per locale across
      summary, dialogue, lore).
- [ ] Re-run `npm run localization:narrative-audit`.
- [ ] Update this report with the new evidence.

## 9. Sign-off

| Role | Name | Decision | Date |
|---|---|---|---|
| Localization QA | agent | NOT APPROVED – findings open | 2026-12-14 |
| Native reviewer | – | not assigned | – |
| Owner | – | pending | – |
