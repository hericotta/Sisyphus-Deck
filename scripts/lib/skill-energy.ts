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
  'Andoni': [3, 10],
  'Coviello': [3, 15],
  'F': [3, 15],
  'Fang': [6, 20],
  'Farrar': [3, 15],
  'Heming': [3, 15],
  'Igna': [3, 18],
  'Joshua': [3, 18],
  'KPW-3': [null, 15],
  'Laimont': [3, 15],
  'Liufeng': [3, 15],
  'Mikololo': [3, 15],
  'Oday': [5, 22],
  'Opray': [3, 15],
  'Piece': [3, 15],
  'RTW-5': [3, 3],
  'Ricochet': [6, 30],
  'Rydon': [3, 15],
  'Sacador': [3, 15],
  'Scorpion': [3, 18],
  'Serval': [3, 15],
  'WuyuanLuo': [3, 15],
  'Yuri': [3, 18],
  'Zero': [3, 15]
};

/**
 * Seconds between two uses (`cd` of the same objects), for those the table Skill does not have: four
 * characters without a row, and Mikololo, whose row still has 3 and 9. For all others the two agree.
 */
const COOLDOWN: Record<string, [attack: number, skill: number]> = {
  F: [4, 12],
  Farrar: [4, 12],
  Mikololo: [5, 13],
  WuyuanLuo: [4, 12],
  Yuri: [4, 12]
};

const ofSlot = <T>(table: Record<string, [T, T]>, dataName: string): T | null => {
  const [, name, slot] = /^(.+)_Attack_([12])$/.exec(dataName) ?? [];
  return table[name]?.[Number(slot) - 1] ?? null;
};

/** What using a basic attack or a skill adds to the bar; null when the game data does not say. */
export const energyGain = (dataName: string): number | null => ofSlot(GAIN, dataName);

/** The cooldown where the game's object is ahead of the table; null everywhere else. */
export const objectCooldown = (dataName: string): number | null => ofSlot(COOLDOWN, dataName);
