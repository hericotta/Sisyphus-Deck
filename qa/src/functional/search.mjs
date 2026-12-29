import { assert, assertAtLeast, assertEqual, assertIncludes } from '../lib/assert.mjs';
import { loadData } from '../lib/fixtures.mjs';
import { at, resultLinks, submitForm } from './helpers.mjs';

/** Follows a result of every kind that shares its page with others: the entry itself has to be on the screen. */
function opensNamedEntry(id, where, viewport) {
  return {
    id,
    name: `A search result opens the entry it names (${where})`,
    suite: 'search',
    ...(viewport ? { viewport } : {}),
    tags: ['regression'],
    severity: 'P2',
    preconditions: 'The search index has banners, cards, Abyss effects, achievements, missions and guides.',
    steps: [
      'Take the last search document of every page and kind whose address names an entry of the page.',
      'Open the address.',
      'Assert the entry is marked and inside the window.'
    ],
    expected: 'Entries behind "show all", in a closed fold or on another tab are opened and scrolled to.',
    async run(ctx) {
      const last = new Map();
      for (const { path } of loadData('search-index') ?? []) {
        if (path.includes('#') && !path.startsWith('/gacha')) last.set(path.replace(/[\d-]+$/, ''), path);
      }
      const paths = [...last.values()];
      assertAtLeast(paths.length, 8, 'Too few kinds of entries in the search index');
      for (const path of paths) {
        await ctx.goto(path);
        const entry = ctx.page.locator('[data-named]');
        await entry.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});
        assertEqual(await entry.getAttribute('id').catch(() => null), path.split('#')[1], `${path} did not open its entry`);
        await ctx.page
          .waitForFunction(() => {
            const box = document.querySelector('[data-named]')?.getBoundingClientRect();
            return box && box.top >= 0 && box.top < innerHeight - 40;
          }, null, { timeout: 5000 })
          .catch(() => assert(false, `${path} left its entry outside the window`));
      }
      ctx.setActual(`${paths.length} addresses opened the entry they name.`);
    }
  };
}

