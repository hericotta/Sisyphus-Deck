#!/usr/bin/env node
/** Retranslate en skill descriptions in HoYoverse style:
 * - numbers glued to referent ("equal to 150% of ATK")
 * - condition before effect, explicit targets/durations
 * - units in m, CD suffix "CD: Xs"
 * PATCH existing translation (preserve id), readback verify, approve if needed. */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const TOKEN = process.env.CROWDIN_PERSONAL_TOKEN || '';
const BASE = 'https://api.crowdin.com/api/v2/projects/950551';
if (!TOKEN) { console.error('token required'); process.exit(1); }

// ---- MonsterSkillDes patterns (zh -> en) ----
function monsterEn(s) {
  let m;
  const P = (x) => x;
  if ((m = s.match(/^单体攻击，对仇恨目标造成自身攻击力(\d+(?:\.\d+)?)%的物理伤害$/)))
    return `Single-target attack. Deals Physical DMG equal to ${m[1]}% of its ATK to the aggro target.`;
  if ((m = s.match(/^单体攻击，对仇恨目标造成自身攻击力(\d+(?:\.\d+)?)%的法术伤害$/)))
    return `Single-target attack. Deals Magic DMG equal to ${m[1]}% of its ATK to the aggro target.`;
  if ((m = s.match(/^单体攻击，对仇恨目标造成自身攻击(\d+(?:\.\d+)?)%的物理伤害$/)))
    return `Single-target attack. Deals Physical DMG equal to ${m[1]}% of its ATK to the aggro target.`;
  if ((m = s.match(/^单体攻击，对仇恨目标造成自身攻击(\d+(?:\.\d+)?)%的法术伤害$/)))
    return `Single-target attack. Deals Magic DMG equal to ${m[1]}% of its ATK to the aggro target.`;
  if ((m = s.match(/^单体攻击，对敌方目标造成自身攻击力(\d+(?:\.\d+)?)%的法术伤害$/)))
    return `Single-target attack. Deals Magic DMG equal to ${m[1]}% of its ATK to an enemy target.`;
  if ((m = s.match(/^单体攻击，对目标造成自身攻击力(\d+(?:\.\d+)?)%的法术伤害，并且有(\d+(?:\.\d+)?)%的概率给目标添加([^，。]+)状态$/))) {
    const st = { '中毒': 'Poison', '眩晕': 'Stun', '灼烧': 'Burn' }[m[3]] || m[3];
    return `Single-target attack. Deals Magic DMG equal to ${m[1]}% of its ATK, and has a ${m[2]}% chance to inflict ${st} on the target.`;
  }
  if ((m = s.match(/^单体攻击，对仇恨目标造成自身攻击力(\d+(?:\.\d+)?)%的物理伤害，再对仇恨目标造成自身攻击(\d+(?:\.\d+)?)%的物理伤害$/)))
    return `Single-target attack. Deals Physical DMG equal to ${m[1]}% then ${m[2]}% of its ATK to the aggro target.`;
  if ((m = s.match(/^单体攻击，对仇恨目标造成自身攻击力([\d%，、和]+)的物理伤害$/)))
    return `Single-target attack. Deals Physical DMG equal to ${m[1]}% of its ATK to the aggro target in multiple hits.`;
  if ((m = s.match(/^单体治疗，对队伍内血量最低的友方角色回复自身攻击力(\d+(?:\.\d+)?)%的当前血量$/)))
    return `Single-target heal. Restores HP for the ally with the lowest HP in the team, healing equal to ${m[1]}% of its ATK.`;
  if ((m = s.match(/^给自身和范围内的友方角色上自身最大生命值(\d+(?:\.\d+)?)%的护盾buff$/)))
    return `Grants itself and allies in range a shield equal to ${m[1]}% of its Max HP.`;
  if ((m = s.match(/^群体攻击，对仇恨目标半径([\d.]+)范围内的所有敌人造成自身攻击(\d+(?:\.\d+)?)%的法术伤害$/)))
    return `AoE attack. Deals Magic DMG equal to ${m[2]}% of its ATK to all enemies within ${m[1]}m of the aggro target.`;
  if ((m = s.match(/^群体攻击，对范围内的所有敌人造成自身攻击(\d+(?:\.\d+)?)%的物理伤害，并且(\d+(?:\.\d+)?)%的概率给目标造成([^，。]+)$/))) {
    const stMap = { '眩晕效果': 'Stun', '中毒状态': 'Poison' };
    const st = stMap[m[3]] || m[3];
    return `AoE attack. Deals Physical DMG equal to ${m[1]}% of its ATK to all enemies in range, and has a ${m[2]}% chance to inflict ${st}.`;
  }
  if ((m = s.match(/^群体攻击，对火焰燃烧路径上的所有敌方单位造成自身攻击力(\d+(?:\.\d+)?)%的物理伤害$/)))
    return `AoE attack. Deals Physical DMG equal to ${m[1]}% of its ATK to all enemy units along the burning flame path.`;
  if ((m = s.match(/^单体攻击，对仇恨目标造成自身攻击力(\d+(?:\.\d+)?)%的法术伤害，并有(\d+(?:\.\d+)?)%概率给自身添加一个护盾$/)))
    return `Single-target attack. Deals Magic DMG equal to ${m[1]}% of its ATK to the aggro target, and has a ${m[2]}% chance to grant itself a shield.`;
  if (/^向单体目标发动远程攻击$/.test(s))
    return `Launches a ranged attack at a single target.`;
  if (/^向目标扔出倒计时炸弹，炸弹爆炸时造成范围伤害，并降低目标防御力$/.test(s))
    return `Throws a timed bomb at the target; on explosion deals AoE damage and reduces the target's DEF.`;
  if ((m = s.match(/^挺起肚子撞向仇恨目标，造成自身攻击力(\d+(?:\.\d+)?)%的物理伤害，同时自身受到目标所受伤害(\d+(?:\.\d+)?)%的伤害。$/)))
    return `Thrusts its belly into the aggro target, dealing Physical DMG equal to ${m[1]}% of its ATK, while itself taking damage equal to ${m[2]}% of the damage dealt to the target.`;
  if ((m = s.match(/^死亡时引线燃尽，炸弹爆炸，对自身周围(\d+)格内的所有目标造成自身攻击力(\d+(?:\.\d+)?)%的物理伤害。$/)))
    return `On death, when the fuse burns out, the bomb explodes, dealing Physical DMG equal to ${m[2]}% of its ATK to all targets within ${m[1]} tiles around it.`;
  if ((m = s.match(/^群体攻击，移动路径上的目标造成自身攻击力(\d+(?:\.\d+)?)%的物理伤害$/)))
    return `AoE attack. Deals Physical DMG equal to ${m[1]}% of its ATK to targets along its movement path.`;
  if ((m = s.match(/^群体攻击，移动路径上的目标造成自身攻击力(\d+(?:\.\d+)?)%的法术伤害$/)))
    return `AoE attack. Deals Magic DMG equal to ${m[1]}% of its ATK to targets along its movement path.`;
  if ((m = s.match(/^群体攻击，依次对范围内第一排，第二排，第三排的随机目标造成自身攻击力(\d+(?:\.\d+)?)%的物理伤害$/)))
    return `AoE attack. Sequentially deals Physical DMG equal to ${m[1]}% of its ATK to random targets in the first, second, and third rows within range.`;
  return null;
}


const MONSTER_EXACT = {
  'MonsterSkillDes.100801': 'Single-target attack. Deals Physical DMG equal to 80% of its ATK to the aggro target, then again deals Physical DMG equal to 100% of its ATK to the aggro target.',
  'MonsterSkillDes.201002': 'After charging, violently flings its ears, dealing Physical DMG equal to 100% of its ATK to all enemies in a frontal fan-shaped area.',
  'MonsterSkillDes.201003': 'On death, after rubbing the fuse alight it explodes, dealing Physical DMG equal to 100% of its ATK to all targets within 1 tile around it.',
  'MonsterSkillDes.201402': 'Grants all allies centered on itself a shield equal to 50% of its Max HP for 5s; after 5s, 10% of the damage absorbed by the shield is converted into healing that restores its own HP.',
  'MonsterSkillDes.300101': 'AoE melee attack.',
  'MonsterSkillDes.300102': 'Strikes targets in a frontal fan-shaped area and increases its own ATK.',
  'MonsterSkillDes.300103': 'Gains a shield and deals AoE damage; if the shield is not broken in time, after it explodes it deals massive AoE damage.',
  'MonsterSkillDes.300201': 'Melee attack.',
  'MonsterSkillDes.300202': 'Attacks twice consecutively, dealing AoE melee damage.',
  'MonsterSkillDes.300203': 'Rides a motorcycle charging forward, knocking all enemy targets flying.',
};

