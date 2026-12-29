/**
 * Energy of the Ultimate: every character fills a bar of their own, and the Ultimate needs all of it.
 * The numbers are not in the tables but in objects of the game bundle (docs/DATA_DICTIONARY.md, "Energy").
 * Skill.Cost (2 to 4) counts the cells of an earlier version and is not shown.
 */

/** A full bar. */
export const FULL_ENERGY = 100;

export interface EnergyCharge { start: number; perSecond: number; perKill: number }

/** UltimateEnergyByRole. Its roles count from 0, Unit.BattleRole from 1. */
const CHARGE: EnergyCharge[] = [
  { start: 40, perSecond: 2, perKill: 5 },
  { start: 50, perSecond: 2.5, perKill: 8 },
  { start: 30, perSecond: 2, perKill: 10 },
  { start: 40, perSecond: 2.5, perKill: 6 },
  { start: 60, perSecond: 3, perKill: 3 },
  { start: 50, perSecond: 2.5, perKill: 5 }
];

export const energyCharge = (battleRole: number | null | undefined): EnergyCharge | null => CHARGE[(battleRole ?? 0) - 1] ?? null;

/** energyOnCastComplete of the basic attack and the skill, by the first part of Skill.DataName. A character who is not here has no such object. */
const GAIN: Record<string, [attack: number | null, skill: number | null]> = {
  'AXE': [3, 15],
  'Fang': [6, 20],
  'Heming': [3, 15],
  'Igna': [3, 18],
  'Joshua': [3, 18],
  'KPW-3': [null, 15],
  'Laimont': [3, 15],
  'Liufeng': [3, 15],
  'Opray': [3, 15],
  'Piece': [3, 15],
  'RTW-5': [3, 3],
  'Ricochet': [6, 30],
  'Rydon': [3, 15],
  'Sacador': [3, 15],
  'Scorpion': [3, 18],
  'Serval': [3, 15],
  'WuyuanLuo': [6, 30],
  'Zero': [3, 15]
};

/** What using a basic attack or a skill adds to the bar; null when the game data does not say. */
export function energyGain(dataName: string): number | null {
  const [, name, slot] = /^(.+)_Attack_([12])$/.exec(dataName) ?? [];
  return GAIN[name]?.[Number(slot) - 1] ?? null;
}
