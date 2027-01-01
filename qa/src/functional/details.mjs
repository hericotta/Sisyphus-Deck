import { assert, assertAtLeast, assertEqual, assertIncludes } from '../lib/assert.mjs';
import { loadData } from '../lib/fixtures.mjs';
import {
  exerciseSplashToggle,
  levelSlider,
  mainHeading,
  openLevelTable,
  rosterCards,
  setLevel,
  setRange
} from './helpers.mjs';

/** What a page says where the game has the texts of an entity but no stats yet (characters.noLevels). */
const NO_LEVELS = 'The game data has no level stats';

async function rangeMax(page, selector) {
  const max = await page.locator(selector).getAttribute('max');
  assert(max !== null && max !== '', `Range control ${selector} has no max attribute`);
  return max;
}

async function visibleRangeControl(page, selector) {
  const control = page.locator(selector);
  assert(await control.count() === 1, `Expected exactly one range control for ${selector}`);
  assert(await control.isVisible(), `Range control ${selector} is not visible`);
  return control;
}

/** Clicks every button of a drawing, last to first: each must become the only one pressed and
    change the text that explains it. Returns how many there are. */
async function exerciseChoices(page, buttons, detail, label) {
  const count = await page.locator(buttons).count();
  assertAtLeast(count, 2, `${label} has nothing to choose from`);
  let before = '';
  for (let index = count - 1; index >= 0; index -= 1) {
    const button = page.locator(buttons).nth(index);
    await button.click();
    assertEqual(await button.getAttribute('aria-pressed'), 'true', `Choice ${index + 1} of ${label} does not open`);
    assertEqual(await page.locator(`${buttons}[aria-pressed="true"]`).count(), 1, `${label} has more than one open choice`);
    const text = (await page.locator(detail).innerText()).trim();
    assert(text.length > 0, `Choice ${index + 1} of ${label} explains nothing`);
    if (buttons === '.shard') assert(text !== before, `Choice ${index + 1} of ${label} shows the text of the one before`);
    before = text;
  }
  return count;
}

/** Moves the level slider from 1 to the last level, and asserts the stats follow it. */
async function exerciseLevels(page, label) {
  const slider = levelSlider(page);
  assertEqual(await slider.count(), 1, `${label} has no single level slider`);
  assert(await slider.isVisible(), `The level slider of ${label} is not visible`);
  const max = Number(await slider.getAttribute('max'));
  assertAtLeast(max, 2, `The level slider of ${label} has no levels to choose from`);
  const first = await setLevel(page, 1);
  const last = await setLevel(page, max);
  assertAtLeast(Object.keys(first).length, 3, `${label} lists too few stats at level 1`);
  assertEqual(Object.keys(last).join(', '), Object.keys(first).join(', '), `${label} lists other stats at level ${max}`);
  const changed = Object.keys(first).filter((stat) => first[stat] !== last[stat]);
  for (const stat of ['HP', 'ATK', 'DEF']) {
    assert(changed.includes(stat), `${stat} of ${label} is ${first[stat]} at level 1 and ${last[stat]} at level ${max}`);
  }
  return { max, first, last, changed };
}

/** Moves the skill level of both skills from 1 to max; the numbers of the text have to follow, and nothing else. */
async function exerciseSkillLevels(page) {
  const seen = [];
  for (const node of await page.locator('.talent-node-core').all()) {
    await node.click();
    const slider = page.locator('#talent-detail input[type="range"]');
    const text = page.locator('#talent-detail p.whitespace-pre-wrap');
    const max = Number(await slider.getAttribute('max'));
    assertAtLeast(max, 2, 'A skill has no levels to choose from');
    const read = async (level) => {
      await slider.fill(String(level));
      return { text: await text.innerText(), numbers: await text.locator('.skill-number').allInnerTexts() };
    };
    const first = await read(1);
    const last = await read(max);
    assertAtLeast(first.numbers.length, 1, 'No number of the skill grows with its level');
    first.numbers.forEach((number, i) => {
      assert(parseFloat(last.numbers[i]) > parseFloat(number), `A number of the skill is ${number} at level 1 and ${last.numbers[i]} at level ${max}`);
    });
    const words = (entry) => entry.text.replace(/[\d.]+/g, '#');
    assertEqual(words(last), words(first), 'The words of the skill change with its level');
    seen.push(`${first.numbers.join(', ')} -> ${last.numbers.join(', ')}`);
  }
  return seen;
}

/** Paths of the links in a section of a detail page, in page order. */
async function sectionLinks(page, section) {
  return page.locator(`main ${section} a[href]`).evaluateAll((links) => links.map((link) => link.getAttribute('href')));
}

