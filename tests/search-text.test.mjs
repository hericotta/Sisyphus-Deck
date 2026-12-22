import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

register('./ts-extension-hook.mjs', import.meta.url);

const { foldText, matchesQuery, searchText } = await import('../src/lib/search-text.ts');

test('searchText joins defined fields and skips falsy values', () => {
  assert.equal(searchText([1, 'Alpha', undefined, null, '', 'Beta']), '1 Alpha Beta');
  assert.equal(searchText([]), '');
  assert.equal(searchText([0, false]), '');
});

test('matching ignores case and Vietnamese accents and needs every word', () => {
  assert.equal(foldText('Đột Phá'), 'dot pha');
  assert.ok(matchesQuery('Người Dẫn Lối của Sisyphus', 'nguoi dan'));
  assert.ok(matchesQuery('Người Dẫn Lối của Sisyphus', 'SISYPHUS lối'));
  assert.ok(!matchesQuery('Người Dẫn Lối của Sisyphus', 'sisyphus zero'));
  assert.ok(matchesQuery('西西弗斯号', '西弗'));
  assert.ok(matchesQuery('anything', '  '));
});
