import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

register('./ts-extension-hook.mjs', import.meta.url);

const { newestUnseen, parseSeen, withSeen } = await import('../src/lib/news-read.ts');
const { announcements } = await import('../src/lib/server/updates.ts');
const list = [{ id: 'third' }, { id: 'second' }, { id: 'first' }];

test('a new visitor gets the newest announcement and no other', () => {
  assert.equal(newestUnseen(list, undefined), list[0]);
  assert.equal(newestUnseen(announcements, undefined), announcements[0]);
  assert.equal(newestUnseen([], undefined), null);
});

test('an announcement that was shown is not sent again, nor an older one in its place', () => {
  assert.equal(newestUnseen(list, 'third'), null);
  assert.equal(newestUnseen(announcements, withSeen(undefined, announcements[0].id)), null);
});

test('a newer announcement is shown to those who saw the older ones', () => {
  assert.equal(newestUnseen(list, 'second.first'), list[0]);
});

test('taking the newest one down does not bring back one already shown', () => {
  assert.equal(newestUnseen(list.slice(1), withSeen('second', 'third')), null);
});

test('the cookie keeps each id once, the last one shown first, and stays short', () => {
  assert.equal(withSeen('b.a', 'c'), 'c.b.a');
  assert.equal(withSeen('b.a', 'a'), 'a.b');
  let text = '';
  for (let n = 0; n < 40; n++) text = withSeen(text, `n${n}`);
  assert.equal(parseSeen(text).length, 10);
  assert.equal(parseSeen(text)[0], 'n39');
});

test('a damaged cookie is as good as none', () => {
  assert.deepEqual(parseSeen(null), []);
  assert.deepEqual(parseSeen('...;<b>.A B.%00.-x.1a'), []);
  assert.equal(newestUnseen(list, '"><script>'), list[0]);
});
