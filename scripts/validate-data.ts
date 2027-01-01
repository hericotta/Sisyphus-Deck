import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import type { buildMeta } from './lib/meta.ts';
import { findValues } from '../src/lib/skill-scaling.ts';
import type { Build, Character, Enemy, Item, Stage, StoryEntry, Text, Tidemark } from './lib/types.ts';

/** localization.json, as far as it is checked here. */
interface Localization {
  stats?: { vi?: ReturnType<typeof buildMeta>['localization']['vi'] };
  vi?: Record<string, string>;
  viSources?: Record<string, string>;
  corrections?: { total?: number };
}

/** A text the build marked: its key is not in the text map of the game. */
type MarkedText = (Text & { dangling?: boolean }) | null | undefined;

const ROOT = process.cwd();
const DATA_DIR = path.join(ROOT, 'data', 'normalized');

const errors: string[] = [];
const warnings: string[] = [];

function error(message: string) {
  errors.push(message);
}

function warn(message: string) {
  warnings.push(message);
}

function readJson<T>(name: string): T {
  const file = path.join(DATA_DIR, name);
  if (!fs.existsSync(file)) {
    error(`Missing normalized file: data/normalized/${name}`);
    return null as T; // the program ends before anything reads it
  }
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (exception) {
    error(`Invalid JSON in data/normalized/${name}: ${(exception as Error).message}`);
    return null as T;
  }
}

function sha256(file: string) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

function assert(condition: unknown, message: string) {
  if (!condition) error(message);
}

function expectCount(label: string, actual: number, expected: number) {
  assert(actual === expected, `${label}: expected ${expected}, found ${actual}`);
}

function uniqueValues<T>(rows: T[], selector: (row: T) => unknown, label: string) {
  const seen = new Set<string>();
  const duplicates: string[] = [];
  for (const row of rows) {
    const value = selector(row);
    if (value === null || value === undefined) continue;
    const key = String(value);
    if (seen.has(key)) duplicates.push(key);
    seen.add(key);
  }
  assert(duplicates.length === 0, `${label}: duplicate values (${duplicates.slice(0, 10).join(', ')})`);
  return seen;
}

function requireFields(rows: any[], label: string, fields: string[]) {
  for (const [index, row] of rows.entries()) {
    if (!row || typeof row !== 'object') {
      error(`${label}[${index}] is not an object`);
      continue;
    }
    for (const field of fields) {
      if (row[field] === undefined || row[field] === null || row[field] === '') {
        error(`${label}[${index}] is missing required field "${field}"`);
      }
    }
  }
}

function verifyChecksums(dir: string, role: string) {
  const sumFile = path.join(dir, 'SHA256SUMS');
  if (!fs.existsSync(sumFile)) {
    error(`Missing checksum file: ${path.relative(ROOT, sumFile)}`);
    return 0;
  }
  const base = role === 'primary' ? ROOT : dir;
  let verified = 0;
  for (const line of fs.readFileSync(sumFile, 'utf8').trim().split(/\r?\n/).filter(Boolean)) {
    const expected = line.slice(0, 64);
    const relative = line.slice(64).trim().replace(/^\*/, '');
    const file = path.resolve(base, relative);
    if (!file.startsWith(base + path.sep)) {
      error(`${role} checksum path escapes its base directory: ${relative}`);
      continue;
    }
    if (!fs.existsSync(file)) {
      error(`Missing ${role} file: ${path.relative(ROOT, file)}`);
      continue;
    }
    const actual = sha256(file);
    assert(actual === expected, `${role} hash mismatch: ${path.relative(ROOT, file)}`);
    verified += 1;
  }
  return verified;
}

const meta = readJson<ReturnType<typeof buildMeta>>('meta.json');
const tables = readJson<Build['tableIndex']>('tables-index.json');
const characters = readJson<Character[]>('characters.json');
const tidemarks = readJson<Tidemark[]>('tidemarks.json');
// Placeholder pages for entries named in the textmap but not in this beta.
const upcoming = readJson<Build['upcoming']>('upcoming.json');
const systems = readJson<{ abyss: { routes: { slug: string }[] } }>('systems.json');
const skills = readJson<Build['skills']>('skills.json');
const equipment = readJson<Build['equipment']>('equipment.json');
const items = readJson<Item[]>('items.json');
const redirects = readJson<Record<string, string>>('redirects.json');
const enemies = readJson<Enemy[]>('enemies.json');
const buffs = readJson<Build['buffs']>('buffs.json');
const recipes = readJson<Build['recipes']>('recipes.json');
const stages = readJson<Stage[]>('stages.json');
const story = readJson<StoryEntry[]>('story.json');
const searchIndex = readJson<Build['searchDocs']>('search-index.json');
const localization = readJson<Localization>('localization.json');

