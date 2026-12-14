# Narrative Localization Audit

Project: Sisyphus-Deck / ScarletTide-Wiki · Crowdin 950551 · source zh-CN.
Date: 2026-12-14 · locales audited: EN, VI.
Method: mechanical audit over the source TextMap and the normalized
localization layer, plus targeted name searches. No semantic review of every
string was performed.

## 1. Corpus definition

Narrative TextMap families (36): `AvgSummary`, `AvgTitle`, `CabinLine`,
`PlayEventLine`, `CrewReply`, `CrewLine`, `HeroStory`, `TouchLine`, `VoiceDes`,
`VoiceName`, `HobbyStoryTitle`, `StageName`, `StageDes`, `Material`,
`MaterialDes`, `SubCardinfo`, `SubCardDes`, `EquipName`, `EquipDes`, `SkinName`,
`SkinDes`, `HeadDes`, `Buildings`, `Blueprintname`, `BlueprintDes`,
`BreakSting`, `Resource`, `ResourceDes`, `Expitem`, `ExpitemDes`, `Gacha`,
`Guide`, `HeroDes`, `HeroWarehouse`, `MonsterCription`, `Monstername`.

**2,950 keys**; EN present 2,865; VI present 2,949. Letters are a separate game
table: 10 source letters, EN 10 filled, VI 0 filled. Mechanical checks on the
EN letters: 6 with full-width punctuation, 1 number mismatch, 0 placeholder
mismatches, 0 Han characters; VI has no letter text to check.

Reproduce:

```bash
npm run localization:narrative-audit
# equivalent: node scripts/localization/narrative-audit.mjs
```

Report: `data/localization/narrative-audit-report.json`.

## 2. Coverage

| Family | Keys | EN | VI |
|---|---:|---:|---:|
| VoiceDes | 504 | 490 | 504 |
| VoiceName | 504 | 504 | 504 |
| PlayEventLine | 156 | 147 | 156 |
| CabinLine | 150 | 150 | 150 |
| Material | 141 | 141 | 141 |
| MaterialDes | 137 | 137 | 137 |
| StageName | 112 | 112 | 112 |
| StageDes | 111 | 110 | 111 |
| HeroStory | 83 | **33** | 83 |
| EquipName | 76 | 76 | 76 |
| Guide | 61 | 61 | 61 |
| HeroWarehouse | 59 | 57 | 59 |
| EquipDes | 58 | 58 | 58 |
| TouchLine | 53 | 50 | 53 |
| CrewReply | 47 | 47 | 47 |
| Gacha | 44 | 40 | 44 |
| HeadDes | 41 | 41 | 41 |
| BlueprintDes / Blueprintname | 39 / 39 | 39 / 39 | 39 / 39 |
| BreakSting | 39 | 38 | 39 |
| Resource / ResourceDes | 36 / 36 | 36 / 36 | 36 / 36 |
| SkinName / SkinDes | 36 / 36 | 36 / 36 | 36 / 36 |
| CrewLine | 35 | 35 | 35 |
| Expitem / ExpitemDes | 34 / 34 | 34 / 34 | 34 / 34 |
| HobbyStoryTitle | 34 | 34 | 34 |
| Buildings | 29 | 29 | 29 |
| MonsterCription | 29 | 28 | 28 |
| Monstername | 29 | 29 | 29 |
| AvgSummary / AvgTitle | 26 / 26 | 26 / 26 | 26 / 26 |
| HeroDes | 26 | 26 | 26 |
| SubCardDes / SubCardinfo | 25 / 25 | 25 / 25 | 25 / 25 |

**Biggest gap:** HeroStory EN 33/83 (50 missing, 60%). VI has one empty
narrative string and all 10 letters untranslated.

## 3. Mechanical findings

| Check | EN | VI |
|---|---:|---:|
| Present | 2,865 | 2,949 |
| Empty | 85 | 1 |
| Echo (target = source) | 0 | 0 |
| Han characters in target | 0 | 0 |
| Chinese full-width punctuation | 69 | 88 |
| `U+FFFD` | 0 | 0 |
| Placeholder multiset mismatch | 0 | 0 |
| Number multiset mismatch | 25 | 67 |

Notes:

- **Full-width punctuation** is the most common mechanical defect in both
  locales: EN `AvgSummary.2009bb` (`informed：that`), VI `Gacha.main2`
  (`Thời gian kết thúc：{0} ngày`). Fix to ASCII `:`.
- **Number mismatches** are mixed. Samples: `0能量` loses `0` in both EN and VI
  (`AvgSummary.1003ps`, `2009bb`, `2014ps`); `CabinLine.Text.3004007` adds a
  number in both; `Gacha.GachaDescription11` drops a long numeric list in EN.
  VI also has intentional number-word renderings (`một` for `1`), which are a
  style choice, not a defect, but they must be consistent.
- **Han characters:** 0 in narrative. The 20 Han-in-target strings reported in
  `vietnamese-style-profile.md` are outside this corpus (CV names, comments).
- **Placeholders:** 0 mismatches. Tags and placeholders in narrative are
  currently intact.

## 4. Name consistency

Owner decisions of 2026-12-14: `海冥` = `Heming`, `蝎` = `Paracel`,
`西维林` = `Severin`, `奥普雷` = `Opray`, `安多尼` = `Anthony`,
`皮皮` = `Piece`, `维伦白塔` = `Velen`, `齐零科技` = `Zero-Alignment`,
`厄赛仑` = `Erselun`, `领航者` = `Navigator`, `灾祸` = `Calamity`,
`骇影喵` = `Shadow of Terror`, `赤潮` = `Thủy Triều Đỏ`,
`西西弗斯号` = `Sisyphus`.

### EN

