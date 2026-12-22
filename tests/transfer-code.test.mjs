import assert from 'node:assert/strict';
import test from 'node:test';
import { deflateRawSync } from 'node:zlib';
import { register } from 'node:module';

register('./ts-extension-hook.mjs', import.meta.url);
// The reading store uses runes, which only the Svelte compiler knows.
globalThis.$state = globalThis.$derived = (value) => value;

const { readTransfer, writeTransfer } = await import('../src/lib/transfer-code.ts');
const EMPTY = { plan: [], owned: new Map(), done: [] };
const codeOf = (text) => `ZE1.${deflateRawSync(text).toString('base64url')}`;

test('a code brings back everything that went into it', async () => {
  const transfer = {
    player: { name: 'Lê Ánh 🐈', avatar: 14 },
    reading: { read: ['/story/avg-1', '/story/hobby-300101'], last: '/story/avg-2' },
    plan: [{ key: 'hero:5001', plan: { levelFrom: 1, levelTo: 50 } }],
    owned: new Map([['cree', 120000], ['300003', 41]]),
    done: ['ach:1071', 'task:111']
  };
  const code = await writeTransfer(transfer);
  assert.match(code, /^ZE1\.[\w-]+$/, 'safe to paste anywhere');
  assert.deepEqual(await readTransfer(code), transfer);
  assert.deepEqual(await readTransfer(` ${code.slice(0, 20)}\n${code.slice(20)} `), transfer, 'line breaks of a messenger do not matter');
  const nothing = { player: null, reading: { read: [], last: null }, ...EMPTY };
  assert.deepEqual(await readTransfer(await writeTransfer(nothing)), nothing);
});

test('a whole library of read stories fits into a code', async () => {
  const read = Array.from({ length: 700 }, (_, index) => `/story/avg-${index * 37}`);
  const code = await writeTransfer({ player: null, reading: { read, last: null }, ...EMPTY });
  assert.deepEqual((await readTransfer(code)).reading.read, read);
});

test('a text that is no code, a cut code and a bomb are refused', async () => {
  const code = await writeTransfer({ player: { name: 'Mo', avatar: null }, reading: { read: ['/story/avg-1'], last: null }, ...EMPTY });
  for (const text of ['', 'hello', 'ZE1.', 'ZE1.%%%', code.slice(4), code.slice(0, -5), codeOf('null'), codeOf('[1'), codeOf(`"${'a'.repeat(5_000_000)}"`)]) {
    assert.equal(await readTransfer(text), null, text.slice(0, 40));
  }
});

test('a code made by hand puts in nothing that does not belong there', async () => {
  const found = await readTransfer(codeOf(JSON.stringify({ n: ' a\u202eb ', a: -1, r: ['avg-1', '../admin', 5, 'a/b', '//evil'], l: 'javascript:1', p: ['x', null, { key: 'hero:1' }, { key: 'enemy:1' }], o: { cree: -5, 300003: 2.9, evil: 3, 300001: '7' }, c: ['ach:1', 'ach:x', 4] })));
  assert.deepEqual(found, { player: { name: 'ab', avatar: null }, reading: { read: ['/story/avg-1'], last: null }, plan: [{ key: 'hero:1', plan: {} }], owned: new Map([['300003', 2]]), done: ['ach:1'] });
});

test('a code from before the stock and the marks still works', async () => {
  const found = await readTransfer(codeOf(JSON.stringify({ n: 'Mo', r: ['avg-1'], p: [{ key: 'hero:5001', plan: { levelTo: 20 } }] })));
  assert.deepEqual(found, { player: { name: 'Mo', avatar: null }, reading: { read: ['/story/avg-1'], last: null }, plan: [{ key: 'hero:5001', plan: { levelTo: 20 } }], owned: new Map(), done: [] });
});
