/** Life aboard: gathering, insects, farming, buildings, furniture. */
import type { GameTables, TableName } from '../game-tables.ts';
import { fillLocalized } from '../textmap.ts';
import type { Needs } from '../types.ts';

export function buildLife({ tableData, zhMap, mediaSrc, iconSrc, textOrNull }: Needs<'tableData' | 'zhMap' | 'mediaSrc' | 'iconSrc' | 'textOrNull'>) {
  // ---- Life aboard: gathering, insects, farming, furniture ----
  const gatherObject = (row: GameTables['GatherObjects'][number]) => ({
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
  const span = <T extends TableName>(table: T, field: keyof GameTables[T][number]) => {
    const values = (tableData[table] as GameTables[T][number][]).filter((row) => row.ID > 0).map((row) => row[field] as number);
    const [low, high] = [Math.min(...values), Math.max(...values)];
    return low === high ? `${low}` : `${low}–${high}`;
  };
  const BUILDING_VALUES: Record<string, () => string[]> = {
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
  // Furniture the tables do not have yet: UI.Dorm.Furniture.{id}. 31xx is the Victorian set (theme 5), as its texts say.
  // The names under 1xxx and 2xxx are of an earlier draft: the game has no picture of them.
  const listed = new Set(tableData.Furniture.map((row) => row.Name));
  const newFurniture = [...zhMap.keys()]
    .flatMap((key) => (listed.has(key) ? [] : Number(/^UI\.Dorm\.Furniture\.((?:3|6|18)\d{3})\.Name$/.exec(key)?.[1]) || []))
    .sort((a, b) => a - b);
  const life = {
    plants: gatherRows.filter((row) => row.Type === 1).map(gatherObject),
    insects: gatherRows.filter((row) => row.Type === 3).map(gatherObject),
    crops: gatherRows.filter((row) => row.Type === 4).map(gatherObject),
    pests: gatherRows.filter((row) => row.Type === 5).map(gatherObject),
    farmLevels: (tableData.FarmlandLevel || []).map((row) => ({ level: row.ID, plots: row.LandNum })),
    buildings,
    furniture: [
      ...tableData.Furniture.filter((row) => zhMap.has(row.Name)).map((row) => ({
        id: row.ID,
        name: textOrNull(row.Name),
        description: textOrNull(row.Desc),
        category: textOrNull(furnitureCategoryById.get(row.Category)?.Name),
        theme: textOrNull(furnitureThemeById.get(row.ThemeID)?.Name),
        size: [row.SizeX, row.SizeY],
        iconSrc: mediaSrc('icons', `fur_${row.ID}`)
      })),
      ...newFurniture.map((id) => ({
        id,
        name: textOrNull(`UI.Dorm.Furniture.${id}.Name`),
        description: textOrNull(`UI.Dorm.Furniture.${id}.Desc`),
        category: null,
        theme: id > 3100 && id < 3200 ? textOrNull('UI.Dorm.Theme.5.Name') : null,
        size: null,
        iconSrc: mediaSrc('icons', `fur_${id}`)
      }))
    ]
  };

  return life;
}