if (errors.length) {
  for (const message of errors) console.error(`ERROR ${message}`);
  process.exit(1);
}

for (const [name, value] of [
  ['tables-index.json', tables],
  ['characters.json', characters],
  ['tidemarks.json', tidemarks],
  ['skills.json', skills],
  ['equipment.json', equipment],
  ['items.json', items],
  ['enemies.json', enemies],
  ['buffs.json', buffs],
  ['recipes.json', recipes],
  ['stages.json', stages],
  ['story.json', story],
  ['search-index.json', searchIndex]
]) {
  assert(Array.isArray(value), `${name} root must be an array`);
}

if (!meta || !localization) {
  for (const message of errors) console.error(`ERROR ${message}`);
  process.exit(1);
}

console.log('Verifying source and secondary-source hashes...');
const primaryVerified = verifyChecksums(path.join(ROOT, 'data', 'source'), 'primary');
const secondaryVerified = verifyChecksums(path.join(ROOT, 'data', 'secondary'), 'secondary');
assert(primaryVerified === 5, `Expected 5 primary source files, verified ${primaryVerified}`);
assert(secondaryVerified === 3, `Expected 3 secondary translation files, verified ${secondaryVerified}`);
assert(
  meta.sourceVerification.length === primaryVerified + secondaryVerified,
  `meta.sourceVerification has ${meta.sourceVerification.length} entries; expected ${primaryVerified + secondaryVerified}`
);

console.log('Validating source table inventory...');
expectCount('tables', tables.length, 160);
// 2026-12-28 data refresh: the newest game export has 15,266 records (was 14,843
// through the archive overlay on the older source).
// 2027-01-01: rows of Yuri, F., Luo Wuyuan and Farrar from the later build, their four letters and two Tidemark echoes: 16,351.
expectCount('source records', tables.reduce((sum, table) => sum + table.records, 0), 16351);
uniqueValues(tables, (table) => table.name, 'tables');
assert(tables.filter((table) => table.empty).length === 6, `Expected 6 empty source tables, found ${tables.filter((table) => table.empty).length}`);
assert(tables.every((table) => table.duplicateIds === 0), 'One or more source tables contain duplicate IDs');

console.log('Validating normalized entity identities...');
// 2027-01-01: Yuri (3008), F. (4009), Luo Wuyuan (5009) and Farrar (5012) have Hero rows.
expectCount('characters', characters.length, 26);
expectCount('characters in the tables', characters.filter((row) => row.raw).length, 26);
// Every skill with levels says which numbers of its text grow (scripts/lib/skill-values.ts), and each
// language has these numbers as often as the table says.
for (const { id, skills } of characters) {
  for (const { dataName, description, scaling } of skills) {
    if (!scaling?.levels.length) continue;
    if (!scaling.values?.length) {
      error(`${id} ${dataName}: no number of the description grows with the level`);
      continue;
    }
    for (const locale of ['zh', 'vi', 'en', 'ja', 'ru'] as const) {
      const found = findValues(String({ ...description }[locale] ?? ''), scaling.values);
      for (const entry of scaling.values) {
        const times = found.filter(({ value }) => value === entry).length;
        if (times !== entry.rates.length) error(`${id} ${dataName}: ${entry.value}${entry.unit} stands ${times} times in the ${locale} text, not ${entry.rates.length}`);
      }
    }
  }
}
// 2027-01-01: the Tidemarks of Luo Wuyuan (500901) and Farrar (501201) have rows. Coviello and Mikololo do not.
expectCount('tidemarks', tidemarks.length, 24);
expectCount('Tidemarks in the tables', tidemarks.filter((row) => row.raw).length, 22);
expectCount('skills', skills.length, 311);
expectCount('equipment', equipment.length, 54);
// 2026-12-28 data refresh: the newest export has 7 more items (367), all outside the game's
// shipped item list (in-game items stay at 165).
// The 33 boxes and packs the text map names (Box.215, 231–290) are listed since 2026-12-29: 400.
// The 4 rebate vouchers (Useable.390201–390204) of the top-up texts are listed with them: 404.
// 2026-12-31 data refresh: 6 materials (213008, 215012, 251001, 252001, 252002, 265012) and boxes 292 and 293: 412.
// 2027-01-01: the four letters and the echoes of 幕上春开 and 休庭日 are Goods rows: 171.
expectCount('items', items.length, 412);
expectCount('items in the game', items.filter((row) => row.inGame).length, 171);
// 59 have a row in Monster. The 23 that only the text map names have pages of their own since 2026-12-31.
expectCount('enemies in the tables', enemies.filter((row) => row.provenance.sourceTable === 'Monster').length, 59);
expectCount('enemies', enemies.length, 82);
expectCount('buffs', buffs.length, 9);
expectCount('recipes', recipes.length, 72);
expectCount('stages', stages.length, 108);
// 18 scripts of the package of 2026-12-31 are new (the withheld line is restored).
// 2027-01-01: 107 voice lines of Yuri, F., Luo Wuyuan and Farrar: 1102.
expectCount('story', story.length, 1102);
expectCount('search documents', searchIndex.length, meta.counts.searchDocs);

