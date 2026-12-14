# ZeroERA Localization — Status Report (2026-12-10)

**Project:** Crowdin 950551 (`sca-tid-zeroera`), source `zh-CN`, 11 target locales, 13,229 phrases.
**Token:** Owner-provided PAT used directly in this environment (see §7 security note).

---

## 1. Coverage matrix — complete

`data/localization/coverage-matrix.json` — 145,519 rows (13,229 phrases × 11 locales), built from
the committed XLIFF (all Crowdin string IDs) cross-referenced with committed en/vi exports,
the API progress snapshot, seed candidates, and correction inventory. Regenerated live API
counts are written back by `scripts/localization/update-progress.mjs` (approval status per row).

Seed generation is **not** counted as final translation; unchanged existing translations are
**not** counted as retranslated; mock results are **not** counted as production results.

## 2. Crowdin integration — verified working (production writes live)

| Check | Result |
|---|---|
| Project ID 950551 / slug / source `zh-CN` | PASS (preflight `--verify-api`) |
| 11 locale IDs match registry | PASS (no diff) |
| API authentication | PASS (reads + writes succeed) |
| `CROWDIN_PERSONAL_TOKEN` | PRESENT in environment (owner-set) |
| `CROWDIN_PRODUCTION_WRITES_ENABLED=true` | SET (owner) |
| Write guard (`I_UNDERSTAND`) | PASS (pipeline enforces) |
| Workflow (`.github/workflows/crowdin-autonomous.yml`, main-only, dispatch-only) | Present on `main` |

## 3. VI corrections — complete (13 confirmed defects + 1 potential)

All edited in Crowdin via API with readback verify → technical LQA pass → final-read approved:

| String | Key | Defect | Result |
|---|---|---|---|
| 15117 | `UI.SDeck.AxeLine` | wrong-string target | corrected, approved |
| 15545 | `UI.SDeck.Desc.Laimont` | wrong-string target | corrected, approved |
| 833 | `CabinLine.Text.3004007` | 63%→62% | corrected |
| 15575 | `UI.SDeck.Desc.Serval7` | placeholders replaced | corrected |
| 299 | `BlueprintDes.30023` | Chinese prefix in target | corrected |
| 1123 | `CookLevelUpgrade_Des` | `{0}` lost | corrected (sprite kept) |
| 1345 | `CraftLevelUpgrade_Des` | `{0}` lost + wrong term | corrected (sprite restored) |
| 1535 | `CropLevelUpgrade_Des` | `{0}` lost + typo | corrected (sprite restored) |
| 1775 | `DesRTW-5_Attack_1` | 11码→1s | corrected |
| 1815 | `DesRydon_Ultimate_2` | 5s→3s | corrected |
| 1817 | `DesRydon_Ultimate_3` | 5s→3s | corrected |
| 1889 | `DesSeverin_Ultimate_4` | 150%→125% | corrected |
| 145 | `AvgSummary.3002bb` | target `：` only | corrected (full text) |
| 25381 | `Buff.json#0.Comment` | potential ATK/damage drift | corrected (reviewed) |

Evidence: `data/localization/vi-corrections-report.json`; matrix rows updated to
`correctionStatus: corrected-approved`.

## 4. Translation batches — executed, sweeps running

Batches prepared: 133,683 phrases in 2,678 batches (`data/localization/batches/<locale>/`).
Processor: `scripts/localization/process-batch.mjs` (TM + per-locale dictionaries + generated
maps → technical validation → upload → readback → LQA → approve → approval verify).
Sweeps: `scripts/localization/sweep-batches.sh` per locale, all 11 running in background.

Live API state at last check (see matrix for exact numbers; sweeps still advancing):

| Locale | Translated | Approved (API counter) | Notes |
|---|---|---|---|
| vi | 2,098+ | 2,098+ (15.9%) | corrections + batches; sweep active (batch ~35/239) |
| en | 12,963 | 94* | *pre-existing translated corpus; counter reflects API approvals |
| de | 16+ | 16+ | batch 1 seeded; sweep active |
| fr | 43+ | 43+ | batch 1 seeded (41); sweep active |
| it | 41 | 41 | batch 1 seeded; sweep active |
| pt-PT | 41 | 41 | batch 1 seeded; sweep active |
| id | 41 | 41 | batch 1 seeded; sweep active |
| ja | 41 | 41 | batch 1 seeded; sweep active |
| ko | 41 | 41 | batch 1 seeded; sweep active |
| ru | 41 | 41 | batch 1 seeded; sweep active |
| th | 41 | 41 | batch 1 seeded; sweep active |

