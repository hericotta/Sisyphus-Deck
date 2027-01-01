#!/usr/bin/env node
/**
 * Index the R2 bucket and point the site at it.
 *
 * R2 is the only source of image assets. This script lists the bucket through
 * the Cloudflare API, reads each image's dimensions from its first bytes on the
 * public URL, and writes:
 *
 *   data/assets/r2-objects.json        snapshot of the bucket listing
 *   data/assets/splash-registry.json   character / Tidemark splash slots -> R2 URLs
 *   data/assets/skill-icon-registry.json  skill icons -> R2 URLs
 *
 * Bucket layout: flat keys (any folder prefix is ignored), matched on the file name:
 *   {Base}Sub1_idle.webp                  Tidemark, animated
 *   {Base}Sub1_FullArt-T.{png|webp}       Tidemark, still
 *   spine-gif/Tachie_{Base}Sub1.gif       Tidemark, animated (spine GIF fallback)
 *   {Base}_idle.webp                      character, animated
 *   {Base}_FullArt-T.{png|webp}           character, still
 *   spine-gif/Tachie_{Base}.gif           character, animated (spine GIF fallback)
 *   {Base}_FavorCG_HQ.{png|webp}          character Affinity CG (max-Affinity reward)
 *   farewell_photo_{Base}.webp            character photo (scene art), the still when
 *                                         there is no {Base}_FullArt-T
 *   {Base}_card.webp / card/{Base}.webp   character list card (scripts/assets/card-thumbs.py)
 *   {SkillID}_{Hero}_{Attack_1|Attack_2|Ultimate[_n]}__{Name}__.{png|webp}  skill icon
 * {Base} is the hero DataName without "_Data". An upcoming character or Tidemark
 * with no DataName yet uses its game ID as {Base} ({HeroId}_FullArt-T.webp,
 * {TidemarkId}_idle.webp); six digits read as a Tidemark. Objects that match no game
 * entity are listed under `unmapped` and not used. Of the unpacked game packages
 * (clean_*, backfill_*) only the files named in r2-packages.ts are taken; the rest
 * are counted in the snapshot, not listed.
 *
 * Auth: set CLOUDFLARE_API_TOKEN (R2 read) or run behind a proxy that injects
 * it. Requests go through curl so HTTPS_PROXY settings apply.
 *
 *   node scripts/assets/r2-index.ts            list bucket + write registries
 *   node scripts/assets/r2-index.ts --offline  rebuild registries from the snapshot
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFile, execFileSync } from 'node:child_process';
import { promisify } from 'node:util';

import { isReport, packageAge, packageOf, packagePick } from './r2-packages.ts';

/** A file of the bucket as r2-objects.json lists it: the format is read from its first bytes. */
interface BucketObject {
  key: string;
  size: number;
  etag: string;
  contentType: string | null;
  lastModified: string;
  format?: string;
  width?: number | null;
  height?: number | null;
}
/** The same as the Cloudflare API lists it. */
interface ListedObject { key: string; size: number; etag: string; last_modified: string; http_metadata?: { contentType?: string } }
/** data/assets/r2-objects.json; the packages the site takes a few files from are only counted. */
interface Snapshot {
  listedAt: string;
  bucket: string;
  publicBaseUrl: string;
  packages?: Record<string, { files: number; bytes: number; used: number }>;
  objects: BucketObject[];
}
interface LibraryEntry { path: string; bytes: number; width?: number | null; height?: number | null }
type Scope = 'character' | 'tidemark';
/** What every registry says of a picture. */
interface Picture { objectKey: string; path: string; md5: string; bytes: number; width?: number | null; height?: number | null; format?: string }
interface SplashEntry extends Picture { base: string; scope: Scope; mode: string; entityType: Scope; entityId: number; assetRole: string; source: string }
interface IconEntry extends Picture { skillId: number; dataName: string | null; kind: string; source: string }
interface HeroRow { ID: number; DataName?: string }
interface SubCardRow { ID: number; HeroID?: number }

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const ASSETS_DIR = path.join(ROOT, 'data', 'assets');
const TABLES = path.join(ROOT, 'data', 'source', 'game-tables', 'ScarletTide-ZeroEra-GameTables');
const ACCOUNT_ID = process.env.R2_ACCOUNT_ID || '3478f2ed71c91d9101439bc17afe0315';
const BUCKET = process.env.R2_BUCKET || 'zeroera-assets';
const PUBLIC_BASE = (process.env.R2_PUBLIC_BASE_URL || 'https://pub-c8b63c2a5d9646dbafb27caeb7e4dccc.r2.dev').replace(/\/$/, '');
const OFFLINE = process.argv.includes('--offline');
/** Image headers read at the same time (each is one 1 KB range request). The public address
    answers 429 to some 20 requests a second, for the site's visitors as well: keep it low. */
