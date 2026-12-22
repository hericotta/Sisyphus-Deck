import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

import { safeRedirectTarget } from '../src/lib/server/safe-redirect.ts';

const walk = (dir) =>
  fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });

test('the locale redirect never leaves the origin', () => {
  const origin = 'https://sisyphus-ze.vercel.app';
  const params = (query) => new URLSearchParams(query);
  const cases = [
    [null, '', '/'],
    ['', '', '/'],
    ['//evil.example', '', '/'],
    ['/\\evil.example', '', '/'],
    ['https://evil.example/', '', '/'],
    ['javascript:alert(1)', '', '/'],
    // Path normalisation turns this into the protocol-relative "//evil.example".
    ['/..//evil.example', '', '/'],
    ['/.//evil.example', '', '/'],
    ['/%2F%2Fevil.example', '', '/%2F%2Fevil.example'],
    ['/api/locale/vi', '', '/'],
    ['/characters?x=1', '', '/characters?x=1'],
    ['/characters', 'tab=story', '/characters?tab=story'],
    ['/characters?x=1', 'x=2&y=3', '/characters?x=1&y=3']
  ];
  for (const [target, query, expected] of cases) {
    assert.equal(safeRedirectTarget(target, origin, params(query)), expected, `redirect=${String(target)} ${query}`);
  }
});

test('the source has no raw-HTML or code-execution sinks', () => {
  // JsonLd is a reviewed exception: it renders a JSON-LD script tag whose
  // content is JSON.stringify of our own data with every "<" escaped.
  const reviewed = new Set(['src/lib/components/JsonLd.svelte']);
  const files = walk('src').filter((file) => /\.(svelte|ts|js)$/.test(file) && !reviewed.has(file));
  const forbidden = [/\{@html\s/, /\.innerHTML\s*=/, /document\.write\(/, /\beval\(/, /new Function\(/];
  const found = [];
  for (const file of files) {
    const text = fs.readFileSync(file, 'utf8');
    for (const pattern of forbidden) {
      if (pattern.test(text)) found.push(`${file}: ${pattern}`);
    }
  }
  assert.deepEqual(found, []);
});

test('no credential-shaped strings are tracked in the working tree', () => {
  const result = execFileSync('node', ['scripts/security/secret-scan.mjs'], { encoding: 'utf8' });
  assert.match(result, /working tree: 0 hit/);
});

test('the shell sets the core security headers', () => {
  const hooks = fs.readFileSync('src/hooks.server.ts', 'utf8');
  for (const header of [
    'x-content-type-options',
    'x-frame-options',
    'referrer-policy',
    'permissions-policy',
    'cross-origin-opener-policy',
    'cross-origin-resource-policy',
    'content-security-policy',
    'strict-transport-security'
  ]) {
    assert.match(hooks, new RegExp(header), `missing ${header}`);
  }
  assert.match(hooks, /frame-ancestors 'none'/);
  assert.match(hooks, /object-src 'none'/);
  assert.match(hooks, /base-uri 'self'/);
  assert.match(hooks, /form-action 'self'/);
  // The full policy of pages; scripts/smoke-test.mjs checks it on the built site.
  const config = fs.readFileSync('vite.config.ts', 'utf8');
  assert.match(config, /'default-src': \['self'\]/);
  assert.doesNotMatch(config.match(/'script-src': .*/)[0], /unsafe|https?:|\*/);
});