assert(meta.counts.characters === characters.length, 'meta character count mismatch');
assert(meta.counts.tidemarks === tidemarks.length, 'meta Tidemark count mismatch');
assert(meta.counts.skills === skills.length, 'meta skill count mismatch');
assert(meta.counts.equipment === equipment.length, 'meta equipment count mismatch');
assert(meta.counts.items === items.length, 'meta item count mismatch');
assert(meta.counts.enemies === enemies.length, 'meta enemy count mismatch');
assert(meta.counts.buffs === buffs.length, 'meta buff count mismatch');
assert(meta.counts.recipes === recipes.length, 'meta recipe count mismatch');
assert(meta.counts.stages === stages.length, 'meta stage count mismatch');
assert(meta.counts.story === story.length, 'meta story count mismatch');
assert(meta.counts.searchDocs === searchIndex.length, 'meta search count mismatch');

uniqueValues(characters, (row) => row.id, 'character IDs');
uniqueValues(tidemarks, (row) => row.id, 'Tidemark IDs');
uniqueValues(skills, (row) => row.id, 'skill IDs');
uniqueValues(equipment, (row) => row.id, 'equipment IDs');
uniqueValues(items, (row) => row.slug, 'item slugs');
uniqueValues(items, (row) => row.key, 'item keys');
uniqueValues(enemies, (row) => row.id, 'enemy IDs');
uniqueValues(buffs, (row) => row.id, 'buff IDs');
uniqueValues(recipes, (row) => `${row.kind}|${row.id}`, 'recipe composite IDs');
uniqueValues(recipes, (row) => row.slug, 'recipe slugs');
uniqueValues(stages, (row) => row.id, 'stage IDs');
uniqueValues(story, (row) => `${row.kind}|${row.id}`, 'story composite IDs');
uniqueValues(story, (row) => row.slug, 'story slugs');
uniqueValues(searchIndex, (row) => row.key, 'search document keys');

requireFields(characters, 'characters', ['id', 'path', 'name', 'provenance']);
requireFields(tidemarks, 'tidemarks', ['id', 'path', 'name', 'levels', 'breaks', 'talents', 'provenance']);
requireFields(skills, 'skills', ['id', 'name', 'provenance']);
requireFields(equipment, 'equipment', ['id', 'path', 'name', 'provenance']);
requireFields(items, 'items', ['id', 'slug', 'path', 'name', 'category', 'sources', 'uses', 'provenance']);
requireFields(enemies, 'enemies', ['id', 'path', 'name', 'provenance']);
requireFields(buffs, 'buffs', ['id', 'name', 'provenance']);
requireFields(recipes, 'recipes', ['id', 'slug', 'path', 'name', 'provenance']);
requireFields(stages, 'stages', ['id', 'path', 'name', 'provenance']);
requireFields(story, 'story', ['id', 'slug', 'path', 'title', 'titleValue', 'provenance']);
requireFields(searchIndex, 'search documents', ['key', 'type', 'path', 'name', 'text']);

for (const [label, rows] of [
  ['characters', characters],
  ['tidemarks', tidemarks],
  ['skills', skills],
  ['equipment', equipment],
  ['items', items],
  ['enemies', enemies],
  ['buffs', buffs],
  ['recipes', recipes],
  ['stages', stages],
  ['story', story]
] as [string, { id?: unknown; provenance?: { sourceFile?: string; sourceTable?: string | null; originalId?: unknown } }[]][]) {
  for (const [index, row] of rows.entries()) {
    const provenance = row.provenance;
    if (!provenance || typeof provenance !== 'object') {
      error(`${label}[${index}] has no provenance object`);
      continue;
    }
    if (!provenance.sourceFile) error(`${label}[${index}] provenance is missing sourceFile`);
    if (row.id !== undefined && provenance.originalId === undefined) error(`${label}[${index}] provenance is missing originalId`);
    if (provenance.sourceTable) {
      const table = tables.find((entry) => entry.name === provenance.sourceTable);
      if (!table) error(`${label}[${index}] provenance references unknown table ${provenance.sourceTable}`);
    }
  }
}