const HEADER_READS = 4;

function curl(url: string, extra: string[] = []) {
  const args = ['-sS', '--fail-with-body', '-m', '60', ...extra];
  if (process.env.CLOUDFLARE_API_TOKEN && url.startsWith('https://api.cloudflare.com/')) {
    args.push('-H', `Authorization: Bearer ${process.env.CLOUDFLARE_API_TOKEN}`);
  }
  return execFileSync('curl', [...args, url], { maxBuffer: 64 * 1024 * 1024 });
}

const execFileAsync = promisify(execFile);
async function readHeader(key: string) {
  const args = ['-sS', '--fail', '-m', '60', '--retry', '2', '-r', '0-1023', publicUrl(key)];
  const { stdout } = await execFileAsync('curl', args, { encoding: 'buffer', maxBuffer: 1024 * 1024 });
  return imageInfo(stdout);
}

/** Array.map with at most `limit` promises in flight; keeps the order. */
async function mapLimit<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>) {
  const out: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const index = next++;
      out[index] = await fn(items[index]!);
    }
  }));
  return out;
}

export function publicUrl(key: string) {
  return `${PUBLIC_BASE}/${key.split('/').map(encodeURIComponent).join('/')}`;
}

function listBucket() {
  const objects: ListedObject[] = [];
  let cursor = '';
  for (let page = 0; page < 1000; page++) {
    const url = new URL(`https://api.cloudflare.com/client/v4/accounts/${ACCOUNT_ID}/r2/buckets/${BUCKET}/objects`);
    url.searchParams.set('per_page', '1000');
    if (cursor) url.searchParams.set('cursor', cursor);
    const body = JSON.parse(curl(url.toString()).toString('utf8'));
    if (!body.success) throw new Error(`Cloudflare API: ${JSON.stringify(body.errors)}`);
    objects.push(...body.result);
    cursor = body.result_info?.cursor ?? '';
    if (!body.result_info?.is_truncated) break;
  }
  return objects;
}

/** Width/height (and animation flag) from the first bytes of a PNG, WebP or GIF. */
export function imageInfo(buf: Buffer) {
  if (buf.length >= 24 && buf.readUInt32BE(0) === 0x89504e47) {
    return { format: 'PNG', width: buf.readUInt32BE(16), height: buf.readUInt32BE(20), animated: false };
  }
  if (buf.length >= 30 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') {
    const chunk = buf.toString('ascii', 12, 16);
    if (chunk === 'VP8X') {
      const animated = Boolean(buf[20]! & 0x02);
      const width = 1 + buf.readUIntLE(24, 3);
      const height = 1 + buf.readUIntLE(27, 3);
      return { format: animated ? 'Animated WebP' : 'WebP', width, height, animated };
    }
    if (chunk === 'VP8L') {
      const bits = buf.readUInt32LE(21);
      return { format: 'WebP', width: (bits & 0x3fff) + 1, height: ((bits >> 14) & 0x3fff) + 1, animated: false };
    }
    if (chunk === 'VP8 ') {
      return { format: 'WebP', width: buf.readUInt16LE(26) & 0x3fff, height: buf.readUInt16LE(28) & 0x3fff, animated: false };
    }
  }
  if (buf.length >= 10 && (buf.toString('ascii', 0, 6) === 'GIF87a' || buf.toString('ascii', 0, 6) === 'GIF89a')) {
    return { format: 'GIF', width: buf.readUInt16LE(6), height: buf.readUInt16LE(8), animated: true };
  }
  if (buf.length >= 4 && buf[0] === 0xff && buf[1] === 0xd8) return { format: 'JPEG', width: null, height: null, animated: false };
  return { format: 'unknown', width: null, height: null, animated: false };
}

