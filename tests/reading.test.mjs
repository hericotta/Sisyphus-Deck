import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import vm from 'node:vm';
import ts from 'typescript';

// The store uses runes; its two rules are plain functions, taken from the same file.
const source = fs.readFileSync(path.join(process.cwd(), 'src/lib/reading.svelte.ts'), 'utf8').split('class Reading {')[0];
const context = vm.createContext({ exports: {} });
vm.runInContext(ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText, context);
const { nextToRead, parseReading } = context.exports;
const parsed = (text) => JSON.parse(JSON.stringify(parseReading(text)));

test('the story goes on where the reader stopped', () => {
  const paths = ['a', 'b', 'c', 'd'];
  const read = (...list) => new Set(list);
  assert.equal(nextToRead(paths, read(), null), 'a', 'a new reader starts at the beginning');
  assert.equal(nextToRead(paths, read('a'), 'b'), 'b', 'a script left halfway is opened again');
  assert.equal(nextToRead(paths, read('a', 'b'), 'b'), 'c', 'the next one after a finished one');
  assert.equal(nextToRead(paths, read('c', 'd'), 'd'), 'a', 'back to what was skipped');
  assert.equal(nextToRead(paths, read('a'), 'gone'), 'b', 'a script that no longer exists');
  assert.equal(nextToRead(paths, read(...paths), 'd'), null);
});

test('reading marks survive whatever is stored', () => {
  assert.deepEqual(parsed(null), { read: [], last: null, at: 0 });
  assert.deepEqual(parsed('not json'), { read: [], last: null, at: 0 });
  assert.deepEqual(parsed('null'), { read: [], last: null, at: 0 });
  assert.deepEqual(parsed('{"read":["a",1,"a",null],"last":5}'), { read: ['a'], last: null, at: 0 });
  assert.deepEqual(parsed('{"read":[],"last":"b","at":12}'), { read: [], last: 'b', at: 12 });
  for (const at of ['-3', '1.5', '"7"', 'null']) assert.equal(parsed(`{"last":"b","at":${at}}`).at, 0, at);
});
