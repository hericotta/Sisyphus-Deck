/** Buffs, and the items that rewards, costs and drops name. */
import { dropContents, dropRanges } from '../drops.ts';
import type { Reward } from '../game-tables.ts';
import type { DropRef, GameText, Needs, PageRef, RewardRef } from '../types.ts';

export function buildBuffs({ tableData, gameText }: Needs<'tableData' | 'gameText'>) {
  const { Buff: buffRows } = tableData;
  console.log('Building buffs and recipes...');
  const buffs = buffRows.map((buff) => ({
    kind: 'buff',
    id: buff.ID,
    // No buff pages: the Abyss support buffs are shown on the pages of its routes, the rest on no page.
    path: String(buff.Name ?? '').startsWith('AbyssBuff') ? '/abyss' : null,
    name: gameText(buff.Name),
    description: gameText(buff.Des),
    effect: gameText(buff.Effect),
    cond: gameText(buff.Cond),
    dataName: buff.DataName || null,
    icon: buff.Icon || null,
    rareLevel: buff.RereLevel ?? null,
    provenance: { sourceFile: 'ScarletTide-ZeroEra-GameTables.zip', sourceTable: 'Buff', originalId: buff.ID },
    raw: buff
  }));

  return buffs;
}

export function buildRewards({
  tableData, gameText, tidemarkById, equipment, itemFor, characterById, heroBrief, devName,
  enemyById
}: Needs<
  'tableData' | 'gameText' | 'tidemarkById' | 'equipment' | 'itemFor' | 'characterById' | 'heroBrief' | 'devName' | 'enemyById'
>) {
  const { MonsterLevel: monsterLevelRows } = tableData;
  const equipmentById = new Map(equipment.map((piece) => [Number(piece.id), piece]));
  // Reward and cost lists name an item by {Type, ID}, and Type picks the table: in
  // every such list of the game tables Type 1 is always a Res row (2466 of 2466),
  // 2 a Goods row (3526 of 3526), 5 UnionGoods, 8 SubCard and 9 Equip. IDs alone repeat
  // between tables: cooking EXP (Type 6, ID 3) is not the Electrolyte (UnionGoods 3).
  function rewardItem({ Type: type, ID: id }: Pick<Reward, 'Type' | 'ID'>): PageRef {
    const plain = (name: GameText | null, path: string | null = null) => ({ name, path, iconSrc: null, rareLevel: null });
    if (type === 3 && characterById.has(id)) {
      const hero = characterById.get(id)!;
      return { ...heroBrief(hero)!, rareLevel: hero.rareLevel };
    }
    // Used by the equipment dungeon alone, with an ID that is in no table.
    if (type === 4) return plain(devName('装备', 'Trang Bị', 'Equipment'), '/equipment');
    if (type === 6) return plain(gameText(`ExpDes.${1000 + id}`));
    if (type === 10) return plain(gameText(`SkinName.${id}`));
    if (type === 8 && tidemarkById.has(id)) {
      const { name, path, assets, rareLevel } = tidemarkById.get(id)!;
      return { name, path, iconSrc: assets.subAvatarSrc, rareLevel };
    }
    if (type === 9 && equipmentById.has(id)) {
      const { name, path, iconSrc, star } = equipmentById.get(id)!;
      return { name, path, iconSrc, rareLevel: star };
    }
    const item = itemFor({ Type: type, ID: id });
    return item ? { name: item.name, path: item.path, iconSrc: item.iconSrc, rareLevel: item.rareLevel } : plain(null);
  }
  const rewardRef = (reward: Reward | null | undefined): RewardRef | null => (reward?.ID == null ? null : { id: reward.ID, num: reward.Num ?? 1, ...rewardItem(reward) });
  const rewardsOf = (list: Reward[] | null | undefined) => (Array.isArray(list) ? list.map(rewardRef).filter(Boolean) : []);

  // What stages and enemies give. `max` and `chance` are left out where they say nothing new.
  const packContents = dropContents(tableData);
  const dropRef = ({ reward, num = reward.Num, max = num, chance }: { reward: Reward; num?: number; max?: number; chance: number }): DropRef => ({ ...rewardRef(reward)!, num, ...(max > num && { max }), ...(chance < 1 && { chance }) });
  // Only the enemies of the field battles have a pack with something in it; the pack all
  // others share is made of pools that do not exist. Cree is the game's RewardResCoin.
  for (const [id, levels] of Map.groupBy(monsterLevelRows, (row) => row.MonsterID)) {
    const goods = dropRanges(packContents, levels.map((row) => row.DropGoods1));
    const cree = { reward: { Type: 1, ID: 5, Num: levels[0].DropCoin }, chance: 1 };
    const enemy = enemyById.get(String(id));
    if (enemy && goods.length) enemy.drops = [cree, ...goods].map(dropRef);
  }

  return { rewardItem, rewardRef, rewardsOf, packContents, dropRef };
}