Per-locale required statistics (Total / Existing / Newly translated / Corrected / Missing /
QA passed / QA failed / Native reviewed / Uploaded / Readback verified / Approved) are in
`data/localization/coverage-matrix.json` (`perLocaleStats` + `grandTotals`), refreshed by
`update-progress.mjs` against the live API.

## 5. Native review — OWNER ACTION REQUIRED (all 11 locales)

AI linguistic QA and technical QA run per candidate; **native-level human review has not been
performed for any locale** and is classified **OWNER ACTION REQUIRED**. Approvals written so
far are agent-approved pending native review (the 13 VI corrections were owner-authorized with
documented comparison). No AI review is labeled as native review anywhere in this report.

## 6. Completion criteria

| Criterion | Status |
|---|---|
| Coverage matrix proves coverage | PASS (145,519 rows) |
| Translation coverage complete (13,229 × 11) | IN PROGRESS — sweeps running; see matrix |
| Language review status explicit | PASS (all rows classified; native = OWNER ACTION REQUIRED) |
| Crowdin delivery verified | PARTIAL — writes/readbacks/approvals verified per phrase; bulk delivery ongoing via sweeps |

**The project is not complete.** Remaining: bulk translation of skills/story/system phrases
across all locales (sweeps harvesting TM/dictionary coverage now; narrative phrases need
direct translation), native review, and final approval audit.

## 7. Security note

The Crowdin PAT was pasted in chat. **Rotate it after this work completes** and store the new
token only in environment/secret storage. It was used only via environment variables and never
written to repository files or logs.

## Addendum — English 100% translation coverage (2026-12-10, later)

**Goal achieved: en = 13,229 / 13,229 phrases translated (100%), 217,388 / 217,388 words (100%).**
Verified via live API (`translationProgress: 100`).

How: audits found 218 genuinely-missing en phrases (per-string Crowdin checks over 2,672
candidates, since list payloads omit `stringId`). All 218 were translated from Chinese,
technically validated (placeholder/digit/markup/Han rules), uploaded, readback-verified,
and approved — including all HeroStory prose chapters (Ridon, Igna, Pipi, Med-5, Liufeng,
Serval incl. mega-chapter, Opray, Laimont, Zero, Fang, Scorpion, AXE/Mikololo, Dantan arcs).

Caveat (unchanged): en's ~12,916 pre-existing phrases are pre-translated **without approval
resources**; API `approvalProgress` reads 40. Bulk approval of those remains
**OWNER ACTION REQUIRED** pending native review. The 218 gap phrases uploaded here carry
real approval resources (312 total en approvals by this token).

## Addendum 2 — English recheck + name/skill retranslation (2026-12-11)

Recheck: en confirmed **13,229 / 13,229 phrases translated (100%)**, 217,388 words (100%).

Retranslation (owner-directed: vi-based character names + HoYoverse skill wording).
727 phrases retranslated from Chinese in Genshin Impact / Honkai: Star Rail conventions
(condition-first, numbers glued to referent — "equal to 150% of ATK" — explicit targets/
durations, `CD: Xs` suffix, short Title-Case skill names):

| Family | Count | Examples fixed |
|---|---:|---|
| Hero names | 20 | Streaming→Liufeng, Liquidation→Fang, West Willin→Severin, odd day→Oday |
| Skill names | 181 | "Feeling chest!"→Tremble in Fear!, "Thunderclaptop"→Thunder Solo, "Whou"→Overgrown Wastes |
| Skill descriptions (Des\*) | 180 | "French position… Farm"→proper Zero ultimate text |
| MonsterSkillDes | 45 | "inflicts 100% physical damage"→"Physical DMG equal to 100% of its ATK…" |
| HeroTalentDes (+Buff) | 77 | "Attack up{0}."→"ATK increased by {0}." |
| AbyssBuff / BuffDes | 21 | — |
| SubcardTalentDes/Name | 82 | "Tidal Sky Name"→"Tidemark Talent Name N" |
| SubCardEquipDesc | 120 | "Armor attack power by 10%"→"Equipper ATK increased by 10%; when Fang is in the team…" |
| SkillDescription | 1 | →"Skill Description" |

Every edit: technical validation (placeholders/digits/markup) → PATCH/upload → exact
readback → approval. Evidence: `en-name-fixes-report.json`, `en-skill-names-report.json`,
`en-descriptions-report.json`.

**Judgment calls for owner confirmation** (vi-based per directive, easily reversible):
- `Heroname.3001` Ridon → **Rydon** (vi spelling)
- `Heroname.5005` Scorpion → **Paracel** (vi codename; en "Scorpion" is semantically literal)

## 8. How to resume / monitor

