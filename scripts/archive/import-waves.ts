#!/usr/bin/env node
/**
 * Read which enemies each wave of a stage brings, from the game's own spawn settings.
 *
 *   node scripts/archive/import-waves.ts <reconstructed_database.json>
 *
 * The input is an export of the client's MonoBehaviours: `stages.spawn_tables` holds one
 * MonsterSpawnManager per battlefield. Only those a row of the Stage table leads to are kept
 * (spawnTable in scripts/lib/waves.ts); the others are drafts, tests and earlier battlefields.
 *
 * Output (committed): data/archive-overlay/stage-waves.json
 */
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from '../lib/sources.ts';
import { loadTables } from '../lib/tables.ts';
import { spawnTable, type StageWaves } from '../lib/waves.ts';

interface SpawnTable {
  spawn_table_name: string;
  levels: { waves: { mobs: { number: number; resolved_enemy: { m_Name: string } }[] }[] }[];
}

const input = process.argv[2];
if (!input) throw new Error('usage: node scripts/archive/import-waves.ts <reconstructed_database.json>');
const { stages } = JSON.parse(fs.readFileSync(input, 'utf8')) as { stages: { spawn_tables: SpawnTable[] } };
const used = new Set(loadTables().tableData.Stage.map(spawnTable));

const tables: StageWaves['tables'] = {};
for (const { spawn_table_name: name, levels } of stages.spawn_tables.sort((a, b) => a.spawn_table_name.localeCompare(b.spawn_table_name))) {
  if (!used.has(name)) continue;
  // What the game calls a level is what the player sees as a wave; its own waves are the moments the enemies enter.
  tables[name] = levels.map(({ waves }) => {
    const enemies: Record<string, number> = {};
    for (const { number, resolved_enemy: enemy } of waves.flatMap((wave) => wave.mobs)) enemies[enemy.m_Name] = (enemies[enemy.m_Name] ?? 0) + number;
    return enemies;
  });
}

const out: StageWaves = {
  schemaVersion: 1,
  source: "The game's own spawn settings (MonsterSpawnManager, one per battlefield), read on 2026-12-29.",
  note: 'Battlefield → its waves → Monster.DataName → how many appear. Built by scripts/archive/import-waves.ts.',
  tables
};
fs.writeFileSync(path.join(ROOT, 'data', 'archive-overlay', 'stage-waves.json'), `${JSON.stringify(out, null, 1)}\n`);
console.log(`${Object.keys(tables).length} battlefields`);
