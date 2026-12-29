/** Equipment sets and pieces. */
import { entityPath } from '../textmap.ts';
import type { Needs } from '../types.ts';

export function buildEquipment({ tableData, gameText, textOrNull, iconSrc }: Needs<'tableData' | 'gameText' | 'textOrNull' | 'iconSrc'>) {
  const { EquipSuit: equipSuitRows, EquipAttr: equipAttrRows, Equip: equipRows } = tableData;
  console.log('Building equipment...');
  const suitById = new Map(equipSuitRows.map((row) => [row.ID, row]));
  const attrById = new Map(equipAttrRows.map((row) => [row.ID, row]));
  const equipment = equipRows.map((equip) => {
    const suit = suitById.get(equip.Suit) || null;
    return {
      kind: 'equipment',
      id: equip.ID,
      path: entityPath('equipment', equip.ID),
      name: gameText(equip.StringID),
      // The text map writes the description of EquipName.N as EquipDes.N.
      description: textOrNull(String(equip.StringID ?? '').replace(/^EquipName\./, 'EquipDes.')) ?? { zh: null, vi: null, en: null, key: null },
      icon: equip.Icon || null,
      iconSrc: iconSrc(equip.Icon),
      rare: equip.Rare ?? null,
      star: equip.Star ?? null,
      position: equip.Position ?? null,
      group: equip.Group ?? null,
      maxLevel: equip.MaxLevel ?? null,
      mainAttrs: Array.isArray(equip.MainAttrs)
        ? equip.MainAttrs.map((id) => ({ id, raw: attrById.get(id) || null }))
        : [],
      // Main attribute options for this piece's quality (EquipAttr Rare × AttrType).
      // MainGrowMil is read as a per-level gain in thousandths (base + grow/1000 × level).
      mainStats: (Array.isArray(equip.MainAttrs) ? equip.MainAttrs : []).map((type) => {
        const row = equipAttrRows.find((attr) => attr.Rare === equip.Rare && attr.AttrType === type);
        const perLevel = row ? (row.MainGrowMil ?? 0) / 1000 + (row.MainGrow ?? 0) : null;
        return {
          type,
          base: row?.MainBase ?? null,
          perLevel,
          max: row ? Math.round((row.MainBase + perLevel! * (equip.MaxLevel ?? 0)) * 10) / 10 : null
        };
      }),
      baseExp: equip.BaseExp ?? null,
      coinCost: equip.CoinCost ?? null,
      suit: suit
        ? {
            id: suit.ID,
            name: gameText(suit.Name),
            icon: suit.Icon || null,
            iconSrc: iconSrc(suit.Icon),
            attr2: suit.Attr2 || [],
            attr4: suit.Attr4 || [],
            raw: suit
          }
        : null,
      provenance: { sourceFile: 'ScarletTide-ZeroEra-GameTables.zip', sourceTable: 'Equip', originalId: equip.ID },
      raw: equip
    };
  });

  return equipment;
}
