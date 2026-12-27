/** Reads every game table, applies what the later build changed, and lists what each one holds. */
import fs from 'node:fs';
import path from 'node:path';
import type { GameTables, Row } from './game-tables.ts';
import { ROOT, TABLES_DIR, fail, readJson, sha256 } from './sources.ts';

const LATER_TABLES = path.join(ROOT, 'data', 'archive-overlay', 'game-tables.json');

/** What the later build changed in a table: rows by ID, and in `set` null for a field that is gone. */
export interface TableChange { remove?: number[]; set?: Record<string, Record<string, unknown>>; add?: Row[] }

/**
 * The rows of a table with the changes of the later build (diffTable in scripts/archive/lib.ts) applied.
 * The overlay fills what the source still lacks: once data/source carries a row itself (the source was
 * refreshed to a build at least as new as the archive), the overlay must not add it a second time.
 */
export function patchTable(rows: Row[], change?: TableChange): Row[] {
  if (!change) return rows;
  const removed = new Set(change.remove ?? []);
  const kept = rows.filter((row) => !removed.has(row.ID)).map((row) => {
    const changes = change.set?.[row.ID];
    if (!changes) return row;
    return Object.fromEntries(Object.entries({ ...row, ...changes }).filter(([, value]) => value !== null)) as unknown as Row;
  });
  const present = new Set(kept.map((row) => row.ID));
  const added = (change.add ?? []).filter((row) => !present.has(row.ID));
  return [...kept, ...added].sort((a, b) => a.ID - b.ID);
}

/** `later: false` reads the source files alone, as the Rust tools do (scripts/check-rust-parity.ts). */
export function loadTables({ later: withLater = true } = {}) {
  const tableData = {} as Record<string, Row[]> & GameTables;
  const tableIndex = [];
  /** The rows of the changed tables as they were before the later build. */
  const earlierRows: Record<string, Row[]> & Partial<GameTables> = {};
  const later: Record<string, TableChange> = withLater ? readJson(LATER_TABLES).tables : {};
  const files = fs.readdirSync(TABLES_DIR).filter((f) => f.endsWith('.json'));
  const added = Object.keys(later).map((name) => `${name}.json`).filter((file) => !files.includes(file));
  for (const file of [...files, ...added].sort()) {
    const name = file.replace(/\.json$/, '');
    const filePath = added.includes(file) ? LATER_TABLES : path.join(TABLES_DIR, file);
    const base = added.includes(file) ? [] : readJson(filePath);
    if (!Array.isArray(base)) fail(`${name}.json root is not an array`);
    const rows = patchTable(base, later[name]);
    tableData[name] = rows;
    if (later[name]) earlierRows[name] = base;
    const fields = new Set<string>();
    for (const row of rows) {
      if (row && typeof row === 'object' && !Array.isArray(row)) {
        for (const key of Object.keys(row)) fields.add(key);
      }
    }
    const idField = rows.length && rows[0] && typeof rows[0] === 'object' && 'ID' in rows[0] ? 'ID' : null;
    const ids = idField ? rows.map((row) => String(row[idField])) : [];
    tableIndex.push({
      name,
      file,
      records: rows.length,
      fields: fields.size,
      fieldNames: [...fields],
      idField,
      empty: rows.length === 0,
      duplicateIds: ids.length - new Set(ids).size,
      sha256: sha256(filePath),
      bytes: fs.statSync(filePath).size
    });
  }
  const totalRecords = tableIndex.reduce((sum, table) => sum + table.records, 0);
  console.log(`Loaded ${tableIndex.length} tables / ${totalRecords} records.`);

  return { tableData, earlierRows, tableIndex, totalRecords };
}
