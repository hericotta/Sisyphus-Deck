#!/usr/bin/env node
/**
 * Import missing archive assets into the project R2 bucket, additively only.
 *
 *   node scripts/archive/import-to-r2.ts                 # dry-run report
 *   node scripts/archive/import-to-r2.ts --download      # stage files locally
 *   node scripts/archive/import-to-r2.ts --upload --confirm I_UNDERSTAND
 *
 * Inputs:
 * - data/archive/inventory.json      (made by crawl-612346.ts)
 * - data/assets/r2-objects.json      (bucket listing; refresh with assets:r2-index)
 *
 * Options:
 *   --families a,b,c   only these archive families (e.g. scenes,audio,icons)
 *   --stage DIR        staging directory (default data/archive/staging)
 *   --limit N          stop after N files (useful for a first batch)
 *   --delay MS         delay between downloads (default 120)
 *
 * Safety rules:
 * - never overwrites: a target key that already exists is always skipped;
 * - never deletes anything; PUT is the only write;
 * - uploads need CLOUDFLARE_API_TOKEN with R2 edit rights and an explicit
 *   --confirm I_UNDERSTAND; the token is never printed;
 * - every file keeps its source URL, target key, size and sha256 in
 *   data/archive/import-manifest.json (generated, git-ignored).
 */
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { targetKey } from './lib.ts';

/** What became of one file of the archive. */
interface ImportRecord {
  key: string;
  status: 'staged' | 'uploaded' | 'failed' | 'upload-failed';
  stagedAt?: string;
  uploadedAt?: string;
  bytes?: number;
  sha256?: string;
  error?: string;
}
/** data/archive/import-manifest.json, by the address in the archive. */
interface Manifest { schemaVersion: number; source: string; updatedAt?: string; files: Record<string, ImportRecord> }

const run = promisify(execFile);
const args = process.argv.slice(2);
const has = (flag: string) => args.includes(flag);
const option = (flag: string, fallback: string) => {
  const index = args.indexOf(flag);
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback;
};

const INVENTORY = path.resolve(option('--inventory', 'data/archive/inventory.json'));
const LISTING = path.resolve(option('--listing', 'data/assets/r2-objects.json'));
const STAGE = path.resolve(option('--stage', 'data/archive/staging'));
const MANIFEST = path.resolve(option('--manifest', 'data/archive/import-manifest.json'));
const FAMILIES = option('--families', '') ? new Set(option('--families', '').split(',').map((value) => value.trim()).filter(Boolean)) : null;
const LIMIT = Number(option('--limit', '0')) || 0;
const DELAY = Number(option('--delay', '120'));
const DOWNLOAD = has('--download');
const UPLOAD = has('--upload');
const CONFIRM = option('--confirm', '');