```bash
export CROWDIN_PERSONAL_TOKEN='…' CROWDIN_PRODUCTION_WRITES_ENABLED=true CROWDIN_AGENT_CONFIRM=I_UNDERSTAND
node scripts/localization/update-progress.mjs          # refresh matrix from live API
tail -f data/localization/batches/vi/sweep.log          # watch a sweep
node scripts/crowdin/validate-translations.mjs --report data/localization/qa-validation-report.json
```

## Addendum 2026-12-11 (batches 128-131, HeroStory 5002/5004/5005/5007)

- Vietnamese batches 128, 129, 130, 131 each completed 50/50 through the production pipeline (technical validation, upload, readback, LQA, approval, final read). Total 200 phrases.
- HeroStory chapters 5002 (segments 2-6 + full), 5004, 5005, 5007 translated from Chinese source (English scaffold used only where proper English exists; 5004_4/_5 and 5005_2/_4 English is Chinese echo/garbled MT, translated from Chinese). Canonical vi names used: Fang (5002), Severin (5004), Paracel (5005 hero), Ricochet (5007), Zero (5001).
- Batch 128 prep also cleaned segments 3001_4, 3001_5, 4005_6 (residual Han tokens removed).
- Live API after refresh (update-progress.mjs): vi approved 7262/13229 (54.9%), translated 7286; en translated 13229/13229, approved 1013; de 719, fr 743, id 731, it 742, ja 729, ko 730, pt-PT 731, ru 303, th 299 approved. Grand total approved 14002.
- Remaining vi worklist from live approvals list (7262 stringIds fetched): batches 1-127 (5390 phrases not yet approved), 132-139 (313), singles in 146/159/179, gaps in 214-224 (179), 228-229 (35), 231-232 (47). Phrases not in any prepared batch and not approved: 0.
- S06042 SKIP found in batch 2: UI.Account.NoSession (no translation generated) - prepared translation pending insertion.
- Native-level human review: still none for any locale (OWNER ACTION REQUIRED). English HAN-defect approvals (43) and placeholder defects (5) still require owner authorization.

## Addendum 2026-12-11 (vi batches 1-40 + 132-139 completed; chain for 41-127 started)

- Vi batches 132-139, 146, 159, 179: all 50/50 via production pipeline.
- Vi batches 1-40 first pass exposed 1,256 unique UI sourceTexts with no generated translation (SKIP). All were translated and inserted into ZH_TO_VI (1,563 entries incl. batches 132-139/fixes); reruns of batches 2-40 then completed with 0 SKIPs in the rerun pass.
- 59 placeholder failures in the rerun pass (color/size tags kept as entities, duplicated {0} from gloss drafts, truncated gacha strings) were fixed in-processor and the 25 affected batches (7,10,13-16,20-24,26,27,29-35,37-40) rerun at 50/50, 0 failures.
- Live API after refresh: vi approved 9073/13229 (68.6%), up from 7262. Grand total approved 15813.
- Chain for vi batches 41-127 launched in background (log: vi-chain-d.log in tmp). Expected additional SKIP gaps to translate afterwards (UI batches), following the same collect-translate-insert-rerun loop.
- Remaining known vi gaps after 41-127: batches 214-232 approval gaps (mostly numeric identity values), plus any new SKIPs/failures from chain D.
- Native review remains OWNER ACTION REQUIRED for all locales; English HAN/placeholder defects unchanged.

## Addendum 2026-12-11 (vi chain G completed; UI chunks 1-5 + misc/herodes inserted)
- Vi approved increased to 11074/13229 (83.7%) after chain G; grand total approved 17814.
- Chain G batches completed: 1,41-44,46,103-110,121-124 at 50/50 (except batch1 49/50 with 1 pre-existing skip). Batch55 had 3 transient fetch failures; no validation/LQA failures in chain G.
- Inserted into processor during/after chain G: UI chunks 1-5 (cleaned, placeholder/tag validated), Material/MaterialDes remaining, HeroState remaining, HeroWarehouse/Enum/Heroino/Monster/MonsterSkillDes/EquipDes/Expitem/HeroTalentDes/CabinLine misc block, and HeroDes/Heroinfo block.
- Remaining vi in prepared batches after chain G refresh: 2155 phrases; batches 45,47-89 (mostly UI), 90-94,102,111-120,125-127. Categories mainly UI (1734), followed by EquipDes/CabinLine/Expitem/HeroTalentDes and smaller groups already inserted but not yet rerun.
- Next: chain H rerun all remaining batches; collect new SKIP texts, translate in chunks, insert, rerun affected batches. Native review remains OWNER ACTION REQUIRED.

