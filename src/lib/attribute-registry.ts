import { t, type Locale, type TranslationKey } from './i18n';
import { formatTypedValue, type ValueUnit } from './format';

/**
 * Verified semantic mapping for game attributes. Display only — raw ids and
 * raw values in normalized data are never changed.
 *
 * Sources (repo-local, verified 2026-12-09):
 * - Field names: `Enum.AttrType*` keys in `data/source/StringCn_zh-Hans.textmap.json`
 *   (e.g. Enum.AttrTypeHp = 最大血量, Enum.AttrTypeCriDmgMil = 暴击伤害). The `Mil`
 *   suffix in the schema denotes permille (‰, 千分比).
 * - Numeric ids 1–13: `AttrPower.json` / `BattlePoint.json` Comment columns
 *   (1 攻击, 2 防御, 3 血量, 4 命中千分比, …, 10 暴击伤害千分比, …, 13 穿透强度千分比).
 *
 * Ids 16–20 come from EquipSubAttr comments. Ids 14–15 (EquipAttr) and the
 * 5000-series in tidemark talents have no verified name/unit source in the repo. They deliberately
 * resolve to a generic localized fallback with no unit conversion — names
 * must never be guessed.
 */
export type AttributeUnit = Extract<ValueUnit, 'flat' | 'permille'>;

export type AttributeCategory = 'core' | 'rate';

export type AttributeDef = {
  /** i18n key for the localized attribute name. */
  key: TranslationKey;
  unit: AttributeUnit;
  /** Presentation grouping only (flat stats vs permille rates); not a game-data claim. */
  category: AttributeCategory;
  /** True only when a repo source (TextMap/AttrPower/BattlePoint) verifies this mapping. */
  verified: true;
};

const flat = (key: TranslationKey): AttributeDef => ({ key, unit: 'flat', category: 'core', verified: true });
const permille = (key: TranslationKey): AttributeDef => ({ key, unit: 'permille', category: 'rate', verified: true });

/** By battle-table field name (character/tidemark levels, enemy growth). */
export const ATTRIBUTE_FIELDS: Record<string, AttributeDef> = {
  AttrTypeHp: flat('attr.hp'),
  AttrTypeAtt: flat('attr.atk'),
  AttrTypeDef: flat('attr.def'),
  AttrTypeHpPerMil: permille('attr.hp'),
  AttrTypeAttPerMil: permille('attr.atk'),
  AttrTypeHitMil: permille('attr.hit'),
  AttrTypeEvaMil: permille('attr.eva'),
  AttrTypeCriMil: permille('attr.cri'),
  AttrTypeCriResMil: permille('attr.criRes'),
  AttrTypeBlockMil: permille('attr.block'),
  AttrTypeBlockStrMil: permille('attr.blockStr'),
  AttrTypePierceMil: permille('attr.pierce'),
  AttrTypePierceStrMil: permille('attr.pierceStr'),
  AttrTypeCriDmgMil: permille('attr.criDmg'),
  AttrTypeCriDmgRedMil: permille('attr.criDmgRed'),
  AttrTypeHealMil: permille('attr.heal'),
  // Enemy growth rows use short lowercase keys with the same semantics.
  hp: flat('attr.hp'),
  att: flat('attr.atk'),
  def: flat('attr.def'),
  criMil: permille('attr.cri'),
  criDmgMil: permille('attr.criDmg'),
  criResMil: permille('attr.criRes'),
  blockMil: permille('attr.block'),
  hitMil: permille('attr.hit'),
  evaMil: permille('attr.eva')
};

/** By numeric attribute type id (equipment suits, talent AttrList). */
export const ATTRIBUTE_TYPES: Record<number, AttributeDef> = {
  1: flat('attr.atk'),
  2: flat('attr.def'),
  3: flat('attr.hp'),
  4: permille('attr.hit'),
  5: permille('attr.eva'),
  6: permille('attr.cri'),
  7: permille('attr.criRes'),
  8: permille('attr.block'),
  9: permille('attr.pierce'),
  10: permille('attr.criDmg'),
  11: permille('attr.criDmgRed'),
  12: permille('attr.blockStr'),
  13: permille('attr.pierceStr'),
  // 16–20 from EquipSubAttr comments (攻击%‰, 防御%‰, 生命%‰, 治疗加成‰, 受治疗加成‰).
  // 14 and 15 have no name source and keep the generic fallback.
  16: permille('attr.atk'),
  17: permille('attr.def'),
  18: permille('attr.hp'),
  19: permille('attr.heal'),
  20: permille('attr.healed')
};

export function attributeForField(field: string): AttributeDef | null {
  return ATTRIBUTE_FIELDS[field] ?? null;
}

export function attributeForType(type: number): AttributeDef | null {
  return ATTRIBUTE_TYPES[type] ?? null;
}

// Percent bonuses of a base stat share its name; mark them so "HP" and "HP %" read apart.
const BASE_STAT_KEYS = new Set<TranslationKey>(['attr.hp', 'attr.atk', 'attr.def']);

/** Localized name of an attribute; percent bonuses of HP/ATK/DEF get a "%" suffix. */
export function attributeLabel(def: AttributeDef, locale: Locale): string {
  const name = t(locale, def.key);
  return def.unit === 'permille' && BASE_STAT_KEYS.has(def.key) ? `${name} %` : name;
}

export type FormattedAttribute = { label: string; value: string; known: boolean };

export function formatAttributeField(field: string, value: unknown, locale: Locale): FormattedAttribute {
  const def = attributeForField(field);
  if (!def) {
    return {
      label: t(locale, 'attr.unknown'),
      value: typeof value === 'number' ? formatTypedValue(value, 'flat', locale) : String(value ?? '—'),
      known: false
    };
  }
  return {
    label: attributeLabel(def, locale),
    value: formatTypedValue(value as number, def.unit, locale),
    known: true
  };
}

export function formatAttributeType(type: number, value: unknown, locale: Locale): FormattedAttribute {
  const def = attributeForType(type);
  if (!def) {
    return {
      label: t(locale, 'attr.unknown'),
      value: typeof value === 'number' ? formatTypedValue(value, 'flat', locale) : String(value ?? '—'),
      known: false
    };
  }
  return {
    label: attributeLabel(def, locale),
    value: formatTypedValue(value as number, def.unit, locale),
    known: true
  };
}
