import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { laterTexts, rewrittenTexts, table } from './support/tables.mjs';
import { register } from 'node:module';
import { plainText } from '../scripts/lib/localized.ts';

register('./ts-extension-hook.mjs', import.meta.url);

const { itemCategoryLabel, itemEntryTile, itemGroupLabel } = await import('../src/lib/item-text.ts');

const ROOT = process.cwd();
const json = (...parts) => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', ...parts), 'utf8'));
const read = (name) => json('normalized', name);

const LOCALES = ['zh', 'vi', 'en', 'ja', 'ru'];
const items = read('items.json');
const inGame = new Map(items.filter((item) => item.inGame).map((item) => [item.id, item]));

test('no item shows a sheet of icons as its picture', () => {
  assert.deepEqual(items.filter((item) => /\/Item_1\.webp$/.test(item.iconSrc ?? '')).map((item) => item.id), []);
});

test('items use the names of the text map, in every language', () => {
  const textmaps = { vi: json('crowdin', 'vi-VN', 'data', 'source', 'StringCn_zh-Hans.textmap.json'), en: json('crowdin', 'en-US', 'data', 'source', 'StringCn_zh-Hans.textmap.json') };
  for (const item of items) {
    for (const locale of ['vi', 'en']) {
      assert.ok(item.name[locale], `${item.id} has no ${locale} name`);
      assert.doesNotMatch(item.name[locale], /\p{Script=Han}/u, `${item.id} ${locale}`);
      if (!item.name.key) continue;
      const text = (rewrittenTexts[item.name.key]?.[locale] ?? textmaps[locale][item.name.key] ?? laterTexts[item.name.key][locale]).trim();
      // The site shows "…" where the map has 「…」.
      assert.equal(item.name[locale], plainText(text, locale), `${item.id} ${locale}`);
    }
  }
  assert.equal(inGame.get(220004).name.vi, 'Huy Chương Thành Lũy Cao Cấp');
});

test('every Goods, currency, box and guild supply with a name is one item', () => {
  const seen = new Set(items.flatMap((item) => item.name.key ?? []));
  for (const [name, field] of [['Goods', 'StringID'], ['Res', 'StringID'], ['Box', 'StringID'], ['UnionGoods', 'Name']]) {
    // Activity points (ItemType 9) are a counter on the task screen.
    for (const row of table(name)) if (row.ItemType !== 9) assert.ok(seen.has(row[field]) || inGame.has(row.ID), `${name} ${row.ID} is missing`);
  }
  assert.equal(new Set(items.map((item) => item.name.zh)).size, items.length, 'an item is listed twice');
  // Two items must not read the same in a translation (初级希望之种 was once named like 中级希望之种).
  for (const locale of LOCALES) {
    const names = [...inGame.values()].map((item) => item.name[locale]);
    assert.deepEqual(names.filter((name, index) => names.indexOf(name) !== index), [], locale);
  }
});

test('groups agree with the tables that spend the items', () => {
  const spent = (rows, field = 'DeductList') => new Set(table(rows).flatMap((row) => (row[field] ?? []).filter((cost) => cost.Type === 2).map((cost) => cost.ID)));
  const ids = (rows) => new Set(table(rows).map((row) => row.ID));
  const expected = [
    ['breakthrough', spent('HeroBreak')],
    ['ability', spent('HeroTalentLevel')],
    ['notes', spent('HeroStar')],
    ['echo', spent('SubCardBreak')],
    ['exp', new Set([...ids('EquipMaterial'), ...ids('SubCardMaterial'), ...table('Goods').filter((row) => row.ItemType === 3).map((row) => row.ID)])],
    ['gift', new Set(table('Goods').filter((row) => row.ItemType === 11).map((row) => row.ID))]
  ];
  for (const [category, group] of expected) {
    assert.ok(group.size, category);
    for (const id of group) assert.equal(inGame.get(id)?.category, category, `item ${id}`);
  }
});

test('one-time sources add up to the resource totals', () => {
  // Two readings of the same tables: per item here, per resource on /resource-totals.
  const totals = read('systems.json').resourceTotals;
  const sum = {};
  for (const category of totals.categories) for (const entry of category.items) for (const [key, num] of Object.entries(entry.amounts)) sum[key] = (sum[key] ?? 0) + num;
  const crystal = inGame.get(7).sources;
  const amount = (kind) => (crystal.find((group) => group.kind === kind)?.entries ?? []).reduce((total, entry) => total + (entry.num ?? 0), 0);
  const key = Object.keys(sum).find((name) => sum[name] === amount('once') + amount('stage'));
  assert.ok(key, `Scarlet Crystal: ${amount('once') + amount('stage')} is none of ${JSON.stringify(sum)}`);
});

