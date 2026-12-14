# Narrative Glossary

Project: Sisyphus-Deck / ScarletTide-Wiki · Crowdin 950551 · source zh-CN.
Scope: lore, factions, places, ranks, kinship, onomatopoeia and recurring
narrative terms for EN and VI.

## 1. Status model

| Status | Meaning |
|---|---|
| `approved` | Present in the Crowdin glossary (749823) with an entry id. **None is claimed here.** |
| `observed` | Used repeatedly in the corpus; evidence counted |
| `proposed` | Recommended here, not approved |
| `conflict` | Two or more forms compete; owner decision required |
| `owner-decided` | The owner chose the form on the date cited; not a Crowdin approval |
| `forbidden` | Must not be used; listed with the replacement |
| `pending` | No confident rendering; keep the source and escalate |

The Crowdin glossary is the approval store. This file is evidence and
proposal, never approval (`docs/localization/intelligence/terminology-governance.md`).
Verified via the Crowdin MCP on 2026-12-14: glossary 749823 exists, is assigned
to project 950551 and contains **0 terms**, so no narrative term is approved.
Counts are strings containing the form, not total occurrences. Lore terms in
§2 are counted across the whole TextMap (strings containing the Chinese term);
names in §3 and forbidden variants in §6 are narrative-scoped unless marked
project-wide. Sources: `scripts/localization/narrative-audit.mjs` and the
TextMap corpus.

## 2. Core lore terms

| zh-CN | EN | VI | Status | Evidence |
|---|---|---|---|---|
| 领航者 | `Navigator` | `Người Dẫn Lối` | `[owner-decided]` | owner 2026-12-14; EN had `pilot` 154 narrative strings (261 project-wide) to sweep; VI 320/321; source also uses `领航员` once (`BreakSting.dialog3004001`) |
| 赤晶 | `Red Crystal` / `crystal` | `Tinh Thể Đỏ` | `[conflict]` EN; `[observed]` VI | EN crystal 33; VI 35/41 |
| 灾祸 | `Calamity` | `tai họa` | `[owner-decided]` EN; `[observed]` VI | owner 2026-12-14; EN corpus scourge 8, disaster 7, calamity 6; VI 38/40 |
| 失序者 | `Outlier` | `Kẻ Dị Biệt` | `[owner-decided]` | owner 2026-12-14 (EN `Outlier`, VI `Kẻ Dị Biệt`); EN corpus disorder(s) 10, anomaly 2; VI `Kẻ Mất Trật Tự` 12 in the local export, `Kẻ Mất Thứ Tự` 1 fixed on Crowdin |
| 失序能力 | `disorderly capability` | `Năng Lực Dị Biệt` | `[proposed]` | EN 1; VI 4 |
| 巨神海 | `Titans' Sea` / `giant Sea` | `Biển Titans` | `[conflict]` EN; `[observed]` VI | EN Titans 2, giant Sea 2; VI 4 |
| 诺瓦帝国 | `Nova Empire` | `Đế quốc Nova` | `[observed]` | EN 11; VI 25 |
| 齐零科技 | `Zero-Alignment` | `Zero-Alignment` (often `Tập đoàn Zero-Alignment`) | `[owner-decided]` | owner 2026-12-14; EN 8 vs `zero technology` 7; VI 23 vs `Qiling` 16 |
| 西西弗斯号 | `Sisyphus` | `Sisyphus` | `[owner-decided]` | owner 2026-12-14; `tàu Sisyphus` allowed as a descriptive phrase; EN 13 plus 5 variants; VI 43 plus `Sisyphos` 12 |
| 赤潮 | `Red Tide` | `Thủy Triều Đỏ` | `[owner-decided]` VI; `[observed]` EN | owner 2026-12-14; EN 6; VI `triều đỏ` 15 vs `Thủy Triều Đỏ` 5 |
| 0能量 | `0 energy` / `power of zero` | `Năng lượng Zero` / `Năng Lượng Số Không` | `[conflict]` | 5 source strings; EN 2/1, VI 2/1 |
| 汐痕 | `Tidemark` | `Vết Triều` | `[observed]` | 149 source strings |
| 骇影喵 | `Shadow of Terror` | `Shadow of Terror` | `[owner-decided]` | owner 2026-12-14; EN `Grugged Mod` 1 in narrative (21 project-wide); VI `Hài Ảnh Miêu` 18, `Miêu Cua` 21 |
| 深渊 | `Abyss` / `Deep` | `Vực Thẳm` | `[conflict]` EN; `[observed]` VI | EN 16/7; VI 31/32 |
| 共鸣 | `Resonance` | `Cộng Hưởng` | `[observed]` | EN 33, plus `resonate` 2 and `Pooling` 1; VI 46 |
| 维伦白塔 | `Velen White Tower` | `Bạch Tháp Velen` | `[owner-decided]` | owner 2026-12-14; VI `Viren` 5 and EN `Wylenbeta` 1 to sweep |
| 兰卡斯特家 | `House Lancaster` | `Nhà Lancaster` | `[observed]` | VI 8 |
| 维多利亚 | `Victoria` | `Victoria` | `[observed]` | - |
| 阿特拉斯 | `Atlas` | `Atlas` | `[observed]` | - |
| 科林斯港口 | `Corinthus Port` | `cảng Corinthus` | `[observed]` | - |
| 舰桥 | `bridge` | `cầu hạm` | `[observed]` | VI has a glued defect `Cầu hạmCầu` in `UI.BoardBg.Name.1` |

