# Skill Description Style Guide

Project: Sisyphus-Deck / ScarletTide-Wiki · Crowdin 950551
Applies to: skill kits, passives, talents, equipment effects, enemy abilities,
combat status descriptions, in **en-US** and **vi-VN**.

## 1. Information order

A complete description answers, in this order when the source has them:

1. **Type / activation** - basic attack, active, ultimate, passive, on-hit…
2. **Trigger** - when it happens (`When …`, `Khi …`).
3. **Action** - what the character does (`deals`, `grants`, `summons`).
4. **Target** - who is affected (`the current target`, `all enemies within 3m`).
5. **Effect** - damage/heal/shield/status.
6. **Scaling** - `X% of ATK`, `X% of Max HP`.
7. **Duration** - `for Xs`.
8. **Limits / exceptions** - `max X stacks`, `CD: Xs`, `does not affect …`.

Never add a step that the source does not have.

## 2. Skill names

- Names are **proper nouns**: Title Case in EN (`Curtain Call`), Title Case in VI
  (`Hạ Màn`) when they are named mechanics, never interpreted as plain words.
- Do not translate the same named skill differently in different strings. Use
  the glossary/registry.
- If a name is a pun or a character-specific phrase, adapt rather than gloss it.

## 3. Action verbs

| Meaning | EN | VI |
|---|---|---|
| 造成伤害 | deal(s) ... DMG | gây sát thương |
| 回复生命 | restore(s) ... HP / heal(s) | hồi phục ... HP |
| 获得护盾 | gain(s) a shield | nhận ... Khiên |
| 施加状态 | apply / inflict | gây / áp dụng |
| 召唤 | summon | triệu hồi |
| 引爆 | detonate | kích nổ |
| 清除 | cleanse / remove | giải trừ / xóa bỏ |
| 提高 / 降低 | increase / reduce | tăng / giảm |
| 嘲讽 | taunt | khiêu khích |
| 打断 | interrupt | ngắt |
| 重置 / 刷新 | reset / refresh | đặt lại / làm mới |

Use one verb per concept project-wide.

## 4. Trigger clauses

- EN: `When <event>, <effect>.` / `Every Xs, <effect>.` / `On hit, <effect>.`
- VI: `Khi <sự kiện>, <hiệu ứng>.` / `Mỗi X giây, <hiệu ứng>.` / `Khi trúng đòn, ...`
- Keep conditional branches explicit (`Otherwise` / `Nếu không`).
- Do not turn a condition into a certainty.

## 5. Targets

- `the current target` / `mục tiêu hiện tại`
- `all enemies within 3m` / `toàn bộ kẻ địch trong phạm vi 3 m`
- `an ally with the lowest HP` / `một đồng đội có HP thấp nhất`
- 格 stays a grid unit (`tiles` / `ô`), 码 stays `m`.

## 6. Values

- Keep the source's number, sign and unit: `+40%`, `−25%`, `×2.5`.
- One notation per locale: EN `1.5s`; VI `1.5 giây`.
- Percentages never become fractions.
- A range `80%，90%，100%` becomes `80%, 90%, or 100%` in EN and
  `80%, 90% hoặc 100%` in VI.

## 7. Duration and cooldown

- Duration attached to the effect: `for 10s` / `trong 10 giây`.
- Cooldown last: `CD: 9s.` / `Hồi chiêu: 9 giây.`
- If the source has no final period, the target keeps that choice.

## 8. Stacking and limits

- `stacks up to X times` / `cộng dồn tối đa X lần`
- `max X stacks` / `tối đa X tầng`
- `refreshes` vs `resets` - different mechanics, translate differently.

## 9. Per-category conventions

**Basic attack** - one row per hit chain; include the multiplier and CD.

**Active skill** - full sentence(s), effect before numbers, CD last.

**Ultimate** - may be longer; keep one line per sub-effect, in source order.

**Passive / talent** - trigger first (`When ...`), then effect; state whether it
stacks.

**Equipment effect** - same as passive; name the slot only if the source does.

**Enemy ability** - impersonal, no "you"; the enemy is the implied subject.

**Combat status** - definition first (`Stun: cannot act`), duration second.

## 10. Do / Don't

| Don't | Do |
|---|---|
| "Deals 300% ATK damage to the enemy within the radius of 3 m, and then carries out detonation of all summons on the field" | "Deals 300% ATK DMG to enemies within 3m, then detonates all summons on the field." |
| "Mỗi lần nhận sát thương, lấy được 22 vàng" | "Mỗi lần chịu sát thương, nhận 22 vàng" |
| "tăng 100% tốc độ tốc đánh" | "tăng 100% Tốc Độ Tấn Công" |

## 11. Review checklist

- [ ] Classification/activation present if in source.
- [ ] Every number and placeholder preserved.
- [ ] No invented mechanics or targets.
- [ ] Named skills match the registry.
- [ ] EN and VI say the same thing.
- [ ] Sentence length fits a tooltip.
