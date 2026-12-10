# ZeroERA — Data Architecture & Localization Integrity Audit (Phase 3)

Generated: 2026-12-10 · Read-only. No source file, source table or translation file was modified.
Evidence: `npm run data:validate`, a full `npm run data:build` (determinism check), and direct
inspection of `data/normalized/*.json` + `scripts/build-data.mjs`.

---

## Summary

| # | Severity | Finding |
|---|---|---|
| D-1 | **P2** | `README.md` localization policy lists four layers but the pipeline has **six**: the undocumented **legacy VI TextMap** layer supplies **8,187 of 10,237** Vietnamese keys (80%). The data itself is hash-verified; the documentation is wrong. |
| D-2 | P2 | `README.md`/`PROGRESS.md` translation counts are stale (1,164 Crowdin / 203 reuse / "2,036 usable" vs current 1,172 / 209 / 10,237). |
| D-3 | P3 | 5 VI values still contain Han characters: 3 are legitimate Chinese voice-actor names (`CV.*`), 2 are translation defects (`BlueprintDes.30023` keeps the Chinese source prefix; `MaterialDes.265006` mixes `AXE汐痕`). |
| D-4 | P3 | 4 XLIFF keys conflict with the TextMap source text and are correctly excluded from VI import rather than guessed. |
| D-5 | P3 | Known source gaps: 528 story records without VI, 9 unresolved `Stage.MonsterPreview`, 2 unresolved `Drop.DropPoolIds` (Rust validator), 5 empty tables. |
| D-6 | P3 | Item IDs are not globally unique; identity is `(id, type)` and source-item identity is `(table, id)`. Documented and handled. |
| D-7 | P3 | `data/normalized/` is gitignored, so every clean checkout must run `npm run data:build` first (the loader raises a clear error otherwise). |

Every one of the ten required invariants **passes** with the caveats noted below.

---

## 1. Invariant verification

| # | Invariant | Verdict | Evidence |
|---|---|---|---|
| 1 | Source IDs remain stable | **PASS** | Normalized records keep `id` and `provenance.originalId` (e.g. character `3001` ← `Hero` id 3001; story `1` ← `AvgConfig` id 1). Item identity is explicitly `(id, type)`. `data:validate` checks entity identities and internal links. |
| 2 | Original source language immutable | **PASS** | `zh` always comes from the TextMap (`zhMap`); source files are hash-verified (`data/source/SHA256SUMS`, `data/secondary/SHA256SUMS`) and the build writes **only** `data/normalized/`. `data:validate`: 5 primary + 3 secondary files verified. |
| 3 | Translation layers independent | **PASS** | `scripts/build-data.mjs` applies precedence once per key and records `viSource`: Crowdin → secondary text → exact Crowdin reuse → legacy TextMap → exact legacy reuse → Chinese fallback. A lower layer is only consulted when the previous one is absent. Sources in the current build: Crowdin 1,172 · legacy 8,187 · reuse-crowdin 209 · secondary 669. |
| 4 | Locale fallback correct | **PASS** | `t()` falls back locale → en → vi → localized generic, never the raw key (`src/lib/i18n.ts:1886-1895`). Locale cookie is validated against the Crowdin-driven registry; default is `vi` (`hooks.server.ts:7-8`, `languages.ts:108-118`). QA locale tests (vi/en/zh/invalid) passed. |
| 5 | Missing ≠ untranslated source | **PASS** | Missing VI is stored as `vi: null` (not a copy of Chinese) and the UI shows the Chinese with a `ZH` fallback badge. Untranslated XLIFF targets were rejected (`targetEqualsSource` 12,042; `untranslatedValues` en 175, vi 41). No `en` value contains Han characters (0/10,102). |
| 6 | Normalization deterministic | **PASS (measured)** | Rebuilt the full pipeline: SHA-256 over all 15 content files is identical before/after (`31d31b43…1719`). Only `meta.json` differs, because it stores `generatedAt`. Build: 5 s. |
| 7 | Duplicate keys detected | **PASS** | TextMap duplicate keys are counted and reported (`duplicateKeys: 4`, `duplicateExtraUnits: 4`); 4 whitespace-collision keys and 4 conflicts are warned. `data:validate` checks duplicate IDs and links. |
| 8 | Provenance traceable | **PASS** | Each record carries `provenance { sourceFile, sourceTable, originalId, row? }`; each localized value has `viSource`/`enSource`; `localization.json` records per-key sources, corrections and the language registry. |
| 9 | Generated data reproducible | **PASS** | `npm run data:build` reproduces 16 files / 19.78 MB from hash-verified inputs in 5 s; output is byte-identical (see 6). |
| 10 | Localization updates don't break components | **PASS (with caveat)** | Dictionary keys are typed (`TranslationKey`), missing keys degrade safely, and the full QA suite passes across vi/zh/en. Caveat: there is no per-route × per-locale exhaustive automated check; QA exercises 5 locale scenarios. |

## 2. Data pipeline map

