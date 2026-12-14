# English (en) Unapproved Recheck, Fixes and Approval — 2026-12-12

Project: Crowdin 950551, locale `en`.
Skills applied: `zeroera-translation-intelligence`, `zeroera-multilingual-localization`, `zeroera-localization-lqa`, `zeroera-translation-review`, `zeroera-game-mechanics-writing`, `zeroera-terminology-governance`.

Scope requested by owner: recheck English translations that have no approval resource, fix defects, and approve using the ZeroERA skills. The 43 already-approved HAN source-echo strings from the 2026-12-11 recheck are out of scope here and were not edited.

## Baseline

- Phrases: 13,229 translated (100%).
- Approved before this work: 1,013 phrases.
- Unapproved before this work: 12,216 phrases.
- Prior technical recheck (`EN_RECHECK_2026-12-11.md` / `en-recheck-technical.json`): unapproved checked 11,843; raw PASS 11,596; raw FAIL 247 (DIGIT_MISMATCH 204, SOURCE_ECHO 33, NEWLINE_MISMATCH 9, PLACEHOLDER_MISMATCH 5, TAG_IMBALANCE 3); 373 had no local en pair (NOT TESTED locally).

## Defects fixed and approved in this pass (159 phrases)

Each item below was validated (placeholder/token multiset incl. `{0:00}` formats, Han-free, digit preservation for Arabic source numbers, tag tokens), PATCH-ed only because no active approval existed, read back exact, approved, and verified by approval-resource readback. Reports are append-only JSON in `data/localization/en-unapproved-fixes-report*.json`.

Batch A — 68 phrases (`en-unapproved-fixes-report.json`, `en-unapproved-fixes-report2.json`):
- Placeholder defects: 13483 `UI.PhoneChat.GiftDailyLimit2`, 16981 `UI.TDGame.DossierNo`, 17025 `UI.TDGame.EndLineupInfo`, 17089 `UI.TDGame.EndResetIn`, 23463 `38.Comment` (full long comment retranslated, all P-params/numbers preserved).
- Tag/identity: 8453 `SummoningDeviceTitle`, 14049 `UI.PhoneChat.NameSep` (`、` → `, `), and 17 dropped-digit identifier rows (24211, 24401, 25253, 25387, 25393, 25395, 25423, 25429, 25431, 25459, 25465, 25467, 25491, 25493, 25497, 26311, 26391) restored to exact source identifiers.
- Short UI/task/achievement/gacha mistranslations: `TaskDes_/TaskTitle_` spend/date items (8573, 8637, 8787, 8791, 8795, 8965, 9183, 9187), Achievement descriptions (9701, 9711, 9713, 9717, 9719, 9727, 9735, 9737), gacha labels (2777, 2779, 2781, 2843, 2855, 11331, 11349), PhoneChat costs/descriptions (13749, 13751, 13773, 13781, 13809, 13811, 13833), theater notes (14805, 14811), and labels (11633, 11635, 11763, 12171, 12181, 12755, 12757, 14673, 7289, 16941), plus 5455 `MaterialDes.250007` and 5583 `MomentPost.500107`.

Batch B1 — 17 phrases (`en-unapproved-fixes-report-b1.json`): AvgSummary 119/131/139, CabinLine 833/949, Heroinfo profiles 4633/4635/4637/4641/4651/4659/4661/4665/4667/4669, and the Zero letter 4919/26405 — retranslated from Chinese with structured labels/dates preserved.

Batch B2 — 16 phrases (`en-unapproved-fixes-report-b2.json`, `en-unapproved-fixes-report-b2fix.json`): HeroStory 4009/4053/4057/4075/4083/4101/4125/4163, SubCardStory 8187/8195/8211/8217/8219, VoiceDes 19101/19199/19231 — retranslated from Chinese (segment-final fragments kept as fragments; no continuation invented).

Batch C1 — 25 phrases (`en-unapproved-fixes-report-c1.json`, `en-unapproved-fixes-report-c1fix.json`): StarDes combat texts 7791/7793/7795/7797/7799/7803/7805/7807/7809/7811/7813/7817/7819/7821, 1863 `DesServal_Ultimate_1`, and SDeck descriptions 15525/15527/15533/15535/15539/15547/15555/15557/15573/15581 — rewritten in HoYoverse mechanics style (condition/range before effect, numbers glued to ATK/DEF/HP, `m` ranges, `CD: Xs`).

Batch C2 — 33 phrases (`en-unapproved-fixes-report-c2.json`): TDGame descriptions/Hex/End/Intro texts 16951/16959/16973/17079/17097/17119/17177/17259/17261/17283/17285/17343/17345/17367/17511/17531/17543/17547/17553/17555/17577/17579/17663/17665/17673/17683/17843/17845/17853/18239/18241/18287 and 18569 `UseableDes.110002`.

## Bulk approval of the remaining clean unapproved set

A resumable approve-only script validates each live English text before approving (tokens, Han, digit subset, tag names, echo guard) and skips failures. It excludes:
- the 212 known-defect recheck IDs not already fixed above (35 benign SOURCE_ECHO/tag fragments remain eligible);
- narrative queues pending retranslation: `AvgSummary.`, `Heroinfo.`, `HeroStory.`, `SubCardStory.`, `SubCardName.`, `CabinLine.`, `VoiceDes.`, `LetterTemplate.`, `MomentPost.`, `HeroDes.`, `CrewLine.`, `StarDes_`, and `*.Comment` rows;
- any string failing live validation (logged with reason).

