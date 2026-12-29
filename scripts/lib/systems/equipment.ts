/** How equipment works: what each rarity gives, the stats a piece can have, EXP, materials and the designers' recommendation. */
import type { Needs } from '../types.ts';

/** "850,7|950,8": pairs of numbers. */
const pairs = (value: string) => value.split('|').map((part) => part.split(',').map(Number) as [number, number]);

/** The columns of EquipRecommend, by the position of the piece. */
const RECOMMENDED_SLOTS = [['MainHeadwear', 8], ['MainNeck', 9], ['MainTop', 10], ['MainBottom', 11], ['MainLegwear', 12], ['MainShoes', 13]] as const;

export function buildEquipmentSystem({ tableData, equipment, rewardRef, textOrNull }: Needs<'tableData' | 'equipment' | 'rewardRef' | 'textOrNull'>) {
  const { Equip, EquipAttr, EquipExp, EquipMaterial, EquipQuality, EquipRecommend, EquipSubAttr, EquipSuit } = tableData;
  const subWeight = EquipSubAttr.reduce((sum, row) => sum + row.Weight, 0);
  const qualities = EquipQuality.toSorted((a, b) => a.ID - b.ID).map((row) => {
    const piece = Equip.find((equip) => equip.Rare === row.ID)!;
    const chances = pairs(row.SubInitWeights);
    const weight = chances.reduce((sum, [, one]) => sum + one, 0);
    return {
      rare: row.ID,
      star: piece.Star,
      maxLevel: piece.MaxLevel,
      baseExp: piece.BaseExp,
      /** How many sub-stats a new piece has, and how often. */
      subStart: chances.map(([count, one]) => ({ count, chance: one / weight })),
      /** Permille of the value in `subAttrs`. */
      subRatio: row.SubRatio,
      /** From +0 to +1, from +1 to +2, … */
      expSteps: EquipExp.filter((exp) => exp.Rare === row.ID).sort((a, b) => a.Level - b.Level).map((exp) => exp.RequireExp)
    };
  });
  const maxLevel = new Map(qualities.map((quality) => [quality.rare, quality.maxLevel]));
  const recommended = EquipRecommend[0];

  return {
    rules: textOrNull('UI.Equip.EnhanceRule2'),
    qualities,
    /** The lowest and the highest roll of a sub-stat, permille; the same for every rarity. */
    subRoll: [Math.min, Math.max].map((pick) => pick(...EquipQuality.flatMap((row) => pairs(row.SubFloat).map(([permille]) => permille)))),
    subAttrs: EquipSubAttr.map((row) => ({ type: row.ID, value: row.SubMax, chance: row.Weight / subWeight })),
    /** Every main stat a position can have, in the order of the table. */
    mainSlots: [...Map.groupBy(Equip, (row) => row.Position)]
      .sort(([a], [b]) => a - b)
      .map(([position, rows]) => ({ position, types: [...new Set(rows.flatMap((row) => row.MainAttrs))] })),
    /** Its value at +0 and at the last level, worked out as on the page of a piece (records/equipment.ts). */
    mainValues: EquipAttr.filter((row) => maxLevel.has(row.Rare)).map((row) => {
      const perLevel = (row.MainGrowMil ?? 0) / 1000 + (row.MainGrow ?? 0);
      return { rare: row.Rare, type: row.AttrType, base: row.MainBase, max: Math.round((row.MainBase + perLevel * maxLevel.get(row.Rare)!) * 10) / 10 };
    }),
    materials: EquipMaterial.toSorted((a, b) => a.Sort - b.Sort).map((row) => ({ ...rewardRef({ Type: 2, ID: row.ID, Num: 1 })!, exp: row.Exp })),
    recommended: {
      main: RECOMMENDED_SLOTS.map(([field, position]) => ({ position, types: recommended[field] })),
      sub: recommended.SubAttrs,
      suits: recommended.Suits.map((id, index) => ({
        id,
        pieces: recommended.SuitPieces[index],
        name: textOrNull(EquipSuit.find((suit) => suit.ID === id)?.Name),
        path: equipment.find((piece) => piece.suit?.id === id)?.path ?? null
      }))
    }
  };
}
