import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

register('./ts-extension-hook.mjs', import.meta.url);

const { foldText, highlight, matchesQuery, searchText } = await import('../src/lib/search-text.ts');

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

test('the words searched for are marked in the text as it is written', () => {
  const marks = (text, query) => highlight(text, query).map(({ text, hit }) => (hit ? `[${text}]` : text)).join('');
  assert.equal(marks('Người Dẫn Lối của Sisyphus', 'nguoi loi'), '[Người] Dẫn [Lối] của Sisyphus');
  assert.equal(marks('Đột Phá, đột phá', 'dot'), '[Đột] Phá, [đột] phá');
  assert.equal(marks('Zero', 'zero'), '[Zero]');
  assert.equal(marks('aaa', 'aa a'), '[aaa]');
  assert.equal(marks('西西弗斯号', '西弗'), '西[西弗]斯号');
  assert.equal(marks('không có', 'zero'), 'không có');
  assert.equal(marks('một câu', '  '), 'một câu');
  assert.deepEqual(highlight('', 'a'), []);
  // Accents written as separate characters stay with their letter.
  const decomposed = 'Thủy Triều'.normalize('NFD');
  assert.equal(highlight(decomposed, 'trieu').map((piece) => piece.text).join(''), decomposed);
  assert.equal(highlight(decomposed, 'trieu').find((piece) => piece.hit).text.normalize('NFC'), 'Triều');
});
