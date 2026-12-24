/** Where the data build reads and writes, and the checksums of its sources. */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { slimLocalized } from './localized.ts';

export const ROOT = process.cwd();

export const SOURCE_DIR = path.join(ROOT, 'data', 'source');

export const SECONDARY_DIR = path.join(ROOT, 'data', 'secondary');

export const TABLES_DIR = path.join(SOURCE_DIR, 'game-tables', 'ScarletTide-ZeroEra-GameTables');

export const OUT_DIR = path.join(ROOT, 'data', 'normalized');

export function fail(message: string): never {
  console.error(`\nBUILD FAILED: ${message}\n`);
  process.exit(1);
}

/** The contents of a JSON file: `T` is what the caller knows it to hold. */
export function readJson<T = any>(file: string): T {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
  } catch (error) {
    fail(`Cannot parse ${file}: ${(error as Error).message}`);
  }
}

export function writeJson(name: string, value: unknown) {
  fs.writeFileSync(path.join(OUT_DIR, name), JSON.stringify(slimLocalized(value)) + '\n');
  return fs.statSync(path.join(OUT_DIR, name)).size;
}

/**
 * A file of records in two forms for the server, under split/: `NAME.json` with what the lists
 * show of every record, and NAME/KEY.json with the rest of one. A server that has just started
 * then reads a tenth of the largest files. The whole file stays for the tools and the tests.
 */
export function writeSplit<T extends object>(name: string, rows: T[], { key, list, part }: { key: keyof T; list: (row: T) => unknown; part: (row: T) => unknown }) {
  const dir = path.join(OUT_DIR, 'split', name);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  writeJson(path.join('split', `${name}.json`), rows.map(list));
  for (const row of rows) {
    const rest = part(row);
    if (rest) writeJson(path.join('split', name, `${row[key]}.json`), rest);
  }
}

export function sha256(file: string) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

export function verifySources() {
  const sumsFile = path.join(SOURCE_DIR, 'SHA256SUMS');
  if (!fs.existsSync(sumsFile)) fail('Missing data/source/SHA256SUMS');
  const lines = fs.readFileSync(sumsFile, 'utf8').trim().split(/\r?\n/).filter(Boolean);
  const verified = [];
  for (const line of lines) {
    const expected = line.slice(0, 64);
    const rel = line.slice(64).trim().replace(/^\*/, '');
    const file = path.resolve(ROOT, rel);
    if (!file.startsWith(ROOT + path.sep)) fail(`Source path escapes project root: ${rel}`);
    if (!fs.existsSync(file)) fail(`Missing source file: ${rel}`);
    const actual = sha256(file);
    if (actual !== expected) fail(`Source hash mismatch for ${rel}\n expected ${expected}\n actual   ${actual}`);
    verified.push({ file: rel, sha256: actual, bytes: fs.statSync(file).size, role: 'primary' });
  }
  return verified;
}

export function verifySecondarySources() {
  const sumsFile = path.join(SECONDARY_DIR, 'SHA256SUMS');
  if (!fs.existsSync(sumsFile)) fail('Missing data/secondary/SHA256SUMS');
  const lines = fs.readFileSync(sumsFile, 'utf8').trim().split(/\r?\n/).filter(Boolean);
  const verified = [];
  for (const line of lines) {
    const expected = line.slice(0, 64);
    const rel = line.slice(64).trim().replace(/^\*/, '');
    const file = path.resolve(SECONDARY_DIR, rel);
    if (!file.startsWith(SECONDARY_DIR + path.sep)) fail(`Secondary source path escapes data/secondary: ${rel}`);
    if (!fs.existsSync(file)) fail(`Missing secondary translation file: ${rel}`);
    const actual = sha256(file);
    if (actual !== expected) fail(`Secondary source hash mismatch for ${rel}\n expected ${expected}\n actual   ${actual}`);
    verified.push({
      file: path.relative(ROOT, file),
      sha256: actual,
      bytes: fs.statSync(file).size,
      role: 'secondary'
    });
  }
  return verified;
}