console.log('Validating internal links...');
const routeSets: [string, Set<string>][] = [
  ['/characters/', new Set([...characters, ...upcoming.characters].map((row) => String(row.id)))],
  ['/tidemarks/', new Set([...tidemarks, ...upcoming.tidemarks].map((row) => String(row.id)))],
  ['/equipment/', new Set(equipment.map((row) => String(row.id)))],
  ['/items/', new Set(items.map((row) => String(row.slug)))],
  ['/enemies/', new Set(enemies.map((row) => String(row.id)))],
  // Buff rows have no page: /buffs redirects to /abyss.
  ['/abyss/', new Set(systems.abyss.routes.map((route) => route.slug))],
  ['/recipes/', new Set(recipes.map((row) => String(row.slug)))],
  ['/stages/', new Set(stages.map((row) => String(row.id)))],
  ['/story/', new Set(story.map((row) => String(row.slug)))]
];

// Pages without a parameter, read from the routes themselves.
const ROUTES = path.join(ROOT, 'src', 'routes');
const listPages = new Set(
  (fs.readdirSync(ROUTES, { recursive: true }) as string[])
    .filter((file) => path.basename(file) === '+page.svelte' && !file.includes('['))
    .map((file) => `/${path.dirname(file).split(path.sep).join('/')}`.replace(/\/\.$/, '/'))
);

