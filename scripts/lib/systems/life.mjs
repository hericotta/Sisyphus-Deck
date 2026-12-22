/** Life aboard: gathering, insects, farming, furniture. */

export function buildLife({ tableData, zhMap, iconSrc, textOrNull }) {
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
  const life = {
    plants: gatherRows.filter((row) => row.Type === 1).map(gatherObject),
    insects: gatherRows.filter((row) => row.Type === 3).map(gatherObject),
    crops: gatherRows.filter((row) => row.Type === 4).map(gatherObject),
    pests: gatherRows.filter((row) => row.Type === 5).map(gatherObject),
    farmLevels: (tableData.FarmlandLevel || []).map((row) => ({ level: row.ID, plots: row.LandNum })),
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
