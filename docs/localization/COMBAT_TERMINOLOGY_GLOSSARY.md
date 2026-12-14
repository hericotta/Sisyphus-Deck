# Combat Terminology Glossary (zh-CN → en-US → vi-VN)

Project: Sisyphus-Deck / ScarletTide-Wiki · Crowdin project 950551 (`sca-tid-zeroera`)
Source language: zh-CN. Priority targets: en-US, vi-VN.

## Evidence policy

This glossary separates three kinds of reference:

| Tag | Meaning |
|---|---|
| **[official-zh]** | The Chinese term is official in-game source text (this project's Crowdin source). |
| **[project]** | The EN/VI rendering is the standard used by this project (observed in the corpus or decided here). |
| **[proposed]** | No established rendering exists; the term below is a project-standard proposal, **not** an official HoYoverse translation. |

The EN and VI columns are **project terminology**, not quotes from HoYoverse games.
As far as known, HoYoverse does not ship an official Vietnamese localization for
Genshin Impact / Honkai: Star Rail / Zenless Zone Zero / Honkai Impact 3rd, so any
Vietnamese rendering is necessarily [proposed] or [project] - never "official".
English HoYoverse terms are cited only as reference knowledge; the project corpus
is the primary evidence for what this game actually uses.

Within one string, an earlier rule wins: placeholder integrity > terminology >
style.

## Canonical system terms (owner-standardized, 2026-12-14)

Authoritative VI renderings. Apply them everywhere; do not invent a variant.

| Concept | zh-CN | en-US | vi-VN |
|---|---|---|---|
| Basic attack | 普通攻击 | Basic Attack | Tấn Công Thường |
| Skill | 小技能 | Skill | Kỹ Năng |
| Ultimate | 大招 | Ultimate | Tuyệt Kỹ |
| Talent | 天赋 | Talent | Thiên Phú |
| Attack | 攻击力 | ATK | Tấn Công |
| Health | 生命 | HP | HP |
| Defense | 防御力 | DEF | Phòng Ngự |
| CRIT Rate | 暴击率 | CRIT Rate | Tỷ Lệ Bạo Kích |
| CRIT DMG | 暴击伤害 | CRIT DMG | Sát Thương Bạo Kích |
| Physical DMG | 物理伤害 | Physical DMG | Sát Thương Vật Lý |
| Magic DMG | 法术伤害 | Magic DMG | Sát Thương Phép |
| Summon | 召唤物 | Summon | Vật Triệu Hồi |
| Cooldown | 冷却 | CD | CD |
| Seconds | 秒 | s | s (giây in prose) |
| Role: damage | 输出 | Attacker | Công Kích |
| Role: support | 辅助 | Support | Hỗ Trợ |
| Role: tank | 守护 | Defender | Thủ Hộ |
| Back row | 后排 | Back Row | Hàng Sau |
| Middle row | 中排 | Middle Row | Hàng Giữa |
| Front row | 前排 | Front Row | Hàng Đầu |
| Outlier | 失序者 | Outlier | Kẻ Dị Biệt |

**Auto-apply rule.** For any combat term not in this table: derive the
rendering with the same logic - one natural Vietnamese phrase, Title Case for
named concepts and statuses, ASCII abbreviations kept verbatim (`HP`, `CD`,
`BOSS`, `Lv`), units as `m` / `ô` / `giây`, no Sino-Vietnamese word order -
then use it consistently and add the row here. Never keep two variants of the
same term.

## 1. Attributes and statistics

| zh-CN | en-US | vi-VN | Definition / mechanic | Usage rules | Forbidden variants |
|---|---|---|---|---|---|
| 攻击力 | ATK | Tấn Công | Attack power; scales damage | Keep `ATK` in EN formulas; VI spells it out `Tấn Công` except inside dense formulas where `ATK` is already used | EN: "Attack Power"; VI: "Tấn công lực", "ATK" in prose |
| 防御力 | DEF | Phòng Ngự | Defense; reduces incoming damage | Stat label: `Phòng Ngự`. Natural prose may use the verb "phòng ngự" | VI: "Phòng Thủ" as a stat label |
| 生命 / 生命值 | HP | HP | Health points | Never translate `HP` in VI | EN: "Health"; VI: "Máu", "Sinh mệnh" |
| 最大生命 | Max HP | HP Tối Đa | Maximum health | - | VI: "Máu tối đa" |
| 攻击速度 | Attack Speed | Tốc Độ Tấn Công | Attacks per second | EN "ATK Speed" only in stat rows | VI: "Tốc đánh" in prose is fine, not as a stat label |
| 移动速度 | Movement Speed | Tốc Độ Di Chuyển | Movement speed | - | VI: "Tốc chạy" |
| 射程 | Range | Tầm Bắn | Attack range | - | VI: "Phạm vi" (that is AoE, not range) |
| 暴击率 | CRIT Rate | Tỷ Lệ Bạo Kích | Critical hit chance | Keep `CRIT` capitalized in EN stat context | EN: "Crit chance"; VI: "Bạo kích" alone |
| 暴击伤害 | CRIT DMG | Sát Thương Bạo Kích | Critical damage multiplier | Distinguish from 暴击伤害加成 (CRIT DMG bonus) | EN: "Crit damage" |
| 命中率 | Hit Rate | Tỷ Lệ Trúng Đích | Chance to hit | - | VI: "Tỉ lệ đánh trúng" (word order) |
| 能量 | Energy | Năng Lượng | Skill resource | - | VI: "Nộ", "Energy" |

## 2. Damage and multipliers

| zh-CN | en-US | vi-VN | Definition / mechanic | Usage rules | Forbidden variants |
|---|---|---|---|---|---|
| 伤害 | DMG | Sát Thương | Damage dealt | EN: `DMG` in stat formulas, "damage" in prose | VI: "Damage" |
| 物理伤害 | Physical DMG | Sát Thương Vật Lý | Physical damage type | Capitalize as a damage type | VI: "STVL" in prose |
| 法术伤害 | Magic DMG | Sát Thương Phép | Magic damage type | Do not write "Magical damage" | VI: "Sát thương phép thuật" |
| 攻击力100%的伤害 | 100% of ATK as DMG | sát thương bằng 100% Tấn Công | Scaling formula | Number + `%` + `of ATK` in EN; `bằng X% Tấn Công` in VI | EN: "100% attack damage" |
| 受到的伤害 | DMG taken | Sát Thương Phải Chịu | Incoming damage | Distinguish from 造成伤害 (DMG dealt) | VI: "nhận sát thương" in descriptive clauses |
| 伤害提高 | DMG increased | Tăng Sát Thương | Damage bonus | 受到的伤害提高 = takes increased DMG | VI: "tăng damage" |
| 伤害减免 | DMG Reduction | Giảm Sát Thương | Mitigation | - | VI: "kháng sát thương" (that is resistance) |
| 物理抗性 | Physical RES | Kháng Vật Lý | Resistance | - | VI: "chống chịu vật lý" |
| 穿透 | Penetration | Xuyên Giáp | Ignores DEF/shield | - | VI: "xuyên thấu" |

## 3. Skill types

| zh-CN | en-US | vi-VN | Definition / mechanic | Usage rules | Forbidden variants |
|---|---|---|---|---|---|
| 普通攻击 | Basic Attack | Tấn Công Thường | Default attack | - | VI: "đánh thường" in UI |
| 小技能 | Skill | Kỹ Năng | Secondary active skill | - | VI: "Kỹ Năng Nhỏ", "chiêu nhỏ" |
| 大招 | Ultimate | Tuyệt Kỹ / Đại Chiêu | Ultimate ability | Use `Tuyệt Kỹ` in skill kits, `Đại Chiêu` in casual rules text | VI: "chiêu lớn" in formal text |
| 被动 | Passive | Nội Tại | Passive skill | - | VI: "bị động" |
| 天赋 | Talent | Thiên Phú | Talent node | - | VI: "tài năng" |
| 技能冷却 | Cooldown | Hồi Chiêu | Cooldown | EN `CD: 5s`; VI `Hồi chiêu: 5 giây` | VI: "hồi máu" confusion |

## 4. Combat states (buffs, debuffs, CC)

| zh-CN | en-US | vi-VN | Definition / mechanic | Usage rules | Forbidden variants |
|---|---|---|---|---|---|
| 眩晕 | Stun | Choáng | Cannot act | - | VI: "choáng váng" |
| 减速 | Slow | Làm Chậm | Movement/attack speed down | - | VI: "giảm tốc" as a status name |
| 沉默 | Silence | Câm Lặng | Cannot cast | - | VI: "im lặng" |
| 冰冻 / 冻结 | Freeze | Đóng Băng | Cannot act, ice visual | One term project-wide | VI: "đông cứng" mixed |
| 灼烧 | Burn | Thiêu Đốt | Damage over time | - | VI: "cháy" |
| 中毒 | Poison | Trúng Độc | Damage over time | - | VI: "nhiễm độc" |
| 嘲讽 | Taunt | Khiêu Khích | Forces target | - | VI: "chọc tức" |
| 击退 | Knockback | Đẩy Lùi | Forced displacement | - | VI: "đẩy ra" |
| 定身 | Immobilize | Định Thân | Cannot move | Distinguish from 禁锢 (Imprison) | VI: "trói chân" |
| 禁锢 | Imprison | Giam Cầm | Cannot move or act | - | VI: "giam lỏng" |
| 感电 | Shock | Cảm Điện | Electric status | - | VI: "điện giật" |
| 增益 | Buff | Tăng Ích | Positive effect | - | VI: "buff" in prose |
| 减益 | Debuff | Giảm Ích | Negative effect | - | VI: "debuff" |
| 层 | stack(s) | tầng | Stack count | `1层灼烧` = `1 stack of Burn` / `1 tầng Thiêu Đốt` | - |
| 叠加 | stack | cộng dồn | Stacking rule | - | VI: "chồng" |

## 5. Targeting, range and units

| zh-CN | en-US | vi-VN | Definition / mechanic | Usage rules | Forbidden variants |
|---|---|---|---|---|---|
| 单体 | Single-target | Đơn Mục Tiêu | One target | - | VI: "đơn thể" |
| 群体 / 范围 | AoE | Diện Rộng | Area effect | EN "AoE attack" | VI: "quần thể" |
| 半径 X 码 | X m radius | bán kính X m | Radius in code units | Keep `m` as the unit, per source | VI: "bán kính X mét" (unit drift) |
| X 格 | X tiles | X ô | Grid distance | - | VI: "X ô vuông" |
| 仇恨目标 | aggro target | mục tiêu thù hận | Target holding aggro | - | VI: "mục tiêu kéo" |
| 召唤物 | summon | vật triệu hồi | Summoned entity | - | VI: "vật triệu" (truncated) |

## 6. Trigger, duration, stacking

| zh-CN | en-US | vi-VN | Usage rules |
|---|---|---|---|
| 当…时 | When … | Khi … | Clause first, then action |
| 命中时 | On hit | Khi trúng đòn | - |
| 每 X 秒 | Every Xs | Mỗi X giây | Keep the number |
| 持续 X 秒 | for Xs | trong X giây | Duration follows the effect |
| 冷却 X 秒 | CD: Xs | Hồi chiêu: X giây | Unit word `giây` in VI |
| 最多 X 层 | max X stacks | tối đa X tầng | - |
| 重置 | reset | đặt lại | - |
| 刷新 | refresh | làm mới | Distinguish from reset |

## 7. Enemy and equipment mechanics

| zh-CN | en-US | vi-VN | Usage rules |
|---|---|---|---|
| BOSS | BOSS | BOSS | Keep uppercase |
| 首领 | Boss | Thủ Lĩnh | Distinguish from `BOSS` label |
| 套装 | Set | Bộ Trang Bị | - |
| 装备 | Equipment | Trang Bị | - |
| 强化 | Enhance | Cường Hóa | - |
| 突破 | Ascend | Đột Phá | - |
| 精炼 | Refinement | Tinh Luyện | - |

## 8. Name registry (combat-relevant)

| zh-CN | en-US | vi-VN | Note |
|---|---|---|---|
| 零 | Zero | Zero | Never translate |
| 利齿 | Fang | Fang | Never translate |
| 弹痕 | Ricochet | Ricochet | Never translate |
| 蝎 | Paracel | Paracel | Never translate |
| 西维林 | Severin | Severin | - |
| 瑟瓦尔 | Serval | Serval | - |
| 流烽 | Liufeng | Liufeng | VI "Lưu Phong" is forbidden |
| 咏昼 | Oday | Oday | VI "Yongzhou" is forbidden |
| 莱蒙 | Laimont | Laimont | - |
| 奥普雷 | Opray | Opray | - |
| 萨卡多 | Sacador | Sacador | - |
| 伊格那 | Igna | Igna | - |
| 米可洛洛 | Mikololo | Mikololo | - |
| 皮皮 | Piece | Piece | - |
| 汐痕 | Tidemark | Vết Triều | VI "Tịch Ngân" is forbidden |
| 防卫3号 | RPW-3 | RPW-3 | Keep code form |
| 医疗5号 | RTW-5 | RTW-5 | Keep code form |

## 9. Maintenance

- Add a row when a term is decided, with the string key that justified it.
- Run `scripts/localization/qa-audit.mjs` after export changes; a new forbidden
  variant must be added here and to the QA rules.
- Never present a `[proposed]` row as official.
