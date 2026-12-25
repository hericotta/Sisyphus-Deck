import { assert, assertEqual, assertIncludes } from '../lib/assert.mjs';
import { at, assertNoRootOverflow, brokenVisibleImages, mainHeading, exerciseSplashToggle } from './helpers.mjs';

function keyPaths(fixtures) {
  return [
    { path: '/', label: 'home' },
    { path: '/characters', label: 'characters' },
    { path: '/items', label: 'items' },
    { path: '/story', label: 'story' },
    ...(fixtures.character ? [{ path: fixtures.character.path, label: 'character detail' }] : []),
    ...(fixtures.tidemark ? [{ path: fixtures.tidemark.path, label: 'tidemark detail' }] : [])
  ];
}

export const responsiveTests = [
  {
    id: 'MOB-001',
    name: 'Mobile drawer opens, locks scroll, closes with Escape and closes after navigation',
    suite: 'responsive',
    tags: ['regression', 'mobile'],
    severity: 'P1',
    viewport: 'mobile',
    preconditions: 'The mobile viewport is active (390x844) and the home page is loaded.',
    steps: [
      'Assert the sidebar is hidden and the menu button is visible.',
      'Open the drawer and assert aria-expanded, visibility and body scroll lock.',
      'Assert that the current entry, a ticket, fills its row of the menu.',
      'Press Escape and assert the drawer closes.',
      'Open again, expand the Crew group, click Characters, assert navigation and that the drawer closes.'
    ],
    expected: 'The mobile navigation drawer is keyboard-safe and closes on Escape and after navigating.',
    async run(ctx) {
      await ctx.goto('/');
      const menu = ctx.page.locator('button[aria-controls="app-sidebar"]');
      assert(await menu.isVisible(), 'Mobile menu button is not visible');
      assertEqual(await menu.getAttribute('aria-expanded'), 'false', 'Drawer starts expanded');
      assert(!(await ctx.page.locator('#app-sidebar').isVisible()), 'Sidebar is visible before opening the drawer');

      await menu.click();
      await ctx.page.waitForTimeout(400);
      assertEqual(await menu.getAttribute('aria-expanded'), 'true', 'Drawer did not report aria-expanded=true');
      assert(await ctx.page.locator('#app-sidebar').isVisible(), 'Sidebar did not become visible');
      assertEqual(
        await ctx.page.evaluate(() => document.body.style.overflow),
        'hidden',
        'Body scroll was not locked while the drawer is open'
      );
      const ticket = await ctx.page.locator('#app-sidebar .rail-link[aria-current="page"]').evaluate((link) => ({
        link: link.getBoundingClientRect().width,
        row: link.parentElement.getBoundingClientRect().width
      }));
      assert(ticket.link > 0 && Math.abs(ticket.link - ticket.row) < 1, `The current entry is ${ticket.link}px wide in a row of ${ticket.row}px`);

      await ctx.page.keyboard.press('Escape');
      await ctx.page.waitForTimeout(400);
      assertEqual(await menu.getAttribute('aria-expanded'), 'false', 'Escape did not close the drawer');
      assert(
        (await ctx.page.evaluate(() => document.body.style.overflow)) !== 'hidden',
        'Body scroll remained locked after Escape'
      );

      await menu.click();
      await ctx.page.waitForTimeout(350);
      // The groups of the drawer start collapsed, as in the desktop sidebar.
      const group = ctx.page.locator('#app-sidebar button[aria-controls="rail-group-crew"]');
      if ((await group.getAttribute('aria-expanded')) !== 'true') await group.click();
      const link = ctx.page.locator('#app-sidebar a[href="/characters"]').first();
      await link.click();
      await ctx.page.waitForURL(at('/characters'), { timeout: 15000 });
      await ctx.page.waitForTimeout(450);
      const heading = await mainHeading(ctx.page);
      assert(heading.length > 0, 'Character list H1 is empty after mobile navigation');
      assertEqual(await menu.getAttribute('aria-expanded'), 'false', 'Drawer remained open after navigation');
      ctx.setActual('Drawer opened, locked scroll, closed on Escape and closed after navigating to /characters.');
    }
  },
  {
    id: 'RSP-001',
    name: 'Key mobile pages do not cause root horizontal overflow',
    suite: 'responsive',
    tags: ['regression', 'mobile'],
    severity: 'P2',
    viewport: 'mobile',
    preconditions: 'The mobile viewport is active (390x844).',
    steps: [
      'Open each key route at 390px width.',
      'Compare document scrollWidth with viewport width.',
      'Fail with the offending route and widths if overflow is present.'
    ],
    expected: 'At 390px, the page root does not scroll horizontally; wide tables scroll inside their own wrappers.',
    async run(ctx) {
      const failures = [];
      const snapshots = [];
      for (const entry of keyPaths(ctx.fixtures)) {
        await ctx.goto(entry.path);
        const snapshot = await assertNoRootOverflow(ctx.page, entry.label).catch((error) => {
          failures.push({ path: entry.path, label: entry.label, error: error.message });
          return null;
        });
        if (snapshot) snapshots.push({ path: entry.path, ...snapshot });
      }
      assert(failures.length === 0, `Mobile root overflow detected on ${failures.length} page(s): ${JSON.stringify(failures)}`, {
        failures
      });
      ctx.note('Mobile overflow checked', `${snapshots.length} routes`);
      ctx.setActual(`No root horizontal overflow on ${snapshots.length} mobile routes at 390px.`);
    }
  },
  {
    id: 'RSP-002',
    name: 'Key desktop pages do not cause root horizontal overflow',
    suite: 'responsive',
    tags: ['regression'],
    severity: 'P2',
    viewport: 'desktop',
    preconditions: 'The desktop viewport is active (1440x900).',
    steps: [
      'Open each key route at 1440px width.',
      'Compare document scrollWidth with viewport width.',
      'Fail with the offending route and widths if overflow is present.'
    ],
    expected: 'At 1440px, the page root does not scroll horizontally.',
    async run(ctx) {
      const failures = [];
      const snapshots = [];
      for (const entry of keyPaths(ctx.fixtures)) {
        await ctx.goto(entry.path);
        const snapshot = await assertNoRootOverflow(ctx.page, entry.label).catch((error) => {
          failures.push({ path: entry.path, label: entry.label, error: error.message });
          return null;
        });
        if (snapshot) snapshots.push({ path: entry.path, ...snapshot });
      }
      assert(failures.length === 0, `Desktop root overflow detected on ${failures.length} page(s): ${JSON.stringify(failures)}`, {
        failures
      });
      ctx.setActual(`No root horizontal overflow on ${snapshots.length} desktop routes at 1440px.`);
    }
  },
  {
    id: 'RSP-003',
    name: 'Visible images on key pages load successfully',
    suite: 'responsive',
    tags: ['regression', 'assets'],
    severity: 'P2',
    viewport: 'desktop',
    preconditions: 'The desktop viewport is active and local assets are available.',
    steps: [
      'Open each key route and allow lazy assets to settle.',
      'Inspect visible images for complete=true and naturalWidth>0.',
      'Report broken source URLs.'
    ],
    expected: 'Every visible image on the key pages decodes successfully.',
    async run(ctx) {
      const failures = [];
      let checked = 0;
      for (const entry of keyPaths(ctx.fixtures)) {
        await ctx.goto(entry.path);
        await ctx.page.waitForTimeout(700);
        const broken = await brokenVisibleImages(ctx.page);
        checked += 1;
        if (broken.length > 0) failures.push({ path: entry.path, label: entry.label, broken });
      }
      assert(failures.length === 0, `Broken visible images on ${failures.length} page(s)`, { failures });
      ctx.setActual(`Visible images loaded on ${checked} key routes.`);
    }
  },
  {
    id: 'RSP-004',
    name: 'Mobile page titles and main headings remain present on core routes',
    suite: 'responsive',
    tags: ['regression', 'mobile'],
    severity: 'P2',
    viewport: 'mobile',
    preconditions: 'The mobile viewport is active.',
    steps: [
      'Open home, character list, item list, and story routes.',
      'Assert each page has a document title and a non-empty main H1.'
    ],
    expected: 'Core mobile routes retain a title and visible H1.',
    async run(ctx) {
      const issues = [];
      for (const entry of keyPaths(ctx.fixtures).slice(0, 5)) {
        await ctx.goto(entry.path);
        const title = await ctx.page.title();
        const heading = await mainHeading(ctx.page).catch(() => '');
        if (!title || !heading) issues.push({ path: entry.path, title, heading });
      }
      assert(issues.length === 0, `Missing mobile title or H1: ${JSON.stringify(issues)}`, { issues });
      ctx.setActual('Home, characters, items and story expose titles and H1s on mobile.');
    }
  },
  {
    id: 'RSP-005',
    name: 'Splash art toggle works without layout shift on mobile',
    suite: 'responsive',
    tags: ['regression', 'mobile', 'assets'],
    severity: 'P2',
    viewport: 'mobile',
    preconditions: 'The mobile viewport is active and AXE (5006) has both animated and still splash art.',
    steps: [
      'Open /characters/5006 on the mobile viewport.',
      'Switch splash mode and back, checking the source, persisted preference and image bounding box.',
      'Assert the page does not overflow horizontally.'
    ],
    expected: 'The splash toggle is usable on mobile, switches instantly and does not shift the layout.',
    async run(ctx) {
      await ctx.goto('/characters/5006');
      const result = await exerciseSplashToggle(ctx.page);
      await assertNoRootOverflow(ctx.page, 'character detail');
      ctx.setActual(`Mobile splash toggle switched ${result.initial} -> ${result.toggled} with a stable bounding box.`);
    }
  },
  {
    id: 'RSP-006',
    name: 'Long pages show one section at a time on mobile, and links to a section open it',
    suite: 'responsive',
    tags: ['regression', 'mobile'],
    severity: 'P1',
    viewport: 'mobile',
    preconditions: 'The mobile viewport is active (390x844).',
    steps: [
      'Open /phone and assert only the first section is visible.',
      'Open the list of sections, choose the third and assert only that one is visible.',
      'Go back in the history and assert the section before is visible again.',
      'Step on and back with the arrows of the bar and assert each step moves by one section.',
      'Open pages at an address that names a section and assert the section is visible below the bars.',
      'Open a character page and assert each of its parts shows alone and none stays out of reach.'
    ],
    expected: 'One section is shown at a time, every section can be reached, and links to a section still work.',
    async run(ctx) {
      const { page } = ctx;
      const shown = (selector) =>
        page.locator(selector).evaluateAll((parts) => parts.filter((part) => part.getClientRects().length > 0).map((part) => part.id));

      await ctx.goto('/phone');
      const sections = await page.locator('.parts > .anchor-target').evaluateAll((parts) => parts.map((part) => part.id));
      assert(sections.length > 3, `Expected several sections on /phone, found ${sections.length}`);
      const toggle = page.locator('.section-toggle');
      await page.waitForFunction(() => document.querySelector('.parts')?.hasAttribute('data-at'));
      assertEqual((await shown('.parts > .anchor-target')).join(), sections[0], 'The first section is not the only one shown');

      const choose = async (id) => {
        await toggle.click();
        assertEqual(await toggle.getAttribute('aria-expanded'), 'true', 'The list of sections did not open');
        await page.locator(`.section-list a[href="#${id}"]`).click();
        await page.waitForURL(at(`/phone#${id}`));
        await page.waitForTimeout(150);
        assertEqual(await toggle.getAttribute('aria-expanded'), 'false', 'The list of sections stayed open');
        assertEqual((await shown('.parts > .anchor-target')).join(), id, `#${id} is not the only section shown`);
      };
      await choose(sections[1]);
      await choose(sections[2]);
      await page.goBack();
      await page.waitForTimeout(250);
      assertEqual((await shown('.parts > .anchor-target')).join(), sections[1], 'Back did not return to the section before');

      const steps = page.locator('.section-step');
      for (const [arrow, at] of [[1, 2], [1, 3], [0, 2]]) {
        await steps.nth(arrow).click();
        await page.waitForTimeout(250);
        assertEqual(new URL(page.url()).hash, `#${sections[at]}`, `An arrow of the bar did not move the address to section ${at + 1}`);
        assertEqual((await shown('.parts > .anchor-target')).join(), sections[at], `An arrow of the bar did not show section ${at + 1}`);
      }

      const character = ctx.fixtures.character?.path;
      const links = ['/phone#ph-reactions', '/deck-battle#deck-rewards', '/life#life-crops', ...(character ? [`${character}#story`] : [])];
      for (const link of links) {
        // A page of its own, not a jump within the one that is open.
        await ctx.goto('/guide');
        await ctx.goto(link);
        await page.waitForTimeout(300);
        const top = await page.locator(`[id="${link.split('#')[1]}"]`).evaluate((section) => (section.getClientRects().length ? section.getBoundingClientRect().top : null));
        assert(top !== null, `${link} opened with its section hidden`);
        assert(top >= 0 && top < 420, `${link} opened with its section at ${Math.round(top)}px`);
      }

      let parts = 0;
      if (character) {
        await ctx.goto(character);
        const tabs = page.locator('.detail-tab-part');
        const all = await page.locator('.parts-wide > [id]').evaluateAll((list) => list.map((part) => part.id));
        const seen = new Set();
        parts = await tabs.count();
        for (let index = 0; index < parts; index += 1) {
          await tabs.nth(index).click();
          await page.waitForTimeout(200);
          const visible = await shown('.parts-wide > [id]');
          assertEqual(visible.length, 1, `Part ${index + 1} does not show alone (${visible.join()})`);
          seen.add(visible[0]);
        }
        assertEqual(seen.size, all.length, `Some parts cannot be reached: ${all.filter((id) => !seen.has(id)).join()}`);
      }
      ctx.setActual(`${sections.length} sections and ${parts} character parts show one at a time; ${links.length} links opened their section.`);
    }
  },
  {
    id: 'RSP-007',
    name: 'The number ticket stays off the art on mobile, and stars are drawn as the star of the game',
    suite: 'responsive',
    tags: ['regression', 'mobile'],
    severity: 'P2',
    viewport: 'mobile',
    preconditions: 'The mobile viewport is active (390x844).',
    steps: [
      'Open a character page and assert the ticket stands in the lower part of the art, right above the name.',
      'Open a Tidemark page and assert the ticket stands at the foot of the art, right above the name.',
      'Open pages with stars and assert each visible ★ is inside the drawn star.',
      'Open /gacha and assert a text with a star can still be found in the page.'
    ],
    expected: 'The ticket covers neither a face nor the name, and no plain ★ is visible, and texts with a star stay whole.',
    async run(ctx) {
      const { page } = ctx;
      const checked = [];
      for (const fixture of [ctx.fixtures.character, ctx.fixtures.tidemark]) {
        if (!fixture?.path) continue;
        await ctx.goto(fixture.path);
        await page.locator('.detail-hero-art img').first().waitFor({ state: 'visible' });
        const at = await page.evaluate(() => {
          const box = (selector) => document.querySelector(selector)?.getBoundingClientRect();
          const [art, ticket, name] = [box('.detail-hero-art'), box('.info-ticket'), box('.detail-hero-copy h1')];
          return art && ticket && name ? { art: art.top, half: art.top + Math.min(art.height, 352) / 2, top: ticket.top, bottom: ticket.bottom, name: name.top } : null;
        });
        assert(at, `${fixture.path} has no art, ticket or name`);
        assert(at.top >= at.half, `The ticket of ${fixture.path} starts at ${Math.round(at.top)}px, in the upper half of the art`);
        assert(at.bottom <= at.name + 1, `The ticket of ${fixture.path} covers the name`);
        checked.push(fixture.path);
      }
      assert(checked.length > 0, 'No character or Tidemark to check');

      let drawn = 0;
      for (const path of [...checked, '/characters', '/gacha', '/laimont-kitchen']) {
        await ctx.goto(path);
        const stars = await page.evaluate(() => {
          const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
          const found = { drawn: 0, plain: [] };
          for (let node = walker.nextNode(); node; node = walker.nextNode()) {
            const parent = node.parentElement;
            if (!node.data.includes('★') || !parent || parent.closest('script, style, option, .sr-only')) continue;
            if (parent.classList.contains('star')) found.drawn += getComputedStyle(parent, '::before').clipPath.startsWith('polygon') ? 1 : 0;
            else found.plain.push(node.data.trim().slice(0, 60));
          }
          return found;
        });
        assertEqual(stars.plain.join(' | '), '', `${path} shows plain ★`);
        drawn += stars.drawn;
      }
      assert(drawn > 0, 'No drawn star was found');

      await ctx.goto('/gacha');
      const label = await page.locator('.pity-ticket').first().innerText();
      assert(/\d★/.test(label), `The ticket of the guarantee reads "${label}"`);
      assert(await page.evaluate((text) => window.find(text), label), `"${label}" cannot be found in the page`);
      ctx.setActual(`${checked.length} tickets stand clear of the art and the name; ${drawn} stars are drawn.`);
    }
  }
];
