import assert from 'node:assert/strict';
import test from 'node:test';
import { withLang } from '../src/lib/link-language.ts';

test('the language joins an address and leaves the rest of it alone', () => {
  assert.equal(withLang('/', 'vi'), '/?lang=vi');
  assert.equal(withLang('/phone#3', 'ja'), '/phone?lang=ja#3');
  assert.equal(withLang('/compare?ids=5001,5004', 'vi'), '/compare?ids=5001,5004&lang=vi');
  assert.equal(withLang('/search?q=a%20b+c&page=2#x', 'ru'), '/search?q=a%20b+c&page=2&lang=ru#x');
  assert.equal(withLang('https://example.com/items?q=1', 'en'), 'https://example.com/items?q=1&lang=en');
});

test('there is one language in an address, the last one asked for', () => {
  assert.equal(withLang('/items?lang=en&q=1&lang=zh', 'vi'), '/items?q=1&lang=vi');
  assert.equal(withLang(withLang('/items', 'en'), 'en'), '/items?lang=en');
  assert.equal(withLang('/items?language=1', 'vi'), '/items?language=1&lang=vi');
});
