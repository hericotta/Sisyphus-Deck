/** Recipes: cooking, crafting, synthesis and dismantling. */
import type { GameTables } from '../game-tables.ts';
import type { Needs } from '../types.ts';

export function buildRecipes({ tableData, zhMap, gameText, mediaSrc, iconSrc, itemOf, rewardItem, rewardsOf }: Needs<
  'tableData' | 'zhMap' | 'gameText' | 'mediaSrc' | 'iconSrc' | 'itemOf' | 'rewardItem' | 'rewardsOf'
>) {
  const { Recipe: recipeRows, ItemCompose: composeRows } = tableData;
  // Where a recipe is made: Building.BuildingIconBg is the line art of the workshop.
  const craftBuilding = new Map((tableData.Building || []).filter((row) => row.StOrnamentStoreID && zhMap.has(row.StOrnamentStoreID)).map((row) => [
    row.ID,
    { id: row.ID, name: gameText(row.StOrnamentStoreID), iconSrc: mediaSrc('other', row.BuildingIconBg) }
  ]));
  // The four kinds of making, in the game's own words.
  const RECIPE_GROUP = { cooking: 'Exp.1003', crafting: 'Exp.1004', synthesis: 'SourceText.Compose', dismantle: 'UI.ItemCompose.Decompose' };
  const recipeGroup = (key: keyof typeof RECIPE_GROUP) => ({ key, name: gameText(RECIPE_GROUP[key]) });
  // Event 21: a level of the cooking (3) or crafting (4) skill. Event 2: a level of a workshop.
  function recipeUnlock({ EventType: event, Cond1: target, Num: level }: GameTables['Recipe'][number]['UnlockList'][number]) {
    if (event === 21) return { text: gameText(`${target === 3 ? 'CookLevel' : 'CraftLevel'}${level}`) };
    if (event === 2 && craftBuilding.has(target!)) return { building: craftBuilding.get(target!)!.name, level };
    return null;
  }
  const recipeEntities = recipeRows.map((recipe) => {
    const name = gameText(recipe.StringID);
    const rewards = rewardsOf(recipe.RewardList);
    return {
      kind: 'recipe',
      id: recipe.ID,
      path: `/recipes/recipe-${recipe.ID}`,
      slug: `recipe-${recipe.ID}`,
      name,
      description: gameText(recipe.DesStringID),
      comment: recipe.Comment || null,
      // The one medical recipe (LifeSkillType 5) pays crafting EXP like the crafting ones.
      group: recipeGroup(recipe.LifeSkillType === 3 ? 'cooking' : 'crafting'),
      // The gifts' recipes name a picture the bucket has only as the gift's own (item_82xxxx).
      iconSrc: iconSrc(recipe.Icon) ?? rewards.find((reward) => reward.name?.zh === name.zh)?.iconSrc ?? null,
      rareLevel: recipe.RareLevel ?? null,
      building: craftBuilding.get(recipe.Building) ?? null,
      timeCost: recipe.Timecost ?? null,
      coinCost: recipe.CoinCost ?? null,
      exp: recipe.Exp ?? null,
      rewards,
      costs: rewardsOf(recipe.DeductList),
      unlock: (recipe.UnlockList || []).map(recipeUnlock).filter(Boolean),
      provenance: { sourceFile: 'ScarletTide-ZeroEra-GameTables.zip', sourceTable: 'Recipe', originalId: recipe.ID },
      raw: recipe
    };
  });

  // Mode 1 makes ItemID from three of the tier below, Mode 2 takes it apart again.
  const composeEntities = composeRows.map((compose) => {
    const item = rewardItem({ Type: 2, ID: compose.ItemID });
    return {
      kind: 'compose',
      id: compose.ID,
      path: `/recipes/compose-${compose.ID}`,
      slug: `compose-${compose.ID}`,
      group: recipeGroup(compose.Mode === 2 ? 'dismantle' : 'synthesis'),
      name: item.name,
      description: itemOf('Goods', compose.ItemID)?.description ?? null,
      comment: compose.Comment || null,
      iconSrc: item.iconSrc,
      rareLevel: item.rareLevel,
      rewards: rewardsOf(compose.RewardList),
      costs: rewardsOf(compose.DeductList),
      unlock: [],
      provenance: { sourceFile: 'ScarletTide-ZeroEra-GameTables.zip', sourceTable: 'ItemCompose', originalId: compose.ID },
      raw: compose
    };
  });

  const recipes = [...recipeEntities, ...composeEntities];

  return { recipeEntities, composeEntities, recipes };
}