| Canonical | Variants found | Count |
|---|---|---|
| Navigator | pilot | 154 |
| Paracel | Scorpion (character references only; the creature/item keep it) | 20 total |
| Sisyphus | Siphus 6, Sivers 5, Sievers 4, Sisyvers 1, Sissiphus 1 | 17 |
| Severin | Sevilin 5, Velin/West Velin 9, Sicvelin 4, Siverin 1, Sevillin 2, Sivelin 2, Sevillein 1, Svilin 1 (exact `Severin`: 0) | 20 |
| Opray | Opule | 8 |
| Anthony | Andoni | 7 |
| Erselun | Esailun | 1 |
| Ricochet | Scratch | 1 |

`Piece` vs `Pie` is withdrawn: with a word boundary `Pie` is 0; the earlier count
matched lowercase `pie` (food) or the substring in `Piece`.

### VI

| Canonical | Variant | Count |
|---|---|---|
| Sisyphus | Sisyphos | 12 |
| Velen | Viren | 5 |
| Zero-Alignment | Qiling | 6 |
| Shadow of Terror | Miêu Cua (1 in narrative; 21 project-wide) | 1 |
| Mikololo | Mikolo | 1 |
| Thủy Triều Đỏ | triều đỏ | 1 |

### Forbidden variants

- EN: `Momo` × 33 (should be `Meow`/`Piece`), `Grugged Mod` × 1 in narrative
  (21 project-wide; should be `Shadow of Terror`), `Pilot`/`pilot` 154
  (`Pilot` 3, `pilot` 151), `Velin` 9, `Sevilin` 5, `Sicvelin` 4, `Siverin` 1,
  `Opule` 8, `Andoni` 7, `Esailun` 1.
- VI: `Viren` 5, `Qiling` 6, `Sisyphos` 12, `Mikolo` 1, `Miêu Cua` 1,
  `triều đỏ` 1. None of `Tịch Ngân`, `Yongzhou`, `Lưu Phong`, `Momo` occurs in
  the narrative corpus.

The tower is decided (`Velen`); EN `Wylenbeta` (1 string) needs a manual rewrite,
not a word swap. The QA list previously used only `G rugged Mod`, which did not
match the corpus form `Grugged Mod`; both forms are now listed in
`NAMING_CONVENTIONS.md` §6 and `LOCALIZATION_QA_RULES.md` §2.

## 5. Qualitative findings

### EN is heterogeneous

Most summaries, cabin lines and voice descriptions read as unreviewed machine
output: `AvgSummary.1001ps` (`Zhni-tech`, `the Sisyvers`), `CabinLine.Text.5001001`
(`Looker, the cloud does not look like a pepper?`). At least one hero-story
string is fully idiomatic and uses a different terminology layer:
`HeroStory.5001` (`the Navigator`, `Zero-Alignment Tech`, `Titans' Sea`,
`Red Crystals`). The EN layer must be reviewed per string; quality cannot be
assumed from coverage.

### VI is stronger but not clean

The VI corpus is mostly natural, with local defects: `năngNăng` and `không nhìn
hề thấy` (`AvgSummary.2004ps`), `ở ở` (`VoiceDes.5002`), `một một`
(`CabinLine.Text.5002001`), `Sách thượng nói` (`VoiceDes.4005`), `Mikolo`
(`AvgSummary.1007bb`).

## 6. Prioritized findings

| Priority | Finding | Action |
|---|---|---|
| P1 | EN HeroStory 50/83 missing | translate or explicitly defer |
| P1 | EN 领航者: `pilot` 154 strings | owner decided `Navigator`; sweep after review |
| P1 | EN `Momo` × 33, `Grugged Mod` × 1 (21 project-wide) | fix to `Meow`/`Piece`, `Shadow of Terror` |
| P1 | EN ship-name variants × 17 | fix to `Sisyphus` |
| P1 | VI `Sisyphos` × 12 | fix to `Sisyphus` |
| P1 | VI letters 0/10 | translate |
| P2 | EN `灾祸` scourge 8 / disaster 7 / calamity 6 | review to `Calamity` |
| P2 | EN `Severin` exact 0; 19 variant strings | sweep to `Severin` |
| P2 | EN `Opule` 8, `Andoni` 7, `Esailun` 1 | sweep to `Opray`, `Anthony`, `Erselun` |
| P2 | EN `Scorpion` for Paracel | per-string review (creature/item excluded) |
| P2 | full-width punctuation (EN 69, VI 88) | mechanical sweep |
| P3 | number mismatches, duplicated words | per-string review |

All owner decisions raised by the handoff and the audit are resolved as of
2026-12-14; the full list is in `NARRATIVE_GLOSSARY.md` §3. The decisions are not
Crowdin approvals.

Mechanical name fixes are staged as review candidates in
`data/localization/narrative-fix-candidates.json` (264 records: EN Navigator
154, EN `Momo` 33, EN ship 17, EN Severin 17, EN Opray 8, EN Anthony 7, EN
`Shadow of Terror` 1, EN `Erselun` 1, VI `Sisyphos` 12, VI `Qiling` 6, VI
`Viren` 5, VI `Mikololo` 1, VI `Shadow of Terror` 1, VI `Thủy Triều Đỏ` 1),
generated by `npm run localization:narrative-candidates`. Each record carries a
`verdict`: 267 are `safe` (the Chinese source contains the matching anchor) and
0 need `review`. Nothing is applied automatically.

## 7. Limitations

- The audit is mechanical; it does not judge whether a translation is correct.
- Counts are **strings containing** a form, not total occurrences.
- The normalized localization layer may lag behind Crowdin; the live project
  is authoritative.
- The EN high-quality hero story is treated as corpus evidence, not as proof of
  an official localization.
- No native-speaker review was performed in this audit.
