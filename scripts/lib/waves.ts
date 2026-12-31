/** Waves of enemies of a stage, and the numbers they fight with (data/archive-overlay). */
import path from 'node:path';
import type { GameTables } from './game-tables.ts';
import { ROOT, readJson } from './sources.ts';

export interface StageWaves {
  schemaVersion: number;
  source: string;
  note: string;
  /** Stage.ID → battlefield. */
  battlefields: Record<string, string>;
  /** Battlefield → its waves → Monster.DataName → how many appear. */
  tables: Record<string, Record<string, number>[]>;
}

export interface EnemySettings {
  schemaVersion: number;
  source: string;
  note: string;
  enemies: Record<string, {
    id: number; searchRadius: number; moveSpeed: number; physResist: number; magicResist: number;
    cooldowns: { slot: string; seconds: number; first: number }[];
  }>;
}

const PREFIX: Record<string, string> = { MainStage: 'MSMMain', AbyssStage: 'MSMAbyss' };

/**
 * The spawn settings of a battle of the story or the Abyss, by the name of its battlefield
 * (Stage.StagePrefab): Map_021/MainStage0002_SisyphusCorridor has MSMMain0002. The other prefabs
 * belong to the stages that only tell the story.
 *
 * The table still sends every battle to the corridor of the ship. Since December 2026 most have a
 * battlefield at the place of the story as well (MSMMain2004_VicStreet3Day). No table says which one
 * counts, but the package of 2026-12-31 does: for every stage with a place of its own only that file was
 * edited and the corridor stayed as it was; for every other stage the corridor itself was edited. The
 * resource catalog of 0.1.3 lists the scenes of these places, too (MainStage2004_VicStreet3Day).
 */
export function battlefieldOf(stage: GameTables['Stage'][number], names: Iterable<string>): string | null {
  const [, kind, no] = /\/(MainStage|AbyssStage)(\d+)_SisyphusCorridor$/.exec(stage.StagePrefab ?? '') ?? [];
  if (!kind) return null;
  const corridor = `${PREFIX[kind]}${no}`;
  return [...names].filter((name) => name.startsWith(`${corridor}_`)).sort()[0] ?? corridor;
}

/**
 * The battlefields of the resource dungeons, by the place their new names tell: 天台悬赏 (rooftop),
 * 甲板清障 (deck), 长街恶客 (street), 倨傲回廊 (corridor), 怒锁囚笼 (cage).
 */
export const DUNGEON_BATTLEFIELD: Record<number, string> = {
  2001: 'MSMResDungeonGoldRooftop',
  2002: 'MSMResDungeonPollutionDeck',
  2003: 'MSMResDungeonBreakStreet',
  2004: 'MSMResDungeonTalent',
  2005: 'MSMResDungeonEquipBlock07'
};

/** The fifteen stages of the spring event and their hard versions: StageName.10000101–115 and 10000201–215. */
export const EVENT_STAGES: Record<string, string> = Object.fromEntries(
  Array.from({ length: 15 }, (_, at) => String(at + 1).padStart(2, '0')).flatMap((no) => [
    [`100001${no}`, `MSMActA1N${no}_VicStreet3Day`],
    [`100002${no}`, `MSMActA1H${no}_VicStreet3Night`]
  ])
);

/**
 * Fang and Ricochet as they meet the player in 1-12 have settings (ids 3192 and 3193) that no row of
 * Monster and no text names: their pages are those of the two as enemies. The corridor of arrogance
 * still has the settings of the boss before (Coviello), while its text (ResDungeon 2004) names Pride.
 */
const SAME_AS: Record<string, number> = { Main112Fang_data: 3001, Main112Ricochet_data: 3002, RDTalentBoss_data: 3122 };

const overlay = <T>(name: string) => readJson<T>(path.join(ROOT, 'data', 'archive-overlay', name));

export function readWaves({ Monster: monsterRows }: Pick<GameTables, 'Monster'>) {
  const { battlefields, tables } = overlay<StageWaves>('stage-waves.json');
  const { enemies: settings } = overlay<EnemySettings>('enemy-settings.json');
  // Several versions of an enemy share a DataName; the first row is the one that fights in stages.
  const rowByDataName = new Map([...monsterRows].sort((a, b) => b.ID - a.ID).map((row) => [row.DataName, row.ID]));
  const enemyId = (dataName: string) => SAME_AS[dataName] ?? rowByDataName.get(dataName) ?? settings[dataName].id;
  /** What each wave of a stage brings: enemy id → how many. Empty where the stage has no fight. */
  const wavesOf = (stageId: number): Map<number, number>[] =>
    (tables[battlefields[stageId]] ?? []).map((wave) => {
      const counts = new Map<number, number>();
      for (const [dataName, count] of Object.entries(wave)) {
        const id = enemyId(dataName);
        counts.set(id, (counts.get(id) ?? 0) + count);
      }
      return counts;
    });
  return { wavesOf, settings, stageIds: Object.keys(battlefields).map(Number) };
}
