import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import './ts-extension-hook.mjs';

const { daysUntilBirthday, localDay, nextBirthdays } = await import('../src/lib/birthdays.ts');
const characters = Object.values(JSON.parse(fs.readFileSync('data/normalized/characters.json', 'utf8')));

test('days are counted over the end of the year and over a leap day', () => {
  assert.equal(daysUntilBirthday('12.22', '2026-12-22'), 0);
  assert.equal(daysUntilBirthday('12.21', '2026-12-22'), 364);
  assert.equal(daysUntilBirthday('1.1', '2026-12-31'), 1);
  assert.equal(daysUntilBirthday('3.1', '2027-02-28'), 1);
  assert.equal(daysUntilBirthday('3.1', '2028-02-28'), 2);
  // "3.10" is the tenth of March, not the first
  assert.equal(daysUntilBirthday('3.10', '2027-03-01'), 9);
  for (const missing of [null, undefined, '', 'unknown']) assert.equal(daysUntilBirthday(missing, '2026-12-22'), null);
});

test('today is the calendar day of the visitor', () => {
  assert.equal(localDay(new Date(2027, 0, 3, 0, 5)), '2027-01-03');
  assert.equal(localDay(new Date(2027, 0, 3, 23, 55)), '2027-01-03');
});

test('every day of the year has its next birthdays, in order', () => {
  const dated = characters.filter((character) => character.birthday);
  assert.ok(dated.length >= 20);
  for (let at = 0; at < 366; at += 1) {
    const today = new Date(Date.UTC(2027, 0, 1 + at)).toISOString().slice(0, 10);
    const next = nextBirthdays(characters, today, 6);
    assert.equal(next.length, 6);
    assert.deepEqual(next.map((person) => person.days), next.map((person) => person.days).toSorted((a, b) => a - b));
    assert.equal(next[0].days, Math.min(...dated.map((character) => daysUntilBirthday(character.birthday, today))));
  }
});