## 3. Name decisions and remaining conflicts

The full name registry is `NAMING_CONVENTIONS.md`. Only entries with narrative
evidence are repeated here.

**Owner decisions of 2026-12-14:** `海冥` = `Heming`; `蝎` = `Paracel`;
`西维林` = `Severin`; `奥普雷` = `Opray`; `安多尼` = `Anthony`; `皮皮` =
`Piece`; `维伦白塔` = `Velen`; `齐零科技` = `Zero-Alignment`; `厄赛仑` =
`Erselun`; `领航者` = `Navigator` (EN); `灾祸` = `Calamity` (EN);
`骇影喵` = `Shadow of Terror`; `赤潮` = `Thủy Triều Đỏ` (VI);
`西西弗斯号` = `Sisyphus` (VI default).

| zh-CN | Decided | Corpus form to sweep | Count | Status |
|---|---|---|---|---|
| 海冥 | `Heming` | EN `Miniter` | 3 project-wide | owner-decided |
| 领航者 | `Navigator` | EN `pilot` | 154 | owner-decided |
| 骇影喵 | `Shadow of Terror` | EN `Grugged Mod`; VI `Hài Ảnh Miêu`, `Miêu Cua` | 1 / 18 / 21 | owner-decided |
| 赤潮 | `Thủy Triều Đỏ` | VI `triều đỏ` | 15 | owner-decided |
| 厄赛仑 | `Erselun` | EN/VI `Esailun` | 0 | owner-decided |
| 米可洛洛 | `Mikololo` | VI `Mikolo` | 1 | fix |
| 西西弗斯号 | `Sisyphus` | VI `Sisyphos` | 12 | fix |

EN conflicts after the decisions: `Paracel` still competes with `Scorpion` in
20 strings, but `Scorpion` is also the scorpion creature and the scorpion-tail
item - rename only character references. `Severin` has 0 exact occurrences and
is written `Sevilin` 5, `Velin`/`West Velin` 9, `Sicvelin` 4, `Siverin` 1,
`Sevillin` 2, `Sivelin` 2, `Sevillein` 1, `Svilin` 1.
`Sisyphus` has 17 variant strings. `Ricochet` has `Scratch` 1. `Piece` has no
`Pie` variant with a word boundary - the earlier `Pie` count was a substring of
`Piece`/`pie` (food) and is withdrawn.

## 4. Ranks, kinship and honorifics

See `CULTURAL_ADAPTATION_GUIDE.md` §3–4 and `PRONOUNS_AND_HONORIFICS.md`.