function readJson(file: string, fallback: any): any {
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : fallback;
}

function writeJson(file: string, value: unknown) {
  fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n');
}

// Matched against the object's file name, so the bucket may be flat or foldered.
// Tidemark ("Sub1") rules come first: "AXESub1_idle" must not read as hero "AXESub1".
const SPLASH_PATTERNS: { re: RegExp; scope: Scope; mode: string }[] = [
  { re: /^(.+)Sub1_idle\.webp$/, scope: 'tidemark', mode: 'dynamic' },
  { re: /^(.+)Sub1_FullArt-T\.(?:png|webp)$/, scope: 'tidemark', mode: 'static' },
  { re: /^Tachie_(.+)Sub1\.gif$/, scope: 'tidemark', mode: 'dynamic' },
  { re: /^(.+)_idle\.webp$/, scope: 'character', mode: 'dynamic' },
  { re: /^(.+)_FullArt-T\.(?:png|webp)$/, scope: 'character', mode: 'static' },
  { re: /^Tachie_(.+)\.gif$/, scope: 'character', mode: 'dynamic' },
  { re: /^(.+)_FavorCG_HQ\.(?:png|webp)$/, scope: 'character', mode: 'favor-cg' },
  { re: /^farewell_photo_(.+)\.(?:png|webp)$/, scope: 'character', mode: 'photo' }
];
const CARD_RE = /(?:^|\/)card\/([^/]+)\.webp$/;
const SKILL_RE = /^(\d+)_.+?_(Attack_1|Attack_2|Ultimate(?:_\d+)?)__.*\.(?:png|webp)$/;
const SKILL_KIND: Record<string, string> = { Attack_1: 'basic_attack', Attack_2: 'skill' };

export function fileName(key: string) {
  return key.slice(key.lastIndexOf('/') + 1);
}

function matchSplash(key: string): { scope: Scope; mode: string; heroBase: string } | null {
  const card = key.match(CARD_RE);
  if (card) return { scope: 'character', mode: 'card', heroBase: card[1]! };
  const name = fileName(key);
  for (const p of SPLASH_PATTERNS) {
    const m = name.match(p.re);
    if (m) return { scope: p.scope, mode: p.mode, heroBase: m[1]! };
  }
  return null;
}

// Folders indexed by file name into data/assets/media-registry.json (see
// buildLibrary): icons, audio and art taken over from the game client. Keys
// are matched case- and separator-insensitively (stemKey).
export const LIBRARY_PREFIXES = [
  'icons', 'voice', 'bgm', 'ambient', 'audio', 'scenes', 'cg', 'skins', 'tachie', 'photos',
  // Portraits (head: AVG, battle and monster heads; roles/role: list cards) and
  // the art of the game's own menus and events.
  'head', 'roles', 'role', 'other', 'activity', 'ui',
  // Rendered spine idle GIFs. Mapped entities take theirs from the splash registry;
  // indexed here too so art.ts can fall back for the few Tidemarks with no table row.
  'spine-gif',
  // The four Tidemarks with no table row (upcoming.ts) ship no FullArt-T or idle
  // WebP, so their landscape splash is rendered from the spine: a still frame
  // (spine-still) for the default view and an animated WebP (spine-anim) for the toggle.
  'spine-still', 'spine-anim'
];
const AUDIO_EXT = /\.(?:mp3|m4a|ogg|wav)$/i;
const IMAGE_EXT = /\.(?:png|webp|jpe?g|gif)$/i;

