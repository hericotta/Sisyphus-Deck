/** Stages of the story, the Abyss and the resource dungeons. */
import type { GameText, Needs, Src } from '../types.ts';
import { readWaves, spawnTable } from '../waves.ts';

/** The chapter of a stage: of the story, or the route or dungeon it belongs to. */
interface Chapter {
  id: number; number: GameText | null; name: GameText | null; description: GameText | null; artSrc: Src; iconSrc: Src;
  /** The stage that opens it. */
  after?: { path: string; stageIndex: string | null; name: GameText | null } | null;
}

export function buildStages({
  tableData, zhMap, gameText, textOrNull, mediaSrc, enemyById, rewardRef, packContents,
  dropRef, characterById, heroBrief
}: Needs<'tableData' | 'zhMap' | 'gameText' | 'textOrNull' | 'mediaSrc' | 'enemyById' | 'rewardRef' | 'packContents' | 'dropRef' | 'characterById' | 'heroBrief'>) {
  const { Stage: stageRows, Monster: monsterRows } = tableData;
  console.log('Building stages...');
  const resDungeonName = (id: number) => textOrNull((tableData.ResDungeon || []).find((entry) => entry.ID === id)?.Name);
  // Story chapters: Stage.Chapter is the ID of a StageChapter row (number, title,
  // summary). ChaperIcon names the chapter's country, whose select screens on R2
  // are numbered in chapter order.
  const COUNTRY_SCENE: Record<string, string> = { country_nova: 'bg_chapter_nova', country_ship: 'bg_chapter_sisyphus', country_victoria: 'bg_chapter_victoria' };
  const storyChapterById = new Map<number, Chapter>();
  const stageRowById = new Map(stageRows.map((row) => [row.ID, row]));
  const stageBrief = (row: (typeof stageRows)[number] | undefined) =>
    row ? { path: `/stages/${row.ID}`, stageIndex: row.StageIndex || null, name: textOrNull(row.StageName) } : null;
  for (const rows of Map.groupBy(tableData.StageChapter || [], (row) => row.ChaperIcon).values()) {
    rows.forEach((row, index) =>
      storyChapterById.set(row.ID, {
        id: row.ID,
        number: gameText(row.StageChapterNumber),
        name: gameText(row.StageChapterName),
        description: gameText(row.StageChapterDes),
        artSrc: mediaSrc('scenes', `${COUNTRY_SCENE[row.ChaperIcon]}_${index + 1}`),
        iconSrc: mediaSrc('icons', row.ChaperIcon),
        after: stageBrief(stageRowById.get(row.UnlockStage!))
      })
    );
  }
  // Stage.Chapter also holds the Abyss route (1001, 1002) or the resource
  // dungeon (2001-2005) of a stage that is not part of the story.
  function modeLabel(id: number) {
    const tower = `AbyssTowerName.${id}`;
    if (zhMap.has(tower)) return gameText(tower);
    return resDungeonName(id);
  }
  // Their places (Tower.Background, ResDungeon.Background). The files of those names weigh up to
  // 2.4 MB; the same places are on R2 as lighter pictures.
  const MODE_SCENE: Record<number, Src> = {
    1001: mediaSrc('ui', 'abyss_bg_tower_dock'),
    1002: mediaSrc('scenes', 'abyss_tower'),
    2001: mediaSrc('scenes', 'AVG_SCENE_007'),
    2002: mediaSrc('scenes', 'AVG_SCENE_008'),
    2003: mediaSrc('scenes', 'AVG_SCENE_023'),
    2004: mediaSrc('scenes', 'AVG_SCENE_020'),
    2005: mediaSrc('scenes', 'AVG_SCENE_033')
  };
  const spawnTables = readWaves();
  const enemyOf = (id: string | number) => {
    const { id: enemyId = null, path = null, name = null, iconSrc = null } = enemyById.get(String(id)) ?? {};
    return { id: enemyId, path, name, iconSrc };
  };
  const stages = stageRows.map((stage) => {
    const chapter: Chapter = storyChapterById.get(stage.Chapter) ?? { id: stage.Chapter, number: null, name: modeLabel(stage.Chapter), description: null, artSrc: MODE_SCENE[stage.Chapter] ?? null, iconSrc: null };
    const previewIds = Array.isArray(stage.MonsterPreview) ? stage.MonsterPreview : [];
    // The table does not name the enemies of the resource dungeons; what appears there does.
    const spawns = spawnTables[spawnTable(stage) ?? ''] ?? [];
    const idByDataName = new Map((previewIds.length ? monsterRows.filter((row) => previewIds.includes(String(row.ID))) : monsterRows).map((row) => [row.DataName, row.ID]));
    const spawned = [...new Set(spawns.flatMap(Object.keys))];
    const agree = spawned.every((dataName) => idByDataName.has(dataName)) && (!previewIds.length || spawned.length === previewIds.length);
    const waves = agree ? spawns.map((wave) => Object.entries(wave).map(([dataName, count]) => ({ ...enemyOf(idByDataName.get(dataName)!), count }))) : [];
    const monsters = (previewIds.length ? previewIds : [...new Set(waves.flat().map((enemy) => String(enemy.id)))]).map((rawId) => {
      const enemy = enemyOf(rawId);
      const count = waves.flat().reduce((sum, entry) => sum + (entry.id === enemy.id ? entry.count : 0), 0);
      return { rawId, resolved: enemy.id !== null, ...enemy, count: count || null };
    });
    const unresolvedPreviews = monsters.filter((monster) => !monster.resolved).map((monster) => monster.rawId);
    return {
      kind: 'stage',
      id: stage.ID,
      path: `/stages/${stage.ID}`,
      // The floors of a resource dungeon have no name of their own.
      name: zhMap.has(stage.StageName) ? gameText(stage.StageName) : chapter.name,
      description: gameText(stage.StageDescription),
      stageIndex: stage.StageIndex || null,
      chapter,
      stageType: stage.StageType ?? null,
      stageHard: stage.StageHard ?? null,
      commentLevel: stage.CommentLevel ?? null,
      mobStage: stage.MobStage ?? null,
      limitTime: stage.LimitTime ?? null,
      // The game calls the energy of ConsumeType 1 and Res 8 (RewardResEnergy) by one name.
      cost: stage.ConsumeType === 1 ? rewardRef({ Type: 1, ID: 8, Num: stage.ConsumeAmount }) : null,
      cree: stage.DropCoin ? rewardRef({ Type: 1, ID: 5, Num: stage.DropCoin }) : null,
      playerExp: stage.PlayerEXP || null,
      icon: stage.StageIcon || null,
      prefab: stage.StagePrefab || null,
      itemPreview: stage.ItemPreview || null,
      baseCond: stage.BaseCond || null,
      avgIds: [stage.Avg1, stage.Avg2].filter(Boolean),
      monsters,
      // What each wave brings; empty where the stage has no fight, or its spawn settings are not known.
      waves,
      rewards: {
        first: packContents(stage.DropID).map(dropRef),
        repeat: packContents(stage.RepeatDropID).map(dropRef),
        // Characters who join with the first clear.
        characters: (stage.FirstClearHeroes ?? []).flatMap((id) => {
          const hero = characterById.get(id);
          return hero ? [{ ...heroBrief(hero)!, rareLevel: hero.rareLevel }] : [];
        })
      },
      unlock: stage.UnlockList || [],
      counts: {
        monsters: monsters.filter((monster) => monster.resolved).length,
        unresolvedMonsters: unresolvedPreviews.length
      },
      notes: unresolvedPreviews.length
        ? [`Stage.MonsterPreview contains ${unresolvedPreviews.length} ID(s) with no matching Monster record: ${unresolvedPreviews.join(', ')}.`]
        : [],
      provenance: { sourceFile: 'ScarletTide-ZeroEra-GameTables.zip', sourceTable: 'Stage', originalId: stage.ID },
      raw: stage
    };
  });

  for (const row of stageRows) for (const id of row.FirstClearHeroes ?? []) characterById.get(id)!.freeFrom = stageBrief(row);

  // The table lists the enemies of the other stages itself (records/enemies.ts).
  for (const stage of stages) {
    if (stage.raw.MonsterPreview?.length) continue;
    for (const { id } of stage.monsters) {
      const enemy = enemyById.get(String(id))!;
      enemy.stages.push({ id: stage.id, stageIndex: stage.stageIndex, chapter: stage.chapter.id, name: stage.name!, path: stage.path });
      enemy.counts.stages += 1;
      enemy.notes = [];
    }
  }

  return { storyChapterById, stages };
}
