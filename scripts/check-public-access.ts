#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const URL_FILE = path.join(ROOT, '.runtime', 'public-url');
const ZROK_URL_FILE = path.join(ROOT, '.runtime', 'zrok-url');
const ZROK_PID_FILE = path.join(ROOT, '.runtime', 'zrok.pid');

function pidAlive(file: string) {
  try {
    const pid = Number(fs.readFileSync(file, 'utf8').trim());
    if (!Number.isInteger(pid) || pid <= 0) return false;
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

const primaryFile =
  pidAlive(ZROK_PID_FILE) && fs.existsSync(ZROK_URL_FILE) ? ZROK_URL_FILE : URL_FILE;
const base = (
  process.argv[2] ||
  (fs.existsSync(primaryFile) ? fs.readFileSync(primaryFile, 'utf8').trim() : '')
).replace(/\/+$/, '');
if (!base) {
  console.error('Usage: node scripts/check-public-access.ts https://your-tunnel.example');
  process.exit(2);
}
if (!base.startsWith('https://')) {
  console.error('Refusing to test a non-HTTPS public URL.');
  process.exit(2);
}

let failures = 0;
function pass(label: string, detail = '') {
  console.log(`ok   ${label}${detail ? ` (${detail})` : ''}`);
}
function fail(label: string, detail = '') {
  failures += 1;
  console.error(`FAIL ${label}${detail ? ` (${detail})` : ''}`);
}

const routes = [
  '/',
  '/characters',
  '/tidemarks',
  '/equipment',
  '/items',
  '/enemies',
  '/buffs',
  '/drops',
  '/recipes',
  '/story',
  '/search?q=Zero'
];

for (const route of routes) {
  try {
    const response = await fetch(`${base}${route}`, { redirect: 'manual' });
    const type = response.headers.get('content-type') || '';
    if (response.status === 200 && type.includes('text/html')) pass(route, `${response.status} ${type}`);
    else fail(route, `${response.status} ${type}`);
    if (route === '/') {
      const expectedHeaders = {
        'x-content-type-options': 'nosniff',
        'x-frame-options': 'DENY',
        'referrer-policy': 'strict-origin-when-cross-origin',
        'permissions-policy': 'accelerometer=(), browsing-topics=(), camera=(), display-capture=(), geolocation=(), gyroscope=(), hid=(), magnetometer=(), microphone=(), midi=(), payment=(), serial=(), usb=()',
        'strict-transport-security': 'max-age=31536000'
      };
      for (const [name, expected] of Object.entries(expectedHeaders)) {
        const actual = response.headers.get(name);
        if (actual === expected) pass(`header ${name}`, actual);
        else fail(`header ${name}`, `${actual} != ${expected}`);
      }
      const csp = response.headers.get('content-security-policy') || '';
      if (csp.includes("frame-ancestors 'none'") && csp.includes("object-src 'none'")) {
        pass('header content-security-policy', csp);
      } else {
        fail('header content-security-policy', csp);
      }
    }
    await response.arrayBuffer();
  } catch (error) {
    fail(route, error instanceof Error ? error.message : String(error));
  }
}

// Art is served from the public R2 bucket, not from the site: probe one object there.
const publicProbe = (() => {
  const registry = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'assets', 'splash-registry.json'), 'utf8'));
  const entry = registry.assets.find((item: { format: string }) => item.format === 'Animated WebP');
  return { path: entry.path, type: 'image/webp' };
})();

try {
  const response = await fetch(publicProbe.path);
  const type = response.headers.get('content-type') || '';
  const bytes = (await response.arrayBuffer()).byteLength;
  if (response.status === 200 && type === publicProbe.type && bytes > 0) pass(publicProbe.path, `${type}, ${bytes} bytes`);
  else fail(publicProbe.path, `${response.status} ${type} ${bytes} bytes`);
} catch (error) {
  fail(publicProbe.path, error instanceof Error ? error.message : String(error));
}

if (failures > 0) {
  console.error(`Public access check failed: ${failures} failure(s).`);
  process.exit(1);
}
console.log('Public access check passed.');
