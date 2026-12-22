/** Where the data build reads and writes, and the checksums of its sources. */
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { slimLocalized } from './localized.mjs';

export const ROOT = process.cwd();

export const SOURCE_DIR = path.join(ROOT, 'data', 'source');

export const SECONDARY_DIR = path.join(ROOT, 'data', 'secondary');

export const TABLES_DIR = path.join(SOURCE_DIR, 'game-tables', 'ScarletTide-ZeroEra-GameTables');

export const OUT_DIR = path.join(ROOT, 'data', 'normalized');

export function fail(message) {
  console.error(`\nBUILD FAILED: ${message}\n`);
  process.exit(1);
}

export function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
  } catch (error) {
    fail(`Cannot parse ${file}: ${error.message}`);
  }
}

export function writeJson(name, value) {
  fs.writeFileSync(path.join(OUT_DIR, name), JSON.stringify(slimLocalized(value)) + '\n');
  return fs.statSync(path.join(OUT_DIR, name)).size;
}

export function sha256(file) {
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
