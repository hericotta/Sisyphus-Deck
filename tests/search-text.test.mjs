import assert from 'node:assert/strict';
import test from 'node:test';
import { searchText } from '../src/lib/search-text.ts';

test('searchText joins defined parts, lowercases, and drops empty values', () => {
  assert.equal(searchText(['Serval', 'Thunder', null, undefined, '', 0]), 'serval thunder');
  assert.equal(searchText(['MiXeD', 'CASE']), 'mixed case');
  assert.equal(searchText([null, undefined, '']), '');
  assert.equal(searchText([]), '');
});