const ACCOUNT_ID = process.env.R2_ACCOUNT_ID || '3478f2ed71c91d9101439bc17afe0315';
const BUCKET = process.env.R2_BUCKET || 'zeroera-assets';
const API = `https://api.cloudflare.com/client/v4/accounts/${ACCOUNT_ID}/r2/buckets/${BUCKET}/objects`;
const USER_AGENT = 'archive-import/1.0';
// The archive's own branding/donation art is not game material: never import it.
const EXCLUDED = new Set(['misc/reward-qr.png', 'brand/logo.webp']);
const TYPES: Record<string, string> = {
  '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.mp3': 'audio/mpeg', '.m4a': 'audio/mp4', '.ogg': 'audio/ogg', '.wav': 'audio/wav',
  '.json': 'application/json', '.atlas': 'text/plain', '.skel': 'application/octet-stream'
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Child-process errors can embed the curl command line, including the bearer
// token: always redact before storing or printing.
const redact = (value: unknown) => String(value ?? '')
  .replace(/cfut_[A-Za-z0-9]+/g, '[REDACTED]')
  .replace(/Bearer\s+[^\s'"]+/g, 'Bearer [REDACTED]');

function readJson(file: string, fallback: any): any {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return fallback;
  }
}

function sha256(buffer: Buffer) {
  return crypto.createHash('sha256').update(buffer).digest('hex');
}

function existingKeys(listing: any) {
  const objects = Array.isArray(listing) ? listing : listing?.objects ?? [];
  return new Set(objects.map((object: { key: string }) => object.key).filter(Boolean));
}

function stagedPath(url: string) {
  return path.join(STAGE, url.replace(/^\/zeroera\//, ''));
}

async function download(url: string, file: string) {
  const target = new URL(url, 'https://612346.xyz').toString();
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const response = await fetch(target, { headers: { 'user-agent': USER_AGENT } });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const buffer = Buffer.from(await response.arrayBuffer());
      if (!buffer.length) throw new Error('empty body');
      fs.mkdirSync(path.dirname(file), { recursive: true });
      const temporary = `${file}.part`;
      fs.writeFileSync(temporary, buffer);
      fs.renameSync(temporary, file);
      return { bytes: buffer.length, sha256: sha256(buffer) };
    } catch (error) {
      if (attempt === 3) throw error;
      await sleep(500 * attempt);
    }
  }
  throw new Error('unreachable');
}

async function objectExists(key: string, token: string) {
  const objectUrl = `${API}/${key.split('/').map(encodeURIComponent).join('/')}`;
  // HEAD is not supported by the R2 objects API (405); a one-byte range GET is.
  const { stdout } = await run('curl', ['-sS', '-o', '/dev/null', '-w', '%{http_code}', '-r', '0-0', '-H', `Authorization: Bearer ${token}`, objectUrl], { maxBuffer: 1 << 20 });
  const status = stdout.trim();
  if (status === '200' || status === '206') return true;
  if (status === '404') return false;
  throw new Error(`unexpected range GET status ${status}`);
}

async function listBucket(token: string) {
  const keys = new Set<string>();
  let cursor = '';
  for (let page = 0; page < 1000; page++) {
    const url = new URL(API);
    url.searchParams.set('per_page', '1000');
    if (cursor) url.searchParams.set('cursor', cursor);
    const { stdout } = await run('curl', ['-sS', '--fail-with-body', '-m', '60', '-H', `Authorization: Bearer ${token}`, url.toString()], { maxBuffer: 64 << 20 });
    const body = JSON.parse(stdout);
    for (const object of body.result ?? []) keys.add(object.key);
    cursor = body.result_info?.cursor ?? '';
    if (!body.result_info?.is_truncated || !cursor) break;
  }
  return keys;
}

async function upload(file: string, key: string, token: string) {
  const type = TYPES[path.extname(file).toLowerCase()] ?? 'application/octet-stream';
  const objectUrl = `${API}/${key.split('/').map(encodeURIComponent).join('/')}`;
  const { stdout } = await run('curl', [
    '-sS', '--fail-with-body', '-m', '300', '-X', 'PUT',
    '-H', `Authorization: Bearer ${token}`,
    '-H', `Content-Type: ${type}`,
    '--data-binary', `@${file}`,
    objectUrl
  ], { maxBuffer: 1 << 20 });
  const body = JSON.parse(stdout);
  if (!body.success) throw new Error(`Cloudflare API: ${JSON.stringify(body.errors ?? body).slice(0, 300)}`);
}

async function main() {
  const inventory: { source: string; files: string[] } | null = readJson(INVENTORY, null);
  if (!inventory) {
    console.error(`missing inventory: ${INVENTORY}\nrun: node scripts/archive/crawl-612346.ts`);
    process.exit(2);
  }
  const listing = readJson(LISTING, null);
  if (!listing) {
    console.error(`missing R2 listing: ${LISTING}\nrun: npm run assets:r2-index`);
    process.exit(2);
  }
  if (UPLOAD && CONFIRM !== 'I_UNDERSTAND') {
    console.error('upload requires --confirm I_UNDERSTAND');
    process.exit(2);
  }
  const token = process.env.CLOUDFLARE_API_TOKEN ?? '';
  if (UPLOAD && !token) {
    console.error('upload requires CLOUDFLARE_API_TOKEN with R2 edit rights in the environment');
    process.exit(2);
  }

  const existing = existingKeys(listing);
  const manifest: Manifest = readJson(MANIFEST, { schemaVersion: 1, source: inventory.source, files: {} });
  manifest.source = inventory.source;
  manifest.files ??= {};

  const files = inventory.files.filter((url: string) => {
    if (EXCLUDED.has(url.replace(/^\/zeroera\//, ''))) return false;
    if (!FAMILIES) return true;
    const family = url.replace(/^\/zeroera\//, '').split('/')[0]!;
    return FAMILIES.has(family);
  });
  const missing = files.filter((url: string) => !existing.has(targetKey(url)));
  const selected = LIMIT ? missing.slice(0, LIMIT) : missing;

  const byPrefix: Record<string, number> = {};
  for (const url of missing) {
    const prefix = targetKey(url).split('/')[0]!;
    byPrefix[prefix] = (byPrefix[prefix] ?? 0) + 1;
  }
  console.log(`inventory files: ${inventory.files.length} (filtered ${files.length})`);
  console.log(`already in R2: ${files.length - missing.length}; missing: ${missing.length}${LIMIT ? `; selected: ${selected.length}` : ''}`);
  console.log('missing by target prefix:');
  for (const [prefix, count] of Object.entries(byPrefix).sort((a, b) => b[1] - a[1])) console.log(`  ${prefix}: ${count}`);

  if (DOWNLOAD) {
    let done = 0;
    let skipped = 0;
    for (const url of selected) {
      const file = stagedPath(url);
      const record = manifest.files[url];
      if (record && fs.existsSync(file) && record.bytes === fs.statSync(file).size) {
        skipped += 1;
        continue;
      }
      await sleep(DELAY);
      try {
        const result = await download(url, file);
        manifest.files[url] = { key: targetKey(url), status: 'staged', stagedAt: new Date().toISOString(), ...result };
        done += 1;
      } catch (error) {
        manifest.files[url] = { key: targetKey(url), status: 'failed', error: redact((error as Error).message || error).slice(0, 300) };
        console.error(`FAIL ${url}: ${redact((error as Error).message || error).slice(0, 150)}`);
      }
      if ((done + skipped) % 25 === 0) {
        fs.writeFileSync(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`);
        console.log(`  ${done + skipped}/${selected.length} …`);
      }
    }
    manifest.updatedAt = new Date().toISOString();
    fs.writeFileSync(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`);
    console.log(`staged: ${done} new, ${skipped} already staged`);
  }

  if (UPLOAD) {
    // Refresh from the live bucket first: the committed listing may be older.
    for (const key of await listBucket(token)) existing.add(key);
    const uploaded = new Set<string>();
    let done = 0;
    let skipped = 0;
    for (const [url, record] of Object.entries(manifest.files)) {
      if (record.status === 'uploaded') continue;
      if (FAMILIES && !FAMILIES.has(url.replace(/^\/zeroera\//, '').split('/')[0]!)) continue;
      if (LIMIT && done >= LIMIT) break;
      const file = stagedPath(url);
      if (!fs.existsSync(file)) continue;
      if (existing.has(record.key) || uploaded.has(record.key)) {
        skipped += 1;
        continue;
      }
      try {
        // The bucket may be newer than the committed listing: never overwrite.
        if (await objectExists(record.key, token)) {
          existing.add(record.key);
          skipped += 1;
          continue;
        }
        await upload(file, record.key, token);
        uploaded.add(record.key);
        Object.assign(record, { status: 'uploaded', uploadedAt: new Date().toISOString() });
        done += 1;
      } catch (error) {
        record.status = 'upload-failed';
        record.error = redact((error as Error).message || error).slice(0, 300);
        console.error(`FAIL ${record.key}: ${record.error.slice(0, 150)}`);
      }
      if (done % 10 === 0 && done) {
        fs.writeFileSync(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`);
        console.log(`  uploaded ${done} …`);
      }
    }
    manifest.updatedAt = new Date().toISOString();
    fs.writeFileSync(MANIFEST, `${JSON.stringify(manifest, null, 2)}\n`);
    console.log(`uploaded: ${done} new, ${skipped} already present`);
    console.log('next: npm run assets:r2-index && npm run data:build');
  }

  if (!DOWNLOAD && !UPLOAD) console.log('dry-run only; add --download to stage files or --upload --confirm I_UNDERSTAND to write');
}

await main();
