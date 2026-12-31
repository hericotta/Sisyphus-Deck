import { assert, assertEqual } from '../lib/assert.mjs';
import { announcementIds, contactIds, newestAnnouncementId } from '../lib/news.mjs';

const POPUP = 'dialog[aria-labelledby="news-popup-title"]';

/** A visitor who has not seen any announcement yet. */
async function asNewVisitor(ctx) {
  await ctx.context.clearCookies({ name: /^news-/ });
}

async function openPopup(ctx, path) {
  await ctx.goto(path);
  const popup = ctx.page.locator(POPUP);
  await popup.waitFor({ state: 'visible', timeout: 10_000 });
  return popup;
}

/** The button on /announcements that opens the window of an announcement again; its card may be folded. */
async function windowButton(ctx, id) {
  const card = ctx.page.locator(`article#${id}`);
  const fold = card.locator('details:not([open]) > summary');
  if (await fold.count()) await fold.click();
  return card.locator('button[aria-haspopup="dialog"]');
}

/** An announcement of several paragraphs: longer than what a phone shows at first. */
const LONG_ANNOUNCEMENT = 'operation-and-copyright';

/** Whether the pop-up stays away: it opens as soon as the page runs, so wait for that and a little longer. */
async function staysClosed(ctx, path) {
  await ctx.goto(path);
  await ctx.page.waitForSelector('html[data-ready]', { timeout: 10_000 });
  await ctx.page.waitForTimeout(700);
  return !(await ctx.page.locator(POPUP).isVisible());
}

async function seenCookie(ctx) {
  return (await ctx.context.cookies()).find((cookie) => cookie.name === 'news-seen');
}

const daysLeft = (cookie) => (cookie.expires - Date.now() / 1000) / 86_400;

