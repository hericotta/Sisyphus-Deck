/** Abyss floors, goals and support buffs. */
import { changeText, fillLocalized } from '../textmap.ts';
import type { GameText, Needs } from '../types.ts';
import { readWaves } from '../waves.ts';

export function buildAbyss({ tableData, zhMap, mediaSrc, iconSrc, rewardsOf, stages, enemyById, textOrNull }: Needs<'tableData' | 'zhMap' | 'mediaSrc' | 'iconSrc' | 'rewardsOf' | 'stages' | 'enemyById' | 'textOrNull'>) {
  const { wavesOf, stageIds } = readWaves(tableData);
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
  // Floors that the newest settings have and the tables do not: their name and their enemies are known.
  const newFloors = (towerId: number, known: Set<number>) =>
    stageIds
      .filter((id) => Math.floor(id / 100) === towerId && !known.has(id))
      .sort((a, b) => a - b)
      .map((id) => {
        const counts = new Map<number, number>();
        for (const [enemy, count] of wavesOf(id).flatMap((wave) => [...wave])) counts.set(enemy, (counts.get(enemy) ?? 0) + count);
        return {
          id,
          index: id % 100,
          path: null,
          name: textOrNull(`StageName.${id}`),
          recommendedLevel: null,
          enemyLevel: null,
          timeLimit: null,
          buffSlots: null,
          goals: [],
          enemies: [...counts].map(([enemyId, count]) => {
            const { path, name, iconSrc: src } = enemyById.get(String(enemyId))!;
            return { id: enemyId, path, name, iconSrc: src, count };
          })
        };
      });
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
      stages: [...stageRowsOfTower.map((row) => {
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
          enemies: stage ? (stage.monsters || []).filter((monster) => monster.resolved).map((monster) => ({ id: monster.id, path: monster.path, name: monster.name, iconSrc: monster.iconSrc, count: monster.count })) : []
        };
      }), ...newFloors(tower.ID, new Set(stageRowsOfTower.map((row) => row.ID)))],
      // ProgressBox (Type 1001 = Abyss) rows for this tower: IDs start with the tower ID (1001xx for tower 1001).
      progress: (tableData.ProgressBox || [])
        .filter((row) => row.Type === 1001 && String(row.ID).startsWith(String(tower.ID)))
        .sort((a, b) => (a.Activity ?? 0) - (b.Activity ?? 0))
        .map((row) => ({ stars: row.Activity, rewards: rewardsOf(row.RewardList) }))
    };
  });
  // Abyss routes each get their own page. Shallow Survey (1001) is permanent;
  // Perilous Abyss (1002) refreshes stages and rewards every season, so it is a
  // list of seasons that will keep growing.
  // Assumption until the game ships a season table: every limited Tower row
  // (Type 2, with StartTime/EndTime) is one season of it. The 1002 stage rows in
  // TowerStage are placeholders (占位) and are not shown.
  // Pictures: Tower.Banner. The one of 1002 (AbyssTower_1002) is on R2 as ui/abyss_bg_tower_dock.
  const ABYSS_ROUTES = [
    { id: 1001, slug: 'shallow-survey', kind: 'permanent', artSrc: mediaSrc('scenes', 'AbyssTower_1001') },
    { id: 1002, slug: 'perilous-rift', kind: 'seasonal', artSrc: mediaSrc('ui', 'abyss_bg_tower_dock') }
  ];
  // The rules as the help of the newest Abyss screens tells them: those of the route, then the common
  // ones. The older texts disagree with it: AbyssTowerDetail.1002 (300 tokens at the start, now 500),
  // UI.Abyss.V3.TowerSelectWindow.gs… (10 stages, now 12). The first line, "01 关卡挑战", is the title.
  const v3 = (key: string) => textOrNull(`UI.Abyss.V3.${key}`);
  const headed = (text: GameText | null) =>
    text && {
      title: changeText(text, (value) => value.split('\n', 1)[0].replace(/^\d+ /, '')),
      text: changeText(text, (value) => value.slice(value.indexOf('\n') + 1))
    };
  const rulesOf = (route: 'Shallow' | 'Deep') =>
    [route, 'Common'].flatMap((part) =>
      [1, 2, 3, 4, 5, 6, 7].map((no) => headed(textOrNull(`UI.Abyss.ActivityHelp.${part}.Section${no}`))).filter((rule) => rule !== null)
    );
  // Upgrade cards, in the order of the text map. Their cost, rarity and tower are only in the client code.
  const upgrades = [...zhMap.keys()]
    .filter((key) => /^AbyssV3Name\.\d+$/.test(key))
    .map((key) => {
      const id = Number(key.split('.')[1]);
      return { id, name: textOrNull(key), effect: textOrNull(`AbyssV3Effect.${id}`) };
    })
    .filter((upgrade) => upgrade.effect);
  // The schools of upgrades a run of tower B can set its course for.
  const courses = ['99f600', '6a9263', '4c28c8', '34f21f', '472d4c', 'ee00b9', 'dbc80e', '98e3f1', '008b16', 'd0fe87', '03f929']
    .map((id) => v3(`V3Cards.${id}`))
    .filter(Boolean);
  // What the supply after stages 3, 6 and 9 offers: [heading, [name, effect][]].
  const SUPPLIES: [string, [string, string][]][] = [
    ['e5a5bf', [['eee01d', '03a8b2'], ['4a399d', '3e4dd8']]],
    ['795c1b', [['b95909', '7feb2b'], ['b951e5', '344842'], ['6082d6', '023147']]],
    ['a2b8c5', [['7bac3f', '4028df'], ['f70c57', '1f3f38'], ['0c16f5', '121e24'], ['8ffc46', '9a2218'], ['f549b8', 'bf98fd'], ['6ce8ec', '320371']]]
  ];
  const supplies = SUPPLIES.map(([heading, options]) => ({
    name: v3(`RogueState.${heading}`),
    options: options
      .map(([name, effect]) => ({ name: v3(`RogueState.${name}`), effect: v3(`RogueState.${effect}`) }))
      .filter((option) => option.name && option.effect)
  })).filter((group) => group.options.length);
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
      // The table still calls the limited route 极危裂脉; every newer text says 深渊极危.
      name: route.kind === 'seasonal' ? v3('V3Cards.81b144') : textOrNull(`AbyssTowerName.${route.id}`),
      description: textOrNull(route.kind === 'seasonal' ? 'UI.Abyss.ActivityHelp.Deep.Summary' : `AbyssTowerDes.${route.id}`),
      detail: route.kind === 'seasonal' ? null : textOrNull(`AbyssTowerDetail.${route.id}`),
      rules: rulesOf(route.kind === 'seasonal' ? 'Deep' : 'Shallow'),
      courses: route.kind === 'seasonal' ? courses : [],
      supplies: route.kind === 'seasonal' ? supplies : []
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
    routes: abyssRoutes,
    upgrades
  };

  return abyss;
}
