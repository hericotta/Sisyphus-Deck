import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

register('./ts-extension-hook.mjs', import.meta.url);

const { parseNewsIds, unreadNews, withNewsIds } = await import('../src/lib/news-read.ts');
const { announcements } = await import('../src/lib/server/updates.ts');
const unread = (...cookies) => unreadNews(announcements, ...cookies);
const ids = (entries) => entries.map((entry) => entry.id);
const newest = ids(announcements).slice(0, 3);

test('a new visitor gets the newest announcements, three at most', () => {
  assert.deepEqual(ids(unread(undefined, undefined)), newest);
  assert.ok(newest.length);
});

test('what was read or put off is not sent again', () => {
  assert.deepEqual(unread(newest.join('.'), undefined), []);
  assert.deepEqual(unread(undefined, newest.join('.')), []);
  assert.deepEqual(ids(unread(newest[0], undefined)), newest.slice(1));
});

test('an announcement that came later is shown to those who read the older ones', () => {
  assert.deepEqual(ids(unread('an-older-one.another-one', 'a-third')), newest);
});

test('the cookie keeps each id once, the new ones first', () => {
  assert.equal(withNewsIds('b.a', ['c', 'a']), 'c.a.b');
  assert.equal(withNewsIds(undefined, ['a']), 'a');
  const many = Array.from({ length: 80 }, (_, i) => `n${i}`);
  assert.equal(parseNewsIds(withNewsIds(many.join('.'), ['new'])).length, 50);
});

test('a damaged cookie is as good as none', () => {
  assert.deepEqual(parseNewsIds(null), []);
  assert.deepEqual(parseNewsIds('...;<b>.A B.%00.-x.1a'), []);
  assert.deepEqual(ids(unread('"><script>', '\u0000')), newest);
});
