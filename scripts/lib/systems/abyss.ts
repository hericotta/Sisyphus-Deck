/** Abyss floors, goals and support buffs. */
import { fillLocalized } from '../textmap.ts';
import type { Needs } from '../types.ts';

export function buildAbyss({ tableData, zhMap, mediaSrc, iconSrc, rewardsOf, stages, textOrNull }: Needs<'tableData' | 'zhMap' | 'mediaSrc' | 'iconSrc' | 'rewardsOf' | 'stages' | 'textOrNull'>) {
  // ---- Abyss (深渊秘境): Tower + TowerStage + ProgressBox + Buff ----
  // Goal types (TowerGoalType): 1 clear, 2 time limit (s), 3 max fallen partners, 4 team HP % left
  function towerGoal(type: number, num: number) {
    if (type === 1) return { type, num, text: textOrNull('Enum.TowerGoalTypeClear') };
    if (type === 2) return { type, num, text: fillLocalized(textOrNull('Enum.TowerGoalTypeTimeLimit'), num) };
    if (type === 3)
      return {
        type,
        num,
        text: num === 0 ? textOrNull('Enum.TowerGoalTypeDeadMax.Zero') : fillLocalized(textOrNull('Enum.TowerGoalTypeDeadMax'), num)
      };
    if (type === 4) return { type, num, text: fillLocalized(textOrNull('Enum.TowerGoalTypeHpPercent'), num) };
    return null;
  }
  const buffById = new Map((tableData.Buff || []).map((row) => [row.ID, row]));
  const abyssStageById = new Map(stages.map((stage) => [stage.id, stage]));
  const abyssBuff = (id: number) => {
    const row = buffById.get(id);
    if (!row) return null;
    return {
      id,
      iconSrc: iconSrc(row.Icon),
      name: textOrNull(row.Name),
      description: textOrNull(row.Des),
      condition: textOrNull(row.Cond),
      effect: textOrNull(row.Effect),
      effectKey: String(row.Effect || '').split('.').pop() || null
    };
  };
  const abyssTowers = (tableData.Tower || []).map((tower) => {
    const stageRowsOfTower = (tableData.TowerStage || [])
      .filter((row) => row.TowerID === tower.ID)
      .sort((a, b) => (a.Index ?? 0) - (b.Index ?? 0));
    return {
      id: tower.ID,
      kind: tower.Type === 2 ? 'limited' : 'permanent',
      typeLabel: textOrNull(tower.Type === 2 ? 'Enum.TowerTypeLimited' : 'Enum.TowerTypePermanent'),
      name: textOrNull(tower.Name),
      description: textOrNull(tower.Des),
      detail: textOrNull(tower.Detail),
      // Unix seconds; 0 in the table means "no window" (permanent).
      startTime: tower.StartTime || null,
      endTime: tower.EndTime || null,
      buffs: (tower.BuffPool || []).map(abyssBuff).filter(Boolean),
      stages: stageRowsOfTower.map((row) => {
        const stage = abyssStageById.get(row.ID) || null;
        return {
          id: row.ID,
          index: row.Index,
          path: stage ? stage.path : null,
          name: stage ? stage.name : null,
          recommendedLevel: stage ? stage.commentLevel ?? null : null,
          enemyLevel: stage ? stage.mobStage ?? null : null,
          timeLimit: stage ? stage.limitTime ?? null : null,
          buffSlots: row.BuffSlot ?? 0,
          goals: [
            towerGoal(row.Goal1Type, row.Goal1Num),
            towerGoal(row.Goal2Type, row.Goal2Num),
            towerGoal(row.Goal3Type, row.Goal3Num)
          ].filter(Boolean),
          enemies: stage ? (stage.monsters || []).filter((monster) => monster.resolved).map((monster) => ({ id: monster.id, path: monster.path, name: monster.name, iconSrc: monster.iconSrc })) : []
        };
      }),
      // ProgressBox (Type 1001 = Abyss) rows for this tower: IDs start with the tower ID (1001xx for tower 1001).
      progress: (tableData.ProgressBox || [])
        .filter((row) => row.Type === 1001 && String(row.ID).startsWith(String(tower.ID)))
        .sort((a, b) => (a.Activity ?? 0) - (b.Activity ?? 0))
        .map((row) => ({ stars: row.Activity, rewards: rewardsOf(row.RewardList) }))
    };
  });
  // Abyss routes each get their own page. Shallow Survey (1001) is permanent;
  // Perilous Rift (1002) refreshes stages and rewards every season, so it is a
  // list of seasons that will keep growing.
  // Assumption until the game ships a season table: every limited Tower row
  // (Type 2, with StartTime/EndTime) is one Rift season. The 1002 stage rows in
  // TowerStage are placeholders (占位) and are not shown.
  // Pictures: Tower.Banner. The one of 1002 (AbyssTower_1002) is on R2 as ui/abyss_bg_tower_dock.
  const ABYSS_ROUTES = [
    { id: 1001, slug: 'shallow-survey', kind: 'permanent', artSrc: mediaSrc('scenes', 'AbyssTower_1001') },
    { id: 1002, slug: 'perilous-rift', kind: 'seasonal', artSrc: mediaSrc('ui', 'abyss_bg_tower_dock') }
  ];
  const abyssRoutes = ABYSS_ROUTES.filter(
    (route) => abyssTowers.some((tower) => tower.id === route.id) || zhMap.has(`AbyssTowerName.${route.id}`)
  ).map((route) => {
    const base = {
      id: route.id,
      slug: route.slug,
      path: `/abyss/${route.slug}`,
      kind: route.kind,
      artSrc: route.artSrc,
      typeLabel: textOrNull(route.kind === 'seasonal' ? 'Enum.TowerTypeLimited' : 'Enum.TowerTypePermanent'),
      name: textOrNull(`AbyssTowerName.${route.id}`),
      description: textOrNull(`AbyssTowerDes.${route.id}`),
      detail: textOrNull(`AbyssTowerDetail.${route.id}`)
    };
    if (route.kind === 'permanent') {
      return { ...base, tower: abyssTowers.find((tower) => tower.id === route.id) ?? null, seasons: [] };
    }
    const seasons = abyssTowers
      .filter((tower) => tower.kind === 'limited')
      .sort((a, b) => (a.startTime ?? 0) - (b.startTime ?? 0) || a.id - b.id)
      .map((tower, index) => ({ ...tower, no: index + 1, path: `/abyss/${route.slug}/${tower.id}` }))
      .reverse();
    return { ...base, tower: null, seasons };
  });
  const abyss = {
    title: textOrNull('UI.Abyss.Title'),
    routes: abyssRoutes
  };

  return abyss;
}
