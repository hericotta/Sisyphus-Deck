import { assert, assertEqual, assertIncludes } from '../lib/assert.mjs';
import { probe } from '../lib/http.mjs';
import { config } from '../../config/qa.config.mjs';
import { at, clickUntil, mainHeading } from './helpers.mjs';

async function setLocaleCookie(context, baseUrl, locale) {
  await context.addCookies([{ name: 'locale', value: locale, url: baseUrl, sameSite: 'Lax' }]);
}

async function localeCookie(context) {
  const cookies = await context.cookies();
  return cookies.find((cookie) => cookie.name === 'locale')?.value ?? '';
}

/** Opens the settings panel of the top bar and returns its wheel of languages. */
async function openLanguageMenu(page) {
  const trigger = page.locator('header button[aria-controls="settings-panel"]');
  const panel = page.locator('#settings-panel');
  await clickUntil(page, trigger, () => panel.isVisible(), 'The settings panel did not open');
  return panel.locator('[role="listbox"][aria-labelledby="settings-language"]');
}

async function selectedLanguage(page) {
  const languages = await openLanguageMenu(page);
  const selected = languages.locator('[role="option"][aria-current="true"][aria-selected="true"]');
  const count = await selected.count();
  const text = count ? await selected.first().innerText() : '';
  await page.keyboard.press('Escape');
  return { count, text };
}

