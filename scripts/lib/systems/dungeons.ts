/** Daily resource dungeons (table ResDungeon). */
import { dropRanges } from '../drops.ts';
import type { GameTables } from '../game-tables.ts';
import type { Needs } from '../types.ts';

type Dungeon = GameTables['ResDungeon'][number];

export function buildResourceDungeons({
  tableData, avatarSrc, mediaSrc, packContents, dropRef, stages, textOrNull
}: Needs<'tableData' | 'avatarSrc' | 'mediaSrc' | 'packContents' | 'dropRef' | 'stages' | 'textOrNull'>) {
  // The boss is named only in the table's comments.
  const BOSS: Record<number, string> = { 2001: 'Ricochet', 2002: 'Scorpion', 2004: 'Coviello' };
  // Player level 999 is how the client says "not open yet".
  const CLOSED = 999;
  const levelOf = (row: Dungeon) => Number((row.UnlockList || []).find((rule) => rule.EventType === 1)?.Num) || null;
  const resStageById = new Map(stages.map((stage) => [stage.id, stage]));
  const stageRowById = new Map((tableData.Stage || []).map((stage) => [stage.ID, stage]));
  // For the upgrade planner: item page → what one run gives of it on average.
  const averages = (stageId: number): Record<string, number> =>
    Object.fromEntries(packContents(stageRowById.get(stageId)!.RepeatDropID).map((drop) => [dropRef(drop).path, drop.average]));
  const packsOf = (row: Dungeon, field: 'DropID' | 'RepeatDropID') => (tableData.Stage || []).filter((stage) => row.StageList?.includes(stage.ID)).map((stage) => stage[field]);
  const resDungeons = (tableData.ResDungeon || [])
    .slice()
    .sort((a, b) => (a.Sort ?? a.ID) - (b.Sort ?? b.ID))
    .map((row) => ({
      id: row.ID,
      name: textOrNull(row.Name),
      subtitle: textOrNull(row.SubTitle),
      bossSrc: avatarSrc(BOSS[row.ID]),
      artSrc: mediaSrc('scenes', row.BannerIcon),
      description: textOrNull(row.Des),
      locked: levelOf(row)! >= CLOSED,
      unlockLevel: levelOf(row)! < CLOSED ? levelOf(row) : null,
      // The same on every floor, at another level (tests/waves.test.mjs).
      enemies: (resStageById.get(row.StageList![0])?.monsters ?? []).map(({ id, path, name, iconSrc }) => ({ id, path, name, iconSrc })),
      // What all its floors give: the amounts of a run grow from floor to floor.
      rewards: {
        first: dropRanges(packContents, packsOf(row, 'DropID')).map(dropRef),
        repeat: dropRanges(packContents, packsOf(row, 'RepeatDropID')).map(dropRef)
      },
      stages: (row.StageList || [])
        .map((id) => resStageById.get(id))
        .filter(Boolean)
        .map((stage) => ({
          id: stage.id,
          path: stage.path,
          index: stage.stageIndex,
          recommendedLevel: stage.commentLevel,
          cost: stage.cost,
          timeLimit: stage.limitTime,
          rewards: stage.rewards,
          averages: averages(stage.id)
        }))
    }));

  return resDungeons;
}
