/** The game tables and texts as the site uses them: the shipped files plus what the later build changed. */
import fs from 'node:fs';
import path from 'node:path';
import { patchTable } from '../../scripts/lib/tables.mjs';

const DATA = path.join(process.cwd(), 'data');
const read = (...parts) => JSON.parse(fs.readFileSync(path.join(DATA, ...parts), 'utf8'));
const later = read('archive-overlay', 'game-tables.json').tables;

/** The rows of one table. */
export function table(name) {
  const file = ['source', 'game-tables', 'ScarletTide-ZeroEra-GameTables', `${name}.json`];
  return patchTable(fs.existsSync(path.join(DATA, ...file)) ? read(...file) : [], later[name]);
}

/** Text key → { zh, vi, en }; vi and en only for the texts the later build added. */
export const laterTexts = read('archive-overlay', 'game-texts.json').texts;
