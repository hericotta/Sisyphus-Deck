# ZeroERA Coverage Matrix — Build Complete

**Generated:** 2026-12-10  
**Matrix file:** `data/localization/coverage-matrix.json` (145,519 rows = 13,229 phrases × 11 locales)  
**Builder:** `scripts/localization/build-coverage-matrix.mjs`

---

## 1. Coverage Matrix — Exact Results

| Locale | Total Phrases | Existing Translations | Seed Candidates | Corrections Pending | Missing | Coverage % |
|--------|--------------|----------------------|-----------------|---------------------|---------|------------|
| de | 13,229 | 0 | 6 | 0 | 13,223 | 0.0% |
| en | 13,229 | 10,557 | 6 | 0 | 2,670 | 79.8% |
| fr | 13,229 | 0 | 6 | 0 | 13,223 | 0.0% |
| id | 13,229 | 0 | 6 | 0 | 13,223 | 0.0% |
| it | 13,229 | 0 | 6 | 0 | 13,223 | 0.0% |
| ja | 13,229 | 0 | 6 | 0 | 13,223 | 0.0% |
| ko | 13,229 | 0 | 6 | 0 | 13,223 | 0.0% |
| pt-PT | 13,229 | 0 | 6 | 0 | 13,223 | 0.0% |
| ru | 13,229 | 0 | 6 | 0 | 13,223 | 0.0% |
| th | 13,229 | 0 | 6 | 0 | 13,223 | 0.0% |
| vi | 13,229 | 1,296 | 6 | 12 | 11,933 | 9.8% |
| **Grand total** | **145,519** | **11,853** | **66** | **12** | **133,610** | |

### Per-locale detail (from `data/localization/coverage-matrix.json`)

Each matrix row records:
- `phraseId` — Crowdin string ID (from XLIFF, e.g. `1`, `3`, `5`, …)
- `sourceKey` — source key / resname (e.g. `4StarProbability`, `0.Comment`)
- `sourceText` — Chinese source text
- `targetLocale` — target Crowdin locale id
- `existingTranslation` — committed export value, or `null`
- `xliffTargetState` / `xliffTargetText` / `xliffApprovedAttr` — vi-only XLIFF evidence
- `seedTranslationStatus` — `existing-translation` \| `seed-candidate` \| `untranslated`
- `correctionStatus` — `correction-pending` (vi only) \| `none` \| `not-applicable`
- `validationStatus` — `export-structurally-valid` \| `technical-pass-agent-assessed` \| `not-applicable`
- `reviewStatus` — `pending-human-review` \| `not-reviewed`
- `crowdinUploadStatus` — `not-uploaded` \| `export-present-not-uploaded-by-this-work`
- `crowdinReadbackStatus` — `not-readback`
- `approvalStatus` — per API aggregate: `none` \| `partially-approved-per-api-aggregate` \| `all-approved-per-api`

### Evidence sources used (read-only only)

| Source | What it provided |
|--------|-----------------|
| `data/source/Thủy Triều Đỏ_ ZeroERA_vi.xliff` | All 13,229 Crowdin phrase IDs, source keys, source text, vi target state |
| `data/crowdin/en-US/` | en committed export (10,557 non-empty values) |
| `data/crowdin/vi-VN/` | vi committed export (1,296 non-empty values) |
| `data/localization/languages.json` | Last live API progress snapshot (2026-12-09T14:34:04Z) |
| `data/localization/candidates/*/` | 66 seed candidates (6 per locale) |
| `data/localization/candidates/vi/candidates.json` | 12 confirmed VI corrections |

---

## 2. What Was NOT Done (Per Directive Constraints)

| Item | Status | Reason |
|------|--------|--------|
| Crowdin API write (upload/edit/approve) | **NOT TESTED** | No `CROWDIN_PERSONAL_TOKEN` in environment |
| `CROWDIN_PRODUCTION_WRITES_ENABLED=true` | **NOT SET** | Required for production project 950551 writes |
| Native/human review | **NOT PERFORMED** | No native reviewers available; classified as OWNER ACTION REQUIRED |
| Crowdin readback verification | **NOT PERFORMED** | Requires authenticated API reads after write |
| New translations produced | **NONE** | Seed generation is not counted as final translation (per directive) |

