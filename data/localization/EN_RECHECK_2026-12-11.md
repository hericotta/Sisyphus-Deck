# English (en) Recheck — Approved vs Unapproved

Date: 2026-12-11
Project: Crowdin 950551, locale `en` (en-US)
Skills applied: `zeroera-localization-lqa` (technical → semantic → linguistic), `zeroera-translation-review` (independent re-read, drift/escalation), `zeroera-translation-intelligence` (source/context lookup for samples).
Machine-readable technical evidence: `data/localization/en-recheck-technical.json`.

## Live snapshot (Crowdin API, this recheck)

| Metric | Value |
|---|---|
| Phrases total | 13,229 |
| Phrases translated | 13,229 (100%) |
| Phrases approved (approval resource exists) | 1,013 |
| Phrases translated, no approval resource | 12,216 |
| Words total / translated / approved | 217,388 / 217,388 / 105,194 (approved 48.4% of words) |
| Pre-translate applied to | 12,916 phrases / 130,293 words |
| Approval records in live list | 1,013 (matches counter) |
| Translation records in live list | 13,233 (4 more than phrase count; list payloads omit stringId, so records are not attributable per-string from the list alone) |

Approval = an approval resource exists for that string/translation (`/projects/950551/approvals?languageId=en`). Approval payloads omit `approvalStatus`; existence is the signal.

## Approved set (1,013 phrases) — live texts rechecked

Method: fetched all 1,013 approved translation texts live by translationId; paired with zh source from the committed XLIFF inventory (13,229 units); deterministic technical checks (placeholders, digits, markup, Han, echo, empty, newlines).

Raw technical result: PASS 908 / FAIL 105.
Issue counts (phrases may have >1 issue): DIGIT_MISMATCH 40, HAN_IN_TARGET 43, NEWLINE_MISMATCH 17, TAG_IMBALANCE 8. PLACEHOLDER_MISMATCH 0, EMPTY 0, SOURCE_ECHO 0.

Adjudication after full-text inspection of samples:

- DIGIT_MISMATCH (40): sampled cases are benign renderings, not value changes — verified in full: 1829 DesSacador_Ultimate_1 (100%/30%/2s preserved, “once” word), 1591 DesCoviello_Ultimate_4 (275%/135%/60%/3m/2m/6 preserved), 1567 DesAndoni_Attack_2 (①②③ → 1) 2) 3), all values preserved), 1687 DesLaimont_Ultimate_2 (每驱散1个 → “for each buff”). No sampled numeric value drift.
- TAG_IMBALANCE (8): SubcardTalentDes202–210 — the zh source itself has an unclosed `<color=#FF954F>`; en mirrors source structure. Not an en-introduced defect.
- NEWLINE_MISMATCH (17): paragraph-break differences in long story texts; formatting drift, sampled case 4055 HeroStory.4002 reads correctly. Minor.
- HAN_IN_TARGET (43): **CRITICAL FAILURES.** Approved en text is the Chinese source with only the fullwidth colon changed (or “Pilots:” prefix + Chinese body). These are untranslated texts carrying approval resources. String IDs:
  2849, 4007, 4017, 4019, 4095, 4099, 4107, 4109, 4113, 4131, 4133, 4137, 4143, 4145, 4147, 4155, 4157, 4911, 4921, 10767, 12883, 15565, 15579, 15641, 15651, 16157, 16213, 16995, 17091, 18031, 18577, 21713, 21923, 22903, 22973, 23043, 23253, 23393, 23673, 23743, 24023, 26341, 26421.
  Groups: HeroStory chapters (4007–4157), LetterTemplates (4911, 4921, 26341, 26421), SDeck/UI rules (10767, 12883, 15565–18577), SdUnit Comment rows (21713–24023).

Semantic layer (sampled approved skill descriptions above): PASS — condition/target/number/duration frames match zh.
Linguistic layer: NOT TESTED (no native reviewer evidence).

Review decision (approved set): `keep existing` for the 970 non-HAN phrases (confidence high on technical+sampled semantic); `reject/escalate` for the 43 HAN phrases — replacement requires real English translations and owner-authorized PATCH edits (same protocol as the 13 VI corrections). Do not silently overwrite; do not treat approval-resource existence as correctness.

## Unapproved set (12,216 phrases) — local corpus rechecked

Method: zh source from XLIFF inventory; en target from en TM + en TextMap export + game-table en rows. 11,843 phrases checked; 373 phrases have no local en pair in this mapping (NOT TESTED here; mostly game-table row fields outside TM/export key coverage).

Raw technical result: PASS 11,596 / FAIL 247 (of 11,843 checked).
Issue counts: DIGIT_MISMATCH 204, SOURCE_ECHO 33, NEWLINE_MISMATCH 9, PLACEHOLDER_MISMATCH 5, TAG_IMBALANCE 3.

Adjudication:

- SOURCE_ECHO (33): legitimate locale-invariant fragments (`Lv.{0}`, `{0}K`, `UID {0}`, `+86`, `HH:mm`, `……`, `{0} · {1}`). Benign. Exception to note: 14049 UI.PhoneChat.NameSep `、` identical — en separator should be reviewed natively.
- TAG_IMBALANCE (3): 1093 Color.End / 1095 Color.Start are single-tag fragments (benign). 8453 SummoningDeviceTitle en text is garbled (“SuperWalker”) — real defect.
- PLACEHOLDER_MISMATCH (5): **real defects** — 13483 UI.PhoneChat.GiftDailyLimit2 (`{0}` duplicated, time lost), 16981 UI.TDGame.DossierNo (`{0:00}` dropped), 17025 UI.TDGame.EndLineupInfo (`{4:MM-dd HH:mm}` → `H:mm`, “wap”), 17089 UI.TDGame.EndResetIn (all timer placeholders dropped), 23463 38.Comment (MT gibberish).
- DIGIT_MISMATCH (204): mixed — many benign number-word renderings (e.g. zh 四十秒 → en “40 seconds”), but sampled AvgSummary/CabinLine/Gacha entries show machine-translation gibberish in the pre-translated corpus (119 AvgSummary.1005ps “WWWI… sea-plutocry”, 833 CabinLine “Charging……613……… Lights”, 2777 Gacha “Tidal notte: Fugitive from Fugest”, 4053 HeroStory.4001_6 “citonfish… sheep cheesee”). These are semantic failures, not just digit flags.

Semantic layer (sampled): FAIL in sampled pre-translated story/summary strings; PASS is not established for the corpus.
Linguistic layer: NOT TESTED (no native reviewer evidence).

Review decision (unapproved set): `escalate` — `native-review-required` for the full set. Confidence in bulk quality: low. The 12,216 phrases are translated (mostly machine pre-translation, 12,916 phrases project-wide) but must not be bulk-approved on this evidence. Recommended order: (1) fix the 5 placeholder defects + 43 approved HAN strings under owner authorization; (2) native review queue by category (skill names/descriptions already retranslated+approved vs pre-translated story/UI remainder); (3) approve per reviewed batch only.

## Bottom line

- Approved ≠ correct: 43 of 1,013 approved en phrases are Chinese source echoes (critical, fix under authorization).
- Unapproved ≠ ready: 12,216 phrases translated without approval; technical skeleton mostly intact (11,596/11,843 pass raw checks) but sampled semantic quality in the pre-translated remainder is poor in places, and 5 placeholder defects would break runtime formatting.
- No bulk approval performed in this recheck. Native review remains `OWNER ACTION REQUIRED`.
