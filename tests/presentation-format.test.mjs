import assert from 'node:assert/strict';
import { register } from 'node:module';
import test from 'node:test';

register('./ts-extension-hook.mjs', import.meta.url);

const { formatBirthday, formatNumber, formatTimestamp, formatTypedValue, numberFormat, rarityLabel, rarityLevelsLabel } = await import(
  '../src/lib/format.ts'
);
const { activeBreak, breakBonus } = await import('../src/lib/ascension.ts');
const { attributeForField, attributeForType, formatAttributeField, formatAttributeType } = await import(
  '../src/lib/attribute-registry.ts'
);
const {
  equipmentPositionLabel
} = await import('../src/lib/enum-display.ts');
const { t, registerMessages } = await import('../src/lib/i18n.ts');
for (const code of ['vi', 'en', 'zh', 'ja', 'ru']) registerMessages(code, (await import(`../src/lib/messages/${code}.ts`)).default);

test('permille converts to percent by /10 with trimmed zeros', () => {
  assert.equal(formatTypedValue(25, 'permille', 'en'), '2.5%');
  assert.equal(formatTypedValue(100, 'permille', 'en'), '10%');
  assert.equal(formatTypedValue(1250, 'permille', 'en'), '125%');
  assert.equal(formatTypedValue(150, 'permille', 'en'), '15%');
  assert.equal(formatTypedValue(0, 'permille', 'en'), '0%');
  assert.equal(formatTypedValue(null, 'permille', 'en'), '—');
});

test('typed values convert exactly once per declared unit', () => {
  assert.equal(formatTypedValue(25, 'percent', 'en'), '25%');
  assert.equal(formatTypedValue(0.25, 'ratio', 'en'), '25%');
  assert.equal(formatTypedValue(25, 'permille', 'en'), '2.5%');
  assert.equal(formatTypedValue(97, 'flat', 'en'), '97');
});

test('numbers respect the display locale grouping', () => {
  assert.equal(formatNumber(1234567, 'en'), '1,234,567');
  assert.equal(formatNumber(1234567, 'vi'), '1.234.567');
});

test('numbers are written as Intl writes them', () => {
  const values = [0, -0, 0.5, 1.005, 2.675, 0.0005, 0.00049, 9.9995, 999.9995, 999999.9999, -1234.5, -0.0001, 1e-6, 1e-7, 1e14, 1e15, 1e21, NaN, Infinity];
  for (let i = 1; i < 3000; i++) values.push((i * 7919) / 10 ** (i % 7), -i / 7, i * 1000.05);
  for (const [locale, tag] of [['vi', 'vi-VN'], ['en', 'en-US'], ['zh', 'zh-CN'], ['ja', 'ja-JP'], ['ru', 'ru-RU']]) {
    for (const [min, max] of [[0, 3], [0, 0], [0, 1], [0, 2], [0, 4], [1, 1], [2, 2]]) {
      const intl = new Intl.NumberFormat(tag, { minimumFractionDigits: min, maximumFractionDigits: max });
      const own = numberFormat(locale, min, max);
      for (const value of values) assert.equal(own.format(value), intl.format(value), `${value} in ${locale}, ${min}–${max} decimals`);
    }
  }
});

test('birthdays format month/day per locale without inventing a year', () => {
  assert.equal(formatBirthday('12.7', 'en'), 'December 7');
  assert.equal(formatBirthday('12.7', 'vi'), '7 tháng 12');
  assert.equal(formatBirthday('2.10', 'en'), 'February 10');
  assert.equal(formatBirthday('2.10', 'vi'), '10 tháng 2');
  assert.equal(formatBirthday('2.10', 'ja'), '2月10日');
  assert.equal(formatBirthday('2.10', 'ru'), '10 февраля');
  assert.equal(formatBirthday('13.40', 'en'), '—');
  assert.equal(formatBirthday(null, 'en'), '—');
  assert.equal(formatBirthday('2', 'en'), '—');
});

test('attribute fields resolve names and permille units', () => {
  assert.deepEqual(attributeForField('AttrTypeHp'), { key: 'attr.hp', unit: 'flat', category: 'core', verified: true });
  assert.deepEqual(attributeForField('AttrTypeCriDmgMil'), {
    key: 'attr.criDmg',
    unit: 'permille',
    category: 'rate',
    verified: true
  });
  assert.deepEqual(attributeForField('criMil'), { key: 'attr.cri', unit: 'permille', category: 'rate', verified: true });
  assert.equal(attributeForField('AttrTypeSomethingElse'), null);

  const criDmg = formatAttributeField('AttrTypeCriDmgMil', 400, 'en');
  assert.equal(criDmg.label, 'CRIT DMG');
  assert.equal(criDmg.value, '40%');
  assert.equal(criDmg.known, true);

  const hp = formatAttributeField('AttrTypeHp', 194, 'vi');
  assert.equal(hp.label, 'HP');
  assert.equal(hp.value, '194');
});

