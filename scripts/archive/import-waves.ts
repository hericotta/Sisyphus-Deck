#!/usr/bin/env node
/**
 * Read which enemies each wave of a stage brings, and the numbers those enemies fight with, from the
 * game's own settings.
 *
 *   node scripts/archive/import-waves.ts <data.jsonl>
 *
 * The input holds the MonoBehaviours of the client's data bundle, one JSON object a line:
 * `{ id: "<path id>", path: "Assets/…", t: { m_Name, … } }`. Read are the MonsterSpawnManagers (one
 * per battlefield), the MonsterData and SkillData they lead to, and AbyssEnemyIntel (floor of the
 * Abyss → battlefield). Battlefields that no stage leads to are drafts, tests and earlier versions.
 *
 * Output (committed): data/archive-overlay/stage-waves.json and data/archive-overlay/enemy-settings.json
 */
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../lib/sources.ts';
import { loadTables } from '../lib/tables.ts';
import { DUNGEON_BATTLEFIELD, EVENT_STAGES, battlefieldOf, type EnemySettings, type StageWaves } from '../lib/waves.ts';

type Ref = { m_PathID: number | string };
interface Row {
  id: string;
  path: string | null;
  t: {
    m_Name?: string;
    levelInfos?: { waveInfos: { mobInfos: { number: number; disamonBattleData: Ref }[] }[] }[];
    stages?: { stageId: number; spawnTable: string }[];
    id?: number; monsterName?: string; searchRadius?: number; speed?: number; physResistRate?: number; magicResistRate?: number;
    skills?: { skill: Ref; startCD: number }[];
    cd?: number;
  };
}

const READ_ON = '2026-12-31';
const input = process.argv[2];
if (!input) throw new Error('usage: node scripts/archive/import-waves.ts <data.jsonl>');
// Path ids are larger than a JavaScript number can hold: keep them as text.
const rows = fs.readFileSync(input, 'utf8').split('\n').filter(Boolean)
  .map((line) => JSON.parse(line.replace(/"m_PathID": ?(-?\d+)/g, '"m_PathID":"$1"')) as Row);
const byId = new Map(rows.map((row) => [row.id, row.t]));

const spawns = new Map<string, StageWaves['tables'][string]>();
for (const { t } of rows) {
  if (!t.levelInfos || !t.m_Name?.startsWith('MSM')) continue;
  // What the game calls a level is what the player sees as a wave; its own waves are the moments the enemies enter.
  spawns.set(t.m_Name, t.levelInfos.map(({ waveInfos }) => {
    const enemies: Record<string, number> = {};
    for (const { number, disamonBattleData } of waveInfos.flatMap((wave) => wave.mobInfos)) {
      const name = byId.get(String(disamonBattleData.m_PathID))?.m_Name;
      if (!name) throw new Error(`${t.m_Name}: enemy ${disamonBattleData.m_PathID} is not in the input`);
      enemies[name] = (enemies[name] ?? 0) + number;
    }
    return enemies;
  }));
}

const intel = rows.find((row) => row.t.m_Name === 'AbyssEnemyIntel')?.t.stages ?? [];
const battlefields: StageWaves['battlefields'] = {};
const { tableData } = loadTables();
for (const stage of tableData.Stage) {
  const name = battlefieldOf(stage, spawns.keys()) ?? DUNGEON_BATTLEFIELD[stage.Chapter];
  if (name) battlefields[stage.ID] = name;
}
for (const { stageId, spawnTable } of intel) battlefields[stageId] = spawnTable;
Object.assign(battlefields, EVENT_STAGES);

const used = [...new Set(Object.values(battlefields))].sort();
const tables = Object.fromEntries(used.map((name) => {
  if (!spawns.has(name)) throw new Error(`no spawn settings ${name}`);
  return [name, spawns.get(name)!];
}));

const enemies: EnemySettings['enemies'] = {};
for (const { path: file, t } of rows) {
  if (!file?.includes('/Data/Monster/') || t.id === undefined) continue;
  enemies[t.m_Name!] = {
    // A second version of an enemy can have an id of its own and the name of the first.
    id: Number(t.monsterName?.split('.')[1] ?? t.id),
    searchRadius: Math.round(t.searchRadius! * 1000),
    moveSpeed: Math.round(t.speed! * 1000),
    physResist: Math.round(t.physResistRate! * 10000),
    magicResist: Math.round(t.magicResistRate! * 10000),
    cooldowns: t.skills!.flatMap(({ skill, startCD }, index) => {
      const seconds = byId.get(String(skill.m_PathID))?.cd;
      return seconds ? [{ slot: index ? 'skill' : 'attack', seconds: Math.round(seconds * 100) / 100, first: Math.round(startCD * 100) / 100 }] : [];
    })
  };
}

const write = (name: string, value: unknown) => fs.writeFileSync(path.join(ROOT, 'data', 'archive-overlay', name), `${JSON.stringify(value, null, 1)}\n`);
write('stage-waves.json', {
  schemaVersion: 2,
  source: `The game's own spawn settings (MonsterSpawnManager, one per battlefield), read on ${READ_ON}.`,
  note: 'battlefields: Stage.ID → battlefield. tables: battlefield → its waves → Monster.DataName → how many appear. Built by scripts/archive/import-waves.ts.',
  battlefields,
  tables
} satisfies StageWaves);
write('enemy-settings.json', {
  schemaVersion: 1,
  source: `The game's own enemy settings (MonsterData and the SkillData behind their slots), read on ${READ_ON}.`,
  note: 'Monster.DataName → id and numbers, counted as in the table Unit; cooldowns in seconds. Built by scripts/archive/import-waves.ts.',
  enemies: Object.fromEntries(Object.entries(enemies).sort(([a], [b]) => a.localeCompare(b)))
} satisfies EnemySettings);
console.log(`${used.length} battlefields, ${Object.keys(battlefields).length} stages, ${Object.keys(enemies).length} enemies`);
