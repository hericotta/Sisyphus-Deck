import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';

const { findValues, skillText, valueAt } = await import('../src/lib/skill-scaling.ts');
const characters = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data/normalized/characters.json'), 'utf8'));
const LOCALES = ['zh', 'vi', 'en', 'ja', 'ru'];
const skillOf = (id, kind) => characters.find((entry) => entry.id === id).skillGroups[kind];
/** The text of a skill at a level, and its numbers that grow. */
function at(id, kind, level, locale = 'en') {
  const { description, scaling } = skillOf(id, kind);
  const parts = skillText(description[locale], scaling.values, scaling.levels.find((row) => row.level === level), locale);
  return { text: parts.map((part) => part.text).join(''), numbers: parts.filter((part) => part.scaled).map((part) => part.text) };
}
const everyLevel = (id, kind, locale) => [1, 2, 3, 4, 5, 6].map((level) => at(id, kind, level, locale).numbers);

test('the numbers are those the developers noted next to the table', () => {
  // Comment of HeroTalentLevel: "main target 75% → 125%, splash 25% → 50%, reads SkillRate2Mil".
  assert.deepEqual(everyLevel(5001, 'normal'), [['75%', '25%'], ['85%', '30%'], ['95%', '35%'], ['105%', '40%'], ['115%', '45%'], ['125%', '50%']]);
  // "45% → 75% each", with a larger last step.
  assert.deepEqual(everyLevel(5002, 'skill').flat(), ['45%', '50%', '55%', '60%', '65%', '75%']);
  // "45/50/55/60/65/70%".
  assert.deepEqual(everyLevel(5010, 'normal').flat(), ['45%', '50%', '55%', '60%', '65%', '70%']);
});

test('percentages have one decimal, seconds two, as each language writes them', () => {
  assert.deepEqual(everyLevel(5001, 'skill').flat(), ['45%', '49.1%', '53.2%', '57.3%', '61.4%', '65.5%']);
  assert.deepEqual(everyLevel(3007, 'skill', 'vi'), [['0,67', '10'], ['1,07', '14'], ['1,47', '18'], ['1,88', '22'], ['2,28', '26'], ['2,68', '30']]);
  assert.deepEqual(at(3001, 'skill', 2, 'ru').numbers, ['33,6%', '6,4%']);
  assert.deepEqual(at(3001, 'skill', 2, 'ja').numbers, ['33.6%', '6.4%']);
  // 3.3% × 1.5 = 4.95%: half goes up.
  assert.deepEqual(at(3005, 'skill', 6).numbers, ['5%']);
});

test('what does not grow with the level stays', () => {
  // The poison of Paracel, 20% a second, and the lower DEF of Ricochet's bat.
  assert.match(at(5005, 'skill', 6).text, /150% of his ATK.*20% of ATK/s);
  assert.match(at(5007, 'skill', 6).text, /87% of his ATK.*25% for 8s/s);
  // Every third attack of Serval: the stab grows, the 20% on top do not.
  assert.deepEqual(at(4001, 'normal', 6).numbers, ['180%']);
  assert.match(at(4001, 'normal', 6).text, /20% of ATK per second for 4s/);
  // The same number twice: the damage grows, the healing of summons is not known to.
  assert.match(at(5011, 'skill', 6).text, /45% of his ATK.*30% of their HP/s);
  // Ranges are no percentages: 1.5 m next to 42%.
  assert.match(at(5010, 'skill', 6).text, /84% of his ATK to enemies within 1\.5m.*84%.*25\.5%/s);
});

test('every skill with levels grows alike in every language, and level 1 is the text of the game', () => {
  let skills = 0;
  for (const { id, skillGroups } of characters) {
    for (const kind of ['normal', 'skill']) {
      const { dataName, description, scaling } = skillGroups[kind];
      if (!scaling.levels.length) continue;
      skills += 1;
      assert.equal(scaling.levels.length, 6, dataName);
      for (const entry of scaling.values) {
        for (const rate of new Set(entry.rates)) {
          if (!rate) continue;
          const numbers = scaling.levels.map((level) => valueAt(entry, rate, level));
          // A multiplier can stay for the last level (Farrar's second rate holds at 1500). It still has to grow.
          assert.ok(numbers[5] > numbers[0] && numbers.every((number, index) => !index || number >= numbers[index - 1]), `${dataName}: ${entry.value} is ${numbers.join(', ')}`);
        }
      }
      for (const locale of LOCALES) {
        assert.equal(findValues(description[locale], scaling.values).length, scaling.values.flatMap((entry) => entry.rates).length, `${dataName} ${locale}`);
        assert.equal(at(id, kind, 1, locale).text, description[locale], `${dataName} ${locale}`);
      }
      const last = LOCALES.map((locale) => at(id, kind, 6, locale).numbers.map((number) => number.replace(',', '.')).sort().join());
      assert.equal(new Set(last).size, 1, `${dataName}: ${last.join(' / ')}`);
    }
  }
  assert.equal(skills, 52);
});

test('a text without levels stays whole', () => {
  assert.deepEqual(skillText('Deals 75% of ATK.', undefined, null, 'en'), [{ text: 'Deals 75% of ATK.', scaled: false }]);
});