```
data/source/game-tables/*.json (156 tables, SHA256SUMS)
data/source/StringCn_zh-Hans.textmap.json ─┬─▶ zhMap
data/source/*.xliff (Crowdin export) ──────┤
data/crowdin/<locale>/*.json (synced) ─────┼─▶ viMap / enMap (+ per-key source)
data/secondary/game_items*.json ───────────┤
data/secondary/legacy-dist-v30/StringVi_Master.json ─┘
                                   │
                    scripts/build-data.mjs (5 s)
                                   ▼
        data/normalized/*.json (16 files, 19.78 MB, gitignored)
                                   │
                     src/lib/server/data.ts (parse-once cache)
                                   ▼
                routes/loaders → components → localized UI
```

No large dataset is duplicated: source tables stay in `data/source`, normalized data is generated once, and the frontend consumes only loader output.

## 3. Dataset inventory (`data/normalized/`, generated)

| File | Bytes | Records |
|---|---:|---|
| `characters.json` | 5,296,137 | 22 |
| `enemies.json` | 3,201,968 | 59 |
| `localization.json` | 3,162,716 | 10,237 VI / 10,102 EN entries |
| `story.json` | 2,351,372 | 1,214 |
| `tidemarks.json` | 1,966,411 | 20 |
| `search-index.json` | 1,595,173 | 2,573 docs |
| `skills.json` | 716,312 | 278 |
| `source-items.json` | 552,279 | 296 |
| `drops.json` | 543,428 | 168 |
| `items.json` | 478,537 | 382 |
| `stages.json` | 449,251 | 108 |
| `recipes.json` | 187,305 | 72 |
| `equipment.json` | 139,326 | 54 |
| `tables-index.json` | 70,130 | 156 tables |
| `buffs.json` | 19,617 | 8 |
| `meta.json` | 13,150 | counts, warnings, registry |

Total 19.78 MB. Counts match `README.md` (156 tables / 14,286 records; 22 characters; 1,214 story; 2,573 search docs).

## 4. Localization integrity details

Current build (`data/normalized/localization.json` → `stats.vi`):

- `zhRawKeys` 10,396 · `matchedKeys` 10,391 · `unmatchedKeys` 5
- `usableKeys` **10,237** · `missingKeys` 159
- VI sources: Crowdin 1,172 · legacy-dist-v30 8,187 · reuse-crowdin 209 · secondary 669
- EN sources: Crowdin 10,098 · hero-name 1 · secondary 3
- 60 canonical name corrections (`Lưu Phong → Liufeng` ×52, `Yongzhou → Oday` ×8), recorded, source files untouched
- Conflicts excluded (not guessed): `DesIgna_Attack_1`, `DesServal_Ultimate_1`, `NameIgna_Attack_1`, `NameServal_Ultimate_1`

### Translation-content defects (D-3)

| Key | Value excerpt | Source | Assessment |
|---|---|---|---|
| `CV.3005` / `CV.5004` / `CV.5005` | Chinese voice-actor names | crowdin | **Legitimate** — proper names |
| `BlueprintDes.30023` | Chinese source prefixed before the VI translation | crowdin | Translation defect (untranslated prefix left in) |
| `MaterialDes.265006` | `…cho AXE汐痕.` | crowdin | Mixed ZH token in VI |

These are translation-quality issues in the human/Crowdin source, not pipeline bugs. Recommended: report to translators; do not auto-rewrite.

## 5. Warnings (current `data:validate` output)

1. 528 story records have no Vietnamese text in any supplied source (Chinese shown; known source gap).
2. 9 `Stage.MonsterPreview` references are unresolved (known source gap; the Rust validator also reports 3 unresolved `Drop.DropPoolIds`).

Both are pre-existing, documented, and correctly surfaced rather than hidden.

## 6. Documentation drift to correct

| Document | Statement | Reality | Action |
|---|---|---|---|
| `README.md` §Localization policy | 4 priority layers | 6 layers, including a legacy layer with 80% of VI | Document the full precedence |
| `README.md` | 1,164 Crowdin / 203 reuse | 1,172 / 209 | Refresh |
| `PROGRESS.md` Phase 2 | "2,036 / 10,391 usable" | 10,237 / 10,396 | Historical entry; add a current note rather than rewrite history |
| `README.md` | References `docs/ASSET_AUDIT_AND_REPAIR.md`, `docs/asset-manifest.json`, `docs/asset-derivatives.json` | Absent from this repository | Note as missing or restore |
| `README.md` | "nothing has been pushed" | `origin` exists; `main` = `22f6d2d` | Correct |

## 7. Prioritized recommendations

1. **D-1/D-2**: correct the localization documentation (no code change). High clarity value, zero risk.
2. **D-3**: feed the two defective VI strings back to the translation workflow.
3. **D-5**: keep surfacing the warnings; resolve only with new source data.
4. Do **not** move, rename or deduplicate data files: every consumer is accounted for and the paths are part of the documented workflow.

---

## Verification

Commands: `npm run data:validate` (passed, 2 warnings), `npm run data:build` twice with SHA-256 comparison (identical), `node -e` inspections of `meta.json`, `localization.json`, `tables-index.json`, sample `characters.json`/`story.json` provenance, and `grep -n` over `scripts/build-data.mjs` for the precedence chain.
