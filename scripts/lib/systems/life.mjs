/** Life aboard: gathering, insects, farming, buildings, furniture. */
import { fillLocalized } from '../textmap.mjs';

export function buildLife({ tableData, zhMap, mediaSrc, iconSrc, textOrNull }) {
  // ---- Life aboard: gathering, insects, farming, furniture ----
  const gatherObject = (row) => ({
    id: row.ID,
    type: row.Type,
    iconSrc: iconSrc(row.Icon),
    name: textOrNull(row.StringID),
    description: textOrNull(row.StringDesID),
    staminaCost: row.StaminaCost ?? null,
    regenMin: row.MinRegenerateTime ?? null,
    regenMax: row.MaxRegenerateTime ?? null,
    speed: row.Speed ?? null,
    seedCost: row.CoinCost ?? null,
    sproutTime: row.CropMiddleTime ?? null,
    exp: row.Exp ?? null,
    fertilizer: row.FertilizerConsume ?? null,
    maxEat: row.MaxEatNum ?? null,
    lifetime: row.DisappearTime ?? null
  });
  const gatherRows = (tableData.GatherObjects || []).filter((row) => row.StringID && zhMap.has(row.StringID));
  const furnitureCategoryById = new Map((tableData.FurnitureCategory || []).map((row) => [row.ID, row]));
  const furnitureThemeById = new Map((tableData.FurnitureTheme || []).map((row) => [row.ID, row]));
  // {0}, {1} of a building's description grow with its level: from the first level to the last.
  // Level 0 (a row of the town hall only) is a building not built yet. No table says how far the
  // enhancement hall goes, so its sentence is left out.
  const span = (table, field) => {
    const values = tableData[table].filter((row) => row.ID > 0).map((row) => row[field]);
    const [low, high] = [Math.min(...values), Math.max(...values)];
    return low === high ? `${low}` : `${low}–${high}`;
  };
  const BUILDING_VALUES = {
    Hall: () => [span('HallLevel', 'CoinPerMin'), span('HallLevel', 'RaidAmount')],
    Sawmill: () => [span('SawmillLevel', 'MaxWood')],
    ArmorStore: () => [span('ArmorStoreLevel', 'ID')],
    OrnamentStore: () => [span('OrnamentStoreLevel', 'ID')],
    Farmland: () => [span('FarmlandLevel', 'LandNum')]
  };
  const buildings = tableData.Building.filter((row) => row.BuildingIconBg).map((row) => {
    const values = BUILDING_VALUES[row.ConstName]?.() ?? [];
    const text = values.reduce((filled, value, index) => fillLocalized(filled, value, index), textOrNull(row.DesStOrnamentStoreID));
    return {
      id: row.ID,
      name: textOrNull(row.StOrnamentStoreID),
      description: text?.zh?.includes('{') ? null : text,
      iconSrc: mediaSrc('other', row.BuildingIconBg)
    };
  });
  const life = {
    plants: gatherRows.filter((row) => row.Type === 1).map(gatherObject),
    insects: gatherRows.filter((row) => row.Type === 3).map(gatherObject),
    crops: gatherRows.filter((row) => row.Type === 4).map(gatherObject),
    pests: gatherRows.filter((row) => row.Type === 5).map(gatherObject),
    farmLevels: (tableData.FarmlandLevel || []).map((row) => ({ level: row.ID, plots: row.LandNum })),
    buildings,
    furniture: (tableData.Furniture || [])
      .filter((row) => zhMap.has(row.Name))
      .map((row) => ({
        id: row.ID,
        name: textOrNull(row.Name),
        description: textOrNull(row.Desc),
        category: textOrNull(furnitureCategoryById.get(row.Category)?.Name),
        theme: textOrNull(furnitureThemeById.get(row.ThemeID)?.Name),
        size: [row.SizeX, row.SizeY]
      }))
  };

  return life;
}
