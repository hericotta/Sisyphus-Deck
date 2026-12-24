#!/usr/bin/env node
/**
 * Build the overlay of the newer game tables from the 612346.xyz archive.
 *
 *   node scripts/archive/import-config.ts [--fetch] [--cache DIR] [--check]
 *
 * data/source holds the tables of the build of 2026-11-25 and never changes. The archive's
 * config page serves the tables of a later build, one JSON per table. This script writes what
 * differs, row by row, so the data build can apply it on top (scripts/lib/tables.ts).
 *
 * - A changed row lists its changed fields only; null means that the field is gone.
 * - A new row is kept whole, a new table too.
 * - A row that is no longer there is listed in `remove`, except in KEEP_ROWS.
 * - Fields the site never shows (notes of the developers, layout of the client) are left out.
 *
 * --fetch downloads the tables first: one at a time, with a pause. The texts of the same page
 * (_loc.json) go to the cache only; data/archive-overlay/game-texts.json is edited by hand,
 * because every text needs its translations.
 * Output (committed): data/archive-overlay/game-tables.json
 * --check exits 1 when the committed overlay is out of date.
 */
import fs from 'node:fs';
import path from 'node:path';
import type { TableChange } from '../lib/tables.ts';
import { diffTable } from './lib.ts';

const BASE = 'https://612346.xyz/zeroera/config';
const USER_AGENT = 'archive-inventory/1.0 (read-only)';
const DELAY = 150;
const args = process.argv.slice(2);
const option = (flag: string, fallback: string) => (args.includes(flag) ? args[args.indexOf(flag) + 1]! : fallback);
const ROOT = process.cwd();
const CACHE = path.resolve(option('--cache', path.join('data', 'archive', 'cache', 'config')));
const TABLES = path.join(ROOT, 'data', 'source', 'game-tables', 'ScarletTide-ZeroEra-GameTables');
const OUT = path.join(ROOT, 'data', 'archive-overlay', 'game-tables.json');

/** Where the client places its pictures, and an encrypted file: nothing the site shows. */
const SKIP_TABLES = new Set(['TachieAdjust', 'TachieCalib', 'TachieStage', 'TachieStageBind', 'design_meta']);
/** Notes of the developers, texts that are also in the text map, and links inside the client. */
const SKIP_FIELDS = new Set(['Comment', 'Note', 'Review', 'Content', 'CrewContent1', 'CrewContent2', 'CrewContent3', 'Doing', 'Place', 'SourceList', 'URL']);
/** The later build merged some character stories; the site keeps the parts it already has. */
const KEEP_ROWS = new Set(['AvgConfig']);

const read = (file: string) => JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchTables() {
  fs.mkdirSync(CACHE, { recursive: true });
  const get = async (name: string) => {
    const response = await fetch(`${BASE}/${name}`, { headers: { 'user-agent': USER_AGENT } });
    if (!response.ok) throw new Error(`${name}: HTTP ${response.status}`);
    await sleep(DELAY);
    return response.text();
  };
  const meta = /<script[^>]*id="zeroera-config-meta"[^>]*>(.*?)<\/script>/s.exec(await get(''));
  if (!meta) throw new Error('The config page has no list of tables');
  for (const name of ['_loc', ...JSON.parse(meta[1]!).map((table: { name: string }) => table.name)]) {
    if (!/^\w+$/.test(name)) throw new Error(`Unexpected table name: ${name}`);
    const text = await get(`${name}.json`);
    JSON.parse(text);
    fs.writeFileSync(path.join(CACHE, `${name}.json`), text);
  }
}

function buildOverlay() {
  const tables: Record<string, TableChange> = {};
  for (const file of fs.readdirSync(CACHE).filter((name) => name.endsWith('.json')).sort()) {
    const name = file.slice(0, -5);
    if (name === '_loc' || SKIP_TABLES.has(name)) continue;
    const base = path.join(TABLES, file);
    const change = diffTable(fs.existsSync(base) ? read(base) : [], read(path.join(CACHE, file)), {
      skipFields: SKIP_FIELDS,
      keepRows: KEEP_ROWS.has(name)
    });
    if (change) tables[name] = change;
  }
  return { schemaVersion: 1, source: `${BASE}/`, note: 'Rows of the later build that differ from data/source. Built by scripts/archive/import-config.ts.', tables };
}

/** One row per line: small enough to read, and a change shows as one line. */
function print(overlay: ReturnType<typeof buildOverlay>) {
  const { tables, ...head } = overlay;
  const lines = Object.entries(tables).map(([name, change]) => {
    const parts: string[] = [];
    if (change.set) parts.push(`"set": {\n${Object.entries(change.set).map(([id, row]) => `${JSON.stringify(id)}: ${JSON.stringify(row)}`).join(',\n')}\n}`);
    if (change.add) parts.push(`"add": [\n${change.add.map((row) => JSON.stringify(row)).join(',\n')}\n]`);
    if (change.remove) parts.push(`"remove": ${JSON.stringify(change.remove)}`);
    return `${JSON.stringify(name)}: {${parts.join(',\n')}}`;
  });
  return `${JSON.stringify(head, null, 1).slice(0, -2)},\n "tables": {\n${lines.join(',\n')}\n}\n}\n`;
}

if (args.includes('--fetch')) await fetchTables();
if (!fs.existsSync(CACHE)) {
  console.log('No downloaded tables here: run with --fetch first.');
  process.exit(args.includes('--check') ? 0 : 1);
}
const text = print(buildOverlay());
if (args.includes('--check')) {
  const current = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : '';
  if (current !== text) {
    console.error('data/archive-overlay/game-tables.json is out of date');
    process.exit(1);
  }
  console.log('Overlay is up to date.');
} else {
  fs.writeFileSync(OUT, text);
  console.log(`Wrote ${path.relative(ROOT, OUT)}: ${Object.keys(JSON.parse(text).tables).length} tables, ${(text.length / 1024).toFixed(0)} kB`);
}
