import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { ICONS, drawing } from '../src/lib/icons.ts';

const sources = readdirSync('src', { recursive: true })
  .map(String)
  .filter((file) => /\.(svelte|ts)$/.test(file) && !file.endsWith('icons.ts'))
  .map((file) => [file, readFileSync(join('src', file), 'utf8')]);

/** Names written in the code: `<Icon name="x">`, `icon="x"`, `icon: 'x'`, and each choice of `icon={a ? 'x' : 'y'}`. */
function namesIn(text) {
  const names = [];
  for (const [, name] of text.matchAll(/<Icon\s+name="([^"]+)"/g)) names.push(name);
  for (const [, name] of text.matchAll(/\b(?:icon|thumbIcon)(?:="|: '|\s*=\s*')([a-z][a-z-]*)["']/g)) names.push(name);
  for (const [, code] of text.matchAll(/(?:<Icon\s+name|\b(?:icon|thumbIcon))=\{([^}]*)\}/g)) {
    // Only what follows ? : ?? is an icon; a compared value is not.
    for (const [, name] of code.matchAll(/(?:\?|:|\?\?)\s*'([a-z-]+)'/g)) names.push(name);
  }
  for (const [, table] of text.matchAll(/(?:ICONS?|_ICON)\b[^=\n]*= \{([^}]*)\}/g)) for (const [, name] of table.matchAll(/: '([a-z-]+)'/g)) names.push(name);
  return names;
}

test('every icon named in the code is drawn, and every drawing is used', () => {
  const used = new Set();
  for (const [file, text] of sources) {
    for (const name of namesIn(text)) {
      assert.ok(Object.hasOwn(ICONS, name), `${file}: no icon "${name}"`);
      used.add(name);
    }
  }
  assert.ok(used.size > 40, `only ${used.size} names found: the search of this test is broken`);
  assert.deepEqual(Object.keys(ICONS).filter((name) => name !== 'circle' && !used.has(name)), []);
});

test('an unknown icon name shows a ring', () => {
  assert.equal(drawing('no-such-icon'), ICONS.circle);
  assert.equal(drawing('constructor'), ICONS.circle);
});

test('drawings hold numbers and commands only, inside the 24 grid', () => {
  for (const [name, icon] of Object.entries(ICONS)) {
    const paths = [icon.fill, ...(icon.lines ?? []).map(([path]) => path)].filter(Boolean);
    assert.ok(paths.length, `${name} is empty`);
    for (const path of paths) {
      assert.match(path, /^M[\d\s.,MmLlHhVvCcSsAaZz-]+$/, name);
      for (const [, x, y] of path.matchAll(/M(-?[\d.]+)[ ,](-?[\d.]+)/g)) {
        assert.ok(+x >= 0 && +x <= 24 && +y >= 0 && +y <= 24, `${name} starts outside the grid: ${x} ${y}`);
      }
    }
  }
});
