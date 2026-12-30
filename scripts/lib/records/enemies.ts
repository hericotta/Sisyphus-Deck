/** Enemies (table Monster) and their versions. */
import type { GameTables } from '../game-tables.ts';
import { entityPath } from '../textmap.ts';
import type { DropRef, GameText, Needs } from '../types.ts';

type Monster = GameTables['Monster'][number];

export function buildEnemies({ tableData, zhMap, gameText, mediaSrc, unitById, HERO_ROLE, classEntry }: Needs<'tableData' | 'zhMap' | 'gameText' | 'mediaSrc' | 'unitById' | 'HERO_ROLE' | 'classEntry'>) {
  const {
    Skill: skillRows, MonsterSkill: monsterSkillRows, Stage: stageRows, Monster: monsterRows,
    MonsterGrowth: monsterGrowthRows
  } = tableData;
  console.log('Building enemies...');
  const skillById = new Map(skillRows.map((skill) => [skill.ID, skill]));
  /** Name that exists only in a designers' comment, with our VI/EN rendering. */
  const devName = (zh: string, vi: string, en: string): GameText => ({ key: null, zh, vi, en, viSource: 'dev-comment', enSource: 'dev-comment' });
  const monsterSkillById = new Map(monsterSkillRows.map((row) => [row.ID, row]));
  const stagesByMonster = new Map<string, GameTables['Stage']>();
  for (const stage of stageRows) {
    const previews = Array.isArray(stage.MonsterPreview) ? stage.MonsterPreview : [];
    for (const preview of previews) {
      const key = String(preview);
      if (!stagesByMonster.has(key)) stagesByMonster.set(key, []);
      stagesByMonster.get(key)!.push(stage);
    }
  }
  // Head portraits (Monster.MosterHeadIcon). The idle-map copies (6000-6010) have
  // no icon of their own: they take the one of the monster with the same DataName.
  const headIconByDataName = new Map<string, string>();
  for (const row of monsterRows) {
    if (row.MosterHeadIcon && !headIconByDataName.has(row.DataName)) headIconByDataName.set(row.DataName, row.MosterHeadIcon);
  }
  const monsterHeadSrc = (monster: Monster | undefined) => (monster ? mediaSrc('head', monster.MosterHeadIcon || headIconByDataName.get(monster.DataName)) : null);
  const monsterById = new Map(monsterRows.map((row) => [row.ID, row]));
  // About half the rows are versions of another monster: the tutorial, idle-map and
  // resource-dungeon ones, and rows whose stats the designers still have to fill in
  // (their comments say so). They share its portrait; the original is the row that
  // appears in stages, else the lowest ID. Lists show originals only.
  const originalByHead = new Map<string | null, Monster>();
  for (const [head, rows] of Map.groupBy(monsterRows, monsterHeadSrc)) {
    if (!head) continue;
    const byId = [...rows].sort((a, b) => a.ID - b.ID);
    originalByHead.set(head, byId.find((row) => stagesByMonster.has(String(row.ID))) ?? byId[0]);
  }
  const originalOf = (monster: Monster) => originalByHead.get(monsterHeadSrc(monster)) ?? monster;
  const versionMode = (comment: string | undefined) => {
    const text = String(comment ?? '');
    if (text.includes('迁移')) return 'draft';
    if (text.startsWith('新手')) return 'tutorial';
    if (text.startsWith('挂机')) return 'idle';
    return /资源本|材料本/.test(text) ? 'dungeon' : null;
  };
  // Named only in the designers' comment (Monster.Comment of 2015).
  const MONSTER_DEV_NAME: Record<number, GameText> = { 2015: devName('百应奇商', 'Kỳ Thương Bách Ứng', 'Wish-Granting Merchant') };
  const monsterName = (monster: Monster) =>
    zhMap.has(monster.Name)
      ? gameText(monster.Name)
      : MONSTER_DEV_NAME[monster.ID] ?? gameText(originalOf(monster).Name);
  const monsterRole = (monster: Monster) => classEntry(HERO_ROLE, monster.Career);
  const versionRef = (monster: Monster) => ({
    id: monster.ID,
    path: entityPath('enemies', monster.ID),
    name: monsterName(monster),
    rating: monster.Rating ?? null,
    mode: versionMode(monster.Comment),
    iconSrc: monsterHeadSrc(monster)
  });
  const enemies = monsterRows.map((monster) => {
    const original = originalOf(monster);
    const versions = monsterRows.filter((row) => row !== monster && originalOf(row) === original);
    const skillIds = Array.isArray(monster.Skills) ? monster.Skills : [];
    // A skill the text map numbers like the others of this enemy and Monster.Skills does not list (yet).
    const unlisted = [2, 3, 4].map((slot) => monster.ID * 100 + slot).filter((id) => !skillIds.includes(id) && zhMap.has(`MonsterSkillName.${id}`));
    const monsterSkills = [...skillIds, ...unlisted].map((id) => {
      const row = monsterSkillById.get(id);
      return row
        ? {
            id: row.ID,
            name: gameText(row.Name),
            description: gameText(row.Des),
            icon: row.Icon || null,
            upcoming: false,
            raw: row
          }
        : { id, name: gameText(`MonsterSkillName.${id}`), description: gameText(`MonsterSkillDes.${id}`), icon: null, upcoming: unlisted.includes(id), raw: null };
    });
    const unit = unitById.get(monster.UnitID) || null;
    // The skill rows behind these slots have a cooldown but no name; `skills` has the texts.
    const cooldowns = ([['attack', unit?.AttackSkill], ['skill', unit?.Skill1], ['skill', unit?.Skill2]] as const)
      .map(([slot, id]) => ({ slot, row: skillById.get(id!) }))
      .filter(({ row }) => row?.CD)
      .map(({ slot, row }) => ({ slot, seconds: Number(row!.CD), first: Number(row!.InitCD ?? 0) }));
    // MonsterLevel holds the same numbers for fewer enemies and levels; only its coin drop is new.
    const levels = monsterGrowthRows
      .filter((row) => row.CurveID === monster.GrowthCurve)
      .sort((a, b) => a.Level - b.Level)
      .map((row) => ({
        level: row.Level,
        hp: row.AttrTypeHp ?? null,
        att: row.AttrTypeAtt ?? null,
        def: row.AttrTypeDef ?? null,
        criMil: row.AttrTypeCriMil ?? null,
        criDmgMil: row.AttrTypeCriDmgMil ?? null,
        criResMil: row.AttrTypeCriResMil ?? null,
        blockMil: row.AttrTypeBlockMil ?? null,
        hitMil: row.AttrTypeHitMil ?? null,
        evaMil: row.AttrTypeEvaMil ?? null
      }));
    const stages = stagesByMonster.get(String(monster.ID)) || [];
    return {
      kind: 'enemy',
      id: monster.ID,
      path: entityPath('enemies', monster.ID),
      name: monsterName(monster),
      description: gameText(zhMap.has(monster.Description) ? monster.Description : original.Description),
      dataName: monster.DataName || null,
      copyOf: original === monster ? null : original.ID,
      mode: versionMode(monster.Comment),
      versions: versions.map(versionRef),
      rating: monster.Rating ?? null,
      role: monsterRole(monster),
      unitId: monster.UnitID ?? null,
      unit: unit
        ? {
            searchRadius: unit.SearchRadius ?? null,
            moveSpeed: unit.MoveSpeed ?? null,
            physResist: unit.PhysResist ?? null,
            magicResist: unit.MagicResist ?? null
          }
        : null,
      iconSrc: monsterHeadSrc(monster),
      skills: monsterSkills,
      cooldowns,
      levels,
      stages: stages.map((stage) => ({
        id: stage.ID,
        stageIndex: stage.StageIndex || null,
        chapter: stage.Chapter ?? null,
        name: gameText(stage.StageName),
        path: entityPath('stages', stage.ID)
      })),
      drops: [] as DropRef[], // filled in below, once rewards can be named
      counts: {
        levels: levels.length,
        skills: monsterSkills.length,
        stages: stages.length
      },
      notes: stages.length ? [] : ['No direct Stage.MonsterPreview reference found for this monster ID.'],
      provenance: { sourceFile: 'ScarletTide-ZeroEra-GameTables.zip', sourceTable: 'Monster', originalId: monster.ID },
      raw: monster
    };
  });

  const enemyById = new Map(enemies.map((enemy) => [String(enemy.id), enemy]));

  return { devName, monsterHeadSrc, monsterById, enemies, enemyById };
}
