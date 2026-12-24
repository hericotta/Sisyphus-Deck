import { assert, assertEqual } from '../lib/assert.mjs';
import { newestAnnouncementId } from '../lib/news.mjs';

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
      'Open / on a phone: the text is cut, "show more" is there, the window and its buttons are on the screen.',
      'Press "show more": the whole text can be read; press it again: the text is cut again.',
      'Open /announcements as a new visitor: no window over the page that says the same.'
    ],
    expected: 'A long announcement starts shortened, opens in full in the window, and /announcements shows no window.',
    async run(ctx) {
      await asNewVisitor(ctx);
      const popup = await openPopup(ctx, '/');
      const more = popup.locator('button[aria-expanded]');
      await more.waitFor({ state: 'visible', timeout: 5_000 });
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
      await asNewVisitor(ctx);
      assert(await staysClosed(ctx, '/announcements'), 'The window covers the announcements page');
      ctx.setActual(`The window is ${short.height} px high, ${full.height} px with the whole text; none on /announcements.`);
    }
  }
];
