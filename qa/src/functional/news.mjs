import { assert, assertEqual } from '../lib/assert.mjs';
import { announcementIds } from '../lib/news.mjs';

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

/** Whether the pop-up stays away: it opens as soon as the page runs, so wait for that and a little longer. */
async function staysClosed(ctx, path) {
  await ctx.goto(path);
  await ctx.page.waitForSelector('html[data-ready]', { timeout: 10_000 });
  await ctx.page.waitForTimeout(700);
  return !(await ctx.page.locator(POPUP).isVisible());
}

async function newsCookie(ctx, name) {
  return (await ctx.context.cookies()).find((cookie) => cookie.name === name);
}

const daysLeft = (cookie) => (cookie.expires - Date.now() / 1000) / 86_400;

export const newsTests = [
  {
    id: 'NEWS-001',
    name: 'An unread announcement pops up and stays away once marked as read',
    suite: 'presentation',
    tags: ['regression', 'presentation'],
    severity: 'P1',
    preconditions: 'The browser has no news cookie.',
    steps: [
      'Open /characters as a new visitor and assert that the pop-up shows the announcement.',
      'Press "Read, don\'t show again" and leave the page at once.',
      'Open the same page and another one: no pop-up.',
      'Clear the cookie: the pop-up is back.'
    ],
    expected: 'The pop-up shows what is unread; an announcement marked as read never pops up again in this browser.',
    async run(ctx) {
      await asNewVisitor(ctx);
      const popup = await openPopup(ctx, '/characters');
      assert((await popup.locator('article').count()) > 0, 'The pop-up shows no announcement');
      assert(await popup.evaluate((el) => el.matches(':modal')), 'The pop-up does not keep the page behind it inert');
      // Leaving at once must not lose the mark.
      await popup.evaluate((el) => {
        el.querySelector('.btn-primary').click();
        location.href = '/items';
      });
      await ctx.page.waitForURL('**/items');
      const cookie = await newsCookie(ctx, 'news-read');
      assert(cookie && daysLeft(cookie) > 300, 'The read mark is not kept for good');
      assert(await staysClosed(ctx, '/characters'), 'The pop-up came back after a reload');
      assert(await staysClosed(ctx, '/'), 'The pop-up came back on another page');
      await asNewVisitor(ctx);
      await openPopup(ctx, '/');
      ctx.setActual(`Read mark "${cookie.value}" kept for ${Math.round(daysLeft(cookie))} days; no pop-up afterwards.`);
    }
  },
  {
    id: 'NEWS-002',
    name: 'Closing the pop-up without reading puts the announcement off for a day',
    suite: 'presentation',
    tags: ['regression', 'presentation'],
    severity: 'P2',
    preconditions: 'The browser has no news cookie.',
    steps: [
      'Open / as a new visitor and press Escape; do the same with "Later" and with the close button.',
      'Assert that nothing is marked as read and that the pop-up stays away for a day at most.',
      'Assert that an unknown id in the cookie does not hide an announcement.'
    ],
    expected: 'Escape, "Later" and the close button hide the pop-up for one day, not for good.',
    async run(ctx) {
      const ways = {
        Escape: () => ctx.page.keyboard.press('Escape'),
        Later: () => ctx.page.locator(`${POPUP} .btn:not(.btn-primary)`).click(),
        close: () => ctx.page.locator(`${POPUP} .disc-close`).click()
      };
      for (const [name, close] of Object.entries(ways)) {
        await asNewVisitor(ctx);
        const popup = await openPopup(ctx, '/');
        await close();
        await popup.waitFor({ state: 'hidden' });
        assert(!(await newsCookie(ctx, 'news-read')), `${name} marked the announcement as read`);
        const later = await newsCookie(ctx, 'news-later');
        assert(later && daysLeft(later) > 0.9 && daysLeft(later) <= 1.01, `${name} did not put it off for a day`);
        assert(await staysClosed(ctx, '/items'), `The pop-up came back right after ${name}`);
      }
      await asNewVisitor(ctx);
      await ctx.context.addCookies([{ name: 'news-read', value: 'an-older-one', url: ctx.baseUrl, sameSite: 'Lax' }]);
      await openPopup(ctx, '/');
      ctx.setActual('Escape, "Later" and the close button each hide the pop-up for one day.');
    }
  },
  {
    id: 'NEWS-003',
    name: 'The pop-up fits a phone and leaves the announcements page alone',
    suite: 'presentation',
    tags: ['regression', 'presentation', 'responsive'],
    severity: 'P2',
    viewport: 'mobile',
    preconditions: 'The browser has no news cookie.',
    steps: [
      'Open / on a phone and compare the pop-up and its buttons with the screen.',
      'Open /announcements: no pop-up over the page that says the same.'
    ],
    expected: 'The whole pop-up is on the screen, its buttons are at least 44 px high, and /announcements shows none.',
    async run(ctx) {
      await asNewVisitor(ctx);
      const popup = await openPopup(ctx, '/');
      await ctx.page.waitForTimeout(400);
      const fit = await popup.evaluate((el) => {
        const box = el.getBoundingClientRect();
        return {
          inside: box.left >= 0 && box.top >= 0 && box.right <= innerWidth && box.bottom <= innerHeight,
          buttons: [...el.querySelectorAll('.btn')].map((button) => Math.round(button.getBoundingClientRect().height))
        };
      });
      assert(fit.inside, 'The pop-up runs off the screen');
      assertEqual(fit.buttons.filter((height) => height < 44).length, 0, `Low buttons: ${fit.buttons.join(', ')} px`);
      assert(await staysClosed(ctx, '/announcements'), 'The pop-up covers the announcements page');
      ctx.setActual(`The pop-up is on the screen, buttons ${fit.buttons.join(' and ')} px high; none on /announcements (${announcementIds.length} announcement(s)).`);
    }
  }
];
