import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { buildRegistries, imageInfo } from '../scripts/assets/r2-index.mjs';

// Policy: every image the site shows is served from the public R2 bucket.
const ROOT = process.cwd();
const R2 = 'https://pub-c8b63c2a5d9646dbafb27caeb7e4dccc.r2.dev/';
const readAssetJson = (name) => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'assets', name), 'utf8'));
const readNormalized = (name) => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'normalized', name), 'utf8'));

function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

test('registries point only at readable objects listed in the R2 snapshot', () => {
  const snapshot = readAssetJson('r2-objects.json');
  const byKey = new Map(snapshot.objects.map((object) => [object.key, object]));
  const splash = readAssetJson('splash-registry.json');
  const icons = readAssetJson('skill-icon-registry.json');
  for (const entry of [...splash.assets, ...icons.icons]) {
    assert.ok(entry.path.startsWith(R2), `${entry.objectKey} is not an R2 URL: ${entry.path}`);
    assert.equal(entry.path, R2 + entry.objectKey.split('/').map(encodeURIComponent).join('/'));
    const object = byKey.get(entry.objectKey);
    assert.ok(object, `${entry.objectKey} is not in the bucket listing`);
    assert.ok(['PNG', 'WebP', 'Animated WebP'].includes(object.format), `${entry.objectKey} is not a readable image`);
    assert.equal(entry.md5, object.etag);
  }
  const slots = splash.assets.map((entry) => `${entry.base}|${entry.scope}|${entry.mode}`);
  assert.equal(new Set(slots).size, slots.length, 'one file per splash slot');
  for (const entry of splash.assets) {
    if (entry.mode === 'dynamic') assert.equal(entry.format, 'Animated WebP', `${entry.objectKey} should be animated`);
  }
});

test('unreadable or duplicate R2 uploads are never linked', () => {
  const objects = [
    { key: 'characters/static_splashart/Zero_FullArt-T.png', size: 10, etag: 'a', format: 'unknown' },
    { key: 'tidemarks/static_splashart_tm/ZeroSub1_FullArt-T.png', size: 10, etag: 'b', format: 'PNG', width: 2, height: 1 },
    { key: 'tidemarks/static_splashart_tm/ZeroSub1_FullArt-T.webp', size: 10, etag: 'c', format: 'WebP', width: 2, height: 1 },
    { key: 'skills/ultimate/9_Zero.png', size: 10, etag: 'd', format: 'unknown' },
    { key: 'skills/ultimate/9_Zero.webp', size: 10, etag: 'e', format: 'WebP', width: 1, height: 1 }
  ];
  const { splashRegistry, skillIconRegistry } = buildRegistries(
    { listedAt: 'x', bucket: 'b', publicBaseUrl: R2.slice(0, -1), objects },
    { heroes: [{ ID: 5001, DataName: 'Zero_Data' }], subCards: [{ ID: 300101, HeroID: 5001 }], skills: [{ ID: 9, DataName: 'Z' }] }
  );
  assert.deepEqual(splashRegistry.assets.map((entry) => entry.objectKey), ['tidemarks/static_splashart_tm/ZeroSub1_FullArt-T.png']);
  assert.equal(splashRegistry.assets[0].entityId, 300101);
  assert.deepEqual(skillIconRegistry.icons.map((icon) => icon.objectKey), ['skills/ultimate/9_Zero.webp']);
  const reasons = Object.fromEntries(splashRegistry.unmapped.map((entry) => [entry.objectKey, entry.reason]));
  assert.match(reasons['characters/static_splashart/Zero_FullArt-T.png'], /not a readable/);
  assert.match(reasons['tidemarks/static_splashart_tm/ZeroSub1_FullArt-T.webp'], /duplicate/);
});

test('image headers are parsed, and all-zero uploads are rejected', () => {
  const png = Buffer.alloc(32);
  Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex').copy(png);
  png.writeUInt32BE(793, 16);
  png.writeUInt32BE(1800, 20);
  assert.deepEqual(imageInfo(png), { format: 'PNG', width: 793, height: 1800, animated: false });
  assert.equal(imageInfo(Buffer.alloc(1024)).format, 'unknown');
});

test('the repository ships no game images except the card crops', () => {
  // static/cards/{Base}.webp (characters) and static/cards/tm/{Base}.webp (Tidemarks) are crops
  // of R2 art (scripts/assets/card-thumbs.py), one per entry in data/assets/card-framing.json.
  const framing = JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'assets', 'card-framing.json'), 'utf8'));
  const framed = { '': new Set(Object.keys(framing.heroes)), 'tm/': new Set(Object.keys(framing.tidemarks ?? {})) };
  const files = walk(path.join(ROOT, 'static')).map((file) => path.relative(ROOT, file));
  const isCard = (file) => {
    const m = /^static\/cards\/(tm\/)?([A-Za-z0-9_-]+)\.webp$/.exec(file);
    return Boolean(m && framed[m[1] ?? ''].has(m[2]));
  };
  const images = files.filter((file) => /\.(png|jpe?g|webp|gif|avif)$/i.test(file) && !isCard(file));
  assert.deepEqual(images, [], `local images found: ${images.join(', ')}`);
  const unexpected = files.filter((file) => !isCard(file) && !/^static\/(placeholders\/[a-z]+\.svg|favicon\.svg)$/.test(file));
  assert.deepEqual(unexpected, [], 'static/ should only hold the favicon and UI placeholders');
});

test('entity asset fields hold R2 URLs or null', () => {
  for (const name of ['characters.json', 'tidemarks.json']) {
    for (const row of readNormalized(name)) {
      for (const [key, value] of Object.entries(row.assets ?? {})) {
        if (!/Src$/.test(key) || value === null) continue;
        if (/^(cardSrc|subCardSrc)$/.test(key) && /^\/cards\/(tm\/)?[A-Za-z0-9_-]+\.webp$/.test(String(value))) {
          assert.ok(fs.existsSync(path.join(ROOT, 'static', String(value))), `${name} ${row.id} ${key}: ${value} missing`);
          continue;
        }
        assert.ok(String(value).startsWith(R2), `${name} ${row.id} ${key}: ${value}`);
      }
    }
  }
  for (const skill of readNormalized('skills.json')) {
    if (skill.iconSrc) assert.ok(skill.iconSrc.startsWith(R2), `skill ${skill.id}: ${skill.iconSrc}`);
  }
});

test('source code never references repository-local game assets', () => {
  const offenders = [];
  for (const file of walk(path.join(ROOT, 'src'))) {
    if (!/\.(svelte|ts|js|css)$/.test(file)) continue;
    const text = fs.readFileSync(file, 'utf8');
    if (/["'`(]\/assets\//.test(text) || text.includes('asset-manifest')) offenders.push(path.relative(ROOT, file));
  }
  assert.deepEqual(offenders, []);
});