// ---- Hero exact translations (HoYoverse style) ----
const HERO_EN = {
  // AXE
  'DesAXE_Attack_1': 'Chops the nearest enemy within 5m with his battle-axe guitar, dealing Physical DMG equal to 7% of Max HP. Every 3rd attack sweeps chords in passing, dealing Physical DMG equal to 5% of Max HP to enemies within 2m. CD: 1.5s.',
  'DesAXE_Attack_2': 'Leaps into the center of the enemy group striking a heroic pose; on landing, electric light bursts: deals Physical DMG equal to 10% of Max HP to enemies within a 3m radius, and taunts them for 3s. CD: 6s.',
  'DesAXE_Ultimate': 'Strums his guitar unleashing a rock power chord: within 5m around himself 3 lightning strikes fall, each dealing Physical DMG equal to 10% of Max HP and Paralyzing enemies for 1s; during the performance, immune to control effects.',
  'DesAXE_Ultimate_1': 'Strums his guitar unleashing a rock power chord: within 5m around himself 5 lightning strikes fall, each dealing Physical DMG equal to 10% of Max HP and Paralyzing enemies for 1s; during the performance, immune to control effects.',
  'DesAXE_Ultimate_2': 'Strums his guitar unleashing a rock power chord: within 5m around himself 5 lightning strikes fall, each dealing Physical DMG equal to 12% of Max HP and Paralyzing enemies for 1s; during the performance, immune to control effects.',
  'DesAXE_Ultimate_3': 'Strums his guitar unleashing a rock power chord: within 5m around himself 5 lightning strikes fall, each dealing Physical DMG equal to 12% of Max HP and Paralyzing enemies for 1s; during the performance, immune to control effects. When the ultimate is cast, all allies\' ATK increases by 15% for 8s.',
  'DesAXE_Ultimate_4': 'Strums his guitar unleashing a rock power chord: within 5m around himself 5 lightning strikes fall, each dealing Physical DMG equal to 15% of Max HP and Paralyzing enemies for 1s; during the performance, immune to control effects. When the ultimate is cast, all allies\' ATK increases by 15% for 8s.',
  // Andoni (Anthony)
  'DesAndoni_Attack_1': 'Takes a dagger from his bag and throws it at the nearest enemy within 8m, dealing Physical DMG equal to 70% of ATK. On hit, gains 1 Commission (max 5). CD: 2s.',
  'DesAndoni_Attack_2': 'Judges the field situation in sequence and takes out one item: 1) If an ally has HP below 40% → "First-aid Bandage," restoring HP equal to 150% of ATK; 2) Otherwise, if 3 or more enemies are clustered within 4m → "Smoke Bomb," dealing 50% DMG to enemies within a 4m radius and reducing Hit Rate by 10% for 4s; 3) If neither is met → "Ice Cone," dealing 150% DMG to the current target and slowing the target\'s skill cooldown by 30% for 4s. CD: 9s.',
  'DesAndoni_Ultimate': 'Throws a frost grenade at the designated area, dealing Physical DMG equal to 80% of ATK to enemies within a 4m radius and Freezing them for 1.5s; at the same time grants all allies a shield equal to 70% of ATK for 5s. Consumes all Commissions; each Commission increases damage and shield by 5%.',
  'DesAndoni_Ultimate_1': 'Throws a frost grenade at the designated area, dealing Physical DMG equal to 100% of ATK to enemies within a 4m radius and Freezing them for 1.5s; at the same time grants all allies a shield equal to 80% of ATK for 5s. Consumes all Commissions; each Commission increases damage and shield by 5%.',
  'DesAndoni_Ultimate_2': 'Throws a frost grenade at the designated area, dealing Physical DMG equal to 100% of ATK to enemies within a 4m radius and Freezing them for 2.5s; at the same time grants all allies a shield equal to 80% of ATK for 5s. Consumes all Commissions; each Commission increases damage and shield by 5%.',
  'DesAndoni_Ultimate_3': 'Throws a frost grenade at the designated area, dealing Physical DMG equal to 120% of ATK to enemies within a 4m radius and Freezing them for 2.5s; at the same time grants all allies a shield equal to 90% of ATK for 5s. Consumes all Commissions; each Commission increases damage and shield by 5%.',
  'DesAndoni_Ultimate_4': 'Throws a frost grenade at the designated area, dealing Physical DMG equal to 120% of ATK to enemies within a 4m radius and Freezing them for 2.5s; at the same time grants all allies a shield equal to 90% of ATK for 5s. Consumes all Commissions; each Commission increases damage and shield by 5%. After the ultimate ends, refund 2 Commissions and immediately reset Utility Pack\'s cooldown.',
  'DesAndoni_Ultimate_5': 'Throws a frost grenade at the designated area, dealing Physical DMG equal to 140% of ATK to enemies within a 4m radius and Freezing them for 2.5s; at the same time grants all allies a shield equal to 100% of ATK for 5s. Consumes all Commissions; each Commission increases damage and shield by 5%. After the ultimate ends, refund 2 Commissions and immediately reset Utility Pack\'s cooldown.',
  // Coviello
  'DesCoviello_Attack_1': 'Throws a silver juggling ball at the nearest enemy within 10m; after hitting, it bounces back to his hand. On both the outgoing and return paths, deals Physical DMG equal to 45% of ATK to enemies along the path. CD: 2s.',
  'DesCoviello_Attack_2': 'Performs a round with red and blue juggling balls; at the finale both balls land and become troupe members. On landing, deals DMG equal to 50% of ATK to enemies within a 1.5m radius. Red ball becomes "Bomb Doll": charges at the nearest enemy, on touching an enemy or after 5s self-detonates, dealing 50% DMG to enemies within a 2m radius. Blue ball becomes "Acrobat": on field for 5s, throws balls to attack once per second, each 20%. CD: 10s.',
  'DesCoviello_Ultimate_1': 'Leaps up throwing a handful of silver juggling balls smashing toward the current target, dealing DMG equal to 250% of ATK to enemies within a 3m radius; then "Curtain Call": detonates all summons on the field, each dealing 120% DMG to surroundings within 2m; Bomb Doll detonation damage is doubled.',
  'DesCoviello_Ultimate_2': 'Leaps up throwing a handful of silver juggling balls smashing toward the current target, dealing DMG equal to 250% of ATK to enemies within a 3m radius; then "Curtain Call": detonates all summons on the field, each dealing 120% DMG to surroundings within 2m; Bomb Doll detonation damage is doubled. After Curtain Call, for every 2 troupe members detonated, re-summons 1 Acrobat.',
  'DesCoviello_Ultimate_3': 'Leaps up throwing a handful of silver juggling balls smashing toward the current target, dealing DMG equal to 275% of ATK to enemies within a 3m radius; then "Curtain Call": detonates all summons on the field, each dealing 135% DMG to surroundings within 2m; Bomb Doll detonation damage is doubled. After Curtain Call, for every 2 troupe members detonated, re-summons 1 Acrobat.',
  'DesCoviello_Ultimate_4': 'Leaps up throwing a handful of silver juggling balls smashing toward the current target, dealing DMG equal to 275% of ATK to enemies within a 3m radius; then "Curtain Call": detonates all summons on the field, each dealing 135% DMG to surroundings within 2m; Bomb Doll detonation damage is doubled. After Curtain Call, for every 2 troupe members detonated, re-summons 1 Acrobat. For each summon detonated, pops out 1 red ball smashing toward the nearest enemy, each dealing DMG equal to 60% of ATK, max 6 balls.',
  'DesCoviello_Ultimate_5': 'Leaps up throwing a handful of silver juggling balls smashing toward the current target, dealing DMG equal to 300% of ATK to enemies within a 3m radius; then "Curtain Call": detonates all summons on the field, each dealing 150% DMG to surroundings within 2m; Bomb Doll detonation damage is doubled. After Curtain Call, for every 2 troupe members detonated, re-summons 1 Acrobat. For each summon detonated, pops out 1 red ball smashing toward the nearest enemy, each dealing DMG equal to 60% of ATK, max 6 balls.',
  'DesCoviello_Ultimate_6': 'Leaps up throwing a handful of silver juggling balls smashing toward the current target, dealing DMG equal to 300% of ATK to enemies within a 3m radius; then "Curtain Call": detonates all summons on the field, each dealing 150% DMG to surroundings within 2m; Bomb Doll detonation damage is doubled. After Curtain Call, for every 2 troupe members detonated, re-summons 1 Acrobat. For each summon detonated, pops out 1 red ball smashing toward the nearest enemy, each dealing DMG equal to 60% of ATK, max 6 balls. When the ultimate ends, all troupe members take the stage for Curtain Call: summons 3 Acrobats and 2 Bomb Dolls, on field for 10s.',
  // Fang
  'DesFang_Attack_1': 'Deals Physical DMG equal to 100% of own DEF to the target. CD: 1.5s.',
  'DesFang_Attack_2': 'Attacks four times consecutively, each dealing Physical DMG equal to 45% of own DEF and Taunting the target for 4s. CD: 5s.',
  'DesFang_Ultimate': 'Charges for 2s, during which immune to control and cannot be interrupted; then slams the ground, dealing Physical DMG equal to 120% of own DEF to enemies within 7m; at the same time the wolf head roars, Taunting all enemies within 7m for 4s.',
  'DesFang_Ultimate_1': 'Charges for 2s, during which immune to control and cannot be interrupted; then slams the ground, dealing Physical DMG equal to 120% of own DEF to enemies within 7m; at the same time the wolf head roars, Taunting all enemies within 7m for 4s. When slamming the ground, summons 1 Wolf Bone orbiting himself, absorbing damage equal to 150% of own DEF for 8s.',
  'DesFang_Ultimate_2': 'Charges for 2s, during which immune to control and cannot be interrupted; then slams the ground, dealing Physical DMG equal to 160% of own DEF to enemies within 7m; at the same time the wolf head roars, Taunting all enemies within 7m for 4s. When slamming the ground, summons 1 Wolf Bone orbiting himself, absorbing damage equal to 150% of own DEF for 8s.',
  'DesFang_Ultimate_3': 'Charges for 2s, during which immune to control and cannot be interrupted; then slams the ground, dealing Physical DMG equal to 160% of own DEF to enemies within 7m; at the same time the wolf head roars, Taunting all enemies within 7m for 4s. When slamming the ground, summons 1 Wolf Bone orbiting himself, absorbing damage equal to 150% of own DEF for 8s. Enemies Taunted by the ultimate deal 15% reduced damage during the Taunt.',
  'DesFang_Ultimate_4': 'Charges for 2s, during which immune to control and cannot be interrupted; then slams the ground, dealing Physical DMG equal to 200% of own DEF to enemies within 7m; at the same time the wolf head roars, Taunting all enemies within 7m for 4s. When slamming the ground, summons 1 Wolf Bone orbiting himself, absorbing damage equal to 150% of own DEF for 8s. Enemies Taunted by the ultimate deal 15% reduced damage during the Taunt.',
  'DesFang_Ultimate_5': 'Charges for 2s, during which immune to control and cannot be interrupted; then slams the ground, dealing Physical DMG equal to 200% of own DEF to enemies within 7m; at the same time the wolf head roars, Taunting all enemies within 7m for 6s. Wolf Bones increase to 3, each absorbing damage equal to 100% of own DEF for 8s. Enemies Taunted by the ultimate deal 15% reduced damage during the Taunt.',
  // Heming
  'DesHeming_Attack_1': 'After a 1s delay, fires an anesthetic agent (speed 30), dealing Magic DMG equal to 75% of ATK to the enemy hit. CD: 2s.',
  'DesHeming_Attack_2': 'Throws out a first-aid treatment pack; injects a healing shot into the allied unit with the lowest current HP on our side, making it gain HP equal to 200% of Heming\'s ATK. CD: 10s.',
  'DesHeming_Ultimate': 'Summons a healing drone on the ground, continuously healing allies in range; heals once every 2s, healing amount equal to 50% of Heming\'s ATK, for 10s.',
  'DesHeming_Ultimate_1': 'Summons a healing drone on the ground, continuously healing allies in range; heals once every 2s, healing amount equal to 60% of Heming\'s ATK, for 10s.',
  'DesHeming_Ultimate_2': 'Summons a healing drone on the ground; on initial establishment, heals allies in range for HP equal to 100% of Heming\'s ATK; afterwards heals once every 2s, healing amount equal to 60% of Heming\'s ATK, for 10s.',
  'DesHeming_Ultimate_3': 'Summons a healing drone on the ground; on initial establishment, heals allies in range for HP equal to 100% of Heming\'s ATK; afterwards heals once every 2s, healing amount equal to 70% of Heming\'s ATK, for 10s.',
  'DesHeming_Ultimate_4': 'Summons a healing drone on the ground; on initial establishment, heals allies in range for HP equal to 100% of Heming\'s ATK; afterwards heals once every 2s, healing amount equal to 70% of Heming\'s ATK, and grants allies in range a shield equal to 100% of Heming\'s ATK (shield cap 300% of Heming\'s ATK), for 10s.',
  'DesHeming_Ultimate_5': 'Summons a healing drone on the ground; on initial establishment, heals allies in range for HP equal to 100% of Heming\'s ATK; afterwards heals once every 2s, healing amount equal to 80% of Heming\'s ATK, and grants allies in range a shield equal to 100% of Heming\'s ATK (shield cap 300% of Heming\'s ATK), for 10s.',
  // Igna
  'DesIgna_Attack_1': 'The staff shoots out a ball of Daimo\'s mist, attacking the nearest enemy within 11m, dealing Magic DMG equal to 50% of ATK and applying 1 stack of "Corrosion": DEF reduced by 3%, max 5 stacks, for 6s. CD: 2s.',
  'DesIgna_Attack_1 ': 'Single-target attack. Deals Magic DMG equal to 100% of its ATK to the aggro target.',
  'DesIgna_Attack_2': 'Plants a trap at the densest point of enemies; after 1s it explodes, dealing Magic DMG equal to 60% of ATK to enemies within a 3m radius and reducing DEF by 20% for 6s. CD: 9s.',
  'DesIgna_Ultimate': 'Releases Daimo, possessing the enemy with highest DEF within 11m for 8s: the target\'s DEF reduced by 20%, and immediately struck by a Judgment Pillar, taking Magic DMG equal to 100% of ATK. During possession, Igna\'s normal attacks only hit this target.',
  'DesIgna_Ultimate_1': 'Releases Daimo, possessing the enemy with highest DEF within 11m for 8s: the target\'s DEF reduced by 30%, and immediately struck by a Judgment Pillar, taking Magic DMG equal to 100% of ATK. During possession, Igna\'s normal attacks only hit this target.',
  'DesIgna_Ultimate_2': 'Releases Daimo, possessing the enemy with highest DEF within 11m for 8s: the target\'s DEF reduced by 30%, and immediately struck by a Judgment Pillar, taking Magic DMG equal to 100% of ATK. During possession, Igna\'s normal attacks only hit this target. When possession ends, Daimo explodes, dealing DMG equal to 100% of ATK to enemies within 3m around.',
  'DesIgna_Ultimate_3': 'Releases Daimo, possessing the enemy with highest DEF within 11m for 8s: the target\'s DEF reduced by 40%, and immediately struck by a Judgment Pillar, taking Magic DMG equal to 100% of ATK. During possession, Igna\'s normal attacks only hit this target. When possession ends, Daimo explodes, dealing DMG equal to 100% of ATK to enemies within 3m around.',
  'DesIgna_Ultimate_4': 'Releases Daimo, possessing the enemy with highest DEF within 11m for 8s: the target\'s DEF reduced by 40%, and immediately struck by a Judgment Pillar, taking Magic DMG equal to 100% of ATK. During possession, Igna\'s normal attacks only hit this target. When possession ends, Daimo explodes, dealing DMG equal to 100% of ATK to enemies within 3m around. If the possessed target dies, Daimo jumps to another enemy with highest DEF within 11m, continuing the remaining time.',
  'DesIgna_Ultimate_5': 'Releases Daimo, possessing the enemy with highest DEF within 11m for 8s: the target\'s DEF reduced by 50%, and immediately struck by a Judgment Pillar, taking Magic DMG equal to 100% of ATK. During possession, Igna\'s normal attacks only hit this target. When possession ends, Daimo explodes, dealing DMG equal to 100% of ATK to enemies within 3m around. If the possessed target dies, Daimo jumps to another enemy with highest DEF within 11m, continuing the remaining time.',
  // Joshua
  'DesJoshua_Attack_1': 'Flicks a glass marble at the nearest enemy within 10m; on landing point it shatters, dealing Magic DMG equal to 50% of ATK to enemies within a 2m radius and applying 1 stack of "Memo" (max 3 stacks, 8s). CD: 1.5s.',
  'DesJoshua_Attack_2': 'Plants 3 glass marbles at the densest point of enemies; after 1s they explode sequentially, each dealing Magic DMG equal to 50% of ATK to enemies within a 2.5m radius and applying 1 stack of "Memo". CD: 8s.',
  'DesJoshua_Ultimate': 'The coat\'s black shadow engulfs all enemies within 8m, dealing Magic DMG equal to 80% of ATK, and detonates all their "Memo" stacks: each stack additionally deals DMG equal to 20% of ATK, and deals splash DMG equal to 50% of that portion to other enemies within 2m around.',
  'DesJoshua_Ultimate_1': 'The coat\'s black shadow engulfs all enemies within 8m, dealing Magic DMG equal to 100% of ATK, and detonates all their "Memo" stacks: each stack additionally deals DMG equal to 25% of ATK, and deals splash DMG equal to 50% of that portion to other enemies within 2m around.',
  'DesJoshua_Ultimate_2': 'The coat\'s black shadow engulfs all enemies within 8m, dealing Magic DMG equal to 100% of ATK, and detonates all their "Memo" stacks: each stack additionally deals DMG equal to 25% of ATK, and deals splash DMG equal to 50% of that portion to other enemies within 2m around. Detonated enemies regain 1 stack of "Memo".',
  'DesJoshua_Ultimate_3': 'The coat\'s black shadow engulfs all enemies within 8m, dealing Magic DMG equal to 120% of ATK, and detonates all their "Memo" stacks: each stack additionally deals DMG equal to 30% of ATK, and deals splash DMG equal to 50% of that portion to other enemies within 2m around. Detonated enemies regain 1 stack of "Memo".',
  'DesJoshua_Ultimate_4': 'The coat\'s black shadow engulfs all enemies within 8m, dealing Magic DMG equal to 120% of ATK, and detonates all their "Memo" stacks: each stack additionally deals DMG equal to 30% of ATK, and deals splash DMG equal to 50% of that portion to other enemies within 2m around. Detonated enemies regain 1 stack of "Memo". For every 10% HP Joshua loses, ultimate damage increases by 5% (max +45%).',
  'DesJoshua_Ultimate_5': 'The coat\'s black shadow engulfs all enemies within 8m, dealing Magic DMG equal to 140% of ATK, and detonates all their "Memo" stacks: each stack additionally deals DMG equal to 35% of ATK, and deals splash DMG equal to 50% of that portion to other enemies within 2m around. Detonated enemies regain 1 stack of "Memo". For every 10% HP Joshua loses, ultimate damage increases by 5% (max +45%).',
  // KPW-3
  'DesKPW-3_Attack_1': 'Heavy-strikes the nearest enemy within 5m with his mechanical arm, dealing Physical DMG equal to 50% of ATK.',
  'DesKPW-3_Attack_2': 'Expands protective armor, gaining a shield equal to 10% of own Max HP for 5s. CD: 9s.',
  'DesKPW-3_Ultimate': 'Sounds an alarm, Taunting all enemies within 3m for 2s; Taunted enemies can only attack Defender No.3. Gains a shield equal to 5% of own Max HP.',
  'DesKPW-3_Ultimate_1': 'Sounds an alarm, Taunting all enemies within 3m for 2s; Taunted enemies can only attack Defender No.3. Gains a shield equal to 7% of own Max HP.',
  'DesKPW-3_Ultimate_2': 'Sounds an alarm, Taunting all enemies within 3m for 4s; Taunted enemies can only attack Defender No.3. Gains a shield equal to 7% of own Max HP.',
  'DesKPW-3_Ultimate_3': 'Sounds an alarm, Taunting all enemies within 3m for 4s; Taunted enemies can only attack Defender No.3. Gains a shield equal to 9% of own Max HP.',
  'DesKPW-3_Ultimate_4': 'Sounds an alarm, Taunting all enemies within 5m for 4s; Taunted enemies can only attack Defender No.3. Gains a shield equal to 9% of own Max HP.',
  'DesKPW-3_Ultimate_5': 'Sounds an alarm, Taunting all enemies within 5m for 4s; Taunted enemies can only attack Defender No.3. Gains a shield equal to 12% of own Max HP.',
  // Laimont
  'DesLaimont_Attack_1': 'His fountain pen draws an ink stroke on his notebook, flying toward the nearest enemy within 15m, dealing Magic DMG equal to 75% of ATK. CD: 1.5s.',
  'DesLaimont_Attack_2': 'Throws a lemon slice at the allied unit with the most negative effects, dispelling 1 of its negative effects (prioritizing control effects), and increasing its damage dealt by 10% for 5s. CD: 9s.',
  'DesLaimont_Ultimate': 'Manually designates an area: each enemy within a 7m radius has up to 2 buffs dispelled; for each buff dispelled (counts as 1), deals Magic DMG equal to 60% of ATK to that enemy.',
  'DesLaimont_Ultimate_1': 'Manually designates an area: each enemy within a 7m radius has up to 2 buffs dispelled; for each buff dispelled (counts as 1), deals Magic DMG equal to 80% of ATK to that enemy.',
  'DesLaimont_Ultimate_2': 'Manually designates an area: each enemy within a 7m radius has up to 2 buffs dispelled; for each buff dispelled, deals Magic DMG equal to 80% of ATK to that enemy. The 1st buff dispelled from each enemy is not discarded; it is transferred to the allied unit with the lowest HP percentage, duration halved.',
  'DesLaimont_Ultimate_3': 'Manually designates an area: each enemy within a 7m radius has up to 2 buffs dispelled; for each buff dispelled, deals Magic DMG equal to 100% of ATK to that enemy. The first buff dispelled from each enemy is not discarded; it is transferred to the allied unit with the lowest HP percentage, duration halved.',
  'DesLaimont_Ultimate_4': 'Manually designates an area: each enemy within a 7m radius has up to 2 buffs dispelled; for each buff dispelled, deals Magic DMG equal to 100% of ATK to that enemy. The first buff dispelled from each enemy is not discarded; it is transferred to the allied unit with the lowest HP percentage, duration halved. Allies within range each randomly dispel 1 negative effect.',
  'DesLaimont_Ultimate_5': 'Manually designates an area: each enemy within a 7m radius has up to 2 buffs dispelled; for each buff dispelled, deals Magic DMG equal to 120% of ATK to that enemy. The first buff dispelled from each enemy is not discarded; it is transferred to the allied unit with the lowest HP percentage, duration halved. Allies within range each randomly dispel 1 negative effect.',
  // Liufeng
  'DesLiufeng_Attack_1': 'Right hook deals Physical DMG equal to 45% of ATK; follows with a fiery left straight punch, dealing Physical DMG equal to 25% of ATK to the target and enemies within 2m around, and applies 1 stack of Burn to the main target. CD: 1.5s.',
  'DesLiufeng_Attack_2': 'Leaps up smashing the ground, dealing Physical DMG equal to 100% of ATK to enemies within a 4m radius and applying 1 stack of Burn. If the target is between 5-10m away, charges over first then smashes. CD: 9s.',
  'DesLiufeng_Ultimate': 'Charges into the enemy group; his dragon tail spins sweeping 3 circles, each circle dealing Physical DMG equal to 100% of ATK to all enemies within a 5m radius and applying 1 stack of Burn.',
  'DesLiufeng_Ultimate_1': 'Charges into the enemy group; his dragon tail spins sweeping 3 circles, each circle dealing Physical DMG equal to 120% of ATK to all enemies within a 5m radius and applying 1 stack of Burn.',
  'DesLiufeng_Ultimate_2': 'Charges into the enemy group; his dragon tail spins sweeping 3 circles, each circle dealing Physical DMG equal to 120% of ATK to all enemies within a 5m radius and applying 1 stack of Burn. Burns 30% of his current HP, enveloping his whole body in flame; his own damage increases by 30% for 5s.',
  'DesLiufeng_Ultimate_3': 'Charges into the enemy group; his dragon tail spins sweeping 3 circles, each circle dealing Physical DMG equal to 140% of ATK to all enemies within a 5m radius and applying 1 stack of Burn. Burns 30% of his current HP, enveloping his whole body in flame; his own damage increases by 30% for 5s.',
  'DesLiufeng_Ultimate_4': 'Charges into the enemy group; his dragon tail spins sweeping 3 circles, each circle dealing Physical DMG equal to 140% of ATK to all enemies within a 5m radius and applying 1 stack of Burn. Burns 30% of his current HP, enveloping his whole body in flame; his own damage increases by 30% for 5s. When the ultimate ends, detonates all Burn stacks on enemies in range (regardless of stacks), each stack dealing Physical DMG equal to 60% of ATK.',
  'DesLiufeng_Ultimate_5': 'Charges into the enemy group; his dragon tail spins sweeping 3 circles, each circle dealing Physical DMG equal to 160% of ATK to all enemies within a 5m radius and applying 1 stack of Burn. Burns 30% of his current HP, enveloping his whole body in flame; his own damage increases by 30% for 5s. When the ultimate ends, detonates all Burn stacks on enemies in range (regardless of stacks), each stack dealing Physical DMG equal to 60% of ATK.',
  // Mikololo
  'DesMikololo_Attack_1': 'Flicks out a ball of fluff with a feather duster, dealing Magic DMG equal to 75% of ATK. CD: 2s.',
  'DesMikololo_Attack_2': 'Channels to cast, applying "Resupply" to the ally (including summons) with the lowest HP for 12s: restores HP equal to 10% of Mikololo\'s Max HP. When the Resupply target is hit to below 35% HP, Resupply bursts, restoring HP equal to 20% of Mikololo\'s Max HP, then disappears. CD: 10s.',
  'DesMikololo_Ultimate': 'All allies (including summons) restore HP equal to 15% of Mikololo\'s Max HP, and gain a shield equal to 10% of Mikololo\'s Max HP. All Resupplies on the field burst simultaneously.',
  'DesMikololo_Ultimate_1': 'All allies (including summons) restore HP equal to 15% of Mikololo\'s Max HP, and gain a shield equal to 10% of Mikololo\'s Max HP. All Resupplies on the field burst simultaneously. For 8s after the ultimate, all allies restore HP equal to 5% of Mikololo\'s Max HP per second.',
  'DesMikololo_Ultimate_2': 'All allies (including summons) restore HP equal to 18% of Mikololo\'s Max HP, and gain a shield equal to 12% of Mikololo\'s Max HP. All Resupplies on the field burst simultaneously. For 8s after the ultimate, all allies restore HP equal to 5% of Mikololo\'s Max HP per second.',
  'DesMikololo_Ultimate_3': 'All allies (including summons) restore HP equal to 18% of Mikololo\'s Max HP, and gain a shield equal to 12% of Mikololo\'s Max HP. All Resupplies on the field burst simultaneously. For 8s after the ultimate, all allies restore HP equal to 5% of Mikololo\'s Max HP per second. When the ultimate ends, applies Resupply to the 2 allies with lowest HP.',
  'DesMikololo_Ultimate_4': 'All allies (including summons) restore HP equal to 20% of Mikololo\'s Max HP, and gain a shield equal to 15% of Mikololo\'s Max HP. All Resupplies on the field burst simultaneously. For 8s after the ultimate, all allies restore HP equal to 5% of Mikololo\'s Max HP per second. When the ultimate ends, applies Resupply to the 2 allies with lowest HP.',
  'DesMikololo_Ultimate_5': 'All allies (including summons) restore HP equal to 20% of Mikololo\'s Max HP, and gain a shield equal to 15% of Mikololo\'s Max HP. All Resupplies on the field burst simultaneously. For 8s after the ultimate, all allies restore HP equal to 5% of Mikololo\'s Max HP per second. When the ultimate ends, applies Resupply to the 2 allies with lowest HP. For 10s after the ultimate, when an ally with Resupply takes fatal damage, Resupply blocks it for them: retains 1 HP, restores HP equal to 20% of Mikololo\'s Max HP, Resupply disappears.',
  // Oday
  'DesOday_Attack_1': 'The minute-hand magic wand shoots out a pointer light, attacking the nearest enemy within 15m, dealing Magic DMG equal to 75% of ATK. CD: 2s.',
  'DesOday_Attack_2': 'Selects the ally (excluding himself) with the longest remaining skill cooldown; immediately reduces his skill cooldown by 1.5s and restores 5 Energy. CD: 9s.',
  'DesOday_Ultimate': 'Aurora lights up the night sky: all allies immediately restore 15 Energy, skill cooldowns reduced by 2.5s.',
  'DesOday_Ultimate_1': 'Aurora lights up the night sky: all allies immediately restore 20 Energy, skill cooldowns reduced by 3s.',
  'DesOday_Ultimate_2': 'Aurora lights up the night sky: all allies immediately restore 20 Energy, skill cooldowns reduced by 3s, and enter "Overclock" for 6s, skill cooldown speed increased by 30%.',
  'DesOday_Ultimate_3': 'Aurora lights up the night sky: all allies immediately restore 25 Energy, skill cooldowns reduced by 3.5s, and enter "Overclock" for 6s, skill cooldown speed increased by 30%.',
  'DesOday_Ultimate_4': 'Aurora lights up the night sky: all allies immediately restore 25 Energy, skill cooldowns reduced by 3.5s, and enter "Overclock" for 6s, skill cooldown speed increased by 30%. During Overclock, for every 1 skill an ally casts, Oday restores 5 Energy.',
  'DesOday_Ultimate_5': 'Aurora lights up the night sky: all allies immediately restore 30 Energy, skill cooldowns reduced by 4s, and enter "Overclock" for 6s, skill cooldown speed increased by 30%. During Overclock, for every 1 skill an ally casts, Oday restores 5 Energy.',
  // Opray
  'DesOpray_Attack_1': 'Fires a bullet through the horn, dealing Magic DMG equal to 75% of ATK at a range of 15m. CD: 1.5s.',
  'DesOpray_Attack_2': 'Uses far-reaching voice transmission to link with the 2 allies with highest ATK, without range limit, increasing their ATK by 15% for 8s.',
  'DesOpray_Ultimate': 'Broadcast to the whole team: all allies\' ATK increased by 20%, CRIT Rate increased by 15%, for 10s.',
  'DesOpray_Ultimate_1': 'Broadcast to the whole team: all allies\' ATK increased by 25%, CRIT Rate increased by 15%, for 10s.',
  'DesOpray_Ultimate_2': 'Broadcast to the whole team: all allies\' ATK increased by 25%, CRIT Rate increased by 15%, for 10s. During the ultimate, all allies\' CRIT DMG increased by 30%.',
  'DesOpray_Ultimate_3': 'Broadcast to the whole team: all allies\' ATK increased by 25%, CRIT Rate increased by 20%, for 10s. During the ultimate, all allies\' CRIT DMG increased by 30%.',
  'DesOpray_Ultimate_4': 'Broadcast to the whole team: all allies\' ATK increased by 25%, CRIT Rate increased by 20%, for 10s. During the ultimate, all allies\' CRIT DMG increased by 30%. When casting the ultimate, immediately completes one "Tactical Comms" with all allies; all gain the skill link buff.',
  'DesOpray_Ultimate_5': 'Broadcast to the whole team: all allies\' ATK increased by 30%, CRIT Rate increased by 30%, for 10s. During the ultimate, all allies\' CRIT DMG increased by 30%. When casting the ultimate, immediately completes one "Tactical Comms" with all allies; all gain the skill link buff.',
  // Piece
  'DesPiece_Attack_1': 'Rides a sweeping robot charging at the nearest enemy within 8m, swiping with her claws, dealing Physical DMG equal to 50% of ATK.',
  'DesPiece_Attack_2': 'Kicks a colorful plastic ball to the ally with highest ATK (excluding herself), playing with them for a while: their damage dealt increases by 15% for 6s. CD: 10s.',
  'DesPiece_Ultimate': 'Opens the cardboard-box fortress; all allies take 15% reduced damage for 5s.',
  'DesPiece_Ultimate_1': 'Opens the cardboard-box fortress; all allies take 17% reduced damage for 5s.',
  'DesPiece_Ultimate_2': 'Opens the cardboard-box fortress; all allies take 22% reduced damage for 5s.',
  'DesPiece_Ultimate_3': 'Opens the cardboard-box fortress; all allies take 25% reduced damage for 5s.',
  'DesPiece_Ultimate_4': 'Opens the cardboard-box fortress; all allies take 25% reduced damage for 8s.',
  'DesPiece_Ultimate_5': 'Opens the cardboard-box fortress; all allies take 30% reduced damage for 8s.',
  // RTW-5
  'DesRTW-5_Attack_1': 'Fires a scan needle, attacking the nearest enemy within 11m, dealing Physical DMG equal to 50% of ATK. CD: 2s.',
  'DesRTW-5_Attack_2': 'Restores HP equal to 150% of ATK to the ally with the lowest HP percentage. CD: 9s.',
  'DesRTW-5_Ultimate': 'Plays classical music; all allies restore HP equal to 15% of ATK per second for 5s.',
  'DesRTW-5_Ultimate_1': 'Plays classical music; all allies restore HP equal to 17% of ATK per second for 5s.',
  'DesRTW-5_Ultimate_2': 'Plays classical music; all allies restore HP equal to 27% of ATK per second for 5s.',
  'DesRTW-5_Ultimate_3': 'Plays classical music; all allies restore HP equal to 29% of ATK per second for 5s.',
  'DesRTW-5_Ultimate_4': 'Plays classical music; all allies restore HP equal to 29% of ATK per second for 8s.',
  'DesRTW-5_Ultimate_5': 'Plays classical music; all allies restore HP equal to 31% of ATK per second for 8s.',
  // Ricochet
  'DesRicochet_Attack_1': 'Swings a baseball bat attacking the target (prioritizes Taunted enemies), dealing Physical DMG equal to 75% of ATK. CD: 1.5s.',
  'DesRicochet_Attack_2': 'Continuously swings the bat, dealing Physical DMG equal to 100% of ATK to all enemies in the frontal fan-shaped area and reducing their DEF by 15% for 8s. CD: 7s.',
  'DesRicochet_Ultimate': 'Summons a flaming motorcycle charging forward, dealing Physical DMG equal to 200% of ATK to enemies along the path (3m wide, 10m long), and knocking them toward Fang\'s side (toward our guardian character when Fang is absent).',
  'DesRicochet_Ultimate_1': 'Summons a flaming motorcycle charging forward, dealing Physical DMG equal to 200% of ATK to enemies along the path (3m wide, 10m long), and knocking them toward Fang\'s side (toward our guardian character when Fang is absent). For 8s after the ultimate, 25% of damage taken by Fang is instead borne by Ricochet (shares with the ally with lowest HP when Fang is absent).',
  'DesRicochet_Ultimate_2': 'Summons a flaming motorcycle charging forward, dealing Physical DMG equal to 250% of ATK to enemies along the path (3m wide, 10m long), and knocking them toward Fang\'s side (toward our guardian character when Fang is absent). For 8s after the ultimate, 25% of damage taken by Fang is instead borne by Ricochet (shares with the ally with lowest HP when Fang is absent).',
  'DesRicochet_Ultimate_3': 'Summons a flaming motorcycle charging forward, dealing Physical DMG equal to 250% of ATK to enemies along the path (3m wide, 10m long), and knocking them toward Fang\'s side (toward our guardian character when Fang is absent). For 8s after the ultimate, 25% of damage taken by Fang is instead borne by Ricochet (shares with the ally with lowest HP when Fang is absent). For 8s after the ultimate, when Ricochet attacks Taunted enemies, 15% of damage converts to healing Fang (heals Ricochet himself when Fang is absent).',
  'DesRicochet_Ultimate_4': 'Summons a flaming motorcycle charging forward, dealing Physical DMG equal to 300% of ATK to enemies along the path (3m wide, 10m long), and knocking them toward Fang\'s side (toward our guardian character when Fang is absent). For 8s after the ultimate, 25% of damage taken by Fang is instead borne by Ricochet (shares with the ally with lowest HP when Fang is absent). For 8s after the ultimate, when Ricochet attacks Taunted enemies, 15% of damage converts to healing Fang (heals Ricochet himself when Fang is absent).',
  'DesRicochet_Ultimate_5': 'Summons a flaming motorcycle charging forward, dealing Physical DMG equal to 300% of ATK to enemies along the path (3m wide, 10m long), and knocking them toward Fang\'s side (toward our guardian character when Fang is absent). For 8s after the ultimate, 35% of damage taken by Fang is instead borne by Ricochet (shares with the ally with lowest HP when Fang is absent). For 8s after the ultimate, when Ricochet attacks Taunted enemies, 15% of damage converts to healing Fang (heals Ricochet himself when Fang is absent). After the charge ends, immediately resets Fang\'s "Severed Traces" cooldown (resets Ricochet\'s own skill when Fang is absent).',
  // Rydon
  'DesRydon_Attack_1': 'The magic staff ejects a light seed, attacking the nearest enemy within 15m, dealing Magic DMG equal to 75% of ATK. CD: 2s.',
  'DesRydon_Attack_2': 'Plants a grapevine on the ally with the lowest HP percentage: immediately restores HP equal to 150% of ATK, afterwards within 6s restores 25% per second. CD: 8s.',
  'DesRydon_Ultimate': 'Recalls the damage all allies took over the past 3s; each person immediately restores 20% of it (at least 100% of ATK), afterwards within 5s restores HP equal to 20% of ATK per second.',
  'DesRydon_Ultimate_1': 'Recalls the damage all allies took over the past 3s; each person immediately restores 25% of it (at least 110% of ATK), afterwards within 5s restores HP equal to 25% of ATK per second.',
  'DesRydon_Ultimate_2': 'Recalls the damage all allies took over the past 5s; each person immediately restores 25% of it (at least 110% of ATK), afterwards within 5s restores HP equal to 25% of ATK per second.',
  'DesRydon_Ultimate_3': 'Recalls the damage all allies took over the past 5s; each person immediately restores 30% of it (at least 120% of ATK), afterwards within 5s restores HP equal to 30% of ATK per second.',
  'DesRydon_Ultimate_4': 'Recalls the damage all allies took over the past 5s; each person immediately restores 30% of it (at least 120% of ATK), afterwards within 5s restores HP equal to 30% of ATK per second. Overflow healing from the ultimate converts into a shield, at most equal to 100% of ATK, for 5s.',
  'DesRydon_Ultimate_5': 'Recalls the damage all allies took over the past 5s; each person immediately restores 35% of it (at least 130% of ATK), afterwards within 5s restores HP equal to 35% of ATK per second. Overflow healing from the ultimate converts into a shield, at most equal to 100% of ATK, for 5s.',
  // Sacador
  'DesSacador_Attack_1': 'Waves his staff; after a 0.5s wind-up, fires a light bullet at the enemy (flight speed 30); on hit deals Magic DMG equal to 75% of ATK. CD: 2s.',
  'DesSacador_Attack_2': 'Channels for 1s, restoring HP equal to 70% of ATK to the 3 allies (including himself) with the lowest HP percentages. CD: 8s.',
  'DesSacador_Ultimate': 'He floats up, peace doves circling around him; channels for 1s, restoring HP equal to 100% of ATK to all allies.',
  'DesSacador_Ultimate_1': 'He floats up, peace doves circling around him; channels for 1s, restoring HP equal to 100% of ATK to all allies, at the same time reviving the first fallen ally, restoring 30% of their Max HP, and making them invincible for 2s (once per battle).',
  'DesSacador_Ultimate_2': 'He floats up, peace doves circling around him; channels for 1s, restoring HP equal to 125% of ATK to all allies, at the same time reviving the first fallen ally, restoring 30% of their Max HP, and making them invincible for 2s (once per battle).',
  'DesSacador_Ultimate_3': 'He floats up, peace doves circling around him; channels for 1s, restoring HP equal to 125% of ATK to all allies, at the same time reviving the first fallen ally, restoring 30% of their Max HP, and making them invincible for 2s (once per battle); and applies sustained healing to all allies: within 8s restores HP equal to 20% of ATK per second.',
  'DesSacador_Ultimate_4': 'He floats up, peace doves circling around him; channels for 1s, restoring HP equal to 150% of ATK to all allies, at the same time reviving the first fallen ally, restoring 30% of their Max HP, and making them invincible for 2s (once per battle); and applies sustained healing to all allies: within 8s restores HP equal to 20% of ATK per second.',
  'DesSacador_Ultimate_5': 'He floats up, peace doves circling around him; channels for 1s, restoring HP equal to 150% of ATK to all allies, at the same time reviving 3 allies sequentially in falling order, restoring 50% of their Max HP, and making them invincible for 2s (once per battle); and applies sustained healing to all allies: within 8s restores HP equal to 20% of ATK per second.',
  // Scorpion
  'DesScorpion_Attack_1': 'Uses mantis blades to deal Physical DMG equal to 75% of ATK to the target. CD: 1.2s.',
  'DesScorpion_Attack_2': 'Throws out a poison bottle, dealing Physical DMG equal to 100% of ATK to all enemies within a 3m radius and applying 1 stack of "Poison" (each stack deals Physical DMG equal to 20% of ATK per second for 5s). CD: 8s.',
  'DesScorpion_Ultimate': 'The tail sting rapidly sweeps 4 times, each time dealing Physical DMG equal to 35% of ATK to all enemies within 8m, each hit stacking 1 Poison.',
  'DesScorpion_Ultimate_1': 'The tail sting rapidly sweeps 4 times, each time dealing Physical DMG equal to 35% of ATK to all enemies within 8m, each hit stacking 1 Poison. Enemies killed by the ultimate spread their Poison to enemies within 3m around them; Scorpion restores 5 Energy.',
  'DesScorpion_Ultimate_2': 'The tail sting rapidly sweeps 4 times, each time dealing Physical DMG equal to 45% of ATK to all enemies within 8m, each hit stacking 1 Poison. Enemies killed by the ultimate spread their Poison to enemies within 3m around them; Scorpion restores 5 Energy.',
  'DesScorpion_Ultimate_3': 'The tail sting rapidly sweeps 6 times, each time dealing Physical DMG equal to 45% of ATK to all enemies within 8m, each hit stacking 1 Poison. Enemies killed by the ultimate spread their Poison to enemies within 3m around them; Scorpion restores 5 Energy.',
  'DesScorpion_Ultimate_4': 'The tail sting rapidly sweeps 6 times, each time dealing Physical DMG equal to 60% of ATK to all enemies within 8m, each hit stacking 1 Poison. Enemies killed by the ultimate spread their Poison to enemies within 3m around them; Scorpion restores 5 Energy.',
  'DesScorpion_Ultimate_5': 'The tail sting rapidly sweeps 6 times, each time dealing Physical DMG equal to 60% of ATK to all enemies within 8m, each hit stacking 1 Poison. Enemies killed by the ultimate spread their Poison to enemies within 3m around them; Scorpion restores 5 Energy. The final sweep detonates all Poison in range; each stack immediately deals DMG equal to 60% of ATK; when the target\'s HP is below 50%, detonation damage increases by a further 20%.',
  // Serval
  'DesServal_Attack_1': 'Melee-stabs the current target, dealing Physical DMG equal to 75% of ATK. Every 3rd attack instead uses beast claws to tear, dealing Physical DMG equal to 95% of ATK and applying 1 stack of "Laceration" (deals Physical DMG equal to 20% of ATK per second for 4s, max 3 stacks). CD: 1.5s.',
  'DesServal_Attack_2': 'Leaps pouncing at the enemy with lowest HP percentage within 8m, dealing Physical DMG equal to 150% of ATK, and marks it as "Prey" for 6s: damage to Prey increased by 15%, normal attacks only target Prey. CD: 8s.',
  'DesServal_Ultimate': 'Slips into shadow pouncing at Prey, consecutively tearing 3 times, each dealing Physical DMG equal to 80% of ATK; the final strike detonates all "Laceration" on the target, each stack immediately dealing DMG equal to 10% of ATK. During the tearing, Serval cannot be selected.',
  'DesServal_Ultimate_1': 'Slips into shadow pouncing at Prey, consecutively tearing 3 times, each dealing Physical DMG equal to 90% of ATK; the final strike detonates all "Laceration" on the target, each stack immediately dealing DMG equal to 15% of ATK. During the tearing, Serval cannot be selected.',
  'DesServal_Ultimate_1 ': 'Fires 5 scatter darts in a 180-degree frontal fan, attack range 5m, dealing DMG equal to 100% of ATK to targets in range, and generating a BUFF increasing damage by 20% for 6s.',
  'DesServal_Ultimate_2': 'Slips into shadow pouncing at Prey, consecutively tearing 5 times, each dealing Physical DMG equal to 90% of ATK; the final strike detonates all "Laceration" on the target, each stack immediately dealing DMG equal to 15% of ATK. During the tearing, Serval cannot be selected.',
  'DesServal_Ultimate_3': 'Slips into shadow pouncing at Prey, consecutively tearing 5 times, each dealing Physical DMG equal to 100% of ATK; the final strike detonates all "Laceration" on the target, each stack immediately dealing DMG equal to 20% of ATK. During the tearing, Serval cannot be selected.',
  'DesServal_Ultimate_4': 'Slips into shadow pouncing at Prey, consecutively tearing 5 times, each dealing Physical DMG equal to 100% of ATK; the final strike detonates all "Laceration" on the target, each stack immediately dealing DMG equal to 20% of ATK. During the tearing, Serval cannot be selected. If the target dies during tearing, the remaining tears transfer to the enemy with lowest HP percentage within 8m.',
  'DesServal_Ultimate_5': 'Slips into shadow pouncing at Prey, consecutively tearing 5 times, each dealing Physical DMG equal to 110% of ATK; the final strike detonates all "Laceration" on the target, each stack immediately dealing DMG equal to 25% of ATK. During the tearing, Serval cannot be selected. If the target dies during tearing, the remaining tears transfer to the enemy with lowest HP percentage within 8m.',
  // Severin
  'DesSeverin_Attack_1': 'Summons a flock of bats pouncing and biting the nearest enemy, dealing Magic DMG equal to 75% of ATK. CD: 1.5s.',
  'DesSeverin_Attack_2': 'Fires a blood bullet toward the densest point of enemies, dealing Magic DMG equal to 75% of ATK to the target. After 1s, blood explosion: dealing Magic DMG equal to 100% of ATK to enemies within 3m and Silencing them for 1.5s. On hit, ignites 1 stack of Blood Flame, max 3 stacks. CD: 8s.',
  'DesSeverin_Attack_2h': 'Randomly selects 1 enemy within 10m and fires a bullet, dealing DMG equal to 100% of ATK; after a 1s delay, at the target\'s side deals blood-explosion AoE DMG equal to 200% of ATK with a 3m damage range, and has a 30% chance to Silence the hit target for 3s.',
  'DesSeverin_Attack_2hh': 'Randomly selects 1 enemy within 10m and fires a bullet, dealing DMG equal to 100% of ATK; after a 1s delay, at the target\'s side deals blood-explosion AoE DMG equal to 200% of ATK with a 3m damage range, and has a 30% chance to Silence the hit target for 3s.',
  'DesSeverin_Ultimate': 'Reversing Sands activated: all enemies Freeze for 1.5s; then each enemy suffers one blood explosion, dealing Magic DMG equal to 100% of ATK. Consumes all Blood Flames; each stack additionally deals Magic DMG equal to 20% of ATK.',
  'DesSeverin_Ultimate_1': 'Reversing Sands activated: all enemies Freeze for 2.5s; during Freeze, enemies take 20% increased damage from Severin. Then each enemy suffers one blood explosion, dealing Magic DMG equal to 100% of ATK. Consumes all Blood Flames; each stack additionally deals Magic DMG equal to 20% of ATK.',
  'DesSeverin_Ultimate_2': 'Reversing Sands activated: all enemies Freeze for 2.5s; during Freeze, enemies take 20% increased damage from Severin. Then each enemy suffers one blood explosion, dealing Magic DMG equal to 125% of ATK. Consumes all Blood Flames; each stack additionally deals Magic DMG equal to 20% of ATK.',
  'DesSeverin_Ultimate_3': 'Reversing Sands activated: all enemies Freeze for 2.5s; during Freeze, enemies take 20% increased damage from Severin. Then each enemy suffers one blood explosion, dealing Magic DMG equal to 125% of ATK. Consumes all Blood Flames; each stack additionally deals Magic DMG equal to 20% of ATK. After blood explosion, Ignites each enemy, dealing Magic DMG equal to 20% of ATK per second for 4s.',
  'DesSeverin_Ultimate_4': 'Reversing Sands activated: all enemies Freeze for 2.5s; during Freeze, enemies take 20% increased damage from Severin. Then each enemy suffers one blood explosion, dealing Magic DMG equal to 150% of ATK. Consumes all Blood Flames; each stack additionally deals Magic DMG equal to 20% of ATK. After blood explosion, Ignites each enemy, dealing Magic DMG equal to 20% of ATK per second for 4s.',
  'DesSeverin_Ultimate_5': 'Reversing Sands activated: all enemies Freeze for 2.5s; during Freeze, enemies take 20% increased damage from Severin. Then each enemy suffers one blood explosion, dealing Magic DMG equal to 150% of ATK. Consumes all Blood Flames; each stack additionally deals Magic DMG equal to 20% of ATK. After blood explosion, Ignites each enemy, dealing Magic DMG equal to 20% of ATK per second for 4s. Immediately after the ultimate ends, gains 2 stacks of Blood Flame.',
  // Zero
  'DesZero_Attack_1': 'Emits a psychokinetic wave toward the nearest target within 10m attack range, dealing Magic DMG equal to 75% of ATK, and dealing Magic DMG equal to 25% of ATK to other enemies within 2m around.',
  'DesZero_Attack_2': 'Draws her weapon, herself motionless; attacks the nearest enemy within 10m 3 times, each time dealing Magic DMG equal to 55% of ATK to the target and enemies within 2.5m around.',
  'DesZero_Ultimate': 'Summons a magic circle of 7.5m radius for 3.5s, dealing damage 4 times to enemies inside the circle, each time Magic DMG equal to 50% of ATK, and Imprisons enemies inside the circle. During casting, Zero cannot move and can be interrupted.',
  'DesZero_Ultimate_1': 'Summons a magic circle of 7.5m radius for 3.5s, dealing damage 4 times to enemies inside the circle, each time Magic DMG equal to 50% of ATK, and Imprisons enemies inside the circle. At the same time 4 red-crystal energies appear behind Zero, attacking random enemies inside the circle 4 times; each hit deals Magic DMG equal to 70% of ATK, on hit exploding again within 2m of the hit point dealing Magic DMG equal to 50% of ATK. During casting, Zero cannot move and can be interrupted.',
  'DesZero_Ultimate_2': 'Summons a magic circle of 7.5m radius for 3.5s, dealing damage 4 times to enemies inside the circle, each time Magic DMG equal to 60% of ATK, and Imprisons enemies inside the circle. At the same time 4 red-crystal energies appear behind Zero, attacking random enemies inside the circle 4 times; each hit deals Magic DMG equal to 70% of ATK, on hit exploding again within 2m of the hit point dealing Magic DMG equal to 50% of ATK. During casting, Zero cannot move and can be interrupted.',
  'DesZero_Ultimate_3': 'Summons a magic circle of 7.5m radius for 5s, dealing damage 4 times to enemies inside the circle, each time Magic DMG equal to 60% of ATK, and Imprisons enemies inside the circle. At the same time 4 red-crystal energies appear behind Zero, attacking random enemies inside the circle a total of 6 times; each hit deals Magic DMG equal to 80% of ATK, on hit exploding, dealing Magic DMG equal to 50% of ATK to enemies within 4m. During casting, Zero cannot move and can be interrupted.',
  'DesZero_Ultimate_4': 'Summons a magic circle of 7.5m radius for 5s, dealing damage 4 times to enemies inside the circle, each time Magic DMG equal to 75% of ATK, and Imprisons enemies inside the circle. At the same time 4 red-crystal energies appear behind Zero, attacking random enemies inside the circle a total of 6 times; each hit deals Magic DMG equal to 80% of ATK, on hit exploding, dealing Magic DMG equal to 50% of ATK to enemies within 4m. During casting, Zero cannot move and can be interrupted.',
  'DesZero_Ultimate_5': 'Summons a magic circle of 7.5m radius for 5s, dealing damage 4 times to enemies inside the circle, each time Magic DMG equal to 75% of ATK, and Imprisons enemies inside the circle. At the same time 4 red-crystal energies appear behind Zero, attacking random enemies inside the circle a total of 6 times; each hit deals Magic DMG equal to 100% of ATK, on hit exploding, dealing Magic DMG equal to 60% of ATK to enemies within 4m. During summoning the magic circle, Zero will not be interrupted; when the circle ends, the second personality briefly appears, dealing Magic DMG equal to 250% of ATK to all enemies inside the circle.',
  'DesIgna_Attack_1 ': 'Single-target attack. Deals Magic DMG equal to 100% of its ATK to the aggro target.',
  // Hero talents (HoYoverse style)
  'HeroTalentDes.3001104': 'ATK increased by {0}.',
  'HeroTalentDes.3001115': 'When Grapevine ends, it bears a bunch of grapes, restoring HP equal to 80% of ATK to another ally with the lowest HP percentage within 3m around the target.',
  'HeroTalentDes.3001125': 'When the target\'s HP is below 30%, Grapevine\'s immediate healing increases by 50%.',
  'HeroTalentDes.3002104': 'ATK increased by {0}.',
  'HeroTalentDes.3002115': 'At the same time, plants another trap at the second densest point; effect the same.',
  'HeroTalentDes.3002125': 'Enemies whose DEF was reduced by the trap: within 6s, every time they are hit by an ally attack, DEF is further reduced by 1%, up to an additional 10% reduction.',
  'HeroTalentDes.3003102': 'CRIT Rate increased by {0}.',
  'HeroTalentDes.3003104': 'ATK increased by {0}.',
  'HeroTalentDes.3003115': 'Colorful Ball\'s damage increase additionally increases by 5%.',
  'HeroTalentDes.3003125': 'Colorful Ball\'s cooldown shortened from 10s to 8s.',
  'HeroTalentDes.3004102': 'Max HP increased by {0}.',
  'HeroTalentDes.3004104': 'ATK increased by {0}.',
  'HeroTalentDes.3004115': 'Body Scan additionally increases healing by 20%.',
  'HeroTalentDes.3004125': 'Body Scan\'s cooldown shortened from 9s to 7s.',
  'HeroTalentDes.3005102': 'Max HP increased by {0}.',
  'HeroTalentDes.3005104': 'DEF increased by {0}.',
  'HeroTalentDes.3005115': 'Defensive Stance\'s shield additionally increases by 5%.',
  'HeroTalentDes.3005125': 'Defensive Stance\'s cooldown shortened from 9s to 7s.',
  'HeroTalentDes.3006104': 'Max HP increased by {0}.',
  'HeroTalentDes.3006115': 'Each time Utility Pack is used, takes out 1 additional item in sequence; effect is 50%.',
  'HeroTalentDes.3006125': 'Each time Utility Pack is used, Anthony gains a shield equal to 100% of ATK for 4s.',
  'HeroTalentDes.3007104': 'Max HP increased by {0}.',
  'HeroTalentDes.3007115': 'Advance the Hour Hand additionally selects 1 ally; effect halved.',
  'HeroTalentDes.3007125': 'Allies accelerated by Advance the Hour Hand gain 30% increased Energy gained from attacks within 5s.',
  'HeroTalentDes.4001104': 'CRIT Rate increased by {0}.',
  'HeroTalentDes.4001115': 'When Pounce Kill\'s target HP is below 30%, that hit\'s damage increases by 50%.',
  'HeroTalentDes.4001125': 'When Prey dies, Pounce Kill\'s remaining cooldown is immediately halved.',
  'HeroTalentDes.4002104': 'ATK increased by {0}.',
  'HeroTalentDes.4002115': 'Tactical Comms\' link count increased from 2 to 3 people.',
  'HeroTalentDes.4002125': 'Linked allies\' CRIT Rate also increases by 15%.',
  'HeroTalentDes.4003104': 'ATK increased by {0}.',
  'HeroTalentDes.4003115': 'First Aid Kit also throws one to the ally with the second-lowest HP; effect the same.',
  'HeroTalentDes.4003125': 'Allies healed by First Aid Kit gain a shield equal to 100% of ATK for 5s.',
  'HeroTalentDes.4004104': 'DEF increased by {0}.',
  'HeroTalentDes.4004115': 'Dragon Leap\'s applied Burn changes from 1 stack to 2 stacks.',
  'HeroTalentDes.4004125': 'Damage dealt to Burn targets increases by 20%.',
  'HeroTalentDes.4005104': 'Max HP increased by {0}.',
  'HeroTalentDes.4005115': 'A Lemon Slice dispels up to 2 negative effects at most each time.',
  'HeroTalentDes.4005125': 'When A Lemon Slice dispels a control effect, the target\'s skill cooldown immediately reduces by 2s.',
  'HeroTalentDes.4006104': 'DEF increased by {0}.',
  'HeroTalentDes.4006115': 'Water Bomb\'s per-hit "Memo" stacks change from 1 stack to 2 stacks.',
  'HeroTalentDes.4006125': 'Enemies killed by Water Bomb explode again on the spot, dealing Magic DMG equal to 50% of ATK to enemies within a 2.5m radius (chained explosions do not chain further).',
  'HeroTalentDes.4007104': 'ATK increased by {0}.',
  'HeroTalentDes.4008104': 'ATK increased by {0}.',
  'HeroTalentDes.5001104': 'ATK increased by {0}.',
  'HeroTalentDes.5001115': 'Each hit of Authority in Unison applies 1 stack of Red Crystal Mark to enemies, max 3 stacks, for 8s. Ultimate damage to marked enemies increases by 10% per stack.',
  'HeroTalentDes.5001125': 'For every 1 enemy hit by Authority in Unison, Zero restores 2 Ultimate Energy, max 6 Energy restored per cast.',
  'HeroTalentDes.5002104': 'Max HP increased by {0}.',
  'HeroTalentDes.5002115': 'Severed Traces\' final strike shakes open the ground, Taunting all enemies within 3m around the target for 4s.',
  'HeroTalentDes.5002125': '20% of damage dealt by enemies Taunted by Fang converts to healing Fang.',
  'HeroTalentDes.5003104': 'ATK increased by {0}.',
  'HeroTalentDes.5003115': 'Clinical Prescription\'s healing increases by 20%.',
  'HeroTalentDes.5003125': 'Allies treated by Clinical Prescription restore HP equal to 10% of ATK per second within 5s.',
  'HeroTalentDes.5004104': 'Max HP increased by {0}.',
  'HeroTalentDes.5004115': 'Blood Explosion range expands from 3m to 4m, changed to a star-shaped mega explosion.',
  'HeroTalentDes.5004125': 'Casting time shortened from 4.4s to 2.7s; ignites 2 stacks of Blood Flame each time.',
  'HeroTalentDes.5005104': 'CRIT DMG increased by {0}.',
  'HeroTalentDes.5005115': 'Poison stacks up to 3 stacks max; each application adds 1 stack and refreshes duration.',
  'HeroTalentDes.5005125': 'Damage dealt to Poisoned targets increases by 20%.',
  'HeroTalentDes.5006104': 'ATK increased by {0}.',
  'HeroTalentDes.5006115': 'During Taunt, AXE\'s damage taken is reduced by 20%.',
  'HeroTalentDes.5006125': 'During Taunt, for every 1 hit taken, reflects Physical DMG equal to 5% of Max HP to the attacker.',
  'HeroTalentDes.5007104': 'CRIT Rate increased by {0}.',
  'HeroTalentDes.5007115': 'Ricochet\'s damage to Taunted enemies increases by 25%.',
  'HeroTalentDes.5007125': 'When "Bad Advice" hits a Taunted enemy, additionally deals Physical DMG equal to 60% of ATK and extends that enemy\'s Taunt by 2s.',
  'HeroTalentDes.5008104': 'ATK increased by {0}.',
  'HeroTalentDes.5009104': 'ATK increased by {0}.',
  'HeroTalentDes.5010104': 'ATK increased by {0}.',
  'HeroTalentDes.5010115': 'At finale, drops 1 additional red ball; each time summons 2 Bomb Dolls.',
  'HeroTalentDes.5010125': 'For every 1 troupe member on the field, Coviello\'s damage increases by 6%, max 30%.',
  'HeroTalentDes.5011104': 'ATK increased by {0}.',
  'HeroTalentDes.5011115': 'Also applies Resupply to the ally with the second-lowest HP.',
  'HeroTalentDes.5011125': 'Allies with Resupply have ATK increased by 10%.',
  'HeroTalentDes.Buff.AtkCdCut': 'Normal Attack cooldown reduced by 20%.',
  'HeroTalentDes.Buff.AtkDmgUp': 'Normal Attack damage increased by 5%.',
  'HeroTalentDes.Buff.Skill2CdCut': 'Skill cooldown reduced by 20%.',
  'HeroTalentDes.Buff.Skill2DmgUp': 'Skill damage increased by 5%.',
  // Abyss buffs
  'AbyssBuffCond.Active': 'Active',
  'AbyssBuffCond.Passive': 'Passive',
  'AbyssBuffDes.90001': 'In this battle, all allies\' ATK increases by 5%.',
  'AbyssBuffDes.90002': 'At battle start, all allies gain a shield equal to 10% of their Max HP; the shield disappears when depleted.',
  'AbyssBuffDes.90003': 'Within 10s after battle starts, all allies restore 100 HP per second.',
  'AbyssBuffDes.90004': 'In this battle, all enemies\' DEF reduced by 5%.',
  'AbyssBuffDes.90005': 'Within 10s after battle starts, all enemies take 50 damage per second and take 10% increased Physical damage.',
  'AbyssBuffDes.90006': 'Within 10s after battle starts, all enemies take 50 damage per second and take 10% increased Magic damage.',
  'AbyssBuffDes.90007': 'At 30s into battle, the ally with the lowest current HP gains a shield equal to 10% of their Max HP; the shield disappears when depleted.',
  'AbyssBuffEffect.Control': 'Control',
  'AbyssBuffEffect.Output': 'Output',
  'AbyssBuffEffect.Survive': 'Survival',
  'AbyssBuffName.90001': 'ATK Up',
  'AbyssBuffName.90002': 'Shield',
  'AbyssBuffName.90003': 'Regeneration',
  'AbyssBuffName.90004': 'DEF Down',
  'AbyssBuffName.90005': 'Burn',
  'AbyssBuffName.90006': 'Poison',
  'AbyssBuffName.90007': 'Shield',
  'BuffDes.3001': 'Cannot move for 3s.',
  'BuffDes.6012': 'DEF reduced by 10%, stackable up to 5 stacks, for 8s.',
  // SubCard talents
  'SubcardTalentDes1': 'ATK increased by {0}',
  'SubcardTalentDes2': 'DEF increased by {0}',
  'SubcardTalentDes201': 'Skill DMG <color=#FF954F>increased by {0}</color>',
  'SubcardTalentDes202': 'Skills ignore <color=#FF954F>{0}%% of enemy DEF',
  'SubcardTalentDes203': 'After casting ultimate, gain Dodge {0} <color=#FF954F>for {1}s',
  'SubcardTalentDes204': 'Ultimate <color=#FF954F>DMG increased by {0}%%',
  'SubcardTalentDes205': 'After dodging, restores own HP by {0}',
  'SubcardTalentDes206': 'Shock <color=#FF954F>enhanced by {0}%%',
  'SubcardTalentDes207': 'Poison <color=#FF954F>enhanced by {0}%%',
  'SubcardTalentDes208': 'Burn <color=#FF954F>enhanced by {0}%%',
  'SubcardTalentDes209': 'Freeze <color=#FF954F>enhanced by {0}%%',
  'SubcardTalentDes210': 'Darkness <color=#FF954F>enhanced by {0}%%',
  'SubcardTalentDes211': 'Ultimate also restores allies\' HP by {0}',
  'SubcardTalentDes212': 'The first time at death\'s door, invincible for {0}s',
  'SubcardTalentDes213': 'Casting ultimate restores {0} Energy',
  'SubcardTalentDes3': 'HP increased by {0}',
  'SubcardTalentDes301': 'After taking damage each time, the next healing received increases by 5%, stacking up to 5 times.',
  'SubcardTalentDes302': 'Healing effectiveness increased by 10%; if the target\'s HP is below 50% when healing, further increased by 10%.',
  'SubcardTalentDes303': 'ATK increased by 10%, ignoring 12% of enemy DEF.',
  'SubcardTalentDes304': 'After casting ultimate, restores 15% Energy — one and a half bars of Energy.',
  'SubcardTalentDes305': 'After casting ultimate, Skill 1 and Skill 2 damage effects increase by 10% for 10s.',
  'SubcardTalentDes306': 'Healing effectiveness increased by 8%; when healing, has a 30% chance to dispel negative effects on allies.',
  'SubcardTalentDes307': 'Healing effectiveness increased by 8%; allies healed have damage increased by 3% for 10s.',
  'SubcardTalentDes308': 'Ultimate damage increased by 15%; has a chance to dispel enemy BUFFs.',
  'SubcardTalentDes309': 'Natural damage increased by 5%; when casting Skill 1, has a chance to gain 50 Energy (half a bar).',
  'SubcardTalentDes310': 'After a Normal Attack hits, healing effectiveness increases by 2% for 5s, stacking up to 5 times.',
  'SubcardTalentDes4': 'CRIT Rate increased by {0}',
  'SubcardTalentDes5': 'Dodge Rate increased by {0}',
  'SubcardTalentDes5001': 'The wound… doesn\'t hurt. Again.\\nAfter taking damage each time, the next healing received increases by 5%, stacking up to 5 times.',
  'SubcardTalentDes5002': 'This symptom… can be solved.\\nHealing effectiveness increased by 10%; if the target\'s HP is below 50% when healing, further increased by 10%.',
  'SubcardTalentDes5004': 'Hm? Futile resistance.\\n ATK increased by 10%, ignoring 12% of enemy DEF',
  'SubcardTalentDes5005': 'Clearly, it hasn\'t ended yet!\\nAfter casting ultimate, Skill 1 and Skill 2 damage effects increase by 10% for 10s.',
  'SubcardTalentDes5007': 'Don\'t be afraid; please listen carefully.\\nHealing effectiveness increased by 8%; when healing, has a 30% chance to dispel negative effects on allies.',
  'SubcardTalentDes5009': 'Hot delicious food — taste it in time, oh!\\nHealing effectiveness increased by 8%; allies healed have damage increased by 3% for 10s.',
  'SubcardTalentDes5011': 'Everything you treasure must be bravely guarded.\\nUltimate damage increased by 15%; has a chance to dispel enemy BUFFs.',
  'SubcardTalentDes5013': 'Stop right here; don\'t come any closer…\\nAlly shield effectiveness increased by 10%.',
  'SubcardTalentDes5014': 'Magic born of time, descend with miracles!\\nNatural damage increased by 5%; when casting Skill 1, has a chance to gain 50 Energy (half a bar).',
  'SubcardTalentDes5015': 'Once, and once more — got it!\nWhen dealing a CRIT, self-healing equal to 10% of damage dealt is applied.',
  'SubcardTalentDes5016': 'Ha! This move — didn\'t expect it, right.\\nWhen HP is above 70%, damage increased by 10%.',
  'SubcardTalentDes5017': 'Try harder still, to save more people…\\nAfter a Normal Attack hits, healing effectiveness increases by 2% for 5s, stacking up to 5 times.',
  'SubcardTalentDes6': 'Hit Rate increased by {0}',
  'SubcardTalentName1': 'Tidemark Talent Name 1',
  'SubcardTalentName2': 'Tidemark Talent Name 2',
  'SubcardTalentName201': 'Tidemark Talent Name 201',
  'SubcardTalentName202': 'Tidemark Talent Name 202',
  'SubcardTalentName203': 'Tidemark Talent Name 203',
  'SubcardTalentName204': 'Tidemark Talent Name 204',
  'SubcardTalentName205': 'Tidemark Talent Name 205',
  'SubcardTalentName206': 'Tidemark Talent Name 206',
  'SubcardTalentName207': 'Tidemark Talent Name 207',
  'SubcardTalentName208': 'Tidemark Talent Name 208',
  'SubcardTalentName209': 'Tidemark Talent Name 209',
  'SubcardTalentName210': 'Tidemark Talent Name 210',
  'SubcardTalentName211': 'Tidemark Talent Name 211',
  'SubcardTalentName212': 'Tidemark Talent Name 212',
  'SubcardTalentName213': 'Tidemark Talent Name 213',
  'SubcardTalentName3': 'Tidemark Talent Name 3',
  'SubcardTalentName301': 'Tidemark Talent Name 301',
  'SubcardTalentName302': 'Tidemark Talent Name 302',
  'SubcardTalentName303': 'Tidemark Talent Name 303',
  'SubcardTalentName304': 'Tidemark Talent Name 304',
  'SubcardTalentName305': 'Tidemark Talent Name 305',
  'SubcardTalentName306': 'Tidemark Talent Name 306',
  'SubcardTalentName307': 'Tidemark Talent Name 307',
  'SubcardTalentName308': 'Tidemark Talent Name 308',
  'SubcardTalentName309': 'Tidemark Talent Name 309',
  'SubcardTalentName310': 'Tidemark Talent Name 310',
  'SubcardTalentName4': 'Tidemark Talent Name 4',
  'SubcardTalentName5': 'Tidemark Talent Name 5',
  'SubcardTalentName5001': 'Tidemark Talent Name 5001',
  'SubcardTalentName5002': 'Tidemark Talent Name 5002',
  'SubcardTalentName5004': 'Tidemark Talent Name 5004',
  'SubcardTalentName5005': 'Tidemark Talent Name 5005',
  'SubcardTalentName5007': 'Tidemark Talent Name 5007',
  'SubcardTalentName5009': 'Tidemark Talent Name 5009',
  'SubcardTalentName5011': 'Tidemark Talent Name 5011',
  'SubcardTalentName5013': 'Tidemark Talent Name 5013',
  'SubcardTalentName5014': 'Tidemark Talent Name 5014',
  'SubcardTalentName5015': 'Tidemark Talent Name 5015',
  'SubcardTalentName5016': 'Tidemark Talent Name 5016',
  'SubcardTalentName5017': 'Tidemark Talent Name 5017',
  'SubcardTalentName6': 'Tidemark Talent Name 6',
  // SubCard equipment (pattern-instantiated)
  'SubCardEquipDesc.300101_0': 'Equipper ATK increased by 10%; when Fang is in the team, Fang\'s DEF increased by 10%',
  'SubCardEquipDesc.300101_1': 'Equipper ATK increased by 12%; when Fang is in the team, Fang\'s DEF increased by 12%',
  'SubCardEquipDesc.300101_2': 'Equipper ATK increased by 14%; when Fang is in the team, Fang\'s DEF increased by 14%',
  'SubCardEquipDesc.300101_3': 'Equipper ATK increased by 16%; when Fang is in the team, Fang\'s DEF increased by 16%',
  'SubCardEquipDesc.300101_4': 'Equipper ATK increased by 18%; when Fang is in the team, Fang\'s DEF increased by 18%',
  'SubCardEquipDesc.300101_5': 'Equipper ATK increased by 20%; when Fang is in the team, Fang\'s DEF increased by 20%',
  'SubCardEquipDesc.300201_0': 'When the wearer attacks an enemy whose DEF has been reduced, damage increased by 7%',
  'SubCardEquipDesc.300201_1': 'When the wearer attacks an enemy whose DEF has been reduced, damage increased by 8%',
  'SubCardEquipDesc.300201_2': 'When the wearer attacks an enemy whose DEF has been reduced, damage increased by 9%',
  'SubCardEquipDesc.300201_3': 'When the wearer attacks an enemy whose DEF has been reduced, damage increased by 10%',
  'SubCardEquipDesc.300201_4': 'When the wearer attacks an enemy whose DEF has been reduced, damage increased by 11%',
  'SubCardEquipDesc.300201_5': 'When the wearer attacks an enemy whose DEF has been reduced, damage increased by 12%',
  'SubCardEquipDesc.300301_0': 'The first time per battle HP falls below 30%, "feign death" for 1s: during this time cannot be targeted, and cleanses negative effects on self',
  'SubCardEquipDesc.300301_1': 'The first time per battle HP falls below 34%, "feign death" for 1.4s: during this time cannot be targeted, and cleanses negative effects on self',
  'SubCardEquipDesc.300301_2': 'The first time per battle HP falls below 38%, "feign death" for 1.8s: during this time cannot be targeted, and cleanses negative effects on self',
  'SubCardEquipDesc.300301_3': 'The first time per battle HP falls below 42%, "feign death" for 2.2s: during this time cannot be targeted, and cleanses negative effects on self',
  'SubCardEquipDesc.300301_4': 'The first time per battle HP falls below 46%, "feign death" for 2.6s: during this time cannot be targeted, and cleanses negative effects on self',
  'SubCardEquipDesc.300301_5': 'The first time per battle HP falls below 50%, "feign death" for 3s: during this time cannot be targeted, and cleanses negative effects on self',
  'SubCardEquipDesc.300401_0': 'Healing received by the wearer increased by 15%',
  'SubCardEquipDesc.300401_1': 'Healing received by the wearer increased by 16%',
  'SubCardEquipDesc.300401_2': 'Healing received by the wearer increased by 17%',
  'SubCardEquipDesc.300401_3': 'Healing received by the wearer increased by 18%',
  'SubCardEquipDesc.300401_4': 'Healing received by the wearer increased by 19%',
  'SubCardEquipDesc.300401_5': 'Healing received by the wearer increased by 20%',
  'SubCardEquipDesc.300501_0': 'Damage taken by the wearer reduced by 10%',
  'SubCardEquipDesc.300501_1': 'Damage taken by the wearer reduced by 11%',
  'SubCardEquipDesc.300501_2': 'Damage taken by the wearer reduced by 12%',
  'SubCardEquipDesc.300501_3': 'Damage taken by the wearer reduced by 13%',
  'SubCardEquipDesc.300501_4': 'Damage taken by the wearer reduced by 14%',
  'SubCardEquipDesc.300501_5': 'Damage taken by the wearer reduced by 15%',
  'SubCardEquipDesc.300601_0': 'The first time per battle the wearer\'s HP falls below 30%, the coat\'s black shadow spreads, gaining a shield equal to 100% of ATK for 5s; damage dealt during the shield increases by 15%',
  'SubCardEquipDesc.300601_1': 'The first time per battle the wearer\'s HP falls below 30%, the coat\'s black shadow spreads, gaining a shield equal to 110% of ATK for 5s; damage dealt during the shield increases by 16%',
  'SubCardEquipDesc.300601_2': 'The first time per battle the wearer\'s HP falls below 30%, the coat\'s black shadow spreads, gaining a shield equal to 120% of ATK for 5s; damage dealt during the shield increases by 17%',
  'SubCardEquipDesc.300601_3': 'The first time per battle the wearer\'s HP falls below 30%, the coat\'s black shadow spreads, gaining a shield equal to 130% of ATK for 5s; damage dealt during the shield increases by 18%',
  'SubCardEquipDesc.300601_4': 'The first time per battle the wearer\'s HP falls below 30%, the coat\'s black shadow spreads, gaining a shield equal to 140% of ATK for 5s; damage dealt during the shield increases by 19%',
  'SubCardEquipDesc.300601_5': 'The first time per battle the wearer\'s HP falls below 30%, the coat\'s black shadow spreads, gaining a shield equal to 150% of ATK for 5s; damage dealt during the shield increases by 20%',
  'SubCardEquipDesc.400101_0': 'When consecutively attacking the same target, each attack\'s damage increases by 3%, up to 5 stacks max; switching targets resets it',
  'SubCardEquipDesc.400101_1': 'When consecutively attacking the same target, each attack\'s damage increases by 3.5%, up to 5 stacks max; switching targets resets it',
  'SubCardEquipDesc.400101_2': 'When consecutively attacking the same target, each attack\'s damage increases by 4%, up to 5 stacks max; switching targets resets it',
  'SubCardEquipDesc.400101_3': 'When consecutively attacking the same target, each attack\'s damage increases by 4.5%, up to 5 stacks max; switching targets resets it',
  'SubCardEquipDesc.400101_4': 'When consecutively attacking the same target, each attack\'s damage increases by 5%, up to 5 stacks max; switching targets resets it',
  'SubCardEquipDesc.400101_5': 'When consecutively attacking the same target, each attack\'s damage increases by 6%, up to 5 stacks max; switching targets resets it',
  'SubCardEquipDesc.400201_0': 'Equipper CRIT DMG increased by 20%; within 10s after battle starts, damage to targets above 30% HP increased by 20%',
  'SubCardEquipDesc.400201_1': 'Equipper CRIT DMG increased by 22%; within 10s after battle starts, damage to targets above 30% HP increased by 22%',
  'SubCardEquipDesc.400201_2': 'Equipper CRIT DMG increased by 24%; within 10s after battle starts, damage to targets above 30% HP increased by 24%',
  'SubCardEquipDesc.400201_3': 'Equipper CRIT DMG increased by 26%; within 10s after battle starts, damage to targets above 30% HP increased by 26%',
  'SubCardEquipDesc.400201_4': 'Equipper CRIT DMG increased by 28%; within 10s after battle starts, damage to targets above 30% HP increased by 28%',
  'SubCardEquipDesc.400201_5': 'Equipper CRIT DMG increased by 30%; within 10s after battle starts, damage to targets above 30% HP increased by 30%',
  'SubCardEquipDesc.400301_0': 'At battle start, all allies immediately gain 10 Energy',
  'SubCardEquipDesc.400301_1': 'At battle start, all allies immediately gain 12 Energy',
  'SubCardEquipDesc.400301_2': 'At battle start, all allies immediately gain 14 Energy',
  'SubCardEquipDesc.400301_3': 'At battle start, all allies immediately gain 16 Energy',
  'SubCardEquipDesc.400301_4': 'At battle start, all allies immediately gain 18 Energy',
  'SubCardEquipDesc.400301_5': 'At battle start, all allies immediately gain 20 Energy',
  'SubCardEquipDesc.400401_0': 'Wearer\'s healing increased by 10%; on targets below 50% HP increased to 20%',
  'SubCardEquipDesc.400401_1': 'Wearer\'s healing increased by 11%; on targets below 50% HP increased to 21%',
  'SubCardEquipDesc.400401_2': 'Wearer\'s healing increased by 12%; on targets below 50% HP increased to 22%',
  'SubCardEquipDesc.400401_3': 'Wearer\'s healing increased by 13%; on targets below 50% HP increased to 23%',
  'SubCardEquipDesc.400401_4': 'Wearer\'s healing increased by 14%; on targets below 50% HP increased to 24%',
  'SubCardEquipDesc.400401_5': 'Wearer\'s healing increased by 15%; on targets below 50% HP increased to 25%',
  'SubCardEquipDesc.400501_0': 'At battle start, the first time each allied unit is inflicted with a negative effect, has a 50% chance to nullify it (1 times per person per battle)',
  'SubCardEquipDesc.400501_1': 'At battle start, the first time each allied unit is inflicted with a negative effect, has a 60% chance to nullify it (1 times per person per battle)',
  'SubCardEquipDesc.400501_2': 'At battle start, the first time each allied unit is inflicted with a negative effect, has a 70% chance to nullify it (1 times per person per battle)',
  'SubCardEquipDesc.400501_3': 'At battle start, the first time each allied unit is inflicted with a negative effect, has a 80% chance to nullify it (1 times per person per battle)',
  'SubCardEquipDesc.400501_4': 'At battle start, the first time each allied unit is inflicted with a negative effect, has a 90% chance to nullify it (1 times per person per battle)',
  'SubCardEquipDesc.400501_5': 'At battle start, the first time each allied unit is inflicted with a negative effect, nullifies it (1 times per person per battle)',
  'SubCardEquipDesc.400601_0': 'Equipper ATK increased by 10%; within 10s after battle starts, damage to targets above 70% HP increased by 10%',
  'SubCardEquipDesc.400601_1': 'Equipper ATK increased by 12%; within 10s after battle starts, damage to targets above 70% HP increased by 12%',
  'SubCardEquipDesc.400601_2': 'Equipper ATK increased by 14%; within 10s after battle starts, damage to targets above 70% HP increased by 14%',
  'SubCardEquipDesc.400601_3': 'Equipper ATK increased by 16%; within 10s after battle starts, damage to targets above 70% HP increased by 16%',
  'SubCardEquipDesc.400601_4': 'Equipper ATK increased by 18%; within 10s after battle starts, damage to targets above 70% HP increased by 18%',
  'SubCardEquipDesc.400601_5': 'Equipper ATK increased by 20%; within 10s after battle starts, damage to targets above 70% HP increased by 20%',
  'SubCardEquipDesc.400701_0': 'At battle start, applies to all allied units a shield equal to 150% of the wearer\'s ATK for 8s',
  'SubCardEquipDesc.400701_1': 'At battle start, applies to all allied units a shield equal to 180% of the wearer\'s ATK for 8s',
  'SubCardEquipDesc.400701_2': 'At battle start, applies to all allied units a shield equal to 210% of the wearer\'s ATK for 8s',
  'SubCardEquipDesc.400701_3': 'At battle start, applies to all allied units a shield equal to 240% of the wearer\'s ATK for 8s',
  'SubCardEquipDesc.400701_4': 'At battle start, applies to all allied units a shield equal to 270% of the wearer\'s ATK for 8s',
  'SubCardEquipDesc.400701_5': 'At battle start, applies to all allied units a shield equal to 300% of the wearer\'s ATK for 8s',
  'SubCardEquipDesc.400801_0': 'The wearer dodges one attack every 15s; this hit deals no damage',
  'SubCardEquipDesc.400801_1': 'The wearer dodges one attack every 14s; this hit deals no damage',
  'SubCardEquipDesc.400801_2': 'The wearer dodges one attack every 13s; this hit deals no damage',
  'SubCardEquipDesc.400801_3': 'The wearer dodges one attack every 12s; this hit deals no damage',
  'SubCardEquipDesc.400801_4': 'The wearer dodges one attack every 11s; this hit deals no damage',
  'SubCardEquipDesc.400801_5': 'The wearer dodges one attack every 10s; this hit deals no damage',
  'SubCardEquipDesc.500101_0': 'Equipper and all allies within 6m around gain ATK increased by 10%; when the equipper hits Imprisoned enemies, damage increased by 5%',
  'SubCardEquipDesc.500101_1': 'Equipper and all allies within 6m around gain ATK increased by 11%; when the equipper hits Imprisoned enemies, damage increased by 6%',
  'SubCardEquipDesc.500101_2': 'Equipper and all allies within 6m around gain ATK increased by 12%; when the equipper hits Imprisoned enemies, damage increased by 7%',
  'SubCardEquipDesc.500101_3': 'Equipper and all allies within 6m around gain ATK increased by 13%; when the equipper hits Imprisoned enemies, damage increased by 8%',
  'SubCardEquipDesc.500101_4': 'Equipper and all allies within 6m around gain ATK increased by 14%; when the equipper hits Imprisoned enemies, damage increased by 9%',
  'SubCardEquipDesc.500101_5': 'Equipper and all allies within 6m around gain ATK increased by 15%; when the equipper hits Imprisoned enemies, damage increased by 10%',
  'SubCardEquipDesc.500201_0': 'Equipper DEF increased by 15%; when taking fatal damage, immune to this damage and gains a shield equal to 100% of own DEF for 3s, 1 times per battle',
  'SubCardEquipDesc.500201_1': 'Equipper DEF increased by 17%; when taking fatal damage, immune to this damage and gains a shield equal to 100% of own DEF for 3s, 1 times per battle',
  'SubCardEquipDesc.500201_2': 'Equipper DEF increased by 19%; when taking fatal damage, immune to this damage and gains a shield equal to 100% of own DEF for 3s, 1 times per battle',
  'SubCardEquipDesc.500201_3': 'Equipper DEF increased by 21%; when taking fatal damage, immune to this damage and gains a shield equal to 100% of own DEF for 3s, 1 times per battle',
  'SubCardEquipDesc.500201_4': 'Equipper DEF increased by 23%; when taking fatal damage, immune to this damage and gains a shield equal to 100% of own DEF for 3s, 1 times per battle',
  'SubCardEquipDesc.500201_5': 'Equipper DEF increased by 25%; when taking fatal damage, immune to this damage and gains a shield equal to 100% of own DEF for 3s, 1 times per battle',
  'SubCardEquipDesc.500301_0': 'Healing effects dealt by the equipper increased by 15%; healed allies gain DEF increased by 10% for 5s',
  'SubCardEquipDesc.500301_1': 'Healing effects dealt by the equipper increased by 18%; healed allies gain DEF increased by 12% for 5s',
  'SubCardEquipDesc.500301_2': 'Healing effects dealt by the equipper increased by 21%; healed allies gain DEF increased by 14% for 5s',
  'SubCardEquipDesc.500301_3': 'Healing effects dealt by the equipper increased by 24%; healed allies gain DEF increased by 16% for 5s',
  'SubCardEquipDesc.500301_4': 'Healing effects dealt by the equipper increased by 27%; healed allies gain DEF increased by 18% for 5s',
  'SubCardEquipDesc.500301_5': 'Healing effects dealt by the equipper increased by 30%; healed allies gain DEF increased by 20% for 5s',
  'SubCardEquipDesc.500401_0': '10% of damage dealt by the wearer converts to own HP; when HP is above 80%, damage increased by 10%',
  'SubCardEquipDesc.500401_1': '11% of damage dealt by the wearer converts to own HP; when HP is above 80%, damage increased by 12%',
  'SubCardEquipDesc.500401_2': '12% of damage dealt by the wearer converts to own HP; when HP is above 80%, damage increased by 14%',
  'SubCardEquipDesc.500401_3': '13% of damage dealt by the wearer converts to own HP; when HP is above 80%, damage increased by 16%',
  'SubCardEquipDesc.500401_4': '14% of damage dealt by the wearer converts to own HP; when HP is above 80%, damage increased by 18%',
  'SubCardEquipDesc.500401_5': '15% of damage dealt by the wearer converts to own HP; when HP is above 80%, damage increased by 20%',
  'SubCardEquipDesc.500501_0': 'Buff durations the equipper grants to allies extended by 20%',
  'SubCardEquipDesc.500501_1': 'Buff durations the equipper grants to allies extended by 22%',
  'SubCardEquipDesc.500501_2': 'Buff durations the equipper grants to allies extended by 24%',
  'SubCardEquipDesc.500501_3': 'Buff durations the equipper grants to allies extended by 26%',
  'SubCardEquipDesc.500501_4': 'Buff durations the equipper grants to allies extended by 28%',
  'SubCardEquipDesc.500501_5': 'Buff durations the equipper grants to allies extended by 30%',
  'SubCardEquipDesc.500601_0': 'When wearer\'s HP is below 50%, both ATK and DEF increased by 20%',
  'SubCardEquipDesc.500601_1': 'When wearer\'s HP is below 50%, both ATK and DEF increased by 21%',
  'SubCardEquipDesc.500601_2': 'When wearer\'s HP is below 50%, both ATK and DEF increased by 22%',
  'SubCardEquipDesc.500601_3': 'When wearer\'s HP is below 50%, both ATK and DEF increased by 23%',
  'SubCardEquipDesc.500601_4': 'When wearer\'s HP is below 50%, both ATK and DEF increased by 24%',
  'SubCardEquipDesc.500601_5': 'When wearer\'s HP is below 50%, both ATK and DEF increased by 25%',
  'SkillDescription': 'Skill Description',
  'DesAXE_Ultimate_5': 'Strums his guitar unleashing a rock power chord: within 5m around himself 5 lightning strikes fall, each dealing Physical DMG equal to 15% of Max HP and Paralyzing enemies for 1s; during the performance, immune to control effects. When the ultimate is cast, all allies\' ATK increases by 15% for 8s. The first time per battle he would take fatal damage, he does not fall, retains 1 HP, and immediately casts his ultimate again (no energy cost), then is invincible for 3s.',
};

