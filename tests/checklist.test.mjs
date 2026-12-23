import assert from 'node:assert/strict';
import { register } from 'node:module';
import test from 'node:test';

register('./ts-extension-hook.mjs', import.meta.url);
// The store uses runes, which only the Svelte compiler knows.
globalThis.$state = globalThis.$derived = (value) => value;
const { parseChecklist, totalsMark } = await import('../src/lib/checklist.svelte.ts');
const { getSystems } = await import('../src/lib/server/data.ts');

test('only marks are taken from storage, each once', () => {
  assert.deepEqual(parseChecklist(['ach:1071', 'task:111', 'ach:1071', 'ach:', 'item:4', 7, null]), ['ach:1071', 'task:111']);
  for (const damaged of [null, {}, 'ach:1']) assert.deepEqual(parseChecklist(damaged), []);
});

test('no two achievements and no two one-time tasks share a mark', () => {
  const { achievements, tasks } = getSystems();
  for (const list of [achievements.flatMap((group) => group.entries), [...tasks.main, ...tasks.novice]]) {
    assert.ok(list.length);
    assert.equal(new Set(list.map((entry) => entry.id)).size, list.length);
  }
});

test('every row of the resource totals has a mark of its own, shared with the page of its achievement or task', () => {
  const { achievements, tasks, resourceTotals } = getSystems();
  const rows = resourceTotals.categories.flatMap((category) => category.items);
  const marks = rows.map((row) => totalsMark(row.id));
  assert.deepEqual(parseChecklist(marks), marks, 'every mark is kept, none twice');
  const known = new Set([...achievements.flatMap((group) => group.entries).map((entry) => `ach:${entry.id}`), ...[...tasks.main, ...tasks.novice].map((task) => `task:${task.id}`)]);
  const shared = marks.filter((mark) => /^(ach|task):/.test(mark));
  assert.ok(shared.length > 70);
  for (const mark of shared) assert.ok(known.has(mark), mark);
});
