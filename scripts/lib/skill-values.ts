/**
 * Which numbers of a skill grow with its level, and with which of the two multipliers of
 * HeroTalentLevel (SkillRateMil, SkillRate2Mil).
 *
 * The table has the multipliers only. What they are for is written in two other places of the game,
 * which agree: the `Comment` of each row of HeroTalentLevel ("splash 25% → 50%, reads SkillRate2Mil",
 * "the poison does not grow with the level"), and the settings of the effects in the client
 * (`useSecondaryLevelRate` of a hit, `scaleBySkillLevel` of a buff).
 *
 * The numbers are those of the texts, at level 1. src/lib/skill-scaling.ts finds them in every
 * language; validate-data.ts fails when a text no longer has them.
 */
import type { SkillValue } from '../../src/lib/skill-scaling.ts';

type Rates = SkillValue['rates'];

/** `percent(75)` grows with the main multiplier, `percent(25, [2])` with the second. */
const percent = (value: number, rates: Rates = [1], fixed?: number): SkillValue => ({ value, unit: '%', rates, ...(fixed ? { fixed } : {}) });

export const SKILL_VALUES: Record<string, SkillValue[]> = {
  Rydon_Attack_1: [percent(75)],
  // Healing at once, then every second.
  Rydon_Attack_2: [percent(31.5), percent(5.3, [2])],
  // Not "Corrosion" (3% DEF a stack), nor the 20% DEF of the trap.
  Igna_Attack_1: [percent(50)],
  Igna_Attack_2: [percent(60)],
  Piece_Attack_1: [percent(50)],
  Piece_Attack_2: [percent(15)],
  'RTW-5_Attack_1': [percent(50)],
  'RTW-5_Attack_2': [percent(31.5)],
  'KPW-3_Attack_1': [percent(50)],
  'KPW-3_Attack_2': [percent(3.3)],
  Andoni_Attack_1: [percent(70)],
  // Bandage, smoke bomb and its Hit Rate; the icicle has the second. Its 30% slower cooldown stays.
  Andoni_Attack_2: [percent(54), percent(50), percent(10), percent(150, [2])],
  Oday_Attack_1: [percent(75)],
  Oday_Attack_2: [{ value: 0.67, unit: 's', rates: [1] }, { value: 10, unit: '', rates: [2] }],
  // The claw adds a fixed 20% of ATK. That, the Laceration and the 15% against the prey stay.
  Serval_Attack_1: [percent(135)],
  Serval_Attack_2: [percent(270)],
  Opray_Attack_1: [percent(75)],
  Opray_Attack_2: [percent(7.5)],
  Heming_Attack_1: [percent(75)],
  Heming_Attack_2: [percent(70)],
  Liufeng_Attack_1: [percent(45), percent(25, [2])],
  Liufeng_Attack_2: [percent(60)],
  Laimont_Attack_1: [percent(75)],
  Laimont_Attack_2: [percent(40, [2])],
  Joshua_Attack_1: [percent(100)],
  Joshua_Attack_2: [percent(150)],
  Zero_Attack_1: [percent(75), percent(25, [2])],
  Zero_Attack_2: [percent(45)],
  Fang_Attack_1: [percent(100)],
  Fang_Attack_2: [percent(45)],
  Sacador_Attack_1: [percent(75)],
  Sacador_Attack_2: [percent(29)],
  Severin_Attack_1: [percent(75)],
  Severin_Attack_2: [percent(52.5), percent(70, [2])],
  Scorpion_Attack_1: [percent(75)],
  // Not the poison, 20% a second.
  Scorpion_Attack_2: [percent(100)],
  AXE_Attack_1: [percent(12.6), percent(2.5, [2])],
  AXE_Attack_2: [percent(11.25)],
  Ricochet_Attack_1: [percent(86)],
  // Not the 25% DEF.
  Ricochet_Attack_2: [percent(58)],
  Coviello_Attack_1: [percent(45)],
  // The landing and the blue rabbit, then the red one.
  Coviello_Attack_2: [percent(42, [1, 1]), percent(17, [2])],
  Mikololo_Attack_1: [percent(80)],
  // The table is from before this skill was changed and has one multiplier. Damage always grows with
  // the main one; nothing says that the healing of summons (the second 30%) or their 3 seconds do.
  Mikololo_Attack_2: [percent(30, [1, 0])],
  // Yuri, F., Luo Wuyuan, Farrar: HeroTalentLevel of the later build. One multiplier, so the hit grows
  // and a damage-over-time or a buff written beside it does not. Farrar's first skill has both: the
  // 50% of 「实」 on the main one, the 80% of 「判」 on the second (1000–1500). His 5% a stack does not.
  Yuri_Attack_1: [percent(75)],
  Yuri_Attack_2: [percent(80)],
  F_Attack_1: [percent(50)],
  F_Attack_2: [percent(60)],
  WuyuanLuo_Attack_1: [percent(70)],
  WuyuanLuo_Attack_2: [percent(285)],
  Farrar_Attack_1: [percent(50), percent(80, [2])],
  Farrar_Attack_2: [percent(100)]
};
