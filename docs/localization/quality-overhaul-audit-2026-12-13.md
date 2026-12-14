# Full localization quality overhaul - audit, changelog and QA report

Date: 2026-12-13
Project: Sisyphus-Deck / ScarletTide-Wiki, Crowdin 950551 (`sca-tid-zeroera`)
Production: https://sisyphus.share.zrok.io
Source language: zh-CN · 13,228-13,229 phrases · 11 target languages

This document integrates the overhaul deliverables into the existing
`docs/localization/` structure instead of duplicating them. It answers to the
brief's five requested documents: audit, changelog and QA report here; the
Vietnamese style guide and glossary in
[`vietnamese-style-guide.md`](./vietnamese-style-guide.md). The QA tool is
`scripts/localization/qa-audit.mjs` and the existing workflows
(`.github/workflows/crowdin-sync.yml`, `crowdin-agent.yml`,
`crowdin-autonomous.yml`, `qa.yml`) remain the automation entry points.

## 1. Inventory (live Crowdin API, 2026-12-13)

| Language | Translated | Approved | State |
|---|---|---|---|
| vi | 13,228 | 13,228 | complete |
| en | 13,228 | 13,228 | complete |
| de | 1,901 | 1,893 | partial |
| fr | 743 | 743 | partial |
| it | 742 | 742 | partial |
| id | 732 | 731 | partial |
| pt-PT | 732 | 731 | partial |
| ja | 730 | 729 | partial |
| ko | 730 | 730 | partial |
| ru | 303 | 303 | minimal |
| th | 300 | 299 | minimal |

Content groups in the project: UI/system labels, character profiles and
stories, skills, equipment, items, story/dialogue, game-table metadata, design
comments. The source inventory is `data/source/` (textmap + game tables).

## 2. Findings by severity

### P0 - wrong meaning that breaks gameplay
- None confirmed in VI/EN after this pass. Placeholder multiset checks are clean
  in both live locales.

### P1 - untranslated content marked as translated
- **All non-VI/EN locales**: the existing "translations" are largely Chinese
  source echoes. Sampled exports show 81% of de-DE entries still contain Han
  (9,054 of 11,110), and roughly 65% for fr/id/it; their approvals mark these as
  done. This is a systemic pipeline artefact, not a few bad strings.
- VI before this pass: 243 AI strings were half-untranslated (only `：` had been
  converted to `:`), approved by the batch pipeline. **Fixed.**
- EN before this pass: 43 approved strings still contained Chinese. **Fixed.**

### P2 - machine-translation style, garbled text
- VI: a large share of the machine sweep output is grammatically rough even
  where mechanically valid (duplicated number fragments, mixed fragments,
  literal Chinese structure). The mechanically detectable classes were repaired;
  full semantic rewriting of 13k strings was not possible in one pass and
  remains a documented backlog.
- DE/FR/ID/IT/JA/KO/PT/RU/TH: not reviewed semantically; existing text is mostly
  untranslated.

### P3 - consistency, punctuation, formatting
- VI: 86 AI entries differ only in newline/edge whitespace; ~270 duplicated
  number artefacts remain.
- VI: 17 owner entries still contain Chinese: 14 CV voice-actor credits (proper
  names) and 3 design comments (`3.Comment`, `42.Comment`).

## 3. What was corrected (changelog)

VI, applied live on Crowdin via the API:
- 242 half-untranslated strings fully translated (PE in the previous note), plus
  1 (UI.Abyss.Act.Env) in an earlier batch: **243**.
- 8 corrupted number strings, 1 truncated rules text, 2 wrong-semantics strings
  ("first time" vs "each time"), 2 insurance descriptions.
- 3 owner entries: `CV.3005`, `CV.5005`, `MaterialDes.265006` (CV names aligned
  with their source; `AXE汐痕` -> `AXE Vết Triều`).
- All edits were in-place `replace` operations: **13,229 approvals remain**, 0
  unapproved.

EN, applied live on Crowdin:
- 43 approved strings that still contained Chinese were fully retranslated
  (HeroStory chapters, letters, SDeck/TDGame rules, SdUnit comments) and the 4
  HTML-escaped tag strings restored to real `<b>`/`<color>` tags.