test('numeric attribute types 1-13 and 16-20 resolve; unknown ids fall back without conversion', () => {
  assert.deepEqual(attributeForType(1), { key: 'attr.atk', unit: 'flat', category: 'core', verified: true });
  assert.deepEqual(attributeForType(10), { key: 'attr.criDmg', unit: 'permille', category: 'rate', verified: true });
  assert.deepEqual(attributeForType(13), { key: 'attr.pierceStr', unit: 'permille', category: 'rate', verified: true });
  assert.deepEqual(attributeForType(16)?.key, 'attr.atk');
  assert.equal(attributeForType(16)?.unit, 'permille');
  assert.equal(attributeForType(14), null);
  assert.equal(attributeForType(5001), null);

  const suit = formatAttributeType(10, 400, 'en');
  assert.equal(suit.label, 'CRIT DMG');
  assert.equal(suit.value, '40%');

  const unknown = formatAttributeType(14, 150, 'en');
  assert.equal(unknown.known, false);
  assert.equal(unknown.label, 'Attribute');
  assert.equal(unknown.value, '150');
});

test('equipment positions 8-13 use verified slot names, others fall back', () => {
  assert.equal(equipmentPositionLabel('en', 8), 'Headwear');
  assert.equal(equipmentPositionLabel('en', 13), 'Shoes');
  assert.equal(equipmentPositionLabel('vi', 10), 'Áo');
  assert.equal(equipmentPositionLabel('zh', 9), '颈饰');
  assert.equal(equipmentPositionLabel('en', 99), 'Unverified slot');
  assert.equal(equipmentPositionLabel('en', null), 'Unverified slot');
});

test('timestamps format per locale and invalid values hide (UX-013)', () => {
  const en = formatTimestamp('2026-12-09T15:56:10.615Z', 'en');
  assert.ok(en && en.includes('2026'));
  const vi = formatTimestamp('2026-12-09T15:56:10.615Z', 'vi');
  assert.ok(vi && vi.includes('2026'));
  assert.notEqual(en, vi);
  assert.equal(formatTimestamp(null, 'en'), null);
  assert.equal(formatTimestamp('', 'en'), null);
  assert.equal(formatTimestamp('not-a-date', 'en'), null);
});

test('missing translation keys never render the raw key (UX-021 F-01)', () => {
  assert.equal(t('en', 'attr.doesNotExist'), 'Unverified');
  assert.equal(t('vi', 'attr.doesNotExist'), 'Chưa xác minh');
  assert.equal(t('zh', 'attr.doesNotExist'), '未验证');
  assert.equal(t('ja', 'attr.doesNotExist'), '未確認');
  assert.equal(t('ru', 'attr.doesNotExist'), 'Не проверено');
  assert.equal(t('fr', 'attr.doesNotExist'), '—');
  assert.equal(t('en', 'attr.hp'), 'HP');
});

test('rarity text is one compact "n★" label, never a row of star glyphs', () => {
  // Cards show rarity as a coloured strip (RarityStrip); text uses one glyph.
  assert.equal(rarityLabel(1, 'en'), '1★');
  assert.equal(rarityLabel(5, 'vi'), '5★');
  assert.equal(rarityLabel(6, 'ja'), '★6');
  assert.equal(rarityLabel(6, 'ru'), '6★');
  assert.equal(rarityLabel(null, 'en'), '—');
  assert.equal(rarityLevelsLabel([5, 1, 2, 3, 4], 'en'), '1–5★');
  assert.equal(rarityLevelsLabel([3, 5], 'zh'), '3★ · 5★');
  assert.equal(rarityLevelsLabel([5, 1, 2, 3, 4], 'ja'), '★1–5');
  assert.equal(rarityLevelsLabel([3, 5], 'ja'), '★3 · ★5');
});

test('ascension bonuses follow the active break milestone without interpolation', () => {
  const breaks = [
    { BreakLevel: 1, HeroLevelUpLimit: 30, AttrTypeHp: 0, AttrTypeAtt: 0 },
    { BreakLevel: 2, HeroLevelUpLimit: 40, AttrTypeHp: 262, AttrTypeAtt: 17 },
    { BreakLevel: 3, HeroLevelUpLimit: 50, AttrTypeHp: 524, AttrTypeAtt: 34 }
  ];
  assert.equal(activeBreak(breaks, 25)?.BreakLevel, 1);
  assert.equal(activeBreak(breaks, 31)?.BreakLevel, 2);
  assert.equal(activeBreak(breaks, 45)?.BreakLevel, 3);
  assert.equal(activeBreak(breaks, 50)?.BreakLevel, 3);
  assert.equal(activeBreak(breaks, 99)?.BreakLevel, 3);
  assert.equal(breakBonus(breaks, 25, 'AttrTypeHp'), 0);
  assert.equal(breakBonus(breaks, 31, 'AttrTypeHp'), 262);
  assert.equal(breakBonus(breaks, 31, 'AttrTypeAtt'), 17);
  assert.equal(breakBonus(breaks, 39, 'AttrTypeHp'), 262, 'no interpolation between milestones');
  assert.equal(breakBonus(breaks, 31, 'AttrTypeDef'), 0);
  assert.equal(breakBonus([], 31, 'AttrTypeHp'), 0);
});
