import test from 'node:test';
import assert from 'node:assert/strict';
import { register } from 'node:module';

register('./ts-extension-hook.mjs', import.meta.url);

const { bestLine, cutAround, foldSpoken, foldText, highlight, matchesQuery, rowMatcher, searchText, writtenAs } = await import('../src/lib/search-text.ts');
const { registerReadings, registerSearchReadings } = await import('../src/lib/ruby.ts');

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
  // Words count from their beginning, as in the site search.
  assert.ok(matchesQuery('Lính Đánh Thuê', 'linh th'));
  assert.ok(!matchesQuery('Lính Đánh Thuê', 'inh'));
  assert.ok(matchesQuery('RTW-5 (Tầng 05)', '5 tang'));
  assert.ok(matchesQuery('anything', '  '));
});

test('the words searched for are marked in the text as it is written', () => {
  const marks = (text, query) => highlight(text, query).map(({ text, hit }) => (hit ? `[${text}]` : text)).join('');
  assert.equal(marks('Người Dẫn Lối của Sisyphus', 'nguoi loi'), '[Người] Dẫn [Lối] của Sisyphus');
  assert.equal(marks('Đột Phá, đột phá', 'dot'), '[Đột] Phá, [đột] phá');
  assert.equal(marks('Zero', 'zero'), '[Zero]');
  assert.equal(marks('aaa aa', 'aa a'), '[aa]a [aa]');
  assert.equal(marks('tương ớt trong một lượt', 'tuong ot'), '[tương] [ớt] trong một lượt');
  assert.equal(marks('Liufeng', 'feng'), 'Liu[feng]');
  assert.equal(marks('西西弗斯号', '西弗'), '西[西弗]斯号');
  assert.equal(marks('không có', 'zero'), 'không có');
  assert.equal(marks('một câu', '  '), 'một câu');
  assert.deepEqual(highlight('', 'a'), []);
  // Accents written as separate characters stay with their letter.
  const decomposed = 'Thủy Triều'.normalize('NFD');
  assert.equal(highlight(decomposed, 'trieu').map((piece) => piece.text).join(''), decomposed);
  assert.equal(highlight(decomposed, 'trieu').find((piece) => piece.hit).text.normalize('NFC'), 'Triều');
});

test('an excerpt is the line that fits best, cut around the match', () => {
  const lines = ['Món Quà Bất Ngờ', 'Có một món ở đây', 'Pizza cỡ lớn, tới rồi đây ạ!', 'Món quà cho cậu'];
  assert.equal(bestLine(lines, 'mon qua'), 0);
  assert.equal(bestLine(lines, 'qua cho'), 3);
  assert.equal(bestLine(lines, 'pizza'), 2);
  assert.equal(bestLine(lines, 'zero'), -1);
  assert.equal(bestLine(['trong một lượt tưởng', 'nhiều tượng ớt', 'thêm tương ớt'], 'tương ớt'), 2);
  assert.equal(bestLine(lines, ' '), -1);

  const text = `${'mở đầu '.repeat(40)}cánh cửa Đỏ mở ra${' kết thúc'.repeat(40)}`;
  const cut = cutAround(text, 'cua do', 120);
  assert.match(cut, /^…(mở |đầu ).*cánh cửa Đỏ mở ra kết thúc .*…$/);
  // Whole words only.
  assert.deepEqual(cut.slice(1, -1).split(' ').filter((word) => !text.split(' ').includes(word)), []);
  assert.ok(cut.length <= 122, `${cut.length} characters`);
  assert.equal(cutAround('ngắn thôi', 'zero', 120), 'ngắn thôi');
  assert.match(cutAround(text, 'mo dau', 120), /^mở đầu/);
  assert.match(cutAround(text, 'zero', 120), /^mở đầu/);
  assert.match(cutAround(text, 'ket thuc', 120), /^…đầu .*kết thúc kết thúc|^…mở .*kết thúc kết thúc/);
  assert.match(cutAround(`${'前'.repeat(300)}红色大门${'后'.repeat(300)}`, '大门', 90), /^…前+红色大门后+…$/);
});

test('kanji are found by their reading in hiragana', () => {
  assert.ok(!matchesQuery('汐痕図鑑', 'せきこん'), 'nothing is read before the lists are there');
  assert.deepEqual(writtenAs('汐痕図鑑', 'せきこん'), []);

  // As shown on the page, and the rest for the search only; an entry without a reading only keeps furigana away.
  registerReadings(['汐痕《せきこん》', '碑守《ひもり》', '、嫌い', '待ち伏《ぶ》せ']);
  registerSearchReadings(['図鑑《ずかん》', '嫌《きら》い', '見守《みまも》', '者《もの》', '日《にち》', 'の日《ひ》', '待《ま》ち伏《ぶ》せ']);
  assert.equal(foldSpoken('汐痕図鑑'), foldText('せきこんずかん'));
  assert.equal(foldSpoken('待ち伏せ、嫌い'), foldText('まちぶせ、きらい'));

  for (const query of ['せきこん', 'せきこんずかん', 'ずかん', '汐痕ずかん', 'せきこん zero', 'きこん']) assert.ok(matchesQuery('汐痕図鑑 Zero', query), query);
  for (const query of ['せきこんき', 'せきこん nero', 'セキコン', 'sekikon']) assert.ok(!matchesQuery('汐痕図鑑 Zero', query), query);
  let asked = 0;
  const rows = [{ name: '汐痕図鑑' }, { name: '碑守' }];
  const matchesRow = rowMatcher((row) => ((asked += 1), row.name));
  assert.deepEqual(rows.filter((row) => matchesRow(row, 'せきこん')), [rows[0]]);
  assert.deepEqual(rows.filter((row) => matchesRow(row, 'ひもり')), [rows[1]]);
  assert.deepEqual(rows.filter((row) => matchesRow(row, '碑')), [rows[1]]);
  assert.equal(asked, 2, 'a row is put into words once');

  // Read differently by itself than in the text: found as it is written.
  assert.ok(matchesQuery('こどもの日のうた', '日のうた'));
  assert.ok(matchesQuery('らいどん ライドン', 'らいどん'));

  assert.deepEqual(writtenAs('汐痕図鑑、汐痕と碑守', 'せきこん'), ['汐痕']);
  assert.deepEqual(writtenAs('汐痕図鑑', 'こんず'), ['汐痕図鑑']);
  assert.deepEqual(writtenAs('最後まで見守る者', 'みまもる もの'), ['見守る', '者']);
  assert.deepEqual(writtenAs('見守る', 'み'), [], 'one syllable is in every other word');
  const marks = (text, query) => highlight(text, [query, ...writtenAs(text, query)].join(' ')).map(({ text, hit }) => (hit ? `[${text}]` : text)).join('');
  assert.equal(marks('ゼロの汐痕図鑑', 'せきこん'), 'ゼロの[汐痕]図鑑');
  const story = `${'前'.repeat(300)}見守る者${'後'.repeat(300)}`;
  assert.match(cutAround(story, `みまもる ${writtenAs(story, 'みまもる')}`, 90), /^…前+見守る者後+…$/);
});