- Result: 0 Han leftovers, 0 placeholder mismatches; 13,229 approvals.

Repository:
- `data/crowdin/{vi,vi-VN,en,en-US}` exports patched with the corrected values.
- `data/normalized` rebuilt (`npm run data:build`) and validated
  (`npm run data:validate`).
- Deployed to production: `origin/main` commits `ebd683c`, `ac0c2c3`,
  `ec43e3f`; the auto-deploy pipeline built, health-checked and promoted
  `ec43e3f`.

## 4. Automated QA (mechanical, evidence-based)

Tool: `node scripts/localization/qa-audit.mjs` (offline over the committed
exports; report written to `data/localization/qa-audit-report.json`).
Latest run:

```
locale   files  entries  han  placeholder  numbers  empty  echo  bracket  dupTargets
de-DE    6/6    11110    9054 9            90       0      9257  3        60
en       6/6    10843    0    5            311      3      645   22       153
en-US    6/6    10843    0    5            311      3      645   22       153
vi       6/6    2180     19   4            432      570    170   0        18
vi-VN    6/6    2180     19   4            432      570    170   0        18
```

Notes: these are export-level numbers and differ from live Crowdin (the
committed exports are older than the live project). `echo` counts target equal
to source; `han` counts targets containing Chinese; `numbers` counts multiset
differences (many are benign Chinese-numeral-to-digit renderings).

## 5. Quality scorecard (honest)

Scores are evidence-based, not model self-assessment. A metric is only PASS
when a check backs it; native review is never claimed.

| Locale | Accuracy | Fluency | Terminology | Formatting | Completeness | Verdict |
|---|---|---|---|---|---|---|
| vi | mechanical PASS; semantic SPOT-CHECKED | edited in this pass, native review pending | proposed glossary, native confirmation pending | PASS (0 placeholder mismatches live) | PASS (100% translated) | usable, needs native review |
| en | mechanical PASS; 43 strings rewritten | rewritten in this pass | project names reused | PASS (0 placeholder mismatches live) | PASS | usable, needs native review |
| de, fr, it, id, pt-PT, ja, ko | NOT VERIFIED | NOT VERIFIED | none | placeholder errors present in exports | ~5% translated | do not treat as localized |
| ru, th | NOT VERIFIED | NOT VERIFIED | none | not checked | ~2% translated | do not treat as localized |

No language is declared 100% quality. VI/EN are complete in coverage and pass
mechanical QA; the other nine are incomplete and not professionally reviewed.

## 6. Remaining backlog

1. Translate the nine partial locales (about 9.5k strings each) with a reviewed
   batch pipeline, then run `qa-audit.mjs --strict` before approving.
2. VI semantic copy-edit of the remaining machine-style entries (backlog in
   `data/localization/VI_RECHECK_2026-12-13.md`).
3. Native review of VI and EN (OWNER ACTION REQUIRED).
4. Fix the placeholder defects in de/fr/it exports (9/9/7 in the audit).
5. Decide the fate of the 14 CV names and 3 comments left in Chinese.

## 7. Production QA

- Auto-deploy status: deployed SHA `ec43e3f`, `upToDate=true`,
  `localProductionHttp=200`, last health check pass.
- Public URL `https://sisyphus.share.zrok.io`: HTTP 200 after the zrok share was
  restarted.
- Rendered-content checks: see section 8 below.

## 8. Production verification evidence

Verified 2026-12-13 against the live deployment:

| Check | Result |
|---|---|
| `/`, `/characters`, `/database`, `/story` on `127.0.0.1:3001` | HTTP 200 |
| same routes on `https://sisyphus.share.zrok.io` | HTTP 200 |
| public vs local page bytes | identical (sha256 per route, both sides) |
| rendered VI content on `/`, `/characters`, `/database` | `Người Dẫn Lối`, `Sát Thương Vật Lý`, `Vết Triều`, `Tổng quan`, `Tiếng Việt` present |
| auto-deploy status | `deployedSha=originMainSha=ec43e3f`, `upToDate=true`, `localProductionHttp=200`, health pass |

Earlier transient 502/timeout responses were the zrok share process dying during the
deploy churn; the share was restarted and the route checks above passed afterwards.
No browser screenshot is available on this headless host; the HTML evidence above
is the substitute.

