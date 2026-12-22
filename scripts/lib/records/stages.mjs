/** Stages of the story, the Abyss and the resource dungeons. */

export function buildStages({
  tableData, zhMap, gameText, mediaSrc, devName, enemyById, rewardRef, packContents,
  dropRef
}) {
  const { Stage: stageRows } = tableData;
  console.log('Building stages...');
  // Resource dungeons have no TextMap name yet: working names from the comments in
  // ResDungeon, which also name the boss of each one.
  const RES_DUNGEON = {
    2001: { name: devName('弹痕·金币本', 'Ricochet · Phó bản Cree', 'Ricochet · Cree Dungeon'), boss: 'Ricochet' },
    2002: { name: devName('蝎·升级材料本', 'Paracel · Phó bản nguyên liệu nâng cấp', 'Paracel · Upgrade Material Dungeon'), boss: 'Scorpion' },
    2003: { name: devName('懒惰·突破材料本', 'Lười Biếng · Phó bản nguyên liệu Đột Phá', 'Sloth · Breakthrough Material Dungeon'), boss: null },
    2004: { name: devName('科维耶洛·天赋材料本', 'Coviello · Phó bản nguyên liệu Thiên Phú', 'Coviello · Talent Material Dungeon'), boss: 'Coviello' },
    2005: { name: devName('愤怒·装备本', 'Phẫn Nộ · Phó bản trang bị', 'Wrath · Equipment Dungeon'), boss: null }
  };
  const resDungeonName = (id) => {
    const row = (tableData.ResDungeon || []).find((entry) => entry.ID === id);
    return row?.Name && zhMap.has(row.Name) ? gameText(row.Name) : RES_DUNGEON[id]?.name ?? null;
  };
  // Story chapters: Stage.Chapter is the ID of a StageChapter row (number, title,
  // summary). ChaperIcon names the chapter's country, whose select screens on R2
  // are numbered in chapter order.
  const COUNTRY_SCENE = { country_nova: 'bg_chapter_nova', country_ship: 'bg_chapter_sisyphus' };
  const storyChapterById = new Map();
  for (const rows of Map.groupBy(tableData.StageChapter || [], (row) => row.ChaperIcon).values()) {
    rows.forEach((row, index) =>
      storyChapterById.set(row.ID, {
        id: row.ID,
        number: gameText(row.StageChapterNumber),
        name: gameText(row.StageChapterName),
        description: gameText(row.StageChapterDes),
        artSrc: mediaSrc('scenes', `${COUNTRY_SCENE[row.ChaperIcon]}_${index + 1}`)
      })
    );
  }
  // Stage.Chapter also holds the Abyss route (1001, 1002) or the resource
  // dungeon (2001-2005) of a stage that is not part of the story.
  function modeLabel(id) {
    const tower = `AbyssTowerName.${id}`;
    if (zhMap.has(tower)) return gameText(tower);
    return resDungeonName(id);
  }
  const stages = stageRows.map((stage) => {
    const chapter = storyChapterById.get(stage.Chapter) ?? { id: stage.Chapter, number: null, name: modeLabel(stage.Chapter), description: null, artSrc: null };
    const previewIds = Array.isArray(stage.MonsterPreview) ? stage.MonsterPreview : [];
    const monsters = previewIds.map((previewId) => {
      const enemy = enemyById.get(String(previewId)) || null;
      return {
        rawId: previewId,
        resolved: Boolean(enemy),
        id: enemy?.id ?? null,
        path: enemy?.path ?? null,
        name: enemy?.name ?? null,
        iconSrc: enemy?.iconSrc ?? null
      };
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
      rewards: {
        first: packContents(stage.DropID).map(dropRef),
        repeat: packContents(stage.RepeatDropID).map(dropRef)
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

  return { RES_DUNGEON, storyChapterById, stages };
}
