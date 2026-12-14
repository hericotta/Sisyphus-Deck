# Naming Conventions & Registry

Project: Sisyphus-Deck / ScarletTide-Wiki · Crowdin 950551
Applies to: EN and VI narrative, combat and UI text.

## 1. Policy

1. **Proper names are not translated.** A Chinese personal name keeps its
   established Latin form even if the characters have dictionary meanings.
2. **One form project-wide.** A name has exactly one EN form and one VI form in
   the registry below; variants are defects.
3. **Transliteration only when no Latin form exists.** Prefer the corpus form;
   record the decision here.
4. **Organizations and place names** may be translated if the corpus already
   does, otherwise keep the Latin form.
5. **Titles are translated**, names are not: *Bác sĩ Li*, *Doctor Li*.
6. **Capitalization:** personal/place names Title Case; common-noun class terms
   lowercase in running text (*the Tide Marks*, *the crew*).

## 2. Character registry

| zh-CN | en-US | vi-VN | Notes |
|---|---|---|---|
| 零 | Zero | Zero | never translate |
| 利齿 | Fang | Fang | - |
| 弹痕 | Ricochet | Ricochet | - |
| 蝎 | Paracel | Paracel | owner decision 2026-12-14; the scorpion creature/item may keep `Scorpion` |
| 西维林 | Severin | Severin | owner decision 2026-12-14; EN `Sevilin`/`Sicvelin`/`Siverin`/`Velin` are defects |
| 瑟瓦尔 | Serval | Serval | - |
| 流烽 | Liufeng | Liufeng | VI `Lưu Phong` forbidden |
| 咏昼 | Oday | Oday | VI `Yongzhou` forbidden |
| 莱蒙 | Laimont | Laimont | - |
| 奥普雷 | Opray | Opray | owner decision 2026-12-14; EN `Opule` forbidden |
| 萨卡多 | Sacador | Sacador | - |
| 伊格那 | Igna | Igna | - |
| 米可洛洛 | Mikololo | Mikololo | - |
| 皮皮 | Piece | Piece | cat |
| 防卫3号 | RPW-3 | RPW-3 | code form kept |
| 医疗5号 | RTW-5 | RTW-5 | code form kept |
| 汐痕 | Tidemark | Vết Triều | VI `Tịch Ngân` forbidden |
| 瑞冬 | Rydon | Rydon | - |
| 特洛菲 | Trophy | Trophy | - |
| 科维耶洛 | Coviello | Coviello | - |
| 安多尼 | Anthony | Anthony | owner decision 2026-12-14; EN `Andoni` forbidden |
| 厄赛仑 | Erselun | Erselun | owner decision 2026-12-14; replaces `Esailun` |
| 黛默 | Daimo | Daimo | - |
| 沧契 | Cang Qi | Cang Qi | - |
| 陆无愿 | Lu Wuyuan | Lu Wuyuan | - |
| 海冥 | Heming | Heming | owner decision 2026-12-14; EN `Miniter` forbidden |
| 恩佐 | Enzo | Enzo | - |
| 理医生 | Doctor Li | Bác sĩ Li | title translated |
| 洛伦佐·兰卡斯特 | Lorenzo Lancaster | Lorenzo Lancaster | - |

**Owner decisions (2026-12-14):** `海冥` = `Heming` (replaces the earlier
`Haiming` proposal), `蝎` = `Paracel`, `西维林` = `Severin`, `奥普雷` = `Opray`,
`安多尼` = `Anthony`, `皮皮` = `Piece`, `维伦白塔` = `Velen`, `齐零科技` =
`Zero-Alignment`, `厄赛仑` = `Erselun`. Further term decisions: `领航者` =
`Navigator` (EN), `灾祸` = `Calamity` (EN), `骇影喵` = `Shadow of Terror`,
`赤潮` = `Thủy Triều Đỏ` (VI), `西西弗斯号` = `Sisyphus` (VI default).
Full evidence: `NARRATIVE_GLOSSARY.md` §3.

## 3. Places and organizations

