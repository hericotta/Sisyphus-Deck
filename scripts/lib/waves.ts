/** Waves of enemies of a stage (data/archive-overlay/stage-waves.json). */
import path from 'node:path';
import type { GameTables } from './game-tables.ts';
import { ROOT, readJson } from './sources.ts';

export interface StageWaves {
  schemaVersion: number;
  source: string;
  note: string;
  /** Battlefield → its waves → Monster.DataName → how many appear. */
  tables: Record<string, Record<string, number>[]>;
}

const PREFIX: Record<string, string> = { MainStage: 'MSMMain', AbyssStage: 'MSMAbyss', ResDungeon: 'MSMResDungeon' };

/**
 * The spawn settings a battle uses, by the name of its battlefield (Stage.StagePrefab):
 * Map_021/MainStage0002_SisyphusCorridor has MSMMain0002. The other prefabs belong to the
 * stages that only tell the story, and to floors that borrow a scene until they have their own.
 */
export function spawnTable(stage: GameTables['Stage'][number]): string | null {
  const [, kind, name] = /\/(MainStage|AbyssStage|ResDungeon)(\w+)_SisyphusCorridor$/.exec(stage.StagePrefab ?? '') ?? [];
  return kind ? `${PREFIX[kind]}${name}` : null;
}

export function readWaves(): StageWaves['tables'] {
  return readJson<StageWaves>(path.join(ROOT, 'data', 'archive-overlay', 'stage-waves.json')).tables;
}
