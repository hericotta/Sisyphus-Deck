# Combat Localization Guide - Chinese → English

Project: Sisyphus-Deck / ScarletTide-Wiki · Crowdin 950551 (`sca-tid-zeroera`)
Audience: EN translators and reviewers of skill, buff, enemy and equipment text.

## 1. Principles

1. **Mechanics first, style second.** A beautiful sentence that loses a
   multiplier, a stack count or a trigger is a failed translation.
2. **Translate the rule, not the Chinese syntax.** Chinese combat text is a
   chain of verb phrases; English needs an explicit subject or an imperative.
3. **One concept, one term.** See `COMBAT_TERMINOLOGY_GLOSSARY.md`.
4. **Keep it short.** Skill text is read in a tooltip. Prefer 1 short sentence
   per effect over a subordinate clause.
5. **Never add mechanics.** If the source does not say "and stuns", the EN must
   not either.

## 2. Anatomy of a combat string

Use this as a semantic checklist (not a rigid template):

`[Condition] → [Action] → [Target] → [Effect] → [Scaling] → [Duration] → [Limits]`

Example (project string `DesCoviello_Ultimate_6`, source):

> 跳起扔出一把银色杂耍球，砸向当前目标，对半径3码内敌人造成攻击力300%的伤害；
> 接着「谢幕」，引爆场上所有召唤物……

Applied structure:

- Action: *throws a handful of silver juggling balls*
- Target: *the current target*
- Effect: *300% ATK DMG to enemies within 3m*
- Follow-up: *then "Curtain Call", detonating every summon*
- Scaling / duration / limits: *each deals 150% ... max 6 balls ...*

## 3. Sentence patterns

| Chinese pattern | English pattern | Notes |
|---|---|---|
| 造成攻击力X%的伤害 | deals DMG equal to X% of ATK | Always "of ATK", not "attack damage" |
| 持续X秒 | for Xs | `s` glued to the number |
| 冷却X秒 | CD: Xs | Final position, capital `CD` |
| 每X秒 | Every Xs, | Leading clause + comma |
| 最多X个 | up to X / max X | `max X` in dense formulas |
| 有X%概率 | with a X% chance to | - |
| 使目标受到… | the target takes … | - |
| 并 | and | Do not stack more than two "and" clauses; split the sentence |
| 否则 | Otherwise, | Keep the else-branch explicit |
| 若…则… | If …, … | Preserve the condition exactly |

## 4. Numbers and units

- Percentages: `30%`; multipliers: `×2.5` or `x2.5`? The corpus uses `×2.5`
  (e.g. TeamStats). Keep `×` for multipliers, `%` for percentages.
- Never localize decimals to commas in EN: `1.5s`, not `1,5s`.
- Units: `m` for range (code unit), `tile(s)` for 格, `s` for seconds.
- Preserve every number, including numbers inside Chinese numerals written as
  digits in the source (e.g. `第 4 路` → *the 4th lane*).

## 5. Abbreviations

| Use | Do not use |
|---|---|
| ATK | Attack, Attack Power |
| DEF | Defense Power |
| HP | Health |
| DMG | Damage (in formulas) |
| CRIT Rate / CRIT DMG | Crit rate, critical damage |
| CD | Cooldown (in tooltips) |
| AoE | AOE, area damage |

In prose (story, tutorials) spell words out: *"deals Physical DMG"* is fine in
a skill, *"the damage was enormous"* in dialogue.

## 6. Tags, placeholders, whitespace

- Copy `{0}`, `{P3}`, `%s`, `<color=#...>`, `<b>`, `<sprite ...>` byte-identical.
- Never escape tags to `&lt;`.
- Keep leading/trailing spaces and line breaks exactly; a missing newline is a
  defect (project example: `DesLiufeng_Attack_1` had a target newline the
  source does not have).

## 7. Register

- Skill descriptions: neutral imperative ("Deals ...", "Grants ...").
- Character abilities: same, but keep character flavor in the name only.
- Enemy abilities: impersonal ("Deals ...").
- Tutorials: direct address (`you`), short sentences.

## 8. Common MT errors in this corpus (fix on sight)

| Bad | Why | Fix |
|---|---|---|
| "100%% of its ATK" | doubled percent from MT | `100% of its ATK` |
| "carrying out a attack" | literal 进行 | `performs an attack` / `attacks` |
| "the enemy is carried out" | wrong voice | `deals ... to the enemy` |
| "reduces hit 10%" | missing noun | `reduces Hit Rate by 10%` |
| "in 4m has 3 above enemies" | Chinese word order | `if 3 or more enemies are within 4m` |
| "for 4 seconds time" | 时间 literal | `for 4s` |
| "Notch" for 汐痕 | MT of a proper term | `Tidemark` |
| "Singing Day" for 咏昼 | MT name | `Oday` |

## 9. Review checklist

- [ ] Every number in the source appears once in the target.
- [ ] Placeholder multiset identical.
- [ ] Tags identical, not escaped.
- [ ] Newline count identical.
- [ ] No Chinese characters left.
- [ ] Terminology matches the glossary.
- [ ] No mechanics added or dropped.
- [ ] Reads like a game tooltip, not a translation.