function checkPath(link: unknown, context: string) {
  if (typeof link !== 'string' || !link.startsWith('/')) return;
  for (const [prefix, ids] of routeSets) {
    if (!link.startsWith(prefix)) continue;
    const id = decodeURIComponent(link.slice(prefix.length).split(/[/?#]/)[0]);
    if (!ids.has(id)) error(`${context}: unresolved internal link ${link}`);
    return;
  }
  if (listPages.has(link.split(/[?#]/)[0])) return;
  error(`${context}: path does not match a known route: ${link}`);
}

function walkLinks(value: any, context: string, seen = new Set()) {
  if (!value || typeof value !== 'object') return;
  if (seen.has(value)) return;
  seen.add(value);
  if (Array.isArray(value)) {
    for (const entry of value) walkLinks(entry, context, seen);
    return;
  }
  for (const [key, entry] of Object.entries(value)) {
    if (key === 'href' || key === 'path') checkPath(entry, context);
    else walkLinks(entry, context, seen);
  }
}

for (const [label, rows] of [
  ['characters', characters],
  ['tidemarks', tidemarks],
  ['skills', skills],
  ['equipment', equipment],
  ['items', items],
  ['enemies', enemies],
  ['buffs', buffs],
  ['recipes', recipes],
  ['stages', stages],
  ['story', story],
  ['search documents', searchIndex]
] as [string, object[]][]) {
  for (const row of rows) walkLinks(row, label);
}
for (const [from, to] of Object.entries(redirects)) {
  if (items.some((row) => row.path === from)) error(`redirects: ${from} is a page`);
  checkPath(to, `redirects ${from}`);
}

console.log('Validating localization provenance...');
const vi = localization.vi ?? {};
const viSources = localization.viSources ?? {};
const stats = localization.stats?.vi ?? meta.localization?.vi ?? {};
const viEntries = Object.entries(vi);
assert(viEntries.length === stats.usableKeys, `localization.vi has ${viEntries.length} entries; stats say ${stats.usableKeys}`);
assert(Object.keys(viSources).length === viEntries.length, 'localization.viSources count does not match localization.vi');
const sourceCounts: Record<string, number> = {};
for (const [key, source] of Object.entries(viSources)) {
  if (!Object.prototype.hasOwnProperty.call(vi, key)) error(`localization.viSources references untranslated key ${key}`);
  sourceCounts[source] = (sourceCounts[source] ?? 0) + 1;
}
for (const [source, count] of Object.entries(sourceCounts)) {
  assert(stats.sourceCounts?.[source] === count, `localization source count mismatch for ${source}: ${stats.sourceCounts?.[source]} vs ${count}`);
}
assert((stats.sourceCounts?.crowdin ?? 0) >= 1164, `Expected at least 1164 direct Crowdin keys, found ${stats.sourceCounts?.crowdin}`);
// Exact-text reuse is additive: it fills gaps the direct Crowdin export leaves.
// A complete export legitimately makes it 0, so presence is not asserted here;
// the per-source counts are already checked against the stats above.
for (const [key, target] of viEntries) {
  if (!String(target).trim()) error(`Empty VI translation for key ${key}`);
  if (String(target).includes('Yongzhou') || String(target).includes('Lưu Phong')) {
    error(`Uncorrected VI hero name in ${key}`);
  }
}
assert((localization.corrections?.total ?? 0) > 0, 'Expected documented VI name corrections');
for (const row of items) {
  for (const locale of ['vi', 'en'] as const) {
    if (!row.name?.[locale]) error(`item ${row.id} has no ${locale} name`);
    if (row.description && !row.description[locale]) error(`item ${row.id} has no ${locale} description`);
  }
}

// Story coverage classification (2026-12-19 review of PRs #214-#264, D-2):
// 1. Dangling source key: the build marked the title/text as a TextMap key the
//    shipped StringCn_zh-Hans.textmap.json does not contain (VoiceName.*,
//    VoiceDes.*, HobbyStoryDes.*, AvgSummary.4001ps+). The game never shipped
//    the text for these keys, so no translation can exist without game-side
//    source. Reported per record and per field instead of a blanket gap count.
// 2. Translation gap: the zh text is real Chinese and no VI came from any source.
// 3. Null title/text (chapters, crew topics) and synthetic labels (letters)
//    are by design and are not counted.
const HAN_TEXT = /\p{Script=Han}/u;
const danglingKeyFields = (row: StoryEntry) => {
  const fields: unknown[] = [];
  if ((row.titleValue as MarkedText)?.dangling) fields.push(row.titleValue!.key);
  if ((row.textValue as MarkedText)?.dangling) fields.push(row.textValue!.key);
  for (const line of row.lines) if ((line.textValue as MarkedText)?.dangling) fields.push(line.textValue!.key);
  return fields;
};
const danglingKeyRecords = story.filter((row) => danglingKeyFields(row).length > 0);
if (danglingKeyRecords.length) {
  const fieldCount = danglingKeyRecords.reduce((sum, row) => sum + danglingKeyFields(row).length, 0);
  const distinctKeys = [...new Set(danglingKeyRecords.flatMap(danglingKeyFields))];
  warn(`${danglingKeyRecords.length} story records (${fieldCount} title/text/line fields, ${distinctKeys.length} distinct keys) carry TextMap keys absent from the shipped source; the game never shipped this text, so no translation exists. Needs game-side source, not translation.`);
  warn(`dangling-key story slugs: ${danglingKeyRecords.map((row) => row.slug).join(', ')}`);
}
const isRealZhGap = (value: MarkedText) => value?.zh && HAN_TEXT.test(value.zh) && !value.vi && !value.dangling;
const realZhNoVi = story.filter((row) =>
  isRealZhGap(row.titleValue) || isRealZhGap(row.textValue) || row.lines.some((line) => isRealZhGap(line.textValue))
);
if (realZhNoVi.length) warn(`${realZhNoVi.length} story records have real Chinese text with no Vietnamese in any supplied source; Chinese is shown.`);
const unresolvedMonsterRefs = stages.reduce((sum, stage) => sum + (stage.counts?.unresolvedMonsters ?? 0), 0);
if (unresolvedMonsterRefs) warn(`${unresolvedMonsterRefs} Stage.MonsterPreview references are unresolved.`);

for (const message of warnings) console.warn(`WARN  ${message}`);
if (errors.length) {
  for (const message of errors) console.error(`ERROR ${message}`);
  console.error(`\nValidation failed with ${errors.length} error(s).`);
  process.exit(1);
}

console.log('\nValidation passed.');
console.log(`Source files verified: ${primaryVerified} primary + ${secondaryVerified} secondary`);
console.log(`Normalized records: ${characters.length} characters, ${tidemarks.length} Tidemarks, ${skills.length} skills, ${equipment.length} equipment, ${items.length} items`);
console.log(`Content records: ${enemies.length} enemies, ${buffs.length} buffs, ${recipes.length} recipes, ${stages.length} stages, ${story.length} story`);
console.log(`Vietnamese keys: ${viEntries.length} (Crowdin ${sourceCounts.crowdin ?? 0}, reused ${sourceCounts['reuse-crowdin'] ?? 0})`);
console.log(`Warnings: ${warnings.length}`);
