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
 * Bucket layout (object key -> slot):
 *   characters/dynamic_splashart/{Base}_idle.webp          character, animated
 *   characters/static_splashart/{Base}_FullArt-T.png       character, still
 *   characters/card/{Base}.webp                            character list card (scripts/assets/card-thumbs.py)
 *   tidemarks/dynamic_splashart_tm/{Base}Sub1_idle.webp    Tidemark, animated
 *   tidemarks/static_splashart_tm/{Base}Sub1_FullArt-T.png Tidemark, still
 *   skills/{basic_attack|skill|ultimate}/{SkillID}_*.png   skill icon
 * {Base} is the hero DataName without "_Data". Objects that match no game
 * entity are listed under `unmapped` and not used.
 *
 * Auth: set CLOUDFLARE_API_TOKEN (R2 read) or run behind a proxy that injects
 * it. Requests go through curl so HTTPS_PROXY settings apply.
 *
 *   node scripts/assets/r2-index.mjs            list bucket + write registries
 *   node scripts/assets/r2-index.mjs --offline  rebuild registries from the snapshot
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..', '..');
const ASSETS_DIR = path.join(ROOT, 'data', 'assets');
const TABLES = path.join(ROOT, 'data', 'source', 'game-tables', 'ScarletTide-ZeroEra-GameTables');
const ACCOUNT_ID = process.env.R2_ACCOUNT_ID || '3478f2ed71c91d9101439bc17afe0315';
const BUCKET = process.env.R2_BUCKET || 'zeroera-assets';
const PUBLIC_BASE = (process.env.R2_PUBLIC_BASE_URL || 'https://pub-c8b63c2a5d9646dbafb27caeb7e4dccc.r2.dev').replace(/\/$/, '');
const OFFLINE = process.argv.includes('--offline');

function curl(url, extra = []) {
  const args = ['-sS', '--fail-with-body', '-m', '60', ...extra];
  if (process.env.CLOUDFLARE_API_TOKEN && url.startsWith('https://api.cloudflare.com/')) {
    args.push('-H', `Authorization: Bearer ${process.env.CLOUDFLARE_API_TOKEN}`);
  }
  return execFileSync('curl', [...args, url], { maxBuffer: 64 * 1024 * 1024 });
}

export function publicUrl(key) {
  return `${PUBLIC_BASE}/${key.split('/').map(encodeURIComponent).join('/')}`;
}