export const newsTests = [
  {
    id: 'NEWS-001',
    name: 'The newest announcement opens in a window once',
    suite: 'presentation',
    tags: ['regression', 'presentation'],
    severity: 'P1',
    preconditions: 'The browser has no news cookie.',
    steps: [
      'Open /characters as a new visitor and assert that the window shows the newest announcement and no other.',
      'Leave the page at once without closing the window.',
      'Open the same page and another one: no window.',
      'Clear the cookie, then name only an older announcement in it: the window is back both times.'
    ],
    expected: 'The newest announcement is shown one time in this browser; only a newer one opens the window again.',
    async run(ctx) {
      await asNewVisitor(ctx);
      const popup = await openPopup(ctx, '/characters');
      assertEqual(await popup.locator('h3').count(), 1, 'The window does not show exactly one announcement');
      assert(await popup.evaluate((el) => el.matches(':modal')), 'The window does not keep the page behind it inert');
      const cookie = await seenCookie(ctx);
      assertEqual(cookie?.value, newestAnnouncementId, 'The cookie does not name the newest announcement');
      assert(daysLeft(cookie) > 300, 'The mark is not kept for good');
      assert(await staysClosed(ctx, '/characters'), 'The window came back after a reload');
      assert(await staysClosed(ctx, '/'), 'The window came back on another page');
      await asNewVisitor(ctx);
      await openPopup(ctx, '/');
      await asNewVisitor(ctx);
      await ctx.context.addCookies([{ name: 'news-seen', value: 'an-older-one', url: ctx.baseUrl, sameSite: 'Lax' }]);
      await openPopup(ctx, '/');
      ctx.setActual(`"${cookie.value}" was shown once and is remembered for ${Math.round(daysLeft(cookie))} days.`);
    }
  },
  {
    id: 'NEWS-002',
    name: 'The announcement window can only be closed',
    suite: 'presentation',
    tags: ['regression', 'presentation'],
    severity: 'P2',
    preconditions: 'The browser has no news cookie.',
    steps: [
      'Open / as a new visitor and assert that the window has one button besides the cross, and it closes the window.',
      'Close it with the button, the cross, Escape and a press beside the window, each as a new visitor.',
      'Open another page after each: no window.'
    ],
    expected: 'Every way of closing does the same: the window goes and does not come back.',
    async run(ctx) {
      const ways = {
        button: (popup) => popup.locator('.btn').click(),
        cross: (popup) => popup.locator('.disc-close').click(),
        Escape: () => ctx.page.keyboard.press('Escape'),
        beside: () => ctx.page.mouse.click(5, 5)
      };
      for (const [name, close] of Object.entries(ways)) {
        await asNewVisitor(ctx);
        const popup = await openPopup(ctx, '/');
        assertEqual(await popup.locator('.btn').count(), 1, 'The window has more than one button to choose from');
        await close(popup);
        await popup.waitFor({ state: 'hidden' });
        assert(await staysClosed(ctx, '/items'), `The window came back after closing it with: ${name}`);
      }
      ctx.setActual(`Closed by ${Object.keys(ways).join(', ')}; the window did not come back.`);
    }
  },
  {
    id: 'NEWS-003',
    name: 'The announcement window is short on a phone and opens in full on request',
    suite: 'presentation',
    tags: ['regression', 'presentation', 'responsive'],
    severity: 'P2',
    viewport: 'mobile',
    preconditions: 'The browser has no news cookie.',
    steps: [
      'Open / on a phone: the window of the newest announcement and its buttons are on the screen, with "show more" exactly if its text is cut.',
      'Open /announcements as a new visitor: no window over the page that says the same.',
      'Open the window of a long announcement there: the text is cut, "show more" is there, the window and its buttons are on the screen.',
      'Press "show more": the whole text can be read; press it again: the text is cut again.'
    ],
    expected: 'A long announcement starts shortened, opens in full in the window, and /announcements shows no window.',
    async run(ctx) {
      await asNewVisitor(ctx);
      const popup = await openPopup(ctx, '/');
      const more = popup.locator('button[aria-expanded]');
      const measure = () =>
        popup.evaluate((el) => {
          const box = el.getBoundingClientRect();
          const text = el.querySelector('#news-popup-text');
          return {
            inside: box.left >= 0 && box.top >= 0 && box.right <= innerWidth && box.bottom <= innerHeight,
            height: Math.round(box.height),
            hidden: text.scrollHeight - text.clientHeight,
            low: [...el.querySelectorAll('.btn, button[aria-expanded]')].filter((b) => b.getBoundingClientRect().height < 44).length
          };
        });
      await ctx.page.waitForTimeout(400);
      const newest = await measure();
      assert(newest.inside, 'The window of the newest announcement runs off the screen');
      assertEqual(newest.low, 0, 'A button of the newest announcement is less than 44 px high');
      assertEqual(await more.isVisible(), newest.hidden > 1, '"Show more" does not go with a text that is cut');
      await asNewVisitor(ctx);
      assert(await staysClosed(ctx, '/announcements'), 'The window covers the announcements page');
      await (await windowButton(ctx, LONG_ANNOUNCEMENT)).click();
      await popup.waitFor({ state: 'visible', timeout: 10_000 });
      await more.waitFor({ state: 'visible', timeout: 5_000 });
      await ctx.page.waitForTimeout(400);
      const short = await measure();
      assert(short.hidden > 1, 'The text is not shortened');
      assert(short.inside, 'The window runs off the screen');
      assertEqual(short.low, 0, 'A button is less than 44 px high');
      await more.click();
      const full = await measure();
      assert(full.hidden <= 1, 'Part of the text stays hidden after "show more"');
      assert(full.inside, 'The window runs off the screen once the text is open');
      assert(full.height > short.height, 'The window did not grow');
      assertEqual(await more.getAttribute('aria-expanded'), 'true', 'The button does not say that the text is open');
      await more.click();
      assert((await measure()).hidden > 1, 'The text is not shortened again');
      ctx.setActual(`The window of a long announcement is ${short.height} px high, ${full.height} px with the whole text; none opens by itself on /announcements.`);
    }
  },
  {
    id: 'NEWS-004',
    name: 'Every announcement opens its window again from the announcements page',
    suite: 'presentation',
    tags: ['regression', 'presentation', 'accessibility'],
    severity: 'P2',
    preconditions: 'The visitor has seen the newest announcement.',
    steps: [
      'Open /announcements and press the button of each announcement in turn.',
      'Assert that the window shows that announcement and no other, closes with its button, and gives the focus back.',
      'Open / after that: no window, and the cookie is as it was.'
    ],
    expected: 'Each announcement can be seen in its window as often as the visitor likes; nothing opens by itself because of it.',
    async run(ctx) {
      const before = (await seenCookie(ctx))?.value;
      await ctx.goto('/announcements');
      await ctx.page.waitForSelector('html[data-ready]', { timeout: 10_000 });
      const popup = ctx.page.locator(POPUP);
      assertEqual(await popup.count(), 0, 'A window is there before anyone asked for it');
      for (const id of announcementIds) {
        const card = ctx.page.locator(`article#${id}`);
        const button = await windowButton(ctx, id);
        for (let time = 1; time <= 2; time += 1) {
          await button.click();
          await popup.waitFor({ state: 'visible', timeout: 10_000 });
          assertEqual((await popup.locator('h3').innerText()).trim(), (await card.locator('h2').innerText()).trim(), `${id}: the window shows another announcement`);
          await popup.locator('.btn').click();
          await popup.waitFor({ state: 'detached' });
          assert(await button.evaluate((el) => el === document.activeElement), `${id}: the focus does not come back to the button`);
        }
      }
      assert(await staysClosed(ctx, '/'), 'A window opened by itself after that');
      assertEqual((await seenCookie(ctx))?.value, before, 'Looking again changed what counts as seen');
      ctx.setActual(`${announcementIds.length} announcements, each opened twice.`);
    }
  },
  {
    id: 'NEWS-005',
    name: 'The Christmas window moves, and stands still where motion is reduced',
    suite: 'presentation',
    tags: ['regression', 'presentation', 'accessibility', 'responsive'],
    severity: 'P3',
    preconditions: 'The visitor has seen the newest announcement.',
    steps: [
      'Open the window of the Christmas announcement from /announcements: snow, lights and the gift are animated.',
      'Assert that the picture is hidden from assistive technology and takes no presses.',
      'Do the same with reduced motion: nothing moves, and the gift is open.'
    ],
    expected: 'The decoration never covers or replaces the text, and respects the wish for less motion.',
    async run(ctx) {
      const look = async () => {
        await ctx.goto('/announcements');
        await ctx.page.waitForSelector('html[data-ready]', { timeout: 10_000 });
        await ctx.page.locator('article#christmas-2026 button[aria-haspopup="dialog"]').click();
        const popup = ctx.page.locator(POPUP);
        await popup.waitFor({ state: 'visible', timeout: 10_000 });
        await ctx.page.waitForTimeout(400);
        return popup.evaluate((el) => {
          const box = (selector) => el.querySelector(selector).getBoundingClientRect();
          const scene = box('.scene');
          const ticket = box('.present-rise');
          return {
            moving: el.getAnimations({ subtree: true }).filter((one) => one.playState === 'running').length,
            hidden: ['.scene', '.snowfall', '.snow-cap'].every((one) => el.querySelector(one).getAttribute('aria-hidden') === 'true'),
            through: ['.snowfall', '.snow-cap'].every((one) => getComputedStyle(el.querySelector(one)).pointerEvents === 'none'),
            open: ticket.width > 60 && ticket.top >= scene.top && ticket.bottom <= scene.bottom,
            above: scene.bottom <= box('h3').top
          };
        });
      };
      await ctx.page.emulateMedia({ reducedMotion: 'no-preference' }); // the browser of these tests asks for less
      const usual = await look();
      assert(usual.moving >= 10, `Only ${usual.moving} parts of the picture move`);
      assert(usual.hidden && usual.through, 'The decoration is announced or takes presses');
      assert(usual.above, 'The picture covers the title');
      await ctx.page.emulateMedia({ reducedMotion: 'reduce' });
      const still = await look();
      assertEqual(still.moving, 0, 'Something moves although less motion is asked for');
      assert(still.open, 'The gift is not open in the still picture');
      ctx.setActual(`${usual.moving} moving parts as a rule, none with reduced motion.`);
    }
  },
  {
    id: 'NEWS-006',
    name: 'An announcement that asks for messages says where to write, in its window as well',
    suite: 'presentation',
    tags: ['regression', 'presentation', 'responsive'],
    severity: 'P2',
    viewport: 'mobile',
    preconditions: 'The visitor has seen the newest announcement.',
    steps: [
      'Open /announcements on a phone and compare the links below each announcement with those at the foot of the page.',
      'Open the window of each and assert that the same links are on the screen while its text is still shortened.',
      'Assert that they open in a new tab, carry the name of the app and are at least 44 px wide and high.'
    ],
    expected: 'The contacts can be reached from the window, which covers those of the page; other announcements show none.',
    async run(ctx) {
      await ctx.goto('/announcements');
      await ctx.page.waitForSelector('html[data-ready]', { timeout: 10_000 });
      const hrefs = (root) => root.locator('a[target="_blank"]').evaluateAll((links) => links.map((link) => link.href));
      const foot = ctx.page.locator('nav[aria-labelledby="contact-title"]');
      const contacts = await hrefs(foot);
      assert(contacts.length > 0, 'The foot of the page names no contact');
      // Only icons are shown, so each needs its name as a tooltip and for screen readers.
      const unnamed = (root) => root.locator('a[target="_blank"]').evaluateAll((links) => links.filter((link) => !link.title || !link.ariaLabel?.startsWith(link.title)).length);
      assertEqual(await unnamed(foot), 0, 'A contact at the foot of the page has no name');
      const popup = ctx.page.locator(POPUP);
      for (const id of announcementIds) {
        const expected = contactIds.includes(id) ? contacts : [];
        const card = ctx.page.locator(`article#${id}`);
        const fold = card.locator('details:not([open]) > summary');
        if (await fold.count()) await fold.click();
        assertEqual(JSON.stringify(await hrefs(card)), JSON.stringify(expected), `${id}: wrong contacts on the page`);
        await card.locator('button[aria-haspopup="dialog"]').click();
        await popup.waitFor({ state: 'visible', timeout: 10_000 });
        assertEqual(JSON.stringify(await hrefs(popup)), JSON.stringify(expected), `${id}: wrong contacts in the window`);
        assertEqual(await unnamed(popup), 0, `${id}: a contact in the window has no name`);
        for (const box of await popup.locator('a[target="_blank"]').evaluateAll((links) => links.map((link) => link.getBoundingClientRect().toJSON()))) {
          assert(box.top >= 0 && box.bottom <= 844 && box.height >= 44 && box.width >= 44, `${id}: a contact is off the screen or hard to press`);
        }
        await popup.locator('.btn').click();
        await popup.waitFor({ state: 'detached' });
      }
      ctx.setActual(`${contactIds.length} of ${announcementIds.length} announcements ask for messages, each with ${contacts.length} contacts.`);
    }
  }
];