| zh-CN | EN | VI | Note |
|---|---|---|---|
| 领航者 | Navigator | Người Dẫn Lối | player role (owner decision) |
| 大人 | my lord / sir | đại nhân | rank |
| 前辈 | senior | tiền bối | mentor |
| 少爷 | young master | thiếu gia | Severin |
| 大爷 | yours truly | đại gia | Ricochet |
| 发小 | childhood friend | bạn thuở nhỏ | Opray |
| 养母 | adoptive mother | mẹ nuôi | Heming |
| 妹妹 | younger sister | em gái | Opray |

## 5. Onomatopoeia and interjections

| zh | EN | VI | Note |
|---|---|---|---|
| 喵 | meow | meo | Piece; `Momo` forbidden |
| 哈欠 | (yawn) | (ngáp) | parenthetical |
| 砰 | bang | bùm | impact |
| 哼 | humph / hmph | hừ | proud |
| 呵 | heh | khà / hì | dry laugh |
| 哎呀 | oh no / oops | ôi chao / ối | surprise |
| 哇 | wow | oa | excitement |
| 唔 | mm / hmm | ừm | thinking |
| 诶 | hey / huh | này / hả | attention |

Do not invent an interjection the source does not have; do not delete one that
carries a beat.

## 6. Forbidden variants

From `NAMING_CONVENTIONS.md` §6 and the corpus audit:

| Forbidden | Locale | Replacement | Evidence |
|---|---|---|---|
| `Tịch Ngân` | VI | `Vết Triều` | 0 in narrative; still forbidden |
| `Yongzhou` | VI | `Oday` | 0 in narrative |
| `Lưu Phong` | VI | `Liufeng` | 0 in narrative |
| `Pilot`, `pilot` | EN, VI | `Navigator` / `Người Dẫn Lối` | EN 154, VI 0 |
| `Momo` | EN, VI | `Meow` / `meo` (Piece's meow), `Piece` | EN 33 |
| `G rugged Mod` / `Grugged Mod` / `Shadowcat` | EN, VI | `Shadow of Terror` | 1 narrative, 21 project-wide |
| `Hài Ảnh Miêu`, `Miêu Cua` | VI | `Shadow of Terror` | 18 / 21 |
| `Mikolo` | VI | `Mikololo` | 1 |
| `Sisyphos` | VI | `Sisyphus` | 12 |
| `Haiming` | EN, VI | `Heming` | owner decision 2026-12-14 |
| `Miniter` | EN | `Heming` | 3 project-wide |
| `Viren` | VI | `Velen` | 5 |
| `Qiling` | VI, EN | `Zero-Alignment` | 6 in narrative |
| `Esailun` | EN, VI | `Erselun` | 0 in narrative |
| `triều đỏ` | VI | `Thủy Triều Đỏ` | 15 |
| `Velin`, `West Velin` | EN | `Severin` (character) / `Velen` (tower) | 9 |
| `Sevilin`, `Sicvelin`, `Siverin` | EN | `Severin` | 10 |
| `Opule` | EN | `Opray` | 8 |
| `Andoni` | EN | `Anthony` | 7 |

`Scourge` and `Disaster` are not hard bans: the owner chose `Calamity` for 灾祸,
but the words can be generic elsewhere. Review each occurrence before sweeping
(EN corpus: scourge 8, disaster 7, calamity 6).

## 7. Adding or changing a term

1. Search the corpus and the Crowdin glossary.
2. Record evidence: source key, EN, VI, count.
3. Choose a status: `observed`, `proposed` or `conflict`; `owner-decided`
   only when the owner actually chose the form; never `approved`.
4. Add the row here and, for names, in `NAMING_CONVENTIONS.md`.
5. If a form is rejected, add it to §6 and to the QA rules.
6. Owner review and a separate Crowdin glossary write are required for
   approval.

## 8. Open decisions for the owner

**None.** All decisions raised by the handoff and by the audit were resolved by
the owner on 2026-12-14: `Heming`, `Velen`, `Zero-Alignment`, `Paracel`,
`Severin`, `Opray`, `Anthony`, `Piece`; then `Navigator`, `Calamity`,
`Shadow of Terror`, `Thủy Triều Đỏ`, `Sisyphus`, `Erselun`.

The decisions are not Crowdin approvals: glossary 749823 still has 0 terms.
Applying them to the corpus requires the authorized review workflow.