async function assertNoTechnicalExposure(page, label) {
  const text = await page.locator('#main-content').innerText();
  for (const pattern of [
    /\braw JSON\b/i,
    /\bprovenance\b/i,
    /\bsource key\b/i,
    /\bcomposite key\b/i,
    /\bdataName\b/i,
    /\bID\s+\d{3,}\b/
  ]) {
    assert(!pattern.test(text), `${label} exposes technical metadata matching ${pattern}`);
  }
  assertEqual(
    await page.locator('main details pre').count(),
    0,
    `${label} exposes a raw JSON/pre block inside a details element`
  );
  return text;
}

export const detailTests = [
  {
    id: 'DET-001',
    name: 'Character detail exposes skills, talents, Reconstruction and level controls that update in place',
    suite: 'details',
    tags: ['regression', 'smoke'],
    severity: 'P1',
    preconditions: 'A character detail fixture exists and has level, talent and Reconstruction data.',
    steps: [
      'Open the first character detail page and assert H1 and the bar of sections.',
      'Assert the 44px skill icon, open every shard of the Reconstruction and every node of the talent tree.',
      'Move the level of the Normal Attack and the Skill from 1 to max and assert the numbers of their texts follow.',
      'Move the level from 1 to max, assert the stats follow, and open the table of every level.',
      'Toggle splash art mode when both asset forms exist.'
    ],
    expected: 'What the shards, the nodes and the level control select updates in place.',
    async run(ctx) {
      const character = ctx.fixtures.character;
      assert(character, 'No character fixture available');
      await ctx.goto(character.path);
      const heading = await mainHeading(ctx.page);
      assert(heading.length > 0, 'Character detail H1 is empty');
      assert(await ctx.page.locator('main nav.detail-tabs').isVisible(), 'The bar of sections is not visible');

      const skillIcon = ctx.page.locator('#skills [data-skill-icon]').first();
      await skillIcon.waitFor({ state: 'visible', timeout: 15000 });
      const iconBox = await skillIcon.boundingBox();
      assertEqual(Math.round(iconBox?.width ?? 0), 44, 'Skill icon width is not 44px');
      assertEqual(Math.round(iconBox?.height ?? 0), 44, 'Skill icon height is not 44px');

      const tiers = await exerciseChoices(ctx.page, '.shard', '#shard-detail', 'The Reconstruction');
      const nodes = await exerciseChoices(ctx.page, '.talent-node', '#talent-detail', 'The talent tree');
      assertEqual(nodes, 14, 'The tree does not hold 2 skills, 2 major and 10 minor talents');
      assertEqual(tiers, 6, 'The shards are not the Ultimate and its 5 Reconstruction tiers');

      const skills = await exerciseSkillLevels(ctx.page);
      assertEqual(skills.length, 2, 'The tree does not hold the Normal Attack and the Skill');

      const { max, first, last } = await exerciseLevels(ctx.page, heading);
      const rows = await openLevelTable(ctx.page);
      assertEqual(rows, max, `The level table lists ${rows} of ${max} levels`);

      if (await ctx.page.locator('[data-splash-toggle]').count()) await exerciseSplashToggle(ctx.page);
      ctx.setActual(
        `Character ${heading} rendered; ${tiers} shards and ${nodes} talent nodes opened; skills ${skills.join(' and ')}; HP ${first.HP} at level 1 -> ${last.HP} at level ${max}; the level table lists ${rows} levels.`
      );
    }
  },
  {
    id: 'DET-002',
    name: 'Equipment detail renders game metadata without raw JSON or provenance',
    suite: 'details',
    tags: ['regression'],
    severity: 'P2',
    preconditions: 'An equipment detail fixture exists.',
    steps: [
      'Open the first equipment detail page.',
      'Assert H1, position/max-level metadata and breadcrumb.',
      'Assert no raw JSON, provenance or source-key content is exposed.'
    ],
    expected: 'Equipment detail exposes useful game metadata and a working breadcrumb without technical source data.',
    async run(ctx) {
      const equipment = ctx.fixtures.equipment;
      assert(equipment, 'No equipment fixture available');
      await ctx.goto(equipment.path);
      const heading = await mainHeading(ctx.page);
      assert(heading.length > 0, 'Equipment detail H1 is empty');
      const text = await assertNoTechnicalExposure(ctx.page, 'Equipment detail');
      assertIncludes(text, 'Position', 'Equipment detail is missing position metadata');
      assertIncludes(text, 'Max level', 'Equipment detail is missing max level metadata');
      const breadcrumb = ctx.page.locator('main nav a[href="/equipment"]').first();
      assert(await breadcrumb.isVisible(), 'Equipment breadcrumb is missing');
      ctx.setActual(`Equipment ${heading} rendered with game metadata and breadcrumb; no raw JSON/provenance exposed.`);
    }
  },
  {
    id: 'DET-003',
    name: 'Item detail lists the sources and uses of the dataset without raw JSON or identity metadata',
    suite: 'details',
    tags: ['regression'],
    severity: 'P2',
    preconditions: 'The item dataset has an item with sources and uses and a name the game does not use yet.',
    steps: [
      'Open the first item with sources and uses and assert H1 and the public presentation.',
      'Assert that every source and use group is shown and its links are those of the dataset.',
      'Open an unused name and assert that neither section is shown.'
    ],
    expected: 'Item detail shows its identity, where it comes from and what it is for, without technical metadata.',
    async run(ctx) {
      const items = loadData('items') ?? [];
      const linked = items.find((item) => item.sources.length && item.uses.length);
      const unused = items.find((item) => !item.inGame && !item.uses.length);
      assert(linked && unused, 'The dataset lacks an item with sources and uses or an unused name');

      await ctx.goto(linked.path);
      const heading = await mainHeading(ctx.page);
      assert(heading.length > 0, 'Item detail H1 is empty');
      await assertNoTechnicalExposure(ctx.page, 'Item detail');
      let links = 0;
      for (const side of ['sources', 'uses']) {
        assertEqual(await ctx.page.locator(`main #${side} h3`).count(), linked[side].length, `${heading} shows another number of ${side} groups`);
        const shown = await ctx.page.locator(`main #${side} a.link-tile`).evaluateAll((entries) => entries.map((entry) => entry.getAttribute('href')));
        const known = new Set(linked[side].flatMap((group) => group.entries.map((entry) => entry.path)));
        assertEqual(shown.filter((href) => !known.has(href)).join(', '), '', `${heading} links pages that are no ${side} in the dataset`);
        assertAtLeast(shown.length, 1, `${heading} links none of its ${side}`);
        links += shown.length;
      }

      await ctx.goto(unused.path);
      const plainHeading = await mainHeading(ctx.page);
      assert(plainHeading.length > 0, 'Item detail H1 is empty');
      await assertNoTechnicalExposure(ctx.page, 'Item detail');
      assertEqual(await ctx.page.locator('main :is(#sources, #uses)').count(), 0, `${plainHeading} shows sources or uses though the game does not use it`);
      ctx.setActual(`Item ${heading} links ${links} sources and uses; ${plainHeading} is unused and shows neither; no technical metadata exposed.`);
    }
  },
  {
    id: 'DET-004',
    name: 'Enemy detail renders the growth control, its stages and what it drops',
    suite: 'details',
    tags: ['regression'],
    severity: 'P2',
    preconditions: 'An enemy detail fixture exists.',
    steps: [
      'Open an enemy that appears in stages and assert the H1.',
      'Move the level from 1 to max and assert the stats follow.',
      'Assert the stage links are those of the dataset, and that it drops nothing.',
      'Open an enemy with drops and assert the links and amounts are those of the dataset.'
    ],
    expected: 'Enemy detail exposes growth data, its stages and its own drops.',
    async run(ctx) {
      // The enemies of stages drop nothing themselves: the stage pays. Those of field battles do.
      const enemies = loadData('enemies') ?? [];
      const enemy = enemies.find((entry) => entry.stages.length && !entry.drops.length);
      const dropper = enemies.find((entry) => entry.drops.some((drop) => drop.max));
      assert(enemy && dropper, 'The dataset has no enemy with stages, or none with drops that grow');
      await ctx.goto(enemy.path);
      const heading = await mainHeading(ctx.page);
      assert(heading.length > 0, 'Enemy detail H1 is empty');
      const { max, first, last } = await exerciseLevels(ctx.page, heading);
      assertEqual(max, enemy.levels.length, `The slider offers ${max} of ${enemy.levels.length} levels`);
      const stages = await sectionLinks(ctx.page, '#stages');
      assertEqual(stages.join(', '), enemy.stages.map((stage) => stage.path).join(', '), 'The stage links are not those of the dataset');
      assertEqual(await ctx.page.locator('#drops').count(), 0, 'An enemy without drops shows a drop section');

      await ctx.goto(dropper.path);
      const drops = await ctx.page.locator('main #drops a[href]').evaluateAll((links) =>
        links.map((link) => ({ path: link.getAttribute('href'), text: link.textContent.replace(/[\s,.]+/g, '') }))
      );
      assertEqual(drops.map((drop) => drop.path).join(', '), dropper.drops.map((drop) => drop.path).join(', '), 'The drop links are not those of the dataset');
      for (const [index, { num, max: most }] of dropper.drops.entries()) {
        const amount = `×${most ? `${num}–${most}` : num}`;
        assert(drops[index].text.includes(amount), `${drops[index].path} shows "${drops[index].text}" instead of ${amount}`);
      }
      ctx.setActual(
        `Enemy ${heading} rendered; HP ${first.HP} at level 1 -> ${last.HP} at level ${max}; stage links=${stages.length}; ${dropper.path} lists ${drops.length} drops with their amounts.`
      );
    }
  },
  {
    id: 'DET-005',
    name: 'Story detail renders narrative text and hero links without raw JSON',
    suite: 'details',
    tags: ['regression'],
    severity: 'P1',
    preconditions: 'A story detail fixture exists.',
    steps: [
      'Open the first story detail page.',
      'Assert H1 and narrative content.',
      'Assert no raw JSON or source metadata, and note hero links.'
    ],
    expected: 'A story entry displays its narrative content and linked heroes without technical metadata.',
    async run(ctx) {
      const entry = ctx.fixtures.story;
      assert(entry, 'No story fixture available');
      await ctx.goto(entry.path);
      const heading = await mainHeading(ctx.page);
      assert(heading.length > 0, 'Story detail H1 is empty');
      const text = await assertNoTechnicalExposure(ctx.page, 'Story detail');
      assert(text.trim().length > 100, 'Story detail content is unexpectedly short');
      const heroLinks = await ctx.page.locator('main a[href^="/characters/"]').count();
      ctx.note('Hero links', String(heroLinks));
      ctx.setActual(`Story ${heading} rendered with narrative text; no raw JSON/source metadata exposed; hero links=${heroLinks}.`);
    }
  },
  {
    id: 'DET-006',
    name: 'Tidemark detail keeps equipment and level controls and has no ascension control',
    suite: 'details',
    tags: ['regression'],
    severity: 'P1',
    preconditions: 'A tidemark detail fixture exists.',
    steps: [
      'Open the first tidemark detail page.',
      'Move the equipment tier to max and assert the effect text follows.',
      'Move the character level from 1 to max and assert the stats, percentages included, follow.',
      'Assert #tide-break does not exist and the stats carry no character breakthrough data.'
    ],
    expected: 'Tidemark controls update the equipment effect and the stats, while the ascension slider is gone.',
    async run(ctx) {
      const tidemark = ctx.fixtures.tidemark;
      assert(tidemark, 'No tidemark fixture available');
      await ctx.goto(tidemark.path);
      const heading = await mainHeading(ctx.page);
      assert(heading.length > 0, 'Tidemark detail H1 is empty');

      await visibleRangeControl(ctx.page, '#equip-tier');
      const tierMax = await rangeMax(ctx.page, '#equip-tier');
      const effect = ctx.page.locator('#equip-effect');
      await setRange(ctx.page, '#equip-tier', 0);
      const effectAt0 = await effect.innerText();
      await setRange(ctx.page, '#equip-tier', tierMax);
      assert((await effect.innerText()) !== effectAt0, `The equipment effect did not follow the tier from 0 to ${tierMax}`);

      const { max, first, last, changed } = await exerciseLevels(ctx.page, heading);
      const percents = Object.keys(first).filter((stat) => first[stat].endsWith('%') || last[stat].endsWith('%'));
      assertAtLeast(percents.length, 1, 'Expected percentage stats for this Tidemark');
      assert(percents.some((stat) => changed.includes(stat)), `No percentage stat follows the level: ${percents.join(', ')}`);

      assertEqual(await ctx.page.locator('#tide-break').count(), 0, 'Ascension slider still rendered');
      const breakthrough = Object.keys(last).filter((stat) => /Breakthrough|Ascension/i.test(stat));
      assertEqual(breakthrough.length, 0, `Character breakthrough data still rendered in Tidemark stats: ${breakthrough.join(', ')}`);
      ctx.setActual(
        `Tidemark ${heading}: equipment tier 0-${tierMax}; ${percents.map((stat) => `${stat} ${first[stat]} -> ${last[stat]}`).join(', ')} from level 1 to ${max}; no breakthrough data.`
      );
    }
  },
  {
    id: 'DET-014',
    // Visits all 25 entries; the default 90s per-test budget is too small.
    timeoutMs: 240000,
    name: 'Every Tidemark detail page shares the refactored profile contract',
    suite: 'details',
    tags: ['regression', 'completeness'],
    severity: 'P1',
    preconditions: 'The tidemark list and all tidemark detail entries are available.',
    steps: [
      'Open /tidemarks and collect every tidemark detail link, upcoming ones apart.',
      'Visit each detail page.',
      'Assert linked-character link, level slider with stats, equipment effect and story sections.',
      'Assert that a Tidemark only the text map has says that it has no stats, and shows no empty slider or story.',
      'Assert no ascension slider and no level/talent count badges.',
      'Open every upcoming Tidemark and assert it renders its own page.'
    ],
    expected: 'All Tidemark detail entries share the same layout, and upcoming ones have a page too.',
    async run(ctx) {
      const hrefsOf = (links) => links.evaluateAll((items) => [...new Set(items.map((item) => item.getAttribute('href')))]);
      await ctx.goto('/tidemarks');
      const hrefs = await hrefsOf(rosterCards(ctx.page, '/tidemarks/'));
      const upcoming = await hrefsOf(ctx.page.locator('main [data-upcoming-list] a[href^="/tidemarks/"]'));
      const expected = ctx.fixtures.dataPresent.tidemarks;
      assertEqual(hrefs.length, expected, `Expected ${expected} tidemark detail links, found ${hrefs.length}`);
      const expectedUpcoming = (loadData('upcoming')?.tidemarks ?? []).length;
      assertEqual(upcoming.length, expectedUpcoming, `Expected ${expectedUpcoming} upcoming tidemarks, found ${upcoming.length}`);
      const pathsOf = (keep) => new Set(loadData('tidemarks').filter(keep).map((tidemark) => tidemark.path));
      const withoutLevels = pathsOf((tidemark) => !tidemark.levels.length);
      const withoutStory = pathsOf((tidemark) => !tidemark.story.zh);
      for (const href of hrefs) {
        await ctx.goto(href);
        const page = ctx.page;
        const heading = await mainHeading(page);
        assert(heading.length > 0, `${href} has an empty H1`);
        const header = page.locator('main [data-detail-header]');
        assertEqual(await header.locator('a[href^="/characters/"]').count(), 1, `${href} lost the linked-character link`);
        if (withoutLevels.has(href)) {
          assertEqual(await levelSlider(page).count(), 0, `${href} shows a level slider without stats`);
          assertIncludes(await page.locator('main').innerText(), NO_LEVELS, `${href} does not say that it has no stats`);
        } else {
          assertEqual(await levelSlider(page).count(), 1, `${href} lacks the level slider`);
          assertAtLeast(await levelSlider(page).locator('xpath=following-sibling::dl[1]/div').count(), 3, `${href} lists too few stats`);
        }
        assertEqual(await page.locator('main #equip-effect #equip-tier').count(), 1, `${href} lacks the equipment effect section`);
        assertEqual(await page.locator('#tide-break').count(), 0, `${href} still renders the ascension slider`);
        const story = page.locator('main #story .story-body');
        if (withoutStory.has(href)) {
          assertEqual(await story.count(), 0, `${href} shows a story section without a story`);
        } else {
          assertEqual(await story.count(), 1, `${href} lacks the story section`);
          assert((await story.innerText()).trim().length > 0, `${href} has an empty story`);
        }
        assert(!/\d+\s+(levels|talents)/i.test(await header.innerText()), `${href} still shows level/talent count badges`);
      }
      for (const href of upcoming) {
        const response = await ctx.goto(href);
        assertEqual(response?.status(), 200, `${href} returned ${response?.status()}`);
        assert((await mainHeading(ctx.page)).length > 0, `${href} has an empty H1`);
      }
      ctx.setActual(
        `Checked all ${hrefs.length} tidemark detail pages and ${upcoming.length} upcoming ones: shared layout, no ascension UI.`
      );
    }
  },
  {
    id: 'DET-007',
    name: 'Stage detail renders game metadata without raw data or technical identifiers',
    suite: 'details',
    tags: ['regression'],
    severity: 'P2',
    preconditions: 'A stage detail fixture exists.',
    steps: [
      'Open the first stage, one that gives player EXP and a dungeon floor.',
      'Assert the H1, and that every number of the dataset is shown: time limit, cost, coins and EXP.',
      'Assert the reward links are those of the dataset, first clear before every run.',
      'Assert no raw data, prefab/icon or internal identifier blocks.'
    ],
    expected: 'Stage detail renders the stage identity, stats, rewards and relationship sections without technical metadata.',
    async run(ctx) {
      const stages = loadData('stages') ?? [];
      const samples = [ctx.fixtures.stage, stages.find((stage) => stage.playerExp), stages.find((stage) => stage.rewards.repeat.length)];
      assert(samples.every(Boolean), 'No stage with player EXP, or none with rewards on every run');
      const seen = [];
      for (const stage of samples) {
        await ctx.goto(stage.path);
        assert((await mainHeading(ctx.page)).length > 0, `${stage.path} has an empty H1`);
        const text = await assertNoTechnicalExposure(ctx.page, `Stage ${stage.id}`);
        assert(!/\bPrefab\b/i.test(text), `${stage.path} exposes prefab metadata`);
        const facts = await ctx.page.locator('#overview dl > div').evaluateAll((entries) =>
          entries.map((entry) => entry.querySelector('dd')?.textContent.replace(/[\s,.]+/g, '') ?? '')
        );
        for (const [name, number] of [['time limit', stage.limitTime], ['cost', stage.cost?.num], ['coins', stage.cree?.num], ['player EXP', stage.playerExp]]) {
          if (number) assert(facts.some((fact) => fact.replace(/\D+$/, '') === String(number)), `${stage.path} does not show its ${name} of ${number}`);
        }
        const rewards = [...stage.rewards.first, ...stage.rewards.repeat].map((reward) => reward.path);
        assertEqual((await sectionLinks(ctx.page, '#rewards')).join(', '), rewards.join(', '), `The rewards of ${stage.path} are not those of the dataset`);
        seen.push(`${stage.path} (${facts.length} facts, ${rewards.length} rewards)`);
      }
      ctx.setActual(`${seen.join(', ')}; no raw data or technical identifiers exposed.`);
    }
  },
  {
    id: 'DET-008',
    name: 'Addresses of the older item lists lead to the item page',
    suite: 'details',
    tags: ['regression'],
    severity: 'P2',
    preconditions: 'Item data is built.',
    steps: ['Open an address of each older item list.', 'Assert the address of the item page and its H1.'],
    expected: 'Old addresses redirect to the page that shows the item now.',
    async run(ctx) {
      for (const [from, to] of [['/source-items/goods-100001', '/items/100001'], ['/items/itemdb-200001-material', '/items/200001']]) {
        await ctx.goto(from);
        assertEqual(new URL(ctx.page.url()).pathname, to, `${from} led somewhere else`);
        assert((await mainHeading(ctx.page)).length > 0, `${to} has an empty H1`);
      }
      ctx.setActual('Both old addresses opened the item page.');
    }
  },
  {
    id: 'DET-010',
    name: 'Public entity detail pages do not expose raw JSON or technical source metadata',
    suite: 'details',
    tags: ['regression', 'security'],
    severity: 'P1',
    preconditions: 'Normalized data and detail fixtures exist.',
    steps: [
      'Open each representative public detail page.',
      'Assert no raw JSON/pre block inside details.',
      'Assert no provenance, source key, dataName, composite key or internal ID chip is visible.'
    ],
    expected: 'Public entity details stay user-facing while the API and admin keep access to underlying data.',
    async run(ctx) {
      const entities = [
        ['character', ctx.fixtures.character],
        ['equipment', ctx.fixtures.equipment],
        ['item', ctx.fixtures.item],
        ['enemy', ctx.fixtures.enemy],
        ['story', ctx.fixtures.story],
        ['tidemark', ctx.fixtures.tidemark],
        ['stage', ctx.fixtures.stage]
      ];
      const checked = [];
      for (const [label, entity] of entities) {
        if (!entity?.path) continue;
        await ctx.goto(entity.path);
        await mainHeading(ctx.page);
        await assertNoTechnicalExposure(ctx.page, `${label} detail`);
        checked.push(label);
      }
      assertAtLeast(checked.length, 6, `Expected at least 6 detail fixtures, checked ${checked.length}`);
      ctx.setActual(`Checked ${checked.join(', ')} for raw JSON and technical metadata exposure.`);
    }
  },
  {
    id: 'DET-011',
    name: 'Character detail section bar is an accessible landmark that keyboard users can operate',
    suite: 'details',
    tags: ['regression', 'accessibility'],
    severity: 'P1',
    preconditions: 'A character detail fixture exists.',
    steps: [
      'Open the character detail page and locate the bar of sections.',
      'Assert it is a named navigation landmark whose links all lead to a section of the page with its own heading.',
      'Assert exactly one link is marked as current.',
      'Focus another link, press Enter, and assert the mark, the address and the view move to that section.'
    ],
    expected: 'The section bar is a named landmark of in-page links with one current section, and works with the keyboard.',
    async run(ctx) {
      const character = ctx.fixtures.character;
      assert(character, 'No character fixture available');
      await ctx.goto(character.path);
      const page = ctx.page;
      const bar = page.getByRole('navigation', { name: 'Sections', exact: true });
      await bar.waitFor({ state: 'visible', timeout: 15000 });
      // Smaller screens get the links of the four parts instead (RSP-006).
      const ids = await bar.locator('a:visible').evaluateAll((links) => links.map((link) => link.getAttribute('href') ?? ''));
      assertAtLeast(ids.length, 3, 'The bar has fewer than three sections');
      assert(ids.every((id) => /^#[a-z-]+$/.test(id)), `The bar has links that leave the page: ${ids.join(', ')}`);
      for (const id of ids) {
        assertEqual(await page.locator(`main section${id}`).count(), 1, `The section ${id} does not exist`);
        assertAtLeast(await page.locator(`main section${id} h2`).count(), 1, `The section ${id} has no heading`);
      }
      const current = bar.locator('a[aria-current="true"]:visible');
      await current.first().waitFor({ state: 'attached', timeout: 15000 });
      assertEqual(await current.count(), 1, 'Expected exactly one current section');

      const target = ids.at(-1);
      const link = bar.locator(`a[href="${target}"]:visible`);
      await link.focus();
      assert(await link.evaluate((element) => element === document.activeElement), `The link ${target} cannot be focused`);
      await page.keyboard.press('Enter');
      await page.waitForFunction((hash) => location.hash === hash, target, { timeout: 15000 });
      await page.waitForFunction(
        (hash) => {
          const rect = document.querySelector(hash)?.getBoundingClientRect();
          return Boolean(rect) && rect.top < innerHeight && rect.bottom > 0;
        },
        target,
        { timeout: 15000 }
      );
      await page.waitForTimeout(300);
      assertEqual(await current.count(), 1, 'Keyboard navigation left zero or several current sections');
      assertEqual(await current.getAttribute('href'), target, 'The current mark did not follow the keyboard');
      ctx.setActual(`The bar has ${ids.length} sections; Enter on ${target} moved the current mark, the address and the view there.`);
    }
  },
  {
    id: 'DET-012',
    name: 'Entity detail breadcrumbs share one landmark and current-page semantics',
    suite: 'details',
    tags: ['regression', 'accessibility'],
    severity: 'P2',
    preconditions: 'A detail fixture of each kind exists.',
    steps: [
      'Open the detail page of each kind of entity.',
      'Assert one breadcrumb landmark.',
      'Assert exactly one aria-current page item and at least one back link.'
    ],
    expected: 'Detail pages use the shared breadcrumb primitive with consistent landmark and current-page semantics.',
    async run(ctx) {
      const kinds = ['character', 'tidemark', 'equipment', 'item', 'enemy', 'stage', 'story'];
      for (const label of kinds) {
        const entity = ctx.fixtures[label];
        assert(entity, `No ${label} fixture available`);
        await ctx.goto(entity.path);
        const breadcrumb = ctx.page.locator('nav[aria-label="Breadcrumb"]');
        assertEqual(await breadcrumb.count(), 1, `${label} detail has no single breadcrumb landmark`);
        assert(await breadcrumb.first().isVisible(), `${label} breadcrumb is not visible`);
        assertEqual(
          await breadcrumb.locator('[aria-current="page"]').count(),
          1,
          `${label} breadcrumb does not expose exactly one current page`
        );
        assertAtLeast(await breadcrumb.locator('a[href]').count(), 1, `${label} breadcrumb has no back link`);
      }
      ctx.setActual(`Detail breadcrumbs expose one landmark, one current page and a back link on ${kinds.join(', ')} pages.`);
    }
  },
  {
    id: 'DET-013',
    name: 'Entity detail headers share one hierarchy and one H1',
    suite: 'details',
    tags: ['regression', 'accessibility'],
    severity: 'P2',
    preconditions: 'Equipment and story detail fixtures exist.',
    steps: [
      'Open each representative entity detail page.',
      'Assert exactly one shared detail header.',
      'Assert the header owns the only H1 and at least one identity chip where applicable.'
    ],
    expected: 'Detail headers use the shared hierarchy without duplicate H1s or stray header markup.',
    async run(ctx) {
      const entities = [
        ['equipment', ctx.fixtures.equipment, true],
        ['story', ctx.fixtures.story, false]
      ];
      for (const [label, entity, expectChip] of entities) {
        assert(entity, `No ${label} fixture available`);
        await ctx.goto(entity.path);
        const header = ctx.page.locator('[data-detail-header]');
        assertEqual(await header.count(), 1, `${label} detail does not expose exactly one shared header`);
        assertEqual(await ctx.page.locator('h1').count(), 1, `${label} detail has more than one H1`);
        assertEqual(await header.locator('h1').count(), 1, `${label} header does not own the H1`);
        assert(await header.locator('h1').first().isVisible(), `${label} header H1 is not visible`);
        if (expectChip) {
          assertAtLeast(await header.locator('.chip').count(), 1, `${label} header exposes no identity chip`);
        }
      }
      ctx.setActual('Equipment and story detail headers each expose one shared header and one H1.');
    }
  },
  {
    id: 'DET-009',
    name: 'Invalid character detail ID returns a 404 page',
    suite: 'details',
    tags: ['regression'],
    severity: 'P2',
    preconditions: 'The application is running.',
    steps: [
      'Open /characters/999999999.',
      'Assert HTTP 404 and a rendered error page.'
    ],
    expected: 'Unknown detail IDs return 404 rather than an empty or crashed page.',
    async run(ctx) {
      const response = await ctx.goto('/characters/999999999');
      assertEqual(response?.status(), 404, `Expected HTTP 404, got ${response?.status()}`);
      const heading = await mainHeading(ctx.page);
      assert(heading.length > 0, 'Invalid character detail H1 is empty');
      const text = await ctx.page.locator('#main-content').innerText();
      assertIncludes(text, '404', 'Invalid detail page does not display 404');
      ctx.setActual(`Invalid character ID returned HTTP 404 with H1 "${heading}".`);
    }
  },
  {
    id: 'DET-015',
    name: 'Splash art toggle switches, persists and keeps layout stable',
    suite: 'details',
    tags: ['regression', 'assets'],
    severity: 'P2',
    preconditions: 'AXE (character 5006), Tidemark 500601 and Tidemark 501001 all have both animated and still splash art; 501001 takes its landscape pair from the spine render (no table row).',
    steps: [
      'Open /characters/5006 and assert the splash mode toggle exists.',
      'Switch mode and back, checking src, data-splash-mode, localStorage and the image bounding box.',
      'Repeat on /tidemarks/500601.',
      'Repeat on /tidemarks/501001, whose landscape pair is rendered from the spine.'
    ],
    expected: 'The toggle appears whenever both forms exist, switches instantly without layout shift and persists the preference.',
    async run(ctx) {
      await ctx.goto('/characters/5006');
      const character = await exerciseSplashToggle(ctx.page);
      await ctx.goto('/tidemarks/500601');
      const tidemark = await exerciseSplashToggle(ctx.page);
      await ctx.goto('/tidemarks/501001');
      const rendered = await exerciseSplashToggle(ctx.page);
      ctx.setActual(
        `Character switched ${character.initial} -> ${character.toggled}; Tidemark switched ${tidemark.initial} -> ${tidemark.toggled}; rendered Tidemark switched ${rendered.initial} -> ${rendered.toggled}.`
      );
    }
  },
  {
    id: 'DET-016',
    name: 'A character only the text map has shows the same sections, and says what the game lacks',
    suite: 'details',
    tags: ['regression', 'completeness'],
    severity: 'P2',
    preconditions: 'The characters dataset has characters without levels.',
    steps: [
      'Open every character without levels.',
      'Open every shard of the Reconstruction and every node of the talent tree.',
      'Assert that no level slider is shown and that the page says why.'
    ],
    expected: 'The page has the shards and the talent tree of every other character, and no empty level control.',
    async run(ctx) {
      const characters = loadData('characters').filter((character) => !character.levels.length);
      assertAtLeast(characters.length, 1, 'No character without levels in the dataset');
      const seen = [];
      for (const { path } of characters) {
        const response = await ctx.goto(path);
        assertEqual(response?.status(), 200, `${path} returned ${response?.status()}`);
        const heading = await mainHeading(ctx.page);
        assertEqual(await exerciseChoices(ctx.page, '.shard', '#shard-detail', `The Reconstruction of ${heading}`), 6, `${heading} lacks shards`);
        const nodes = await exerciseChoices(ctx.page, '.talent-node', '#talent-detail', `The talent tree of ${heading}`);
        assertEqual(await levelSlider(ctx.page).count(), 0, `${heading} shows a level slider without stats`);
        assertIncludes(await ctx.page.locator('main').innerText(), NO_LEVELS, `${heading} does not say that there are no stats`);
        seen.push(`${heading} (${nodes} nodes)`);
      }
      ctx.setActual(`${seen.join(', ')}: 6 shards each, every node opened, no level slider.`);
    }
  },
  {
    id: 'DET-017',
    name: 'The formation bonus leads to its topic of the guide, and an outfit and its Tidemark to each other',
    suite: 'details',
    tags: ['regression', 'navigation'],
    severity: 'P2',
    preconditions: 'Fang (5002, Defense 5★) has a formation bonus and an outfit that comes with Tidemark 500201; Sacador (5003, Support) has no bonus.',
    steps: [
      'Open /characters/5002, read the formation bonus and follow it.',
      'Assert that the topic of the guide is open and names the same bonus.',
      'Open /characters/5003 and assert that no bonus is shown.',
      'Open /tidemarks/500201, follow the outfit, then follow the Tidemark link of that outfit.'
    ],
    expected: 'The bonus is explained in the guide, a Support shows none, and the links between outfit and Tidemark lead both ways.',
    async run(ctx) {
      const { page } = ctx;
      const bonusLink = page.locator('main a[href="/guide#topic-mechanics-team"]');
      await ctx.goto('/characters/5002');
      assertIncludes(await bonusLink.locator('..').innerText(), '2%', 'Fang does not show the formation bonus');
      await bonusLink.click();
      const topic = page.locator('#topic-mechanics-team');
      await topic.locator('dl').waitFor({ state: 'visible' });
      assertIncludes(await topic.innerText(), '5★', 'The topic does not list the bonus of 5★ characters');
      await ctx.goto('/characters/5003');
      assertEqual(await bonusLink.count(), 0, 'A Support shows a bonus the game does not give');
      await ctx.goto('/tidemarks/500201');
      await page.locator('main a[href="/characters/5002#outfits"]').click();
      const outfit = page.locator('#outfits a[href="/tidemarks/500201"]');
      await outfit.waitFor({ state: 'visible' });
      await outfit.click();
      await page.waitForURL('**/tidemarks/500201');
      ctx.setActual('The bonus opened its topic, Sacador showed none, and outfit and Tidemark led to each other.');
    }
  }
];