async function api(pathname, { method = 'GET', body } = {}, attempt = 0) {
  let r;
  try {
    r = await fetch(BASE + pathname, {
      method,
      headers: { authorization: 'Bearer ' + TOKEN, accept: 'application/json', 'content-type': 'application/json', 'user-agent': 'ZeroERA-Desc-Fix' },
      ...(body === undefined ? {} : { body: JSON.stringify(body) })
    });
  } catch (e) {
    if (attempt < 3) { await new Promise(x => setTimeout(x, 1000 * 2 ** attempt)); return api(pathname, { method, body }, attempt + 1); }
    throw e;
  }
  if ((r.status === 429 || r.status >= 502) && attempt < 3) {
    await new Promise(x => setTimeout(x, 2000 * 2 ** attempt));
    return api(pathname, { method, body }, attempt + 1);
  }
  const raw = await r.text();
  let p = null;
  if (raw) { try { p = JSON.parse(raw); } catch {} }
  if (!r.ok) throw new Error(method + ' ' + pathname + ' HTTP ' + r.status + ': ' + raw.slice(0, 150));
  return p;
}

function validate(source, target) {
  const issues = [];
  const ph = /\{[^}]+}|<[^>]+>/g;
  const dec = String(source).replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&amp;/g, '&');
  const sp = [...dec.matchAll(ph)].map(x => x[0]).sort();
  const tp = [...target.matchAll(ph)].map(x => x[0]).sort();
  if (JSON.stringify(sp) !== JSON.stringify(tp)) issues.push('PLACEHOLDER_MISMATCH');
  if (!target.trim()) issues.push('EMPTY');
  if (/[\u3400-\u9fff]/.test(target)) issues.push('HAN_IN_TARGET');
  // digit sequence preservation (TECH-002): every source digit must appear in target
  const sDigits = (String(source).match(/\d+(?:\.\d+)?/g) || []);
  for (const d of sDigits) if (!target.includes(d)) issues.push('DIGIT_LOST:' + d);
  return issues;
}