export const localeTests = [
  {
    id: 'LOC-001',
    name: 'Default locale is English when no locale cookie exists',
    suite: 'i18n',
    tags: ['regression', 'i18n'],
    severity: 'P2',
    preconditions: 'No locale cookie is set in the browser context.',
    steps: [
      'Clear the locale cookie.',
      'Open / and assert html lang=en and the document title.',
      'Open the settings panel and assert exactly one language is marked current.',
      'Restore the functional-test locale cookie.'
    ],
    expected: 'Without a cookie the app serves English and marks it as the current language.',
    async run(ctx) {
      try {
        await ctx.context.clearCookies({ name: 'locale' });
        await ctx.goto('/');
        const locale = config.locales.default;
        assertEqual(await ctx.page.getAttribute('html', 'lang'), locale, `Default html lang is not ${locale}`);
        const title = await ctx.page.title();
        assertIncludes(title, 'Sisyphus', `Unexpected default title: ${title}`);
        const current = await selectedLanguage(ctx.page);
        assertEqual(current.count, 1, 'Expected exactly one current language option');
        assertIncludes(current.text, 'English', 'English is not the current locale');
        const heading = await mainHeading(ctx.page);
        ctx.setActual(`Default locale ${locale} served; title="${title}"; H1="${heading}".`);
      } finally {
        await setLocaleCookie(ctx.context, ctx.baseUrl, 'en');
      }
    }
  },
  {
    id: 'LOC-002',
    name: 'Locale switch to English updates html lang and persists across reload',
    suite: 'i18n',
    tags: ['regression', 'i18n'],
    severity: 'P1',
    preconditions: 'The browser context starts in Vietnamese.',
    steps: [
      'Set locale=vi and open /characters.',
      'Open the settings panel in the top bar and turn the language wheel to English.',
      'Assert that the page is still Vietnamese, then press the confirm button beside the wheel.',
      'Assert html lang=en and cookie persistence after reload.'
    ],
    expected: 'The language changes only when it is confirmed: then the document language and the navigation labels are English, and the choice persists via cookie.',
    async run(ctx) {
      try {
        await setLocaleCookie(ctx.context, ctx.baseUrl, 'vi');
        await ctx.goto('/characters');
        assertEqual(await ctx.page.getAttribute('html', 'lang'), 'vi', 'Precondition failed: page is not vi');
        const languages = await openLanguageMenu(ctx.page);
        await languages.locator('[role="option"]').filter({ hasText: 'English' }).click();
        await languages.locator('[role="option"][aria-selected="true"]').filter({ hasText: 'English' }).waitFor();
        await ctx.page.waitForTimeout(500);
        assertEqual(await ctx.page.getAttribute('html', 'lang'), 'vi', 'The language changed before it was confirmed');
        assertEqual(await localeCookie(ctx.context), 'vi', 'The locale cookie changed before the language was confirmed');
        await ctx.page.locator('#settings-panel .lang-confirm').click();
        await ctx.page.waitForFunction(() => document.documentElement.lang === 'en', null, { timeout: 15000 });
        assertEqual(await localeCookie(ctx.context), 'en', 'Locale cookie was not updated to en');
        const heading = await mainHeading(ctx.page);
        assertIncludes((await ctx.page.locator('#app-sidebar').innerText()).toLowerCase(), 'characters', 'English sidebar labels not applied');
        await ctx.page.reload({ waitUntil: 'domcontentloaded' });
        await ctx.page.waitForSelector('#main-content');
        assertEqual(await ctx.page.getAttribute('html', 'lang'), 'en', 'English locale did not persist after reload');
        ctx.setActual(`Switched to English; html lang=en; cookie=en; H1="${heading}"; reload kept English.`);
      } finally {
        await setLocaleCookie(ctx.context, ctx.baseUrl, 'en');
      }
    }
  },
  {
    id: 'LOC-003',
    name: 'Locale switch to Chinese exposes zh-Hans html lang',
    suite: 'i18n',
    tags: ['regression', 'i18n'],
    severity: 'P2',
    preconditions: 'The browser context is available.',
    steps: [
      'Navigate to /api/locale/zh?redirect=/characters.',
      'Assert html lang=zh-Hans and the Chinese language option is current.',
      'Restore English.'
    ],
    expected: 'Chinese locale uses html lang=zh-Hans and applies the Chinese translation catalog.',
    async run(ctx) {
      try {
        await ctx.page.goto(`${ctx.baseUrl}/api/locale/zh?redirect=/characters`, { waitUntil: 'domcontentloaded' });
        await ctx.page.waitForSelector('#main-content');
        assertEqual(await ctx.page.getAttribute('html', 'lang'), 'zh-Hans', 'Chinese locale did not set html lang=zh-Hans');
        const current = await selectedLanguage(ctx.page);
        assertEqual(current.count, 1, 'Expected exactly one current language option');
        assertIncludes(current.text, '中文', 'Chinese language option is not marked current');
        const heading = await mainHeading(ctx.page);
        assert(heading.length > 0, 'Chinese character list H1 is empty');
        assertEqual(await localeCookie(ctx.context), 'zh', 'Locale cookie was not updated to zh');
        ctx.setActual(`Chinese locale set html lang=zh-Hans with H1="${heading}".`);
      } finally {
        await setLocaleCookie(ctx.context, ctx.baseUrl, 'en');
      }
    }
  },
  {
    id: 'LOC-006',
    name: 'Locale switch to Japanese exposes ja html lang and furigana',
    suite: 'i18n',
    tags: ['regression', 'i18n'],
    severity: 'P2',
    preconditions: 'The browser context is available.',
    steps: [
      'Navigate to /api/locale/ja?redirect=/characters/5001.',
      'Assert html lang=ja and the Japanese language option is current.',
      'Assert that rare words carry their reading in hiragana.',
      'Open another page through the sidebar and assert it is Japanese with readings, too.',
      'Restore English.'
    ],
    expected: 'Japanese pages use html lang=ja, the Japanese catalog, and hiragana above rare kanji, also after moving on inside the app.',
    async run(ctx) {
      // the text itself: a part of the page that is not drawn yet has no inner text
      const readings = () => ctx.page.locator('#main-content ruby rt').allTextContents();
      try {
        await ctx.page.goto(`${ctx.baseUrl}/api/locale/ja?redirect=/characters/5001`, { waitUntil: 'domcontentloaded' });
        await ctx.page.waitForSelector('#main-content');
        assertEqual(await ctx.page.getAttribute('html', 'lang'), 'ja', 'Japanese locale did not set html lang=ja');
        const current = await selectedLanguage(ctx.page);
        assertEqual(current.count, 1, 'Expected exactly one current language option');
        assertIncludes(current.text, '日本語', 'Japanese language option is not marked current');
        const first = await readings();
        assert(first.length > 0 && first.every((text) => /^[\u3041-\u309fー]+$/.test(text.trim())), `Readings are missing or not in hiragana: ${first.slice(0, 5)}`);
        await ctx.page.locator('#app-sidebar a[href="/tidemarks"]').first().click();
        await ctx.page.waitForURL(at('/tidemarks'));
        await ctx.page.locator('#main-content ruby rt').first().waitFor({ state: 'attached' });
        assertIncludes(await mainHeading(ctx.page), '汐痕', 'The next page is not Japanese');
        assertEqual(await localeCookie(ctx.context), 'ja', 'Locale cookie was not updated to ja');
        ctx.setActual(`Japanese locale set html lang=ja with ${first.length} readings, kept on the next page.`);
      } finally {
        await setLocaleCookie(ctx.context, ctx.baseUrl, 'en');
      }
    }
  },
  {
    id: 'LOC-008',
    name: 'A shared link opens in the language it names',
    suite: 'i18n',
    tags: ['regression', 'i18n'],
    severity: 'P1',
    preconditions: 'The browser context is available.',
    steps: [
      'Without a language cookie, open /characters/5001?lang=vi: the page is Vietnamese.',
      'Open another page through the sidebar: still Vietnamese, and its address names the language.',
      'Switch to Russian in Settings: the address follows.',
      'Open a link in English while Russian is stored: the page is English.',
      'Open a link with an unknown language: the stored one stays.',
      'Restore English.'
    ],
    expected: 'The language in a link decides how the page opens, the site stays in it, and the address bar always names the language on the page.',
    async run(ctx) {
      const { page, context, baseUrl } = ctx;
      const lang = () => page.getAttribute('html', 'lang');
      const named = (code) => page.waitForURL((url) => url.searchParams.get('lang') === code, { timeout: 10000 });
      try {
        await context.clearCookies({ name: 'locale' });
        await ctx.goto('/characters/5001?lang=vi');
        assertEqual(await lang(), 'vi', 'The link did not open in Vietnamese');
        assertEqual(await localeCookie(context), 'vi', 'The language of the link was not kept');
        assertIncludes(await page.getAttribute('meta[property="og:url"]', 'content'), '/characters/5001?lang=vi', 'Previews lose the language');
        await page.waitForSelector('html[data-ready]');
        await page.locator('#app-sidebar a[href="/tidemarks"]').first().click();
        await page.waitForURL(at('/tidemarks'));
        await named('vi');
        await page.locator('h1', { hasText: 'Vết Triều' }).waitFor();

        const languages = await openLanguageMenu(page);
        await languages.locator('[role="option"]').filter({ hasText: 'Русский' }).click();
        await languages.locator('[role="option"][aria-selected="true"]').filter({ hasText: 'Русский' }).waitFor();
        await page.locator('#settings-panel .lang-confirm').click();
        await named('ru');
        await page.locator('h1', { hasText: 'Следы прилива' }).waitFor();
        await page.reload({ waitUntil: 'domcontentloaded' });
        assertEqual(await lang(), 'ru', 'A reload brought the old language back');

        await ctx.goto('/tidemarks?lang=en');
        assertEqual(await lang(), 'en', 'The stored language won over the link');
        await ctx.goto('/tidemarks?lang=xx');
        assertEqual(await lang(), 'en', 'An unknown language changed the page');
        await named('en');
        ctx.setActual('Links opened in the language they name; the address bar followed the language of the page.');
      } finally {
        await setLocaleCookie(context, baseUrl, 'en');
      }
    }
  },
  {
    id: 'LOC-007',
    name: 'Locale switch to Russian exposes ru html lang and Russian pages',
    suite: 'i18n',
    tags: ['regression', 'i18n'],
    severity: 'P2',
    preconditions: 'The browser context is available.',
    steps: [
      'Navigate to /api/locale/ru?redirect=/characters/5001.',
      'Assert html lang=ru, the Russian language option is current and the name is Russian.',
      'Open another page through the sidebar and assert it is Russian, too.',
      'Assert that neither page shows Chinese or Japanese text.',
      'Restore English.'
    ],
    expected: 'Russian pages use html lang=ru and the Russian catalog, also after moving on inside the app, and leave no Chinese or Japanese behind.',
    async run(ctx) {
      const assertNoHan = async (page) => {
        const left = (await ctx.page.locator('#main-content').innerText()).match(/[\u3040-\u30ff\u3400-\u9fff]+/g);
        assert(!left, `${page} shows untranslated text: ${left?.slice(0, 5)}`);
      };
      try {
        await ctx.page.goto(`${ctx.baseUrl}/api/locale/ru?redirect=/characters/5001`, { waitUntil: 'domcontentloaded' });
        await ctx.page.waitForSelector('#main-content');
        assertEqual(await ctx.page.getAttribute('html', 'lang'), 'ru', 'Russian locale did not set html lang=ru');
        const current = await selectedLanguage(ctx.page);
        assertEqual(current.count, 1, 'Expected exactly one current language option');
        assertIncludes(current.text, 'Русский', 'Russian language option is not marked current');
        assertIncludes(await mainHeading(ctx.page), 'Зеро', 'The character has no Russian name');
        await assertNoHan('The character page');
        await ctx.page.locator('#app-sidebar a[href="/tidemarks"]').first().click();
        await ctx.page.waitForURL(at('/tidemarks'));
        await ctx.page.locator('h1', { hasText: 'Следы прилива' }).waitFor();
        await assertNoHan('The next page');
        assertEqual(await localeCookie(ctx.context), 'ru', 'Locale cookie was not updated to ru');
        ctx.setActual('Russian locale set html lang=ru with Russian names, kept on the next page.');
      } finally {
        await setLocaleCookie(ctx.context, ctx.baseUrl, 'en');
      }
    }
  },
  {
    id: 'LOC-009',
    name: 'No Chinese is left behind when the language changes on an open page',
    suite: 'i18n',
    tags: ['regression', 'i18n'],
    severity: 'P1',
    preconditions: 'The browser context is available.',
    steps: [
      'In Vietnamese, open the archives of /characters/5001, which are fetched one step after the page.',
      'Switch to English in Settings: the open archives are English, without Chinese or Vietnamese.',
      'Go on to another character: its page shows its own archives.',
      'Open a link in Chinese in a second tab, come back and go on in the first: its pages stay English.',
      'Ask for a page while the other language is stored, as with two windows side by side: it is in one language throughout.',
      'Restore English.'
    ],
    expected: 'Every text of a page is in the language of the page, whatever was loaded before and whatever another tab shows.',
    async run(ctx) {
      const { page, context, baseUrl } = ctx;
      const main = page.locator('#main-content');
      const foreign = async () => (await main.innerText()).match(/[\u3400-\u9fff]{2,}|[^\s]*[ăđơưạảấầẩậắằặẹẻẽếềểễệỉịọỏốồổỗộớờởợụủứừửữự][^\s]*/gi)?.slice(0, 5);
      const archives = page.locator('#story details.story-chapter:has(.story-body)');
      const second = page.locator('#story details.story-chapter[open] .story-body').nth(1);
      const goTo = async (path) => {
        await main.evaluate((element, href) => {
          const link = Object.assign(document.createElement('a'), { href, textContent: 'test' });
          element.append(link);
          link.click();
          link.remove();
        }, path);
        await page.waitForURL(at(path));
      };
      let other;
      try {
        await ctx.goto('/characters/5001?lang=vi');
        await page.waitForSelector('html[data-ready]');
        for (const summary of await page.locator('#story details.story-chapter > summary').all()) await summary.click();
        await second.waitFor();
        const vietnamese = await second.innerText();

        const languages = await openLanguageMenu(page);
        await languages.locator('[role="option"]').filter({ hasText: 'English' }).click();
        await languages.locator('[role="option"][aria-selected="true"]').filter({ hasText: 'English' }).waitFor();
        await page.locator('#settings-panel .lang-confirm').click();
        await page.waitForURL((url) => url.searchParams.get('lang') === 'en', { timeout: 10000 });
        await page.waitForFunction((old) => {
          const text = document.querySelectorAll('#story details.story-chapter[open] .story-body')[1]?.textContent;
          return text && text !== old;
        }, vietnamese);
        assertEqual(JSON.stringify(await foreign()), undefined, 'Another language is left after switching to English');
        const first = await second.innerText();

        await page.keyboard.press('Escape');
        await goTo('/characters/5010');
        await page.waitForFunction((old) => {
          const text = document.querySelectorAll('#story details.story-chapter[open] .story-body')[1]?.textContent;
          return text && text !== old;
        }, first);
        const fresh = await probe(`${baseUrl}/characters/5010/story?locale=en`);
        const start = (await second.innerText()).trim().slice(0, 40);
        assertIncludes(JSON.stringify(JSON.parse(fresh.text)), JSON.stringify(start).slice(1, -1), 'The archives of the character before are still shown');

        other = await context.newPage();
        await other.goto(`${baseUrl}/items?lang=zh`, { waitUntil: 'domcontentloaded' });
        await page.bringToFront();
        await page.evaluate(() => window.dispatchEvent(new Event('focus')));
        await goTo('/tidemarks');
        await page.locator('h1', { hasText: 'Tidemarks' }).waitFor();
        assertEqual(JSON.stringify(await foreign()), undefined, 'Another tab changed the texts of this one');
        assertEqual(await page.getAttribute('html', 'lang'), 'en', 'Another tab changed the language of this one');

        // The page is asked for while the pointer is over its link, before this window has the focus again.
        await setLocaleCookie(context, baseUrl, 'zh');
        const link = page.locator('#app-sidebar a[href="/"]').last();
        const asked = page.waitForResponse((response) => response.url().includes('__data.json'));
        await link.hover();
        await asked;
        await link.click();
        await page.waitForURL(at('/'));
        const code = await page.getAttribute('html', 'lang');
        assertEqual(new URL(page.url()).searchParams.get('lang'), code === 'zh-Hans' ? 'zh' : code, 'The address names another language than the page');
        if (code !== 'zh-Hans') assertEqual(JSON.stringify(await foreign()), undefined, 'The page mixes two languages');
        else assertIncludes(await mainHeading(page), '资料', 'The page mixes two languages');

        ctx.setActual(`Archives followed the language and the character (${await archives.count()} on the page); another tab in Chinese left this one English.`);
      } finally {
        await other?.close();
        await setLocaleCookie(context, baseUrl, 'en');
      }
    }
  },
  {
    id: 'LOC-004',
    name: 'Invalid locale endpoint returns HTTP 400 without setting a locale',
    suite: 'i18n',
    tags: ['regression', 'api', 'i18n'],
    severity: 'P2',
    preconditions: 'The app is reachable over HTTP.',
    steps: [
      'Request /api/locale/xx without following redirects.',
      'Assert HTTP 400 and the unsupported-locale response.'
    ],
    expected: 'Unsupported locale codes are rejected with HTTP 400.',
    async run(ctx) {
      const response = await probe(`${ctx.baseUrl}/api/locale/xx`);
      assertEqual(response.status, 400, `Expected HTTP 400 for unsupported locale, got ${response.status}`);
      assertIncludes(response.text, 'Unsupported locale', 'Unsupported locale response body is not explicit');
      ctx.setActual('Unsupported locale xx returned HTTP 400 with "Unsupported locale".');
    }
  },
  {
    id: 'LOC-005',
    name: 'Locale redirect parameter rejects protocol-relative and external targets',
    suite: 'i18n',
    tags: ['regression', 'api', 'security', 'i18n'],
    severity: 'P1',
    preconditions: 'The app is reachable over HTTP.',
    steps: [
      'Request /api/locale/en?redirect=/characters and assert a 303 to /characters.',
      'Request redirect=//evil.example and assert a 303 to /.',
      'Request redirect=https://evil.example and assert a 303 to /.'
    ],
    expected: 'Only local absolute paths are accepted as locale redirect targets; open redirects are rejected.',
    async run(ctx) {
      const safe = await probe(`${ctx.baseUrl}/api/locale/en?redirect=%2Fcharacters`);
      assertEqual(safe.status, 303, `Safe locale redirect returned ${safe.status}`);
      assertEqual(safe.headers.location, '/characters', `Safe redirect location was ${safe.headers.location}`);

      for (const target of ['//evil.example', 'https://evil.example']) {
        const response = await probe(`${ctx.baseUrl}/api/locale/en?redirect=${encodeURIComponent(target)}`);
        assertEqual(response.status, 303, `Unsafe redirect ${target} returned ${response.status}`);
        assertEqual(response.headers.location, '/', `Open redirect accepted for ${target}: ${response.headers.location}`);
      }
      ctx.setActual('Safe local redirect preserved; protocol-relative and absolute external redirects were reduced to /.');
    }
  }
];
