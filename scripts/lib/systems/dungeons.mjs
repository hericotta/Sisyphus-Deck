/** Daily resource dungeons (table ResDungeon). */
import { dropRanges } from '../drops.mjs';

export function buildResourceDungeons({
  tableData, avatarSrc, packContents, dropRef, RES_DUNGEON, stages,
  textOrNull
}) {
  // ---- Daily resource dungeons (ResDungeon): names/descriptions are still placeholders ----
  const resStageById = new Map(stages.map((stage) => [stage.id, stage]));
  const packsOf = (row, field) => (tableData.Stage || []).filter((stage) => row.StageList?.includes(stage.ID)).map((stage) => stage[field]);
  const resDungeons = (tableData.ResDungeon || [])
    .slice()
    .sort((a, b) => (a.Sort ?? a.ID) - (b.Sort ?? b.ID))
    .map((row) => ({
      id: row.ID,
      name: textOrNull(row.Name),
      workingName: RES_DUNGEON[row.ID]?.name ?? null,
      bossSrc: avatarSrc(RES_DUNGEON[row.ID]?.boss),
      description: textOrNull(row.Des),
      locked: (row.UnlockList || []).some((rule) => rule.EventType === 1 && Number(rule.Num) >= 999),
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
          rewards: stage.rewards.repeat
        }))
    }));

  return resDungeons;
}