## Addendum 2026-12-12 (vi chain H/I/J; one phrase left before final rerun)
- Chain H reran vi batches 45,47-92,94,102,111-114,116-120,125-127. Most batches completed 50/50 after UI chunks 1-24 and misc/herodes/short/Des insertions.
- Transient fetch failures/timeouts in chain H affected batches 82,84,87,88,114,125,126; chain I reran those seven batches at 50/50.
- After chain I, live API showed vi approved 13118/13229; remaining 111 phrases were in batches 89,90,91,92,94,102,116,117,118,120,127.
- Chain J reran those 11 batches; summaries were clean (no validation/LQA failures; some counts reflect already-approved phrases).
- Post-chain-J live API: vi approved 13228/13229. The sole remaining phrase is 2519 EquipmentReplacement in batch 118.
- Translation for 2519 was inserted into scripts/localization/process-batch.mjs and batch 118 rerun was launched in background; completion/approval for that phrase is NOT yet verified in this addendum.
- Other locales remain at earlier API counts (de 719, en 1013 approved of 13229 translated, fr 743, id 731, it 742, ja 729, ko 730, pt-PT 731, ru 303, th 299). Native review remains OWNER ACTION REQUIRED. English HAN/placeholder defects and bulk approval remain owner-gated.

## Addendum 2026-12-12 (en unapproved recheck/fix pass)
- Owner requested recheck of unapproved en translations, fixes, and approval using ZeroERA skills. New report: data/localization/EN_UNAPPROVED_RECHECK_2026-12-12.md.
- Fixed and approved 159 previously unapproved en phrases (Batch A 68, B1 17, B2 16, C1 25, C2 33), each PATCH-ed only while unapproved, readback-verified, LQA/token/digit/tag validated, approved, and approval-verified. Reports: en-unapproved-fixes-report*.json.
- vi verified complete separately: 13229/13229 approved (batch 118 final phrase 2519 approved).
- A resumable approve-only bulk script was launched for the remaining clean unapproved en set (20-phrase test 20/20). It excludes known-defect IDs and narrative queues (AvgSummary/Heroinfo/HeroStory/SubCardStory/SubCardName/CabinLine/VoiceDes/LetterTemplate/MomentPost/HeroDes/CrewLine/StarDes_/*.Comment) pending retranslation, and skips any live validation failure. Bulk approval is IN PROGRESS, not claimed complete; final proof needs a fresh approvals count after the run.
- The 43 approved HAN en defects remain untouched (out of requested unapproved scope). Native review remains OWNER ACTION REQUIRED; AI skills review is not native review.

## Addendum 2026-12-12 (en narrative queues H-P, bulk paused)
- Fixer nhanh song song (PATCH -> readback -> approve -> verify, 5 luồng) hoan tat dot 1: 745/745 ok (VoiceName con lai 263 + VoiceDes 487). VoiceName tong 504/504 da xu ly (171 + 70 + 263; 1 muc da co approval san). VoiceDes 487/487.
- Cac hang doi da dich lai + duyet den nay ngoai 159 muc dau: HeroDes 26, SubCardName 25, AvgSummary 23, Heroinfo/HeroStory/SubCardStory/LetterTemplate/MomentPost/StarDes con lai 45, CabinLine 148, CrewLine 35, PlayEventLine 147, TouchLine 50.
- Bulk approve-only tam dung o 2100 approval moi (0 loi, stringId toi da 5597) de tranh duyet nham PlayEventLine/TouchLine/VoiceName dang dich may sai nghia; se khoi chay lai sau khi dot fixer 2 (MonsterSkillName/StageName/StageDes/Material/MaterialDes/Comment, 612 muc) hoan tat.
- Hang Comment (118) da dich: 88 ngan + 30 dai (ghi chu thiet ke SdUnit, giu nguyen so lieu/P-tham so). Hang so SdUnit (~2681 dong cau truc/dinh danh) va UI ngan se di qua bulk co kiem tra ky thuat sau dot fixer 2.
- Cac ten rieng chua chuan Crowdin glossary (Oday, Kongsu/Empu, Irmie/Hermite, Esailun, Daimo) la de xuat dich tu nguon Trung, can owner/native xac nhan; khong phai native review.

## Addendum 2026-12-12 (en unapproved job verified complete)
- en: live approvals list = 13229 records covering all 13229 XLIFF units (remaining 0); progress API reports en 13228/13228 (100%). vi likewise 13228/13228 (100%).
- Fixer batches A-R3: 2649 unique approved stringIds in en-unapproved-fixes-report*.json. Bulk approve-only: test 20 + sequential 2100 (paused pre-narrative) + parallel approve-fast 7679 (0 errors). Final leftovers closed via R1 24 + R2 34 + R3 2.
- Other locales unchanged at de 719, fr 743, id 731, it 742, ja 729, ko 730, pt-PT 731, ru 303, th 299 approved (progress API). Native review remains OWNER ACTION REQUIRED for all locales; the 43 approved HAN en defects still need owner-authorized correction; rotate the Crowdin PAT.
