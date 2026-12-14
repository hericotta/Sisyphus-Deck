# Vietnamese localization style guide and glossary

Scope: all Vietnamese (`vi`) content in Crowdin project 950551. Companion to
`docs/localization/quality-overhaul-audit-2026-12-13.md`. The glossary records
renderings already used by the project corpus; it is a working reference, not a
Crowdin glossary approval (the project glossary is still empty).

## 1. Voice and register

- Natural Vietnamese first. Never keep the Chinese clause order when it reads
  awkward in Vietnamese; split long clauses.
- Address the player as **bạn** (informal, neutral). Do not use ông/bà for the
  player. Characters address the player as **Người Dẫn Lối** when speaking of
  them in third person or as a title.
- Keep each character's voice: Paracel is clipped and arrogant, Zero is naive and
  eager, Fang speaks in short fragments, Laimont is warm, Severin is cold and
  formal, Piece is playful ("meo").
- Do not add content that is not in the source, and do not drop information to
  make a sentence shorter.
- Avoid rare Sino-Vietnamese words when a common Vietnamese word exists
  ("năng lực" over "năng lực dị biệt" only where it is the game term).

## 2. Formatting rules

- Placeholders are byte-identical: `{0}`, `{P3}`, `%s`, `{{name}}`, `#` in plurals.
  Reordering is allowed; renaming is not.
- Tags are preserved exactly: `<color=#db8257>...</color>`, `<b>...</b>`,
  `<sprite name=...>`. Never escape them to `&lt;`.
- Numbers keep their value. Digits in the source stay digits in the target.
  Decimal values keep the source notation (dot) so automated checks can compare
  them; thousand separators may follow Vietnamese convention where the source
  uses them.
- Keep `\n` (real newlines) and literal `\n` sequences exactly as in the source.
- Keep `3×3`, `1V1`, `ATK`, `DEF`, `HP`, `CD`, `Lv`, `BOSS`, `UP`, `P1`-`P9`,
  `SkillFirstMs`, `AtkMs`, `MoveMs`, `HitMs` unchanged.
- Units: range uses **m** (code unit) or **ô** (tile) as the source does; time is
  **giây**; money is **vàng**; currency items keep their localized names.
- One space after punctuation; no space before `%`, `:`, `;` in Vietnamese text.
  The source's fullwidth punctuation is normalized to Vietnamese ASCII
  punctuation unless it is a deliberate quote mark.

## 3. Skill description template

1. Trigger condition.
2. Action / effect.
3. Affected targets.
4. Value and damage/healing type.
5. Duration.
6. End condition or limit.
7. Cooldown (`Hồi chiêu: X giây` / `CD: Xs`).

Only include the parts that exist in the source. Keep numbers glued to their
stat (`150% Tấn Công`, `5% HP tối đa`), not floating.

## 4. Glossary (established renderings)

Names (from the project corpus; keep Latin forms consistently):

| zh | vi |
|---|---|
| 领航者 | Người Dẫn Lối |
| 零 | Zero |
| 利齿 | Fang |
| 弹痕 | Ricochet |
| 蝎 | Paracel |
| 西维林 | Severin |
| 瑟瓦尔 | Serval |
| 流烽 | Liufeng |
| 咏昼 | Oday | internal key names use `DesOday_*`; `Yongzhou` is rejected by `validate-data.mjs` |
| 莱蒙 | Laimont |
| 奥普雷 | Opray |
| 萨卡多 | Sacador |
| 伊格那 | Igna |
| 米可洛洛 | Mikololo |
| 皮皮 | Piece |
| 防卫3号 | RPW-3 |
| 医疗5号 | RTW-5 |
| 汐痕 | Vết Triều |
| 瑞冬 | Rydon |
| 特洛菲 | Trophy |
| 科维耶洛 | Coviello |
| 安多尼 | Anthony |
| 沧契 | Cang Qi |
| 陆无愿 | Lu Wuyuan |
| 厄赛仑 | Erselun |
| 黛默 | Daimo |

Game terms:

| zh | vi | note |
|---|---|---|
| 攻击力 / 攻击 | Tấn Công | stat |
| 防御力 / 防御 | Phòng Thủ | stat |
| 生命 / 血量 | HP | use `HP` in stats |
| 护盾 | Khiên | |
| 物理伤害 | Sát Thương Vật Lý | |
| 法术伤害 | Sát Thương Phép | |
| 暴击率 | Tỷ Lệ Bạo Kích | |
| 射程 | Tầm Bắn | |
| 冷却 / CD | Hồi Chiêu / CD | |
| 波 | Đợt | wave |
| 关卡 | Ải | stage |
| 技能 | Kỹ Năng | |
| 小技能 | Kỹ Năng Nhỏ | |
| 大招 | Đại Chiêu | |
| 普攻 | Tấn Công Thường | |
| 强化 | Cường Hóa | |
| 突破 | Đột Phá | |
| 阵容 | Đội Hình | |
| 卡牌 | Thẻ | |
| 装备 | Trang Bị | |
| 品质 | Phẩm Chất | |
| 材料 | Nguyên Liệu | |
| 配方 | Công Thức | |
| 属性 | Thuộc Tính | |
| 经验 | Kinh Nghiệm | |
| 等级 | Cấp Độ / Cấp | |
| 速度 | Tốc Độ | |
| 秒 | Giây | |
| 格 | Ô | tile |
| 金币 | Vàng | |
| 赤晶 | Tinh Thể Đỏ | |
| 贝里 | Berry | |
| 传送带 | Băng Tải | |
| 闸门 | Cổng | |
| 重甲 | Giáp Nặng | |
| 医疗兵 | Lính Quân Y | |
| 骑士 | Kỵ Sĩ | |
| 扶梯 | Thang Cuốn | |
| 舰桥 | Cầu Hạm | |

## 5. Forbidden variants

- `Pilot`, `the pilot` for 领航者 (machine output) - use Người Dẫn Lối.
- `Tịch Ngân` for 汐痕 - use Vết Triều.
- `Momo`, `G rugged Mod`, `Grugged Mod`, `Hài Ảnh Miêu`, `Miêu Cua` for 骇影喵 - use Shadow of Terror (owner decision 2026-12-14; see `narrative/NARRATIVE_GLOSSARY.md`).
- Half-Chinese targets (source with only `：` converted to `:`) - always retranslate.
- Escaped tags (`&lt;b&gt;`) in strings whose source has real tags.
