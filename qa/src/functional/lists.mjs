import { assert, assertAtLeast, assertEqual, assertIncludes } from '../lib/assert.mjs';
import { loadData } from '../lib/fixtures.mjs';
import { probe } from '../lib/http.mjs';
import { abyssSupports, abyssTowers, cards, mainHeading, pickFilter, resultLinks, rosterCards, submitForm } from './helpers.mjs';

/** Equipment sets of the dataset: id → name, pieces and the rarity levels of the pieces. */
function equipmentSets() {
  const sets = new Map();
  for (const piece of loadData('equipment') ?? []) {
    const id = String(piece.suit?.id ?? 0);
    if (!sets.has(id)) sets.set(id, { name: piece.suit?.name?.en ?? piece.suit?.name?.zh ?? '', pieces: [], levels: [] });
    sets.get(id).pieces.push(piece);
  }
  for (const set of sets.values()) {
    set.levels = [...new Set(set.pieces.map((piece) => piece.star))].sort((a, b) => a - b);
  }
  return sets;
}

export const listTests = [
  {
    id: 'CHAR-001',
    name: 'Character list renders every character and valid detail links',
    suite: 'modules',
    tags: ['regression', 'smoke'],
    severity: 'P1',
    preconditions: 'The characters dataset contains 22 records and the upcoming dataset a few more.',
    steps: [
      'Open /characters.',
      'Assert H1 and one card for every character of the dataset.',
      'Assert every card links to /characters/<id> and the upcoming characters are listed apart.'
    ],
    expected: 'The character list renders all 22 records with valid detail links, and the upcoming ones in their own section.',
    async run(ctx) {
      await ctx.goto('/characters');
      const heading = await mainHeading(ctx.page);
      assert(heading.length > 0, 'Character list H1 is empty');
      const count = await rosterCards(ctx.page, '/characters/').count();
      const expected = ctx.fixtures.meta?.counts?.characters ?? 22;
      assertEqual(count, expected, `Expected ${expected} character cards, got ${count}`);
      const hrefs = await cards(ctx.page, '/characters/').evaluateAll((links) => links.map((link) => link.getAttribute('href')));
      const invalid = hrefs.filter((href) => !/^\/characters\/\d+$/.test(href ?? ''));
      assertEqual(invalid.length, 0, `Invalid character detail links: ${invalid.slice(0, 5).join(', ')}`);
      assertEqual(new Set(hrefs).size, hrefs.length, 'A character is listed twice');
      const upcoming = await ctx.page.locator('main [data-upcoming-list] a[href^="/characters/"]').count();
      const expectedUpcoming = (loadData('upcoming')?.characters ?? []).length;
      assertEqual(upcoming, expectedUpcoming, `Expected ${expectedUpcoming} upcoming characters, got ${upcoming}`);
      ctx.setActual(`${count} character cards and ${upcoming} upcoming entries rendered under H1 "${heading}" with valid detail links.`);
    }
  },
  {
    id: 'CHAR-002',
    name: 'Character search filter narrows results to the expected character',
    suite: 'modules',
    tags: ['regression'],
    severity: 'P2',
    preconditions: 'A character named Rydon (ID 3001) exists.',
    steps: [
      'Open /characters and enter Rydon in the list search.',
      'Apply the form and assert q is in the URL.',
      'Assert the expected character card remains and other cards are filtered out.'
    ],
    expected: 'Searching the character list returns the matching character and no unrelated results.',
    async run(ctx) {
      await ctx.goto('/characters');
      const form = ctx.page.locator('main form[method="GET"]').first();
      await form.locator('input[name="q"]').fill('Rydon');
      await submitForm(ctx.page, form);
      assertEqual(new URL(ctx.page.url()).searchParams.get('q'), 'Rydon', 'Character search query missing from URL');
      const links = await cards(ctx.page, '/characters/').evaluateAll((items) => items.map((item) => item.getAttribute('href')));
      assertAtLeast(links.length, 1, 'Character search returned no cards');
      assert(links.includes('/characters/3001'), `Rydon search did not return /characters/3001: ${links.join(', ')}`);
      assert(links.length < (ctx.fixtures.meta?.counts?.characters ?? 22), 'Character search did not reduce the result set');
      ctx.setActual(`q=Rydon returned ${links.length} card(s), including /characters/3001.`);
    }
  },
  {
    id: 'CHAR-003',
    name: 'Character rarity filter only returns cards of that rarity',
    suite: 'modules',
    tags: ['regression'],
    severity: 'P2',
    preconditions: 'The characters dataset exposes at least one rarity facet.',
    steps: [
      'Open /characters.',
      'Pick the first rarity pill, which applies at once.',
      'Assert the URL and the rarity strip of every visible card match the picked rarity.'
    ],
    expected: 'Every card after rarity filtering carries the rarity strip of the chosen level.',
    async run(ctx) {
      await ctx.goto('/characters');
      const { value: rarity } = await pickFilter(ctx.page, 'rarity');
      const cardCount = await cards(ctx.page, '/characters/').count();
      assertAtLeast(cardCount, 1, `Rarity ${rarity} returned no characters`);
      assert(cardCount < (ctx.fixtures.meta?.counts?.characters ?? 22), 'Rarity filter did not reduce the result set');
      const levels = await cards(ctx.page, '/characters/').evaluateAll((items) =>
        items.map((item) => item.querySelector('[data-rarity]')?.getAttribute('data-rarity') ?? null)
      );
      const invalid = levels.filter((level) => level !== rarity);
      assertEqual(invalid.length, 0, `${invalid.length} card(s) did not carry rarity ${rarity}: ${invalid.join(', ')}`);
      ctx.setActual(`Rarity ${rarity} returned ${cardCount} cards, all with the rarity ${rarity} strip.`);
    }
  },
  {
    id: 'CHAR-004',
    name: 'Character sorting control orders by name without losing the result set',
    suite: 'modules',
    tags: ['regression'],
    severity: 'P3',
    preconditions: 'The character list is loaded.',
    steps: [
      'Open /characters.',
      'Pick the name sort pill, which applies at once.',
      'Assert sort=name is in the URL, the full result count remains and the names are in order.'
    ],
    expected: 'The sort control orders the list by name and preserves all records.',
    async run(ctx) {
      await ctx.goto('/characters');
      await pickFilter(ctx.page, 'sort', 'name');
      const names = await rosterCards(ctx.page, '/characters/').evaluateAll((items) => items.map((item) => item.getAttribute('title') ?? ''));
      const expected = ctx.fixtures.meta?.counts?.characters ?? 22;
      assertEqual(names.length, expected, `Sorting changed the number of character cards: ${names.length} vs ${expected}`);
      const sorted = [...names].sort((a, b) => a.localeCompare(b, 'en'));
      assertEqual(names.join('|'), sorted.join('|'), `Characters are not in name order: ${names.join(', ')}`);
      ctx.setActual(`sort=name kept all ${names.length} character cards, from ${names[0]} to ${names.at(-1)}.`);
    }
  },
  {
    id: 'CHAR-005',
    name: 'Character list shows an empty state when no character matches',
    suite: 'modules',
    tags: ['regression'],
    severity: 'P2',
    preconditions: 'The character list is loaded.',
    steps: [
      'Open /characters and search for a unique nonsense string.',
      'Assert zero cards and a visible empty state.'
    ],
    expected: 'A no-match filter renders no fabricated cards and shows an explanatory empty state.',
    async run(ctx) {
      await ctx.goto('/characters?q=zzzz-no-character-20261208');
      assertEqual(await cards(ctx.page, '/characters/').count(), 0, 'No-match character filter rendered cards');
      const text = await ctx.page.locator('#main-content').innerText();
      assert(text.trim().length > 20, 'No-match character page has no empty-state text');
      ctx.setActual('No-match character query rendered zero cards and an empty state.');
    }
  },
  {
    id: 'EQUIP-001',
    name: 'Equipment list shows every set once with its rarity levels and opens the set page',
    suite: 'modules',
    tags: ['regression'],
    severity: 'P1',
    preconditions: 'Equipment data contains at least one set.',
    steps: [
      'Open /equipment, page by page, and collect the set entries.',
      'Assert each set of the dataset appears exactly once, with its piece count and every rarity level of its pieces.',
      'Open the first set and assert the set page.'
    ],
    expected: 'The list has one entry per set with its full rarity availability, and an entry opens the page of that set.',
    async run(ctx) {
      const sets = equipmentSets();
      assertAtLeast(sets.size, 1, 'The equipment dataset has no sets');
      await ctx.goto('/equipment');
      const entries = [];
      for (let pageNumber = 1; pageNumber <= 20; pageNumber += 1) {
        if (pageNumber > 1) await ctx.goto(`/equipment?page=${pageNumber}`);
        entries.push(
          ...(await ctx.page.locator('main [data-equipment-set]').evaluateAll((items) =>
            items.map((item) => ({
              id: item.getAttribute('data-equipment-set'),
              name: item.querySelector('h2')?.textContent?.trim() ?? '',
              text: item.textContent ?? '',
              rarity: item.querySelector('[data-rarity]')?.getAttribute('data-rarity') ?? ''
            }))
          ))
        );
        const next = ctx.page.locator('main nav a[rel="next"][aria-disabled="false"]');
        if (!(await next.count())) break;
      }
      assertEqual(entries.length, sets.size, `Expected ${sets.size} sets, the list shows ${entries.length}`);
      assertEqual(new Set(entries.map((entry) => entry.id)).size, entries.length, 'A set is listed twice');
      for (const entry of entries) {
        const set = sets.get(entry.id);
        assert(set, `Set ${entry.id} is not in the dataset`);
        assertEqual(entry.name, set.name, `Set ${entry.id} shows the wrong name`);
        assertEqual(entry.rarity, set.levels.join(','), `Set ${entry.name} does not show all its rarity levels`);
        assertIncludes(entry.text, String(set.pieces.length), `Set ${entry.name} does not show its piece count`);
      }

      await ctx.goto('/equipment');
      const link = ctx.page.locator('main [data-equipment-set] h2 a').first();
      const setName = (await link.innerText()).trim();
      const href = await link.getAttribute('href');
      await link.click();
      await ctx.page.waitForURL(`**${href}`, { timeout: 15000 });
      assertEqual(await mainHeading(ctx.page), setName, 'The set page does not carry the name of the set');
      ctx.setActual(`${entries.length} sets listed once each with all rarity levels; ${href} opened with H1 "${setName}".`);
    }
  },
  {
    id: 'ITEM-001',
    name: 'The item list shows the items of the game by group and the names it does not use yet',
    suite: 'modules',
    tags: ['regression', 'smoke'],
    severity: 'P1',
    preconditions: 'Item data is built.',
    steps: [
      'Open /items and count the item cards.',
      'Switch to the tab of unused names.',
      'Assert its cards and that both tabs show different items.'
    ],
    expected: 'Both tabs render items and share none.',
    async run(ctx) {
      const paths = () => cards(ctx.page, '/items/').evaluateAll((links) => links.map((link) => link.getAttribute('href')));
      await ctx.goto('/items');
      const inGame = await paths();
      assertAtLeast(inGame.length, 100, `Item list rendered only ${inGame.length} cards`);
      await ctx.page.locator('main a[href="/items?tab=names"]').first().click();
      await ctx.page.waitForURL((url) => url.pathname === '/items' && url.searchParams.get('tab') === 'names', { timeout: 15000 });
      await ctx.page.waitForSelector('#main-content');
      await ctx.page.waitForFunction((first) => !document.querySelector(`main a.link-tile[href="${first}"]`), inGame[0], { timeout: 15000 });
      const names = await paths();
      assertAtLeast(names.length, 100, `Names tab rendered only ${names.length} cards`);
      assertEqual(names.filter((path) => inGame.includes(path)).length, 0, 'An item is listed in both tabs');
      ctx.setActual(`${inGame.length} items of the game, ${names.length} names only.`);
    }
  },
  {
    id: 'ITEM-002',
    name: 'The item group filter narrows the list and detail links work',
    suite: 'modules',
    tags: ['regression'],
    severity: 'P2',
    preconditions: 'Item data has more than one group.',
    steps: ['Open /items.', 'Pick the first item group.', 'Assert only that group is left and open its first item.'],
    expected: 'Only the chosen group is shown, under its name, and the item page loads.',
    async run(ctx) {
      await ctx.goto('/items');
      const total = await cards(ctx.page, '/items/').count();
      const { value: group, label } = await pickFilter(ctx.page, 'category');
      const filtered = cards(ctx.page, '/items/');
      const count = await filtered.count();
      assertAtLeast(count, 1, `Group ${group} returned no cards`);
      assert(count < total, `Group ${group} did not narrow the list (${count} of ${total})`);
      const headings = await ctx.page.locator('main section h2').allInnerTexts();
      assertEqual(headings.length, 1, `Groups shown after picking ${group}: ${headings.join(', ')}`);
      assert(headings[0].includes(label), `The group heading "${headings[0]}" does not name "${label}"`);
      const href = await filtered.first().getAttribute('href');
      await filtered.first().click();
      await ctx.page.waitForURL(`**${href}`, { timeout: 15000 });
      const heading = await mainHeading(ctx.page);
      assert(heading.length > 0, 'Item detail H1 is empty');
      ctx.setActual(`Group ${group} returned ${count} of ${total} cards; ${href} opened with H1 "${heading}".`);
    }
  },
  {
    id: 'EQUIP-002',
    name: 'Equipment Parts selector updates the selected piece without losing the set context',
    suite: 'modules',
    tags: ['regression', 'presentation'],
    severity: 'P1',
    preconditions: 'An equipment detail fixture with a multi-piece set exists.',
    steps: [
      'Open the equipment detail page.',
      'Assert the set effects and at least two Parts are rendered.',
      'Select another Part and assert the selected panel and URL update while set effects remain.'
    ],
    expected: 'Selecting a Part updates the piece information and shareable URL, keeping the set header/effects.',
    async run(ctx) {
      const equipment = ctx.fixtures.equipment;
      assert(equipment, 'No equipment fixture available');
      await ctx.goto(equipment.path);
      const parts = ctx.page.locator('main [data-equip-part]');
      const partCount = await parts.count();
      assertAtLeast(partCount, 2, 'Equipment detail shows fewer than two Parts');
      const setHeader = await ctx.page.locator('main [data-equipment-set-detail] [data-detail-header]').innerText();
      assert(setHeader.includes('★'), 'Set header does not show rarity stars');
      const firstPart = parts.first();
      const firstSelected = await ctx.page.locator('main [data-equip-selected]').innerText();
      const target = parts.nth(1);
      const targetId = await target.getAttribute('data-equip-part');
      assertEqual(new URL(await target.getAttribute('href'), ctx.page.url()).pathname, `/equipment/${targetId}`, 'Part is not a link to its own page');
      await target.click();
      await ctx.page.waitForTimeout(250);
      const secondSelected = await ctx.page.locator('main [data-equip-selected]').innerText();
      assert(secondSelected !== firstSelected, 'Selected piece panel did not change');
      assertEqual(await firstPart.getAttribute('aria-selected'), 'false', 'Previous Part is still aria-selected');
      assert(
        new URL(ctx.page.url()).pathname === `/equipment/${targetId}`,
        `URL was not updated to the selected piece: ${ctx.page.url()}`
      );
      assertEqual(await target.getAttribute('aria-selected'), 'true', 'Selected Part is not marked aria-selected');
      assert((await ctx.page.locator('main [data-equipment-set-detail] [data-detail-header]').innerText()) === setHeader, 'Set header changed after selecting a Part');
      ctx.setActual(`Parts ${partCount}; selected ${firstSelected} -> ${secondSelected}; URL ${new URL(ctx.page.url()).pathname}.`);
    }
  },
  {
    id: 'EQUIP-003',
    name: 'Set search and piece filters keep the set and its full rarity availability',
    suite: 'modules',
    tags: ['regression', 'presentation'],
    severity: 'P1',
    preconditions: 'Equipment sets with localized names exist.',
    steps: [
      'Search the site for the name of the first set and assert a result opens one of its pieces.',
      'On the set page pick a position and assert only pieces of that position are listed.',
      'Pick a rarity too and assert the listed piece, the selected piece and the URL follow.',
      'Assert the set header still lists every rarity level, and clear the filters.'
    ],
    expected: 'A set can be found by name, and its piece filters narrow the pieces without changing the set.',
    async run(ctx) {
      const [setId, set] = [...equipmentSets()][0] ?? [];
      assert(set, 'No equipment sets in the dataset');
      await ctx.goto(`/search?q=${encodeURIComponent(set.name)}`);
      const hits = await resultLinks(ctx.page).evaluateAll((links) => links.map((link) => link.getAttribute('href')));
      const paths = new Set(set.pieces.map((piece) => piece.path));
      const found = hits.find((href) => paths.has(href));
      assert(found, `Searching "${set.name}" found none of its pieces: ${hits.slice(0, 8).join(', ')}`);

      await ctx.goto(found);
      const page = ctx.page;
      const detail = page.locator(`main [data-equipment-set-detail="${setId}"]`);
      assertEqual(await detail.count(), 1, `The search result does not open set ${setId}`);
      const header = await detail.locator('[data-detail-header]').innerText();
      const parts = () =>
        page.locator('main [data-equip-part]').evaluateAll((items) =>
          items.map((item) => ({
            id: item.getAttribute('data-equip-part'),
            rarity: item.querySelector('[data-rarity]')?.getAttribute('data-rarity') ?? ''
          }))
        );
      const pieceById = new Map(set.pieces.map((piece) => [String(piece.id), piece]));
      assertEqual((await parts()).length, set.pieces.length, 'The set page does not list every piece');

      const pick = async (name, value) => {
        const pill = page.locator(`main [data-equip-filters] label:has(input[name="${name}"][value="${value}"])`);
        // Retry: a pill clicked before hydration is marked but not applied.
        for (let attempt = 0; attempt < 10; attempt += 1) {
          await pill.click();
          await page.waitForTimeout(250);
          const field = name === 'equip-position' ? 'position' : 'rare';
          if ((new URL(page.url()).searchParams.get(field) ?? '') === value) return;
          await page.locator(`main [data-equip-filters] label:has(input[name="${name}"][value=""])`).click();
        }
        assert(false, `Picking ${name}=${value} was not applied: ${page.url()}`);
      };

      const position = String(set.pieces[0].position);
      await pick('equip-position', position);
      const byPosition = await parts();
      const expectedByPosition = set.pieces.filter((piece) => String(piece.position) === position);
      assertEqual(byPosition.length, expectedByPosition.length, `Position ${position} lists the wrong number of pieces`);
      assert(
        byPosition.every((part) => String(pieceById.get(part.id)?.position) === position),
        `Position ${position} lists other positions`
      );

      const rare = String(set.levels[0]);
      await pick('equip-rare', rare);
      const both = await parts();
      assertAtLeast(both.length, 1, `Position ${position} and rarity ${rare} list no piece`);
      assert(both.every((part) => part.rarity === rare), `Rarity ${rare} lists other rarities`);
      const selected = await page.locator('main [data-equip-part][aria-selected="true"]').getAttribute('data-equip-part');
      assert(both.some((part) => part.id === selected), `The selected piece ${selected} is not one of the listed ones`);
      assertEqual(new URL(page.url()).pathname, pieceById.get(selected).path, 'The URL does not name the selected piece');
      assertEqual(await detail.locator('[data-detail-header]').innerText(), header, 'The set header changed under filtering');

      await page.locator('main [data-equip-filters] label:has(input[name="equip-position"][value=""])').click();
      await page.locator('main [data-equip-filters] label:has(input[name="equip-rare"][value=""])').click();
      await page.waitForTimeout(250);
      assertEqual((await parts()).length, set.pieces.length, 'Clearing the filters does not list every piece again');
      ctx.setActual(`"${set.name}" found by name; position ${position} listed ${byPosition.length} pieces, with rarity ${rare} ${both.length}; the set header kept every level.`);
    }
  },
  {
    id: 'ENEMY-001',
    name: 'Enemy rating filter returns matching enemies and detail links work',
    suite: 'modules',
    tags: ['regression'],
    severity: 'P1',
    preconditions: 'Enemy data exposes rating facets.',
    steps: [
      'Open /enemies and assert the first page.',
      'Pick the first rating and assert the URL and that every card shows it.',
      'Open the first enemy detail page.'
    ],
    expected: 'Enemy filtering returns matching cards and the detail route resolves.',
    async run(ctx) {
      await ctx.goto('/enemies');
      assertAtLeast(await cards(ctx.page, '/enemies/').count(), 1, 'Enemy list rendered no cards');
      const { value: rating, label } = await pickFilter(ctx.page, 'rating');
      const filtered = cards(ctx.page, '/enemies/');
      const count = await filtered.count();
      assertAtLeast(count, 1, `Enemy rating ${rating} returned no cards`);
      const texts = await filtered.evaluateAll((items) => items.map((item) => item.innerText));
      const invalid = texts.filter((text) => !text.includes(label));
      assertEqual(invalid.length, 0, `${invalid.length} enemy card(s) do not show the rating "${label}"`);
      const href = await filtered.first().getAttribute('href');
      await filtered.first().click();
      await ctx.page.waitForURL(`**${href}`, { timeout: 15000 });
      const heading = await mainHeading(ctx.page);
      assert(heading.length > 0, 'Enemy detail H1 is empty');
      ctx.setActual(`Rating "${label}" returned ${count} enemies; ${href} opened with H1 "${heading}".`);
    }
  },
  {
    id: 'STORY-001',
    name: 'Story contents list every script, and a kind of story opens as a list',
    suite: 'modules',
    tags: ['regression'],
    severity: 'P1',
    preconditions: 'Story data holds scripts and other kinds of entries.',
    steps: [
      'Open /story and assert the contents link every script and chapter once.',
      'Assert the reading button opens one of those scripts.',
      'Open the first kind tab and assert a list of entries.',
      'Pick another kind and assert the URL and the kind of every entry.',
      'Open the first entry and assert the story detail heading.'
    ],
    expected: 'The contents lead to every script; each kind lists its own entries; a story detail route resolves.',
    async run(ctx) {
      const scripts = loadData('story').filter((entry) => entry.kind === 'avg' || entry.kind === 'chapter');
      await ctx.goto('/story');
      // The contents are the page's sections; the button above them opens one of the same scripts.
      const linked = await ctx.page.locator('main section a[href^="/story/"]').evaluateAll((links) => links.map((link) => link.getAttribute('href')));
      const missing = scripts.map((entry) => entry.path).filter((path) => !linked.includes(path));
      assertEqual(missing.length, 0, `The story contents lack ${missing.slice(0, 4).join(', ')}`);
      assertEqual(new Set(linked).size, linked.length, 'The story contents link an entry twice');
      const start = await ctx.page.locator('main a.btn-primary[href^="/story/"]').evaluateAll((links) => links.map((link) => link.getAttribute('href')));
      assertEqual(start.length, 1, 'The story page needs one button to start reading');
      assert(linked.includes(start[0]), `The reading button opens ${start[0]}, which the contents do not list`);

      const tab = ctx.page.locator('main a.tab-link:not([aria-current])').first();
      const tabHref = await tab.getAttribute('href');
      await tab.click();
      await ctx.page.waitForURL(`**${tabHref}`, { timeout: 15000 });
      assertAtLeast(await resultLinks(ctx.page).count(), 1, `${tabHref} rendered no entries`);

      const { value: kind, label } = await pickFilter(ctx.page, 'kind', 'voice');
      const filtered = resultLinks(ctx.page);
      const count = await filtered.count();
      assertAtLeast(count, 1, `Story kind ${kind} returned no entries`);
      // The pill reads "<kind> (<count>)", an entry carries the kind in its chip.
      const kindLabel = label.replace(/\s*\(\d+\)$/, '');
      const kinds = await filtered.evaluateAll((items) => items.map((item) => item.querySelector('.chip')?.textContent?.trim() ?? ''));
      const invalid = kinds.filter((text) => text !== kindLabel);
      assertEqual(invalid.length, 0, `${invalid.length} entries are not of the kind "${kindLabel}": ${invalid.slice(0, 4).join(', ')}`);
      const href = await filtered.first().getAttribute('href');
      await filtered.first().click();
      await ctx.page.waitForURL(`**${href}`, { timeout: 15000 });
      const heading = await mainHeading(ctx.page);
      assert(heading.length > 0, 'Story detail H1 is empty');
      ctx.setActual(`The contents link all ${scripts.length} scripts and chapters; kind ${kind} returned ${count} entries; ${href} opened with H1 "${heading}".`);
    }
  },
  {
    id: 'DROP-001',
    name: 'The drops overview names everyone who gives something, and old pack addresses lead there',
    suite: 'modules',
    tags: ['regression'],
    severity: 'P2',
    preconditions: 'Stage, enemy and system data is built.',
    steps: [
      'Open /drops and collect the links and rewards of its three parts.',
      'Compare them with the story stages, dungeons and enemies of the dataset that give something.',
      'Open the address of a former drop pack and assert the stage it belongs to.'
    ],
    expected: 'The overview lists each story stage, dungeon and enemy with rewards once, and each row shows what it gives.',
    async run(ctx) {
      await ctx.goto('/drops');
      const givers = {
        story: (loadData('stages') ?? []).filter((stage) => stage.chapter.number && stage.rewards.first.length).map((stage) => stage.path),
        dungeons: (loadData('systems')?.resDungeons ?? []).map((dungeon) => `/resource-dungeons#res-${dungeon.id}`),
        field: (loadData('enemies') ?? []).filter((enemy) => enemy.drops.length).map((enemy) => enemy.path)
      };
      const seen = [];
      for (const [part, expected] of Object.entries(givers)) {
        assertAtLeast(expected.length, 1, `No ${part} entry with rewards in the dataset`);
        const rows = await ctx.page.locator(`#drops-${part} ul.panel-flat > li`).evaluateAll((items) =>
          items.map((item) => ({
            from: [...item.querySelectorAll(':scope > :first-child a[href]')].map((link) => link.getAttribute('href')),
            rewards: item.querySelectorAll('.reward-chip').length
          }))
        );
        assertEqual(rows.flatMap((row) => row.from).sort().join(', '), expected.sort().join(', '), `The ${part} links are not those of the dataset`);
        assert(rows.every((row) => row.rewards > 0), `A ${part} row shows no rewards`);
        seen.push(`${part} ${expected.length}`);
      }
      const [address, target] = Object.entries(loadData('redirects') ?? {}).find(([from, to]) => from.startsWith('/drops/') && to.startsWith('/stages/')) ?? [];
      assert(address, 'No former drop pack leads to a stage');
      await ctx.goto(address);
      assertEqual(new URL(ctx.page.url()).pathname, target, `${address} leads elsewhere`);
      ctx.setActual(`Entries with rewards: ${seen.join(', ')}; ${address} leads to ${target}.`);
    }
  },
  {
    id: 'RECIPE-001',
    name: 'Recipe group tabs render cards and detail links',
    suite: 'modules',
    tags: ['regression'],
    severity: 'P1',
    preconditions: 'The recipe dataset is built.',
    steps: [
      'Open /recipes and assert the cards of the first group.',
      'Open every group tab and assert its cards match the count on the tab.',
      'Open the first recipe of the last group and assert the detail page.'
    ],
    expected: 'Every recipe tab renders its records and detail links resolve.',
    async run(ctx) {
      await ctx.goto('/recipes');
      const recipeCards = cards(ctx.page, '/recipes/');
      assertAtLeast(await recipeCards.count(), 1, 'The recipe page rendered no cards');
      const tabs = await ctx.page.locator('main a.tab-link[href^="/recipes?tab="]').evaluateAll((links) =>
        links.map((link) => ({ href: link.getAttribute('href'), count: Number(link.querySelector('.tabular-nums')?.textContent ?? 'NaN') }))
      );
      assertAtLeast(tabs.length, 2, 'The recipe page has fewer than two group tabs');
      assertEqual(
        tabs.reduce((sum, tab) => sum + tab.count, 0),
        ctx.fixtures.dataPresent.recipes,
        'The recipe tabs do not add up to the dataset'
      );
      const seen = [];
      for (const tab of tabs) {
        const wanted = new URL(tab.href, ctx.baseUrl).searchParams.get('tab');
        await ctx.page.locator(`main a.tab-link[href="${tab.href}"]`).click();
        await ctx.page.waitForURL((url) => url.pathname === '/recipes' && url.searchParams.get('tab') === wanted, { timeout: 15000 });
        await ctx.page.locator(`main a.tab-link[href="${tab.href}"][aria-current="page"]`).waitFor({ timeout: 15000 });
        const shown = await recipeCards.count();
        const more = await ctx.page.locator('main nav a[rel="next"]').count();
        assert(more ? shown >= 1 && shown < tab.count : shown === tab.count, `Tab ${wanted} shows ${shown} of ${tab.count} recipes`);
        seen.push(`${wanted} ${tab.count}`);
      }
      const href = await recipeCards.first().getAttribute('href');
      await recipeCards.first().click();
      await ctx.page.waitForURL(`**${href}`, { timeout: 15000 });
      const heading = await mainHeading(ctx.page);
      assert(heading.length > 0, 'Recipe detail H1 is empty');
      ctx.setActual(`Recipe tabs rendered their cards (${seen.join(', ')}); ${href} opened with H1 "${heading}".`);
    }
  },
  {
    id: 'TIDE-001',
    name: 'Tidemark hero filter returns cards and detail navigation works',
    suite: 'modules',
    tags: ['regression'],
    severity: 'P1',
    preconditions: 'Tidemark data exposes hero facets.',
    steps: [
      'Open /tidemarks and assert cards.',
      'Pick the first character.',
      'Open the first filtered card and assert the detail heading.'
    ],
    expected: 'Tidemark hero filtering returns cards and detail routes resolve.',
    async run(ctx) {
      await ctx.goto('/tidemarks');
      assertAtLeast(await cards(ctx.page, '/tidemarks/').count(), 1, 'Tidemark list rendered no cards');
      const { value: hero, label } = await pickFilter(ctx.page, 'hero');
      const filtered = cards(ctx.page, '/tidemarks/');
      const count = await filtered.count();
      const expected = (loadData('tidemarks') ?? []).filter((card) => String(card.hero?.id) === hero).length;
      assertEqual(count, expected, `${label} has ${expected} Tidemarks, the list shows ${count}`);
      const href = await filtered.first().getAttribute('href');
      await filtered.first().click();
      await ctx.page.waitForURL(`**${href}`, { timeout: 15000 });
      const heading = await mainHeading(ctx.page);
      assert(heading.length > 0, 'Tidemark detail H1 is empty');
      ctx.setActual(`${label} returned ${count} cards; ${href} opened with H1 "${heading}".`);
    }
  },
  {
    id: 'BUFF-001',
    name: 'Old buff addresses lead to the Abyss, where every support buff can be read',
    suite: 'modules',
    tags: ['regression'],
    severity: 'P2',
    preconditions: 'At least one buff and one Abyss route with support buffs exist.',
    steps: [
      'Open /buffs and the old address of a buff and assert a permanent redirect to /abyss.',
      'Open the support effects of every Abyss route that has some.',
      'Assert each support buff of the route is listed with its name and its description.'
    ],
    expected: 'Old links keep working, and the Abyss pages list every support buff of their route.',
    async run(ctx) {
      const buff = ctx.fixtures.buff;
      assert(buff, 'No buff fixture available');
      for (const path of ['/buffs', `/buffs/${buff.id}`]) {
        const response = await probe(`${ctx.baseUrl}${path}`);
        assertEqual(response.status, 301, `${path} returned ${response.status} instead of a permanent redirect`);
        assertEqual(response.headers.location, '/abyss', `${path} redirects to ${response.headers.location}`);
      }
      const response = await ctx.goto('/abyss');
      assertEqual(response?.status(), 200, `/abyss returned ${response?.status()}`);

      const towers = abyssTowers();
      assertAtLeast(towers.length, 1, 'No Abyss route has support buffs');
      const listed = [];
      for (const tower of towers) {
        const texts = await abyssSupports(ctx, tower.path);
        assertEqual(texts.length, tower.buffs.length, `${tower.path} lists ${texts.length} of ${tower.buffs.length} support buffs`);
        tower.buffs.forEach((entry, index) => {
          const name = entry.name?.en ?? entry.name?.zh;
          assertIncludes(texts[index], name, `${tower.path} does not list the buff ${name}`);
          assertIncludes(texts[index], entry.description?.en ?? entry.description?.zh, `${tower.path} does not describe ${name}`);
        });
        listed.push(`${texts.length} on ${tower.path}`);
      }
      ctx.setActual(`Old buff links redirect to /abyss; support buffs listed: ${listed.join(', ')}.`);
    }
  }
];