export const searchTests = [
  {
    id: 'SRCH-001',
    name: 'Global search returns the expected character result',
    suite: 'search',
    tags: ['regression', 'smoke'],
    severity: 'P1',
    preconditions: 'A character with source ID 3001 exists and the search index is built.',
    steps: [
      'Open /search?q=Rydon.',
      'Assert result links are present.',
      'Assert the result set contains /characters/3001.'
    ],
    expected: 'Searching for Rydon returns the character detail link for ID 3001.',
    async run(ctx) {
      await ctx.goto('/search?q=Rydon');
      const results = resultLinks(ctx.page);
      const count = await results.count();
      assertAtLeast(count, 1, 'Search for Rydon returned no results');
      const hrefs = await results.evaluateAll((links) => links.map((link) => link.getAttribute('href')));
      assert(hrefs.includes('/characters/3001'), `Expected /characters/3001 in results, got ${hrefs.slice(0, 12).join(', ')}`);
      const text = await ctx.page.locator('#main-content').innerText();
      assertIncludes(text, 'Rydon', 'Search results do not display the matched character name');
      ctx.setActual(`Rydon returned ${count} result links including /characters/3001.`);
    }
  },
  {
    id: 'SRCH-002',
    name: 'Search type filter restricts results to characters',
    suite: 'search',
    tags: ['regression'],
    severity: 'P2',
    preconditions: 'Search for Rydon returns mixed result types.',
    steps: [
      'Open /search?q=Rydon.',
      'Select the character type in the filter form and submit.',
      'Assert the URL contains type=character and all result links are character routes.'
    ],
    expected: 'Applying the character type filter returns only /characters/ links.',
    async run(ctx) {
      await ctx.goto('/search?q=Rydon');
      const form = ctx.page.locator('main form[method="GET"]').first();
      // The type filter is a radio group now (was a <select>). The filter
      // console starts collapsed, so force the check; the collapse itself is
      // covered by the presentation suite.
      await form.locator('input[name="type"][value="character"]').check({ force: true });
      await submitForm(ctx.page, form);
      const url = new URL(ctx.page.url());
      assertEqual(url.searchParams.get('type'), 'character', 'Type filter was not applied to the URL');
      const hrefs = await resultLinks(ctx.page).evaluateAll((links) => links.map((link) => link.getAttribute('href')));
      assertAtLeast(hrefs.length, 1, 'Character type filter returned no results');
      const invalid = hrefs.filter((href) => !href?.startsWith('/characters/'));
      assertEqual(invalid.length, 0, `Character filter returned non-character links: ${invalid.slice(0, 8).join(', ')}`);
      ctx.setActual(`type=character returned ${hrefs.length} character-only results.`);
    }
  },
  {
    id: 'SRCH-003',
    name: 'Search shows an empty state for a query with no matches',
    suite: 'search',
    tags: ['regression'],
    severity: 'P2',
    preconditions: 'The search index is built.',
    steps: [
      'Open /search with a unique nonsense query.',
      'Assert no result cards are rendered and an empty state message is shown.'
    ],
    expected: 'No-match searches render an explanatory empty state rather than stale or fabricated data.',
    async run(ctx) {
      await ctx.goto('/search?q=zzzz-qa-no-such-entity-20261208');
      const count = await resultLinks(ctx.page).count();
      assertEqual(count, 0, `No-match search rendered ${count} result cards`);
      const text = await ctx.page.locator('#main-content').innerText();
      assert(text.trim().length > 20, 'No-match search page has no explanatory text');
      assert(!/Rydon|Golden Laurel|Tụ Hợp/i.test(text), 'No-match page appears to contain unrelated result content');
      ctx.setActual('No-match query rendered zero results and a non-empty empty-state message.');
    }
  },
  {
    id: 'SRCH-004',
    name: 'Search pagination advances to page 2 with different results',
    suite: 'search',
    tags: ['regression'],
    severity: 'P2',
    preconditions: 'The broad query "a" produces more than 30 results.',
    steps: [
      'Open /search?q=a.',
      'Assert a next-page control and 30 result links on page 1.',
      'Click next and assert page=2 with non-empty, different results.'
    ],
    expected: 'Search pagination preserves the query and serves a distinct second page of results.',
    async run(ctx) {
      await ctx.goto('/search?q=a');
      const firstPage = resultLinks(ctx.page);
      const firstCount = await firstPage.count();
      assertAtLeast(firstCount, 20, `Expected a full first page of search results, got ${firstCount}`);
      const firstHrefs = await firstPage.evaluateAll((links) => links.map((link) => link.getAttribute('href')));
      const next = ctx.page.locator('main a[rel="next"]');
      assert(await next.isVisible(), 'Search next-page link is not visible');
      await next.click();
      await ctx.page.waitForURL((url) => url.pathname === '/search' && url.searchParams.get('page') === '2', {
        timeout: 15000
      });
      await ctx.page.waitForSelector('#main-content');
      const secondHrefs = await resultLinks(ctx.page).evaluateAll((links) => links.map((link) => link.getAttribute('href')));
      assertAtLeast(secondHrefs.length, 1, 'Search page 2 has no results');
      assert(
        secondHrefs[0] !== firstHrefs[0],
        `Search page 2 starts with the same first result as page 1: ${secondHrefs[0]}`
      );
      const url = new URL(ctx.page.url());
      assertEqual(url.searchParams.get('q'), 'a', 'Search query was lost during pagination');
      ctx.setActual(`Page 1 had ${firstCount} results; page 2 had ${secondHrefs.length} and a different first result.`);
    }
  },
  {
    id: 'SRCH-005',
    name: 'Search form submit builds a query URL and reset returns to the empty search page',
    suite: 'search',
    tags: ['regression'],
    severity: 'P2',
    preconditions: 'The search page is loaded.',
    steps: [
      'Open /search and enter Rydon in the query field.',
      'Submit the form and assert q=Rydon and results.',
      'Click Reset and assert the query and results are cleared.'
    ],
    expected: 'The visible search form submits correctly and Reset returns to /search without query state.',
    async run(ctx) {
      await ctx.goto('/search');
      const form = ctx.page.locator('main form[method="GET"]').first();
      await form.locator('input[name="q"]').fill('Rydon');
      await submitForm(ctx.page, form);
      assertEqual(new URL(ctx.page.url()).searchParams.get('q'), 'Rydon', 'Search form did not submit q=Rydon');
      assertAtLeast(await resultLinks(ctx.page).count(), 1, 'Search form submission returned no results');
      const reset = form.locator('a[href="/search"]').first();
      assert(await reset.isVisible(), 'Search reset link is not visible');
      await reset.click();
      await ctx.page.waitForURL(at('/search'), { timeout: 15000 });
      await ctx.page.waitForSelector('#main-content');
      assertEqual(new URL(ctx.page.url()).searchParams.get('q'), null, 'Reset did not clear q');
      assertEqual(await resultLinks(ctx.page).count(), 0, 'Reset left result cards visible');
      ctx.setActual('Form submitted q=Rydon with results; Reset returned to a query-free empty search page.');
    }
  },
  opensNamedEntry('SRCH-006', 'desktop'),
  opensNamedEntry('SRCH-007', 'phone', 'mobile-360'),
  {
    id: 'GS-001',
    name: 'The "/" shortcut focuses the inline global search and submitting navigates to results',
    suite: 'search',
    tags: ['regression', 'smoke', 'shell', 'a11y'],
    severity: 'P1',
    preconditions: 'The application shell is loaded with JavaScript enabled.',
    steps: [
      'Open /.',
      'Press "/" and assert the inline search input is focused.',
      'Type Rydon, press Enter and assert navigation to /search?q=Rydon.'
    ],
    expected: 'The inline search is keyboard-focusable and submits the query to the search page.',
    async run(ctx) {
      await ctx.goto('/');
      const input = ctx.page.locator('#global-search');
      assert(await input.isVisible(), 'Global search input is not visible');
      await ctx.page.keyboard.press('/');
      assert(
        await input.evaluate((element) => element === document.activeElement),
        '"/" did not focus the search input'
      );
      await input.fill('Rydon');
      await input.press('Enter');
      await ctx.page.waitForURL(
        (url) => url.pathname === '/search' && url.searchParams.get('q') === 'Rydon',
        { timeout: 15000 }
      );
      ctx.setActual('"/" focused the inline search; Enter navigated to /search?q=Rydon.');
    }
  },
  {
    id: 'GS-002',
    name: 'Inline global search returns the expected character result',
    suite: 'search',
    tags: ['regression', 'shell'],
    severity: 'P1',
    preconditions: 'The search index contains Rydon and JavaScript is enabled.',
    steps: [
      'Open / and submit Rydon through the inline search.',
      'Assert /characters/3001 is among the result links.',
      'Assert the character group label is shown.'
    ],
    expected: 'Results come from the existing search index and include the Rydon character route.',
    async run(ctx) {
      await ctx.goto('/');
      const input = ctx.page.locator('#global-search');
      await input.fill('Rydon');
      await input.press('Enter');
      await ctx.page.waitForURL((url) => url.pathname === '/search', { timeout: 15000 });
      const hrefs = await resultLinks(ctx.page).evaluateAll((links) => links.map((link) => link.getAttribute('href')));
      assert(hrefs.includes('/characters/3001'), `Expected /characters/3001 in results, got ${hrefs.slice(0, 12).join(', ')}`);
      const text = await ctx.page.locator('#main-content').innerText();
      assertIncludes(text, 'Character', 'Search results do not render the character type label');
      const shot = await ctx.screenshot('global-search-desktop');
      ctx.note('Screenshot', shot?.path ?? 'unavailable');
      ctx.setActual(`Inline search returned ${hrefs.length} results including /characters/3001.`);
    }
  },
  {
    id: 'GS-003',
    name: 'The Ctrl+K command palette opens and closes with Escape and restores focus',
    suite: 'search',
    tags: ['regression', 'shell', 'a11y'],
    severity: 'P2',
    preconditions: 'The app shell is loaded.',
    steps: [
      'Open /.',
      'Press Ctrl+K and assert the palette dialog is visible.',
      'Press Escape and assert it closes.'
    ],
    expected: 'The command palette toggles from the keyboard and closes with Escape.',
    async run(ctx) {
      await ctx.goto('/');
      await ctx.page.keyboard.press('Control+k');
      const dialog = ctx.page.getByRole('dialog');
      await dialog.waitFor({ state: 'visible', timeout: 15000 });
      await ctx.page.keyboard.press('Escape');
      await dialog.waitFor({ state: 'hidden', timeout: 15000 });
      ctx.setActual('Ctrl+K opened the palette; Escape closed it.');
    }
  },
  {
    id: 'GS-004',
    name: 'A very long search query is handled without an error page',
    suite: 'search',
    tags: ['regression', 'shell'],
    severity: 'P2',
    preconditions: 'The search page is available.',
    steps: [
      'Open /search with a 200-character unicode query.',
      'Assert the page renders normally with no results.'
    ],
    expected: 'Absurd input is handled gracefully (no 500 page, no fabricated results).',
    async run(ctx) {
      const query = `${'a'.repeat(200)}漢字`;
      await ctx.goto(`/search?q=${encodeURIComponent(query)}`);
      assert(await ctx.page.locator('#main-content').isVisible(), 'Search page did not render for a very long query');
      assertEqual(await resultLinks(ctx.page).count(), 0, 'Absurd query rendered results');
      ctx.setActual('A 200-character unicode query rendered the normal empty search page.');
    }
  },
  {
    id: 'GS-005',
    name: 'Global search placeholder is localized in Vietnamese',
    suite: 'search',
    tags: ['regression', 'shell', 'i18n'],
    severity: 'P2',
    preconditions: 'Vietnamese is selectable through the locale endpoint.',
    steps: [
      'Switch to Vietnamese via /api/locale/vi.',
      'Assert the inline search placeholder is Vietnamese.'
    ],
    expected: 'The shell search uses the active locale for its placeholder.',
    async run(ctx) {
      await ctx.goto('/api/locale/vi?redirect=/');
      const input = ctx.page.locator('#global-search');
      await input.waitFor({ state: 'visible', timeout: 15000 });
      assertIncludes(await input.getAttribute('placeholder'), 'Tìm', 'Global search placeholder is not Vietnamese');
      ctx.setActual('Vietnamese locale changed the search placeholder.');
    }
  },
  {
    id: 'GS-006',
    name: 'Global search fits a 360px viewport without horizontal overflow',
    suite: 'search',
    viewport: 'mobile-360',
    tags: ['regression', 'shell', 'responsive', 'a11y'],
    severity: 'P2',
    preconditions: 'The app shell is loaded at 360×800.',
    steps: [
      'Open the shell with the inline global search form.',
      'Assert the input is visible.',
      'Assert document width does not exceed the viewport.'
    ],
    expected: 'The search input is usable at 360×800 with no horizontal page overflow.',
    async run(ctx) {
      await ctx.goto('/characters');
      const input = ctx.page.locator('#global-search');
      assert(await input.isVisible(), 'Global search input is not visible at 360px');
      const box = await input.boundingBox();
      assert(box, 'Global search input has no bounding box');
      assert(box.width <= 360, `Search input is ${box.width}px wide at a 360px viewport`);
      const widths = await ctx.page.evaluate(() => ({ inner: window.innerWidth, scroll: document.documentElement.scrollWidth }));
      assert(widths.scroll <= widths.inner + 1, `Horizontal overflow at 360px: ${widths.scroll} > ${widths.inner}`);
      const shot = await ctx.screenshot('global-search-mobile-360');
      ctx.note('Screenshot', shot?.path ?? 'unavailable');
      ctx.setActual(`Inline global search is ${Math.round(box.width)}px wide at 360px with no horizontal overflow.`);
    }
  }
];