export function libraryPrefix(key: string) {
  const top = key.split('/')[0]!;
  return key.includes('/') && LIBRARY_PREFIXES.includes(top) ? top : null;
}

/** "BUFF_ DamageUP.webp" and "buff-damageup" both read as "buff_damageup". */
export function stemKey(name: unknown) {
  return String(name)
    .replace(/\.[a-z0-9]+$/i, '')
    .toLowerCase()
    .replace(/[\s_-]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

export function buildLibrary(snapshot: Snapshot) {
  const sections: Record<string, Record<string, LibraryEntry>> = Object.fromEntries(LIBRARY_PREFIXES.map((prefix) => [prefix, {}]));
  for (const object of snapshot.objects) {
    const prefix = libraryPrefix(object.key);
    if (!prefix || object.size === 0 || object.key.endsWith('/')) continue;
    const audio = AUDIO_EXT.test(object.key);
    if (!audio && !['PNG', 'WebP', 'Animated WebP', 'GIF'].includes(object.format!)) continue;
    const rel = object.key.slice(prefix.length + 1);
    const entry: LibraryEntry = { path: publicUrl(object.key), bytes: object.size };
    if (!audio) Object.assign(entry, { width: object.width, height: object.height });
    // Sub-folders stay in the key ("voice/zero/zero_greet_day") only where names would collide.
    sections[prefix]![stemKey(rel.includes('/') ? rel.split('/').pop() : rel)] = entry;
  }
  // The latest package first: its file of a name stays. A picture drawn anew replaces the bucket's own copy.
  for (const object of [...snapshot.objects].sort((a, b) => packageAge(b.key) - packageAge(a.key))) {
    const pick = packagePick(object.key);
    if (!pick || !['PNG', 'WebP'].includes(object.format!)) continue;
    const section = sections[pick.section]!;
    const name = stemKey(pick.name);
    if (pick.redrawn && !packageOf(section[name]?.path.slice(snapshot.publicBaseUrl.length + 1) ?? '')) delete section[name];
    section[name] ??= { path: publicUrl(object.key), bytes: object.size, width: object.width, height: object.height };
  }
  for (const prefix of LIBRARY_PREFIXES) {
    sections[prefix] = Object.fromEntries(Object.entries(sections[prefix]!).sort(([a], [b]) => a.localeCompare(b)));
  }
  return { schemaVersion: 1, generatedAt: snapshot.listedAt, generatedBy: 'scripts/assets/r2-index.ts', bucket: snapshot.bucket, publicBaseUrl: snapshot.publicBaseUrl, sections };
}

export function buildRegistries(snapshot: Snapshot, { heroes, subCards, skills }: { heroes: HeroRow[]; subCards: SubCardRow[]; skills: HeroRow[] }) {
  const heroByBase = new Map(heroes.map((hero) => [String(hero.DataName || '').replace(/_Data$/i, ''), hero]));
  const firstSubCardByHero = new Map<number, SubCardRow>();
  for (const card of [...subCards].sort((a, b) => a.ID - b.ID)) {
    if (card.HeroID && !firstSubCardByHero.has(card.HeroID)) firstSubCardByHero.set(card.HeroID, card);
  }
  const skillIds = new Set(skills.map((skill) => skill.ID));
  const skillById = new Map(skills.map((skill) => [skill.ID, skill]));

  const splash: SplashEntry[] = [];
  const icons: IconEntry[] = [];
  const unmapped: { objectKey: string; reason: string }[] = [];
  for (const object of snapshot.objects) {
    if (object.key.endsWith('/') || object.size === 0) continue;
    // Indexed by buildLibrary(); a photo also stands in for splash art that is
    // missing, and a spine GIF is both a splash slot and an art.ts fallback.
    const prefix = libraryPrefix(object.key);
    if ((prefix && prefix !== 'photos' && prefix !== 'spine-gif') || packageOf(object.key)) continue;
    if (!['PNG', 'WebP', 'Animated WebP', 'GIF'].includes(object.format!)) {
      // e.g. an upload that stored only zero bytes: never link a broken file.
      unmapped.push({ objectKey: object.key, reason: `not a readable image (format: ${object.format ?? 'unknown'})` });
      continue;
    }
    const base = { objectKey: object.key, path: publicUrl(object.key), md5: object.etag, bytes: object.size, width: object.width, height: object.height, format: object.format };
    const splashMatch = matchSplash(object.key);
    if (splashMatch) {
      const { heroBase, mode } = splashMatch;
      let { scope } = splashMatch;
      const hero = heroByBase.get(heroBase);
      let entityId = hero ? (scope === 'character' ? hero.ID : firstSubCardByHero.get(hero.ID)?.ID) : null;
      // Upcoming entries have no DataName yet: their art is named by game ID
      // ({HeroId}_FullArt-T, {TidemarkId}_FullArt-T). Six digits = Tidemark.
      if (!hero && /^\d{4}$|^\d{6}$/.test(heroBase) && mode !== 'favor-cg' && mode !== 'card') {
        entityId = Number(heroBase);
        if (heroBase.length === 6) scope = 'tidemark';
      }
      if (!entityId) {
        unmapped.push({ objectKey: object.key, reason: hero ? 'hero has no Tidemark' : `no hero with DataName ${heroBase}_Data` });
        continue;
      }
      splash.push({
        base: heroBase,
        scope,
        mode,
        entityType: scope,
        entityId,
        assetRole: `${scope}-${mode}-splash`,
        source: 'r2',
        ...base
      });
      continue;
    }
    const skillMatch = fileName(object.key).match(SKILL_RE);
    if (skillMatch && skillIds.has(Number(skillMatch[1]))) {
      const skillId = Number(skillMatch[1]);
      const kind = SKILL_KIND[skillMatch[2]!] ?? 'ultimate';
      icons.push({ skillId, dataName: skillById.get(skillId)?.DataName ?? null, kind, source: 'r2', ...base });
      continue;
    }
    unmapped.push({ objectKey: object.key, reason: skillMatch ? `no skill ${skillMatch[1]}` : 'no naming rule' });
  }
  // One file per slot. When R2 holds a PNG and a WebP for the same slot (both readable),
  // keep the PNG (the original export) and record the other as unmapped.
  const pick = <T extends Picture>(list: T[], keyOf: (entry: T) => string) => {
    const bySlot = new Map<string, T>();
    for (const entry of list) {
      const key = keyOf(entry);
      const other = bySlot.get(key);
      if (!other) { bySlot.set(key, entry); continue; }
      const keep = /\.png$/.test(other.objectKey) ? other : /\.png$/.test(entry.objectKey) ? entry : other;
      const drop = keep === other ? entry : other;
      bySlot.set(key, keep);
      unmapped.push({ objectKey: drop.objectKey, reason: `duplicate of ${keep.objectKey}` });
    }
    return [...bySlot.values()];
  };
  splash.splice(0, splash.length, ...pick(splash, (e) => `${e.base}|${e.scope}|${e.mode}`));
  icons.splice(0, icons.length, ...pick(icons, (e) => String(e.skillId)));
  unmapped.sort((a, b) => a.objectKey.localeCompare(b.objectKey));
  splash.sort((a, b) => a.base.localeCompare(b.base) || a.scope.localeCompare(b.scope) || a.mode.localeCompare(b.mode));
  icons.sort((a, b) => a.skillId - b.skillId);
  const header = { schemaVersion: 2, generatedAt: snapshot.listedAt, generatedBy: 'scripts/assets/r2-index.ts', bucket: snapshot.bucket, publicBaseUrl: snapshot.publicBaseUrl, policy: 'R2 is the only asset source; paths are public R2 URLs.' };
  return {
    splashRegistry: { ...header, assets: splash, unmapped },
    skillIconRegistry: { ...header, icons }
  };
}

async function main() {
  fs.mkdirSync(ASSETS_DIR, { recursive: true });
  const snapshotFile = path.join(ASSETS_DIR, 'r2-objects.json');
  let snapshot: Snapshot;
  if (OFFLINE) {
    snapshot = readJson(snapshotFile, null);
    if (!snapshot) throw new Error('No snapshot; run without --offline first.');
  } else {
    const previous = new Map(((readJson(snapshotFile, { objects: [] }).objects ?? []) as BucketObject[]).map((o: BucketObject) => [o.key, o]));
    const listed = listBucket().filter((object) => !isReport(object.key));
    const packages: Required<Snapshot>['packages'] = {};
    for (const object of listed) {
      const name = packageOf(object.key);
      if (!name) continue;
      packages[name] ??= { files: 0, bytes: 0, used: 0 };
      packages[name].files += 1;
      packages[name].bytes += object.size;
      if (packagePick(object.key)) packages[name].used += 1;
    }
    const kept = listed.filter((object) => !packageOf(object.key) || packagePick(object.key));
    const objects = await mapLimit(kept, HEADER_READS, async (object) => {
      const out = { key: object.key, size: object.size, etag: object.etag, contentType: object.http_metadata?.contentType ?? null, lastModified: object.last_modified };
      if (object.size === 0 || object.key.endsWith('/')) return out;
      if (AUDIO_EXT.test(object.key)) return { ...out, format: 'audio' };
      // Rig and model files (.skel, .atlas, .json): listed, never read as images.
      if (!IMAGE_EXT.test(object.key)) return { ...out, format: 'data' };
      const old = previous.get(object.key);
      if (old && old.etag === object.etag && old.format && old.format !== 'data') return { ...out, width: old.width, height: old.height, format: old.format };
      const info = await readHeader(object.key);
      return { ...out, width: info.width, height: info.height, format: info.format };
    });
    snapshot = { listedAt: new Date().toISOString(), bucket: BUCKET, publicBaseUrl: PUBLIC_BASE, packages, objects };
    writeJson(snapshotFile, snapshot);
  }
  const load = (name: string) => JSON.parse(fs.readFileSync(path.join(TABLES, `${name}.json`), 'utf8'));
  const { splashRegistry, skillIconRegistry } = buildRegistries(snapshot, { heroes: load('Hero'), subCards: load('SubCard'), skills: load('Skill') });
  writeJson(path.join(ASSETS_DIR, 'splash-registry.json'), splashRegistry);
  writeJson(path.join(ASSETS_DIR, 'skill-icon-registry.json'), skillIconRegistry);
  const library = buildLibrary(snapshot);
  writeJson(path.join(ASSETS_DIR, 'media-registry.json'), library);
  const files = snapshot.objects.filter((o: BucketObject) => o.size > 0);
  console.log(`R2 objects: ${files.length} | splash slots: ${splashRegistry.assets.length} | skill icons: ${skillIconRegistry.icons.length} | unmapped: ${splashRegistry.unmapped.length}`);
  console.log(`library: ${LIBRARY_PREFIXES.map((prefix) => `${prefix} ${Object.keys(library.sections[prefix]!).length}`).join(' | ')}`);
  for (const entry of splashRegistry.unmapped) console.log(`  unmapped ${entry.objectKey} (${entry.reason})`);
}

if (import.meta.url === `file://${process.argv[1]}`) await main();
