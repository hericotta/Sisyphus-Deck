import { assert, assertAtLeast, assertEqual, assertIncludes, assertNotIncludes } from '../lib/assert.mjs';
import { loadData } from '../lib/fixtures.mjs';
import { abyssSupports, abyssTowers } from './helpers.mjs';

async function birthdayText(page) {
  return page.evaluate(() => {
    const dt = [...document.querySelectorAll('#main-content dt')].find((el) =>
      /birthday|sinh nhật/i.test(el.textContent ?? '')
    );
    return dt?.nextElementSibling?.textContent?.trim() ?? '';
  });
}

export const presentationTests = [
  {
    id: 'PRES-001',
    name: 'Equipment position filter shows localized slot names with raw values preserved',
    suite: 'presentation',
    tags: ['regression', 'presentation', 'i18n'],
    severity: 'P1',
    preconditions: 'Equipment data includes positions 8-13.',
    steps: [
      'Open the page of an equipment set.',
      'Read the position filter pills.',
      'Assert the labels are localized slot names (never bare numbers) and the values remain 8-13.'
    ],
    expected: 'Position options display verified slot names (e.g. Headwear) while keeping the raw position id as value.',
    async run(ctx) {
      const equipment = ctx.fixtures.equipment;
      assert(equipment, 'No equipment fixture available');
      await ctx.goto(equipment.path);
      const options = await ctx.page
        .locator('main [data-equip-filters] input[type="radio"][name="equip-position"]')
        .evaluateAll((els) => els.map((el) => ({ value: el.value, text: (el.closest('label')?.textContent ?? '').trim() })));
      for (const option of options) {
        assert(option.text.length > 0, `Position option ${option.value} has empty label`);
        assert(!/^\d+$/.test(option.text), `Position option ${option.value} shows raw number "${option.text}"`);
      }
      assertEqual(
        options.map((option) => option.value).filter(Boolean).sort((a, b) => a - b).join(','),
        '8,9,10,11,12,13',
        'The position filter does not offer the raw positions 8-13'
      );
      assertIncludes(options.find((option) => option.value === '8').text, 'Headwear', 'Position 8 label is not the verified Headwear name');
      ctx.setActual(`Position options: ${options.map((o) => `${o.value || 'all'}=${o.text}`).join(', ')}.`);
    }
  },
  {
    id: 'PRES-002',
    name: 'Equipment detail renders suit attributes semantically without raw JSON',
    suite: 'presentation',
    tags: ['regression', 'presentation'],
    severity: 'P1',
    preconditions: 'Equipment 601016 has a suit with attr2/attr4 bonuses.',
    steps: [
      'Open /equipment/601016.',
      'Assert the page contains no raw JSON attribute dump.',
      'Assert suit bonuses render as localized attribute label + converted percent value.'
    ],
    expected: 'Suit bonuses show e.g. CRIT Rate: 15% (150 permille converted), never [{"Type":…}] JSON.',
    async run(ctx) {
      await ctx.goto('/equipment/601016');
      const text = await ctx.page.locator('#main-content').innerText();
      assertNotIncludes(text, '"Type"', 'Equipment detail leaks raw suit JSON');
      assertNotIncludes(text, '"Val"', 'Equipment detail leaks raw suit values');
      assertIncludes(text, 'ATK %: 15%', 'The 2-piece bonus is not named, or its permille value not converted');
      assertIncludes(text, 'CRIT Rate: 15%', 'The 4-piece bonus is not named, or its permille value not converted');
      assertIncludes(text, 'Headwear', 'Position chip does not show the verified slot name');
      ctx.setActual('Suit bonuses render as named attributes with converted values; no raw JSON present.');
    }
  },
  {
    id: 'PRES-003',
    name: 'Skill and talent rates display percent without the permille symbol',
    suite: 'presentation',
    tags: ['regression', 'presentation'],
    severity: 'P1',
    preconditions: 'Character 3001 has skills/talents with permille rates.',
    steps: [
      'Open /characters/3001 at its skills section.',
      'Assert the rendered main content contains no ‰ character.',
      'Assert percent-formatted rates are present.'
    ],
    expected: 'Permille rates are converted to % (value/10) and the ‰ symbol never reaches the UI.',
    async run(ctx) {
      await ctx.goto('/characters/3001#skills');
      await ctx.page.locator('#skills [data-skill-icon]').first().waitFor({ state: 'visible', timeout: 15000 });
      const text = await ctx.page.locator('#main-content').innerText();
      assertNotIncludes(text, '‰', 'Character detail still displays the permille symbol');
      assert(/%/.test(text), 'Character detail shows no percent-formatted rate');
      ctx.setActual('Character detail renders rates as percent with no permille symbol.');
    }
  },
  {
    id: 'PRES-004',
    name: 'Birthday formats month/day according to the active locale',
    suite: 'presentation',
    tags: ['regression', 'presentation', 'i18n'],
    severity: 'P2',
    preconditions: "The game's profile text of character 3001 gives February 20 as the birthday.",
    steps: [
      'Open /characters/3001 in English and read the birthday value.',
      'Switch to Vietnamese and read it again.',
      'Assert en shows February 20 and vi shows 20 tháng 2.'
    ],
    expected: 'The same month/day renders locale-ordered without inventing a year.',
    async run(ctx) {
      await ctx.goto('/characters/3001');
      const en = await birthdayText(ctx.page);
      assertEqual(en, 'February 20', `English birthday should be February 20, got "${en}"`);
      await ctx.goto('/api/locale/vi?redirect=/characters/3001');
      const vi = await birthdayText(ctx.page);
      assertEqual(vi, '20 tháng 2', `Vietnamese birthday should be 20 tháng 2, got "${vi}"`);
      ctx.setActual(`Birthday rendered as ${en} (en) and ${vi} (vi).`);
    }
  },
  {
    id: 'PRES-005',
    name: 'Story list does not expose internal source comments',
    suite: 'presentation',
    tags: ['regression', 'presentation', 'security'],
    severity: 'P1',
    preconditions: 'Story entries carry internal comment notes in normalized data.',
    steps: [
      'Open the story contents, the list of scripts and a script that carries such a note.',
      'Assert internal comment markers are absent from each page.'
    ],
    expected: 'Internal dev comments (e.g. affection-fix notes) are not rendered on the public story pages.',
    async run(ctx) {
      const script = loadData('story').find((entry) => JSON.stringify(entry).includes('affection-fix'));
      assert(script, 'No story entry carries an internal note any more; drop this case');
      for (const path of ['/story', '/story?kind=avg', script.path]) {
        await ctx.goto(path);
        const text = await ctx.page.locator('#main-content').innerText();
        assertNotIncludes(text, 'affection-fix', `${path} exposes an internal source comment`);
        assertNotIncludes(text, 'StringCn key', `${path} exposes an internal source comment`);
      }
      ctx.setActual(`The story contents, the list of scripts and ${script.path} render without internal comment notes.`);
    }
  },
  {
    id: 'PRES-006',
    name: 'Enemy detail uses semantic attribute labels and no raw tokens',
    suite: 'presentation',
    tags: ['regression', 'presentation'],
    severity: 'P1',
    preconditions: 'Enemy 1001 detail is available.',
    steps: [
      'Open /enemies/1001.',
      'Assert no raw field labels (AttrHp, HpRate) or raw textmap keys appear.'
    ],
    expected: 'Technical field names are replaced by localized attribute labels.',
    async run(ctx) {
      await ctx.goto('/enemies/1001');
      const text = await ctx.page.locator('#main-content').innerText();
      assertNotIncludes(text, 'AttrHp', 'Enemy detail still shows raw AttrHp label');
      assertNotIncludes(text, 'HpRate', 'Enemy detail still shows raw HpRate label');
      assertNotIncludes(text, 'MonsterCription', 'Enemy detail leaks a raw textmap key');
      ctx.setActual('Enemy detail uses localized labels and leaks no raw attribute tokens.');
    }
  },
  {
    id: 'PRES-008',
    name: 'Item group filter labels are localized while values stay raw',
    suite: 'presentation',
    tags: ['regression', 'presentation', 'i18n'],
    severity: 'P2',
    preconditions: 'The item dataset is built.',
    steps: [
      'Open /items and /items?tab=names.',
      'Read the group filter chips (radio inputs).',
      'Assert that there is one chip per group of the dataset and that no visible label is a raw group ID or message key.'
    ],
    expected: 'Item groups show localized names (e.g. Skill & Talent materials) while submitting raw group values.',
    async run(ctx) {
      const items = loadData('items') ?? [];
      const read = [];
      for (const [path, inGame] of [['/items', true], ['/items?tab=names', false]]) {
        await ctx.goto(path);
        const options = await ctx.page.locator('#main-content input[name="category"]').evaluateAll((els) =>
          els.map((el) => ({ value: el.value, text: (el.closest('label')?.textContent ?? '').trim() })).filter((option) => option.value)
        );
        const groups = new Set(items.filter((item) => item.inGame === inGame).map((item) => item.category));
        assertAtLeast(groups.size, 2, 'The item dataset has fewer than two groups');
        assertEqual(options.map((option) => option.value).sort().join(', '), [...groups].sort().join(', '), `${path} does not offer the groups of the dataset`);
        for (const { value, text } of options) {
          assert(text && text !== value && !text.includes('itemCat.'), `${path} shows the raw group "${value}" as "${text}"`);
        }
        read.push(`${path}: ${options.map((option) => option.text).join(', ')}`);
      }
      ctx.setActual(`Item groups localized; values preserved (${read.join('; ')}).`);
    }
  },
  {
    id: 'PRES-010',
    name: 'Search results expose no removed skill links or raw type tokens',
    suite: 'presentation',
    tags: ['regression', 'presentation'],
    severity: 'P1',
    preconditions: 'Search returns character results for Rydon while skill docs are hidden.',
    steps: [
      'Open /search?q=Rydon.',
      'Assert character results render, no /skills/ links appear, and no raw SkillType tokens appear.'
    ],
    expected: 'Search results never link to the removed skills section or expose internal SkillType enum tokens.',
    async run(ctx) {
      await ctx.goto('/search?q=Rydon');
      const text = await ctx.page.locator('#main-content').innerText();
      assertNotIncludes(text, 'SkillTypeAttack', 'Search results expose the raw SkillTypeAttack token');
      assertNotIncludes(text, 'SkillTypeHeal', 'Search results expose the raw SkillTypeHeal token');
      assertEqual(
        await ctx.page.locator('#main-content a[href*="/skills/"]').count(),
        0,
        'Search results still link to the removed skills section'
      );
      const results = ctx.page.locator('#main-content a[href*="/characters/"]');
      assert((await results.count()) >= 1, 'No search results rendered for Rydon');
      ctx.setActual('Search results render character hits without removed skills links or raw type tokens.');
    }
  },
  {
    id: 'PRES-011',
    name: 'Support buffs do not expose DataName identifiers',
    suite: 'presentation',
    tags: ['regression', 'presentation'],
    severity: 'P2',
    preconditions: 'An Abyss route with support buffs exists.',
    steps: [
      'Open the support effects of every Abyss route that has some.',
      'Assert no line is a bare DataName-style identifier and no "Buff #" fallback appears.'
    ],
    expected: 'Buff cards show names and descriptions only, never internal identifiers.',
    async run(ctx) {
      const towers = abyssTowers();
      assertAtLeast(towers.length, 1, 'No Abyss route has support buffs');
      let count = 0;
      for (const tower of towers) {
        const texts = await abyssSupports(ctx, tower.path);
        assertAtLeast(texts.length, 1, `${tower.path} lists no support buffs`);
        count += texts.length;
        assert(!texts.some((text) => text.includes('Buff #')), `${tower.path} exposes an internal-id fallback title`);
        const identifiers = texts
          .flatMap((text) => text.split('\n').map((line) => line.trim()))
          .filter((line) => /^[A-Za-z][A-Za-z0-9]*_[A-Za-z0-9_]+$/.test(line));
        assertEqual(identifiers.length, 0, `Buff cards expose DataName identifiers: ${identifiers.slice(0, 3).join(', ')}`);
      }
      ctx.setActual(`${count} support buff cards render without DataName identifiers or id fallbacks.`);
    }
  },
];