const matrix = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/localization/coverage-matrix.json'), 'utf8'));
const stringIdByKey = new Map();
const sourceByKey = new Map();
for (const row of matrix.matrix) {
  if (row.targetLocale === 'en' && row.sourceKey) { stringIdByKey.set(row.sourceKey, row.phraseId); sourceByKey.set(row.sourceKey, row.sourceText); }
}

const onlyArgs = process.argv.slice(2).filter(a => !a.startsWith('--'));
const results = [];
let done = 0;
const total = onlyArgs.length ? onlyArgs.length : (45 + Object.keys(HERO_EN).length);

async function fixOne(key, neu) {
  const sid = stringIdByKey.get(key);
  const rec = { key, stringId: sid ?? null, status: 'pending' };
  try {
    if (!sid) { rec.status = 'no-string-id'; return rec; }
    const issues = validate(sourceByKey.get(key) || '', neu);
    if (issues.length) { rec.status = 'invalid:' + issues.join(','); return rec; }
    const list = await api('/translations?stringId=' + sid + '&languageId=en');
    const items = (list.data ?? []).map(x => x.data ?? x);
    let tid = items.find(x => x.text === neu)?.id;
    if (!tid) {
      if (items.length) {
        tid = items[0].id;
        await api('/translations', { method: 'PATCH', body: [{ op: 'replace', path: '/' + tid, value: { text: neu } }] });
      } else {
        const c = await api('/translations', { method: 'POST', body: { stringId: Number(sid), languageId: 'en', text: neu, addToTm: false } });
        tid = (c.data ?? c).id;
      }
    }
    const got = await api('/translations/' + tid);
    if ((got.data ?? got).text !== neu) { rec.status = 'readback-mismatch'; return rec; }
    const appr = await api('/approvals?translationId=' + tid);
    const approvals = (appr.data ?? []).map(x => x.data ?? x);
    const active = approvals.find(a => !['disapproved', 'rejected'].includes(String(a.approvalStatus ?? '').toLowerCase()));
    if (!active) {
      const c = await api('/approvals', { method: 'POST', body: { translationId: Number(tid) } });
      rec.approvalId = (c.data ?? c).id;
    } else rec.approvalId = active.id;
    rec.translationId = tid;
    rec.status = 'ok';
  } catch (e) {
    rec.status = 'error: ' + e.message.slice(0, 120);
  }
  return rec;
}

// Monster patterns
const monsterKeys = [...stringIdByKey.keys()].filter(k => k.startsWith('MonsterSkillDes'));
for (const key of (onlyArgs.length ? onlyArgs.filter(k => k.startsWith('MonsterSkillDes')) : monsterKeys)) {
  const neu = MONSTER_EXACT[key] || monsterEn(sourceByKey.get(key) || '');
  if (!neu) { results.push({ key, status: 'no-pattern-match' }); continue; }
  const rec = await fixOne(key, neu);
  done++;
  if (done % 20 === 0) console.log(`progress ${done}`);
  results.push(rec);
}
// Hero exact
for (const key of (onlyArgs.length ? onlyArgs.filter(k => !k.startsWith('MonsterSkillDes')) : Object.keys(HERO_EN))) {
  if (!HERO_EN[key]) continue;
  const rec = await fixOne(key, HERO_EN[key]);
  results.push(rec);
}
fs.writeFileSync(path.join(ROOT, 'data/localization/en-descriptions-report.json'), JSON.stringify(results, null, 2));
console.log('ok:', results.filter(r => r.status === 'ok').length, '/', results.length);
for (const r of results.filter(r => r.status !== 'ok')) console.log('FAIL', r.key, r.status);