function listBucket() {
  const objects = [];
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

/** Width/height (and animation flag) from the first bytes of a PNG or WebP. */
export function imageInfo(buf) {
  if (buf.length >= 24 && buf.readUInt32BE(0) === 0x89504e47) {
    return { format: 'PNG', width: buf.readUInt32BE(16), height: buf.readUInt32BE(20), animated: false };
  }
  if (buf.length >= 30 && buf.toString('ascii', 0, 4) === 'RIFF' && buf.toString('ascii', 8, 12) === 'WEBP') {
    const chunk = buf.toString('ascii', 12, 16);
    if (chunk === 'VP8X') {
      const animated = Boolean(buf[20] & 0x02);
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
  if (buf.length >= 4 && buf[0] === 0xff && buf[1] === 0xd8) return { format: 'JPEG', width: null, height: null, animated: false };
  return { format: 'unknown', width: null, height: null, animated: false };
}

function readJson(file, fallback) {
  return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : fallback;
}

function writeJson(file, value) {
  fs.writeFileSync(file, JSON.stringify(value, null, 2) + '\n');
}

const SPLASH_PATTERNS = [
  { re: /^characters\/dynamic_splashart\/(.+)_idle\.webp$/, scope: 'character', mode: 'dynamic' },
  { re: /^characters\/static_splashart\/(.+)_FullArt-T\.(?:png|webp)$/, scope: 'character', mode: 'static' },
  { re: /^characters\/card\/(.+)\.webp$/, scope: 'character', mode: 'card' },
  { re: /^tidemarks\/dynamic_splashart_tm\/(.+)Sub1_idle\.webp$/, scope: 'tidemark', mode: 'dynamic' },
  { re: /^tidemarks\/static_splashart_tm\/(.+)Sub1_FullArt-T\.(?:png|webp)$/, scope: 'tidemark', mode: 'static' }
];
const SKILL_RE = /^skills\/(basic_attack|skill|ultimate)\/(\d+)_[^/]+\.(?:png|webp)$/;

export function buildRegistries(snapshot, { heroes, subCards, skills }) {
  const heroByBase = new Map(heroes.map((hero) => [String(hero.DataName || '').replace(/_Data$/i, ''), hero]));
  const firstSubCardByHero = new Map();
  for (const card of [...subCards].sort((a, b) => a.ID - b.ID)) {
    if (card.HeroID && !firstSubCardByHero.has(card.HeroID)) firstSubCardByHero.set(card.HeroID, card);
  }
  const skillIds = new Set(skills.map((skill) => skill.ID));
  const skillById = new Map(skills.map((skill) => [skill.ID, skill]));

  const splash = [];
  const icons = [];
  const unmapped = [];
  for (const object of snapshot.objects) {
    if (object.key.endsWith('/') || object.size === 0) continue;
    if (!['PNG', 'WebP', 'Animated WebP'].includes(object.format)) {
      // e.g. an upload that stored only zero bytes: never link a broken file.
      unmapped.push({ objectKey: object.key, reason: `not a readable PNG/WebP (format: ${object.format ?? 'unknown'})` });
      continue;
    }
    const base = { objectKey: object.key, path: publicUrl(object.key), md5: object.etag, bytes: object.size, width: object.width, height: object.height, format: object.format };
    const splashMatch = SPLASH_PATTERNS.map((p) => ({ p, m: object.key.match(p.re) })).find((x) => x.m);
    if (splashMatch) {
      const heroBase = splashMatch.m[1];
      const hero = heroByBase.get(heroBase);
      const entityId = hero ? (splashMatch.p.scope === 'character' ? hero.ID : firstSubCardByHero.get(hero.ID)?.ID) : null;
      if (!entityId) {
        unmapped.push({ objectKey: object.key, reason: hero ? 'hero has no Tidemark' : `no hero with DataName ${heroBase}_Data` });
        continue;
      }
      splash.push({
        base: heroBase,
        scope: splashMatch.p.scope,
        mode: splashMatch.p.mode,
        entityType: splashMatch.p.scope,
        entityId,
        assetRole: `${splashMatch.p.scope}-${splashMatch.p.mode}-splash`,
        source: 'r2',
        ...base
      });
      continue;
    }
    const skillMatch = object.key.match(SKILL_RE);
    if (skillMatch && skillIds.has(Number(skillMatch[2]))) {
      const skillId = Number(skillMatch[2]);
      icons.push({ skillId, dataName: skillById.get(skillId)?.DataName ?? null, kind: skillMatch[1], source: 'r2', ...base });
      continue;
    }
    unmapped.push({ objectKey: object.key, reason: skillMatch ? `no skill ${skillMatch[2]}` : 'no naming rule' });
  }
  // One file per slot. When R2 holds a PNG and a WebP for the same slot (both readable),
  // keep the PNG (the original export) and record the other as unmapped.
  const pick = (list, keyOf) => {
    const bySlot = new Map();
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
  const header = { schemaVersion: 2, generatedAt: snapshot.listedAt, generatedBy: 'scripts/assets/r2-index.mjs', bucket: snapshot.bucket, publicBaseUrl: snapshot.publicBaseUrl, policy: 'R2 is the only asset source; paths are public R2 URLs.' };
  return {
    splashRegistry: { ...header, assets: splash, unmapped },
    skillIconRegistry: { ...header, icons }
  };
}

function main() {
  fs.mkdirSync(ASSETS_DIR, { recursive: true });
  const snapshotFile = path.join(ASSETS_DIR, 'r2-objects.json');
  let snapshot;
  if (OFFLINE) {
    snapshot = readJson(snapshotFile, null);
    if (!snapshot) throw new Error('No snapshot; run without --offline first.');
  } else {
    const previous = new Map((readJson(snapshotFile, { objects: [] }).objects ?? []).map((o) => [o.key, o]));
    const objects = listBucket().map((object) => {
      const out = { key: object.key, size: object.size, etag: object.etag, contentType: object.http_metadata?.contentType ?? null, lastModified: object.last_modified };
      if (object.size === 0 || object.key.endsWith('/')) return out;
      const old = previous.get(object.key);
      if (old && old.etag === object.etag && old.format) return { ...out, width: old.width, height: old.height, format: old.format };
      const head = curl(publicUrl(object.key), ['-r', '0-1023']);
      const info = imageInfo(head);
      return { ...out, width: info.width, height: info.height, format: info.format };
    });
    snapshot = { listedAt: new Date().toISOString(), bucket: BUCKET, publicBaseUrl: PUBLIC_BASE, objects };
    writeJson(snapshotFile, snapshot);
  }
  const load = (name) => JSON.parse(fs.readFileSync(path.join(TABLES, `${name}.json`), 'utf8'));
  const { splashRegistry, skillIconRegistry } = buildRegistries(snapshot, { heroes: load('Hero'), subCards: load('SubCard'), skills: load('Skill') });
  writeJson(path.join(ASSETS_DIR, 'splash-registry.json'), splashRegistry);
  writeJson(path.join(ASSETS_DIR, 'skill-icon-registry.json'), skillIconRegistry);
  const files = snapshot.objects.filter((o) => o.size > 0);
  console.log(`R2 objects: ${files.length} | splash slots: ${splashRegistry.assets.length} | skill icons: ${skillIconRegistry.icons.length} | unmapped: ${splashRegistry.unmapped.length}`);
  for (const entry of splashRegistry.unmapped) console.log(`  unmapped ${entry.objectKey} (${entry.reason})`);
}

if (import.meta.url === `file://${process.argv[1]}`) main();
