import { t, type Locale, type TranslationKey } from './i18n';

/**
 * Verified presentation mapping for coded values shown in the UI. Raw ids
 * stay in the data and in filter values; only the display text is mapped.
 *
 * Verified sources (repo-local, 2026-12-09):
 * - Equipment positions 8–13: cross-tab of normalized `equipment.json`
 *   (position ↔ icon suffix cap/choker/top/shorts/socks/shoes) combined with
 *   `UI.Equip.Slot.*` names in `data/source/StringCn_zh-Hans.textmap.json`
 *   (Headwear 头饰, Neck 颈饰, Top 上装, Bottom 下装, Legwear 腿饰, Shoes 鞋).
 * - Skill types: `SkillType*` TextMap keys (Attack 伤害技能, Heal 回复技能,
 *   Auxiliary 辅助技能, Defense 防御技能).
 * - Item types: category tokens produced by the data build from source
 *   ItemDB table names; labels are UI-authored category words.
 *
 * - Enemy tiers (Monster.Rating): every resource-dungeon boss is 3 and the
 *   designers' comments call a tier 2 row 精英 (elite). Classes (Career) carry
 *   their name in the data build, from the same table as the heroes' roles.
 *
 * Enemy element ids, stage type/hard/consume ids, numeric source-item types
 * and recipe life-skill types have NO verified id→name source in the repo.
 * They resolve to explicit generic fallbacks — never guessed names.
 */
export const ENEMY_TIERS: Record<number, TranslationKey> = {
  1: 'enemies.tier.normal',
  2: 'enemies.tier.elite',
  3: 'enemies.tier.boss'
};

export function enemyTierLabel(locale: Locale, rating: number | null | undefined): string {
  const key = rating ? ENEMY_TIERS[rating] : undefined;
  return key ? t(locale, key) : '';
}

export const EQUIPMENT_POSITIONS: Record<number, TranslationKey> = {
  8: 'equipPos.headwear',
  9: 'equipPos.neck',
  10: 'equipPos.top',
  11: 'equipPos.bottom',
  12: 'equipPos.legwear',
  13: 'equipPos.shoes'
};

export function equipmentPositionLabel(locale: Locale, position: number | string | null | undefined): string {
  const key = position === null || position === undefined ? undefined : EQUIPMENT_POSITIONS[Number(position)];
  return key ? t(locale, key) : t(locale, 'equipPos.unknown');
}

export const SKILL_TYPES: Record<string, TranslationKey> = {
  SkillTypeAttack: 'skillType.attack',
  SkillTypeHeal: 'skillType.heal',
  SkillTypeAuxiliary: 'skillType.auxiliary',
  SkillTypeDefense: 'skillType.defense'
};

export function skillTypeLabel(locale: Locale, type: string | null | undefined): string {
  const key = type ? SKILL_TYPES[type] : undefined;
  return key ? t(locale, key) : t(locale, 'skillType.unknown');
}

export const ITEM_TYPES: Record<string, TranslationKey> = {
  Material: 'itemType.material',
  EquipName: 'itemType.equipName',
  Blueprintname: 'itemType.blueprint',
  Expitem: 'itemType.expItem',
  SubCardName: 'itemType.subCard',
  Resource: 'itemType.resource',
  Useable: 'itemType.usable',
  Medic: 'itemType.medic',
  Food: 'itemType.food',
  Box: 'itemType.box',
  Exp: 'itemType.exp'
};

export function itemTypeLabel(locale: Locale, type: string | null | undefined): string {
  const key = type ? ITEM_TYPES[type] : undefined;
  return key ? t(locale, key) : t(locale, 'itemType.unknown');
}
