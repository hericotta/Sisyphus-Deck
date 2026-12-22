/** Reads every game table, and lists what each one holds. */
import fs from 'node:fs';
import path from 'node:path';
import { TABLES_DIR, fail, readJson, sha256 } from './sources.mjs';

export function loadTables() {
  const tableData = {};
  const tableIndex = [];
  for (const file of fs.readdirSync(TABLES_DIR).filter((f) => f.endsWith('.json')).sort()) {
    const name = file.replace(/\.json$/, '');
    const filePath = path.join(TABLES_DIR, file);
    const rows = readJson(filePath);
    if (!Array.isArray(rows)) fail(`${name}.json root is not an array`);
    tableData[name] = rows;
    const fields = new Set();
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

  return { tableData, tableIndex, totalRecords };
}