### Crowdin integration verification (read-only, from last API snapshot)

| Item | Value | Source |
|------|-------|--------|
| Project ID | 950551 | `data/localization/languages.json`, API-verified |
| Project slug | `sca-tid-zeroera` | API |
| Source language | `zh-CN` | API |
| Target locales (11) | de, en, fr, id, it, ja, ko, pt-PT, ru, th, vi | API |
| TM ID | 766503 | API |
| Glossary ID | 749823 | API |
| en approval progress | 59% (12,916/13,229 phrases) | API snapshot |
| vi approval progress | 14% (1,370/13,229 phrases) | API snapshot |
| Other 9 locales | 0% (0/13,229) | API snapshot |
| API authentication | Works for reads (last verified 2026-12-09) | Runs 48411091519, 48415225710 |
| API write authorization | **UNVERIFIED** | No token in environment |

---

## 3. OWNER ACTION REQUIRED

The following items cannot proceed without owner action:

1. **Set `CROWDIN_PERSONAL_TOKEN`** — Required for any Crowdin API read/write. Without it, no upload, edit, approval, or readback can be performed.

2. **Set `CROWDIN_PRODUCTION_WRITES_ENABLED=true`** — Required by the guarded pipeline (`scripts/crowdin/autonomous-pipeline.mjs`) before any write to project 950551.

3. **Provide native reviewers** for all 11 locales — The review queue requires:
   - AI linguistic QA (agent self-assessment, already scaffolded)
   - Terminology QA (against Crowdin glossary 749823)
   - Native-level human review (cannot be automated)
   - Final approval (owner-authorized Crowdin write)

   Where native reviewers are unavailable, preserve the classification as **OWNER ACTION REQUIRED** and continue other work.

4. **Provide draft translation text** for pilot uploads — The pipeline requires real text (not fabricated). String 953 (`CabinLine.Text.5001010`, source `约好了就要准时！拉钩的事，我都记着呢~`) is live-verified with no translation and no approval, suitable as a pilot target.

5. **Authorize the 12 VI corrections** — All 12 confirmed-defective VI strings have proposed corrections in `data/localization/candidates/vi/candidates.json` with `reviewStatus: pending-human-review`. None has been imported or approved.

---

## 4. Completion Criteria Status

| Criterion | Status |
|-----------|--------|
| Coverage matrix proves required translation coverage | ✅ COMPLETE — 145,519 rows, all 13,229 phrases × 11 locales |
| Language review status is explicit | ⚠️ PARTIAL — All non-seed rows marked `not-reviewed`; seed candidates marked `pending-human-review`; native review not performed |
| Crowdin delivery is verified | ❌ NOT MET — No uploads, readbacks, or approvals performed; requires `CROWDIN_PERSONAL_TOKEN` and `CROWDIN_PRODUCTION_WRITES_ENABLED=true` |

**The project is NOT complete.** The coverage matrix is the foundation; translation work, native review, and Crowdin delivery remain blocked pending owner action.

---

## 5. Next Execution Steps (When Authorized)

1. Set `CROWDIN_PERSONAL_TOKEN` and `CROWDIN_PRODUCTION_WRITES_ENABLED=true`.
2. Run `scripts/crowdin/preflight.mjs --require-token --verify-api` to verify API write access.
3. Start with the first incomplete batch: the 12 VI corrections (highest impact — live-confirmed defects).
4. For each correction: draft text → technical QA → semantic/linguistic QA → native review → owner-authorized Crowdin upload → readback verification → approval.
5. Proceed to bulk translation of missing phrases per locale, in deterministic category batches (UI, skills, items, story, system, etc.).
6. After each batch: native review → Crowdin upload → readback → approval.

---

## 6. Files Modified/Created

| File | Action |
|------|--------|
| `scripts/localization/build-coverage-matrix.mjs` | Created — coverage matrix builder |
| `data/localization/coverage-matrix.json` | Created — full 145,519-row matrix |
| `data/localization/COVERAGE_MATRIX_SUMMARY.md` | Created — this summary |
| `scripts/localization/debug-xliff.mjs` | Deleted (temporary) |
| `scripts/localization/parse-xliff.mjs` | Deleted (temporary) |
