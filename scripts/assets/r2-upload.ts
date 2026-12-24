#!/usr/bin/env node
/**
 * Upload a local folder to the R2 bucket under a key prefix.
 *
 *   node scripts/assets/r2-upload.ts <local-dir> <prefix> [--skip-existing]
 *
 * Every file under <local-dir> goes to <prefix>/<relative path>. Content-Type is
 * taken from the extension. With --skip-existing the bucket is listed first and
 * keys that already exist with the same size are skipped.
 *
 * Auth: needs a Cloudflare API token with R2 edit rights, from
 * CLOUDFLARE_API_TOKEN or injected by a proxy (then set the variable to any
 * placeholder). Requests go through curl so HTTPS_PROXY settings apply.
 * After uploading, run scripts/assets/r2-index.ts to refresh the registries.
 */
import fs from 'node:fs';
import path from 'node:path';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';

const run = promisify(execFile);
const ACCOUNT_ID = process.env.R2_ACCOUNT_ID || '3478f2ed71c91d9101439bc17afe0315';
const BUCKET = process.env.R2_BUCKET || 'zeroera-assets';
const API = `https://api.cloudflare.com/client/v4/accounts/${ACCOUNT_ID}/r2/buckets/${BUCKET}/objects`;
const TYPES: Record<string, string> = {
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.mp3': 'audio/mpeg',
  '.m4a': 'audio/mp4',
  '.ogg': 'audio/ogg',
  '.json': 'application/json'
};

const [dir, prefixArg] = process.argv.slice(2).filter((arg) => !arg.startsWith('--'));
const skipExisting = process.argv.includes('--skip-existing');
if (!dir || !prefixArg) {
  console.error('usage: r2-upload.ts <local-dir> <prefix> [--skip-existing]');
  process.exit(2);
}
const prefix = prefixArg.replace(/^\/+|\/+$/g, '');
const auth = ['-H', `Authorization: Bearer ${process.env.CLOUDFLARE_API_TOKEN || 'proxy-injected'}`];

function walk(root: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
    const full = path.join(root, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else if (entry.isFile()) out.push(full);
  }
  return out;
}

async function listPrefix() {
  const sizes = new Map<string, number>();
  let cursor = '';
  for (let page = 0; page < 1000; page++) {
    const url = new URL(API);
    url.searchParams.set('prefix', `${prefix}/`);
    url.searchParams.set('per_page', '1000');
    if (cursor) url.searchParams.set('cursor', cursor);
    const { stdout } = await run('curl', ['-sS', '--fail-with-body', '-m', '60', ...auth, url.toString()], { maxBuffer: 64 << 20 });
    const body = JSON.parse(stdout);
    for (const object of body.result ?? []) sizes.set(object.key, Number(object.size));
    cursor = body.result_info?.cursor ?? '';
    if (!body.result_info?.is_truncated || !cursor) break;
  }
  return sizes;
}

const objectUrl = (key: string) => `${API}/${key.split('/').map(encodeURIComponent).join('/')}`;

async function put(file: string, key: string) {
  const type = TYPES[path.extname(file).toLowerCase()] ?? 'application/octet-stream';
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const { stdout } = await run('curl', ['-sS', '--fail-with-body', '-m', '300', '-X', 'PUT', ...auth, '-H', `Content-Type: ${type}`, '--data-binary', `@${file}`, objectUrl(key)], { maxBuffer: 1 << 20 });
      if (JSON.parse(stdout).success) return true;
    } catch (error) {
      if (attempt === 3) console.error(`FAIL ${key}: ${String((error as { stdout?: string }).stdout || (error as Error).message).slice(0, 200)}`);
    }
  }
  return false;
}

const files = walk(dir).sort();
const existing = skipExisting ? await listPrefix() : new Map<string, number>();
let done = 0;
let skipped = 0;
let failed = 0;
const queue = files.map((file: string) => ({ file, key: `${prefix}/${path.relative(dir, file).split(path.sep).join('/')}` }));
async function worker() {
  for (let job = queue.shift(); job; job = queue.shift()) {
    if (existing.get(job.key) === fs.statSync(job.file).size) {
      skipped++;
      continue;
    }
    if (await put(job.file, job.key)) done++;
    else failed++;
    if ((done + failed) % 50 === 0) console.log(`… ${done + failed}/${files.length - skipped}`);
  }
}
await Promise.all(Array.from({ length: 6 }, worker));
console.log(`uploaded ${done}, skipped ${skipped}, failed ${failed} (prefix ${prefix}/)`);
process.exit(failed ? 1 : 0);
