/** Achievements, tasks and the player level. */
import type { GameTables } from '../game-tables.ts';
import type { Needs } from '../types.ts';

/** A task of any of the five tables; only the main ones have a detail. */
type Task = Pick<GameTables['TaskMain'][number], 'ID' | 'TaskTitle' | 'TaskDes' | 'RewardList' | 'FinishEvent'> & { TaskDetail?: string };

export function buildTasks({ tableData, mediaSrc, rewardsOf, textOrNull }: Needs<'tableData' | 'mediaSrc' | 'rewardsOf' | 'textOrNull'>) {
  console.log('Building game systems...');
  function taskEntry(row: Task, extra: { day?: number | null } = {}) {
    const title = textOrNull(row.TaskTitle);
    if (!title) return null;
    return {
      id: row.ID,
      title,
      description: textOrNull(row.TaskDes),
      detail: textOrNull(row.TaskDetail),
      goal: row.FinishEvent?.Num ?? null,
      rewards: rewardsOf(row.RewardList),
      ...extra
    };
  }
  const achievementTypes = (tableData.AchievementType || [])
    .slice()
    .sort((a, b) => (a.Sort ?? a.ID) - (b.Sort ?? b.ID))
    .map((type) => ({
      id: type.ID,
      name: textOrNull(type.Name),
      // The voyage log and the armament file have an emblem of their own on R2.
      iconSrc: mediaSrc('icons', `achievement_icon_${({ 1: 'voyage', 4: 'armament' } as Record<number, string>)[type.ID] ?? 'trophy'}`),
      entries: (tableData.TaskAchievement || [])
        .filter((row) => row.Type === type.ID && row.Open !== 0)
        .sort((a, b) => (a.Sort ?? a.ID) - (b.Sort ?? b.ID))
        .map((row) => taskEntry(row))
        .filter(Boolean)
    }))
    .filter((type) => type.entries.length);
  const tasks = {
    main: (tableData.TaskMain || []).map((row) => taskEntry(row)).filter(Boolean),
    daily: (tableData.TaskDaily || []).map((row) => taskEntry(row)).filter(Boolean),
    weekly: (tableData.TaskWeekly || []).map((row) => taskEntry(row)).filter(Boolean),
    novice: (tableData.TaskNovice || [])
      .map((row) => taskEntry(row, { day: row.UnlockDate ?? null }))
      .filter(Boolean)
  };

  // The sign-in calendars: every day of the month, and the first days of a new player. A missed day
  // of the month can be made up for the price in DeductList.
  const signIn = (type: number) =>
    tableData.LoginReward.filter((row) => row.Type === type)
      .sort((a, b) => a.ID - b.ID)
      .map((row, index) => ({ day: index + 1, rewards: rewardsOf(row.RegularRewardList), extra: rewardsOf(row.ExtraRewardList), makeUp: rewardsOf(row.DeductList)[0] ?? null }));
  const checkIn = { monthly: signIn(1), novice: signIn(2) };

  return { achievementTypes, tasks, checkIn };
}

export function buildPlayerLevel({ tableData, stages, textOrNull }: Needs<'tableData' | 'stages' | 'textOrNull'>) {
  // ---- Player (Navigator) level (PlayerLevel) ----
  // MaxWood / MaxMonster belong to the removed base-building mode and are left out.
  const playerLevelRows = (tableData.PlayerLevel || []).slice().sort((a, b) => a.ID - b.ID);
  // What opens later: after a stage (EventType 3) or at a player level (EventType 1).
  const stageById = new Map(stages.map((stage) => [stage.id, stage]));
  const unlocks = tableData.Function.filter((row) => row.UnlockList?.length && !row.Closed).map((row) => {
    const [{ EventType, Cond1, Num }] = row.UnlockList!;
    const stage = EventType === 3 ? stageById.get(Cond1!) : null;
    return { id: row.ID, name: textOrNull(row.Name), stage: stage ? { path: stage.path, index: stage.stageIndex, name: stage.name } : null, level: EventType === 1 ? Num : null };
  });
  const playerLevel = {
    unlocks: unlocks.sort((a, b) => (a.level ?? 0) - (b.level ?? 0) || (a.stage?.path ?? '').localeCompare(b.stage?.path ?? '') || a.id - b.id),
    stamina: textOrNull('Resource.1008'),
    levels: playerLevelRows.map((row) => ({ level: row.ID, exp: row.UpgradeExperience > 0 ? row.UpgradeExperience : null, maxStamina: row.MaxStamina ?? null, staminaReward: row.AwardStamina ?? null })),
    totalExp: playerLevelRows.reduce((sum, row) => sum + (row.UpgradeExperience > 0 ? row.UpgradeExperience : 0), 0)
  };

  return playerLevel;
}