| zh-CN | en-US | vi-VN | Notes |
|---|---|---|---|
| 诺瓦帝国 | Nova Empire | Đế quốc Nova | - |
| 维多利亚 | Victoria | Victoria | - |
| 阿特拉斯 | Atlas | Atlas | - |
| 西西弗斯号 | Sisyphus | Sisyphus | ship; `tàu Sisyphus` allowed as a descriptive phrase, not the default name |
| 齐零科技 | Zero-Alignment | Zero-Alignment | owner decision 2026-12-14; VI may prefix `Tập đoàn` |
| 齐零医疗 | Zero-Alignment Medical | Y tế Zero-Alignment | same company stem |
| 兰卡斯特家 | House Lancaster | Nhà Lancaster | - |
| 维伦白塔 | Velen White Tower | Bạch Tháp Velen | owner decision 2026-12-14 |
| 科林斯港口 | Corinthus Port | cảng Corinthus | - |

**Tower decision (2026-12-14):** the owner selected `Velen`. Use
`Velen White Tower` (EN) and `Bạch Tháp Velen` (VI). The corpus forms
`Tháp Trắng Viren` (VI, 6 strings), `Velin`/`West Velin` (EN, Severin
references) and `Wylenbeta` (EN, 1 string) are defects to be swept, not
alternatives.

## 4. Titles and honorifics

- **Player role:** `领航者` → EN `Navigator` (owner decision 2026-12-14),
  VI `Người Dẫn Lối`. `Pilot` is forbidden in both locales.
- EN: `Mr.`, `Doctor`, `Captain`, `Lord`, `Lady` before a name; no comma with a
  short title (`Doctor Li`, not `Doctor, Li`).
- VI: `Bác sĩ Li`, `Ngài`, `Lão đại`, `Đại nhân` only when the source register
  requires it.

## 5. Naming a new term

1. Search the corpus for an existing rendering.
2. If none, choose one natural form and mark it `[proposed]` in the glossary.
3. Add the row here.
4. Add forbidden variants if the MT produced a plausible wrong form.

## 6. Forbidden variants

| Forbidden | Replacement | Locale | Note |
|---|---|---|---|
| `Tịch Ngân` | `Vết Triều` | VI | machine output for 汐痕 |
| `Yongzhou` | `Oday` | VI | machine output for 咏昼 |
| `Lưu Phong` | `Liufeng` | VI | machine output for 流烽 |
| `Pilot`, `pilot` | `Navigator` | EN, VI | owner decision 2026-12-14; EN had 154 strings with `pilot` |
| `Momo` | `Meow` / `Piece` | EN, VI | Piece's meow; `Momo` is never a name |
| `G rugged Mod`, `Grugged Mod`, `Shadowcat` | `Shadow of Terror` | EN, VI | 骇影喵; `Shadowcat` was a proposal, superseded |
| `Hài Ảnh Miêu`, `Miêu Cua` | `Shadow of Terror` | VI | 骇影喵 |
| `Haiming` | `Heming` | EN, VI | owner decision 2026-12-14 |
| `Miniter` | `Heming` | EN | 海冥 |
| `Viren` | `Velen` | VI | 维伦白塔 |
| `Velin`, `West Velin`, `Western Velin` | `Severin` (character) / `Velen` (tower) | EN | inspect context |
| `Sevilin`, `Sicvelin`, `Siverin` | `Severin` | EN | 西维林 |
| `Opule` | `Opray` | EN | 奥普雷 |
| `Andoni` | `Anthony` | EN | 安多尼 |
| `Qiling` | `Zero-Alignment` | VI, EN | company stem; owner decision 2026-12-14 |
| `Esailun` | `Erselun` | EN, VI | owner decision 2026-12-14 |
| `Sisyphos` | `Sisyphus` | VI | ship |
| `Mikolo` | `Mikololo` | VI | 米可洛洛 |
| `triều đỏ` | `Thủy Triều Đỏ` | VI | 赤潮; owner decision 2026-12-14 |

`Scorpion` is **not** a blanket forbidden variant: it is a defect only when it
refers to the character Paracel. The scorpion enemy and the scorpion-tail item
keep their own name.

`scripts/localization/qa-audit.mjs`, the Crowdin audit and
`scripts/localization/narrative-audit.mjs` check these variants. A new variant
must be added to this table **and** to the QA rules before it can be enforced.