test('every source and use has a label, and a page when it links to one', () => {
  for (const item of items) {
    for (const locale of LOCALES) assert.doesNotMatch(itemCategoryLabel(locale, item.category), /^itemCat\./);
    for (const side of ['sources', 'uses']) {
      for (const { kind, entries } of item[side]) {
        assert.doesNotMatch(itemGroupLabel('vi', side, kind), /^items\./, `${side} ${kind}`);
        assert.ok(entries.length, `${item.id} ${kind} is empty`);
        for (const entry of entries) {
          for (const locale of LOCALES) {
            const tile = itemEntryTile(locale, side, kind, entry);
            assert.ok(tile.title && tile.icon, `${item.id} ${side} ${kind} ${JSON.stringify(entry).slice(0, 80)}`);
            assert.doesNotMatch(`${tile.title} ${tile.subtitle} ${tile.amount}`, /undefined|NaN|\{|items\.|rt\./, `${item.id} ${kind}`);
          }
        }
      }
    }
  }
});

test('dismantled equipment gives its upgrade materials, and tasks give the activity points', () => {
  const waysOf = (id) => (inGame.get(id).sources.find((group) => group.kind === 'repeat')?.entries ?? []).map((entry) => entry.way);
  for (const { ID } of table('EquipMaterial')) assert.ok(waysOf(ID).includes('dismantle'), `item ${ID}`);
  assert.deepEqual([waysOf(390101), waysOf(390102)], [['daily'], ['weekly']]);
});

test('a dungeon counts every run by floor, and the first clears of its floors added up', () => {
  const stageById = new Map(read('stages.json').map((stage) => [stage.id, stage]));
  let checked = 0;
  for (const dungeon of read('systems.json').resDungeons) {
    for (const [kind, when] of [['dungeon', 'repeat'], ['stage', 'first']]) {
      const given = Map.groupBy(
        dungeon.stages.flatMap((floor) => stageById.get(floor.id).rewards[when].map((reward) => ({ floor: floor.index, ...reward }))),
        (reward) => reward.path
      );
      for (const [at, floors] of given) {
        const item = items.find((entry) => entry.path === at);
        if (!item) continue;
        const entries = item.sources.find((group) => group.kind === kind).entries.filter((entry) => entry.path === `/resource-dungeons#res-${dungeon.id}`);
        assert.equal(entries.length, 1, `${dungeon.id} ${at}`);
        const [entry] = entries;
        // "01–03, 05" names exactly the floors that give it.
        const order = dungeon.stages.map((floor) => floor.index);
        const named = entry.tag.split(', ').flatMap((run) => {
          const [from, to = from] = run.split('–');
          return order.slice(order.indexOf(from), order.indexOf(to) + 1);
        });
        assert.deepEqual(named, floors.map((floor) => floor.floor), `${dungeon.id} ${at}`);
        const sum = (values) => values.reduce((total, value) => total + value, 0);
        const [least, most] = [floors.map((floor) => floor.num), floors.map((floor) => floor.max ?? floor.num)];
        assert.deepEqual([entry.num, entry.max], kind === 'dungeon' ? [Math.min(...least), Math.max(...most)] : [sum(least), sum(most)], `${dungeon.id} ${at}`);
        const chances = floors.map((floor) => floor.chance ?? 1);
        assert.deepEqual([entry.chance, entry.chanceMax ?? entry.chance], [Math.min(...chances), Math.max(...chances)], `${dungeon.id} ${at}`);
        checked += 1;
      }
    }
  }
  assert.ok(checked > 10, `${checked} dungeon rewards checked`);
});

test('addresses of the two older item lists lead somewhere', () => {
  const redirects = read('redirects.json');
  const dump = json('source', 'ZeroERA_Items_Original_zh-Hans.json');
  for (const { id, type } of dump) assert.ok(redirects[`/items/itemdb-${id}-${type.toLowerCase()}`], `${id} ${type}`);
  assert.equal(redirects['/items/itemdb-1005-resource'], '/items/5');
  assert.equal(redirects['/source-items/goods-100001'], '/items/100001');
  assert.equal(redirects['/source-items/subcard-300101'], '/tidemarks/300101');
  assert.equal(redirects['/source-items/equip-601016'], '/equipment/601016');
  // Fewer than a dozen have no page of their own and go to the list.
  assert.ok(Object.values(redirects).filter((target) => target === '/items').length < 12);
});