A 20-phrase test approved 20/20. The full run was then launched in the background (log/report under the session tmp: `en-approve-clean.log` / `en-approve-clean-report.json`). Approval count is therefore **in progress, not claimed complete**; final proof requires a fresh `/approvals?languageId=en` count after the run finishes.

## Not done / still gated

- The 43 approved HAN source-echo strings (IDs listed in `EN_RECHECK_2026-12-11.md`) were not touched in this pass.
- Narrative queues above (remaining AvgSummary/HeroStory/Heroinfo/SubCardStory/SubCardName/CabinLine/VoiceDes/LetterTemplate/HeroDes/MomentPost/CrewLine entries), `StarDes_` leftovers that fail validation, and SdUnit `*.Comment` internal rows remain unapproved pending retranslation — bulk approval deliberately does not lock in their current machine-translated text.
- This is AI skills-based review (technical LQA + translation-review re-read), not native-speaker review. Native-level human review remains `OWNER ACTION REQUIRED`; approvals created here must not be described as native-reviewed.
- Terminology note: renderings used in fixes (e.g. Navigator, Red Crystal, Comm Point, Tidal Scars, Dawn Fivefold) are proposals consistent with prior en retranslations, not Crowdin-glossary approvals.

## Addendum 2026-12-12 (narrative queues and fast fixer)
- Bulk approve-only run was paused at 2,100 new approvals (0 errors, max stringId 5597) before it could reach PlayEventLine (6387+) and TouchLine (9293+), whose live texts are machine-translation gibberish. It will resume only after the targeted fixer batches below are approved, so it cannot lock in those queues.
- Retranslated and approved since the first report: HeroDes 26, SubCardName 25, AvgSummary remaining 23, remaining Heroinfo/HeroStory/SubCardStory/LetterTemplate/MomentPost/StarDes 45, CabinLine 148, CrewLine 35, PlayEventLine 147, TouchLine 50 (batches D-K reports en-unapproved-fixes-report-d/e/f/g/h1-h4/i/j1-j4/k1-k2.json).
- VoiceName: 504/504 processed (24 source patterns x 21 heroes; reports l/l2 plus fast batch). VoiceDes: 487/487 retranslated per hero block (batches M1-M21). Both were applied with the fast parallel fixer (validate, PATCH, exact readback, approve, approval verify): test 5/5, main run 745/745 ok.
- Prepared but pending application at this writing: MonsterSkillName 45, StageName 112, StageDes 110, Material 91, MaterialDes 136, Comment 118 (88 short + 30 long SdUnit design comments) = 612 phrases, all passing local token/digit/tag/Han validation. They are being applied with the same fast fixer (report en-unapproved-fixes-report-fast2.json); do not claim them complete until that report shows ok for all.
- Numeric SdUnit rows (about 2,681 snapshot phrases) are overwhelmingly structured fields and identifier references (Atk/Hp/P1..., SubCardName.*/BuffDes.* keys); identity approval through the resumed bulk run is appropriate for those. Remaining UI short labels will likewise go through the resumed bulk run with live validation; sampled UI texts are short labels with intact placeholders/numbers.
- Terminology proposals needing owner/native confirmation (not glossary approvals): Oday for the hero-name string (already aligned earlier), Empu/Irmie kept to match current en hero-name labels versus vi Kongsu/Hermite, Esailun and Daimo transliterations. The source also writes KPW-3 in voice lines versus canonical RPW-3 elsewhere; voice lines keep the source form.

## Final verification 2026-12-12 (en unapproved scope complete)
- Live Crowdin approvals list for en fetched after all runs: 13,229 approval records; every one of the 13,229 XLIFF inventory units has an approval resource (remaining = 0). The project progress API likewise reports en 13228/13228 approved (100%) on its current phrase denominator.
- Fixer-created approvals: 2,649 unique stringIds across data/localization/en-unapproved-fixes-report*.json (batches A-R3 incl. fast1/fast2/fastQ/fasttest), each PATCH-or-approve-only with exact readback where text changed, approval POST, and approval-resource verification.
- Bulk approve-only creations: 20 (test) + 2,100 (sequential run, paused before narrative queues) + 7,679 (parallel approve-fast run, 0 errors). Component counts overlap by design safeguards (approved-set snapshots and queue exclusions); the live approvals list above is the authoritative total.
- Final skipped-list leftovers were closed by targeted fixer batches R1 (24), R2 (34), R3 (2): remaining digit-mismatch defects (Task/Achievement/Nonage/GooseGame/SDeck/TDGame) retranslated, and benign source-echo formats (Lv.{0}, {0}K, fractions, email) approved as-is.
- Scope limits unchanged: the 43 previously approved HAN source-echo strings were not edited (they were already approved before this pass and need owner-authorized correction); this is AI skills-based review (technical LQA + translation review), not native review. Native-level human review remains OWNER ACTION REQUIRED. Crowdin PAT used from chat must be rotated by the owner.
