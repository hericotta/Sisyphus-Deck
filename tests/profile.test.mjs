import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { gameProfileRows, loadProfiles } from '../scripts/lib/profile.mjs';

const read = (name) => JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'normalized', name), 'utf8'));
const characters = read('characters.json');
const CJK = /[\u3400-\u9fff]/;

test('every character has a profile card, translated in full', () => {
  for (const { id, profile } of characters) {
    assert.ok(profile.length >= 5, `${id}: ${profile.length} rows`);
    assert.equal(new Set(profile.map((row) => row.key)).size, profile.length, `${id}: repeated row`);
    for (const row of profile) {
      for (const cell of [row.label, row.value]) {
        assert.ok(cell.zh && cell.vi && cell.en, `${id} ${row.key}: missing text`);
        assert.ok(!CJK.test(cell.vi) && !CJK.test(cell.en), `${id} ${row.key}: Chinese left in a translation`);
      }
    }
  }
});

test('birthdays come from the profile card, not from the filler column of the hero table', () => {
  const birthdays = Object.fromEntries(characters.map((row) => [row.id, row.birthday]));
  assert.equal(birthdays[3003], '5.19');
  assert.equal(birthdays[5003], '1.1');
  assert.equal(birthdays[5002], null, 'the card says the date is unknown');
  for (const [id, value] of Object.entries(birthdays)) if (value) assert.match(value, /^(?:[1-9]|1[0-2])\.(?:[1-9]|[12]\d|3[01])$/, id);
});

test("the game's own rows win over the archive's", () => {
  const card = { zh: '【生日】6月1日\n【血型】A型', vi: '【Sinh nhật】1/6\n【Nhóm máu】A', en: '【Birthday】June 1\n【Blood type】A' };
  assert.deepEqual(gameProfileRows(card).map((row) => [row.key, row.value.vi]), [['birthday', '1/6'], ['bloodType', 'A']]);
  const { rows, birthday } = loadProfiles(process.cwd())(3001, card, '2.5');
  assert.equal(birthday, '6.1');
  assert.equal(rows.find((row) => row.key === 'birthday').archive, undefined);
  assert.ok(rows.some((row) => row.archive), 'missing rows are filled from the archive');
});

test('every story chapter of a character is titled and told in each language', () => {
  for (const { id, storyChapters } of characters) {
    for (const { level, title, text } of storyChapters) {
      for (const cell of [title, text]) assert.ok(cell.zh && cell.vi && cell.en, `${id} chapter ${level}: missing text`);
      assert.ok(!CJK.test(title.vi) && !CJK.test(title.en), `${id} chapter ${level}: Chinese left in the title`);
    }
  }
});
