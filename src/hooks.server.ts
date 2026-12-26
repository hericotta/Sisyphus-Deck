import '#lib/server/messages';
import type { Handle } from '@sveltejs/kit/hooks';
import { redirect } from '@sveltejs/kit';
import { defaultLocale, htmlLangForLocale, isAvailableLocale } from '#lib/languages';
import { LANG_PARAM, withLang } from '#lib/link-language';
import { PLAYER_COOKIE } from '#lib/player';
import { keepPlayer, readPlayer } from '#lib/server/player';

export const handle: Handle = async ({ event, resolve }) => {
  // /tide-scars was renamed to /tidemarks; keep old links (and their query) working.
  const { pathname, search } = event.url;
  if (pathname === '/tide-scars' || pathname.startsWith('/tide-scars/')) {
    redirect(301, `/tidemarks${pathname.slice('/tide-scars'.length)}${search}`);
  }

  const cookie = event.cookies.get('locale');
  event.locals.locale = isAvailableLocale(cookie) ? cookie : defaultLocale();

  // A shared link names its language, and the site stays in it from there on. Only when a page is
  // opened: inside the app the cookie counts, as an address can be older than the last choice.
  const asked = event.request.method === 'GET' && !event.isDataRequest && !pathname.startsWith('/api/') ? event.url.searchParams.get(LANG_PARAM) : null;
  // A first visit without a language in the address goes to the address that names the default one.
  // Browsers only: search engines and link previews keep getting the page at the address they ask for.
  const { route, request } = event;
  if (route.id && request.method === 'GET' && request.headers.get('sec-fetch-dest') === 'document' && !pathname.startsWith('/api/') && !pathname.includes('.') && !isAvailableLocale(cookie) && !isAvailableLocale(asked)) {
    return new Response(null, { status: 307, headers: { location: withLang(event.url.href, defaultLocale()), 'cache-control': 'no-store' } });
  }

  if (isAvailableLocale(asked) && asked !== cookie) {
    event.locals.locale = asked;
    event.cookies.set('locale', asked, {
      path: '/',
      httpOnly: false,
      sameSite: 'lax',
      secure: event.url.protocol === 'https:',
      maxAge: 60 * 60 * 24 * 365
    });
  }

  const player = readPlayer(event.cookies.get(PLAYER_COOKIE));
  event.locals.player = player;
  // Browsers drop a cookie after 400 days: each visit starts the count again.
  if (player && event.request.headers.get('sec-fetch-dest') === 'document') keepPlayer(event.cookies, event.url, player);

  const { locale } = event.locals;
  const response = await resolve(event, {
    // Load the fonts together with the style sheet instead of after it: the display numerals are
    // on every page, and a font that comes late makes the browser lay the page out again.
    preload: ({ type, path }) =>
      type === 'js' ||
      type === 'css' ||
      path.includes('noto-sans-latin-wght') ||
      path.includes('archivo-black-latin-400') ||
      (locale === 'vi' && path.includes('noto-sans-vietnamese-wght')) ||
      (locale === 'ru' && path.includes('noto-sans-cyrillic-wght')),
    transformPageChunk: ({ html }) => withShareTitle(html.replace('%lang%', htmlLangForLocale(event.locals.locale)))
  });

  response.headers.set('x-content-type-options', 'nosniff');
  response.headers.set('x-frame-options', 'DENY');
  response.headers.set('referrer-policy', 'strict-origin-when-cross-origin');
  response.headers.set('permissions-policy', 'accelerometer=(), browsing-topics=(), camera=(), display-capture=(), geolocation=(), gyroscope=(), hid=(), magnetometer=(), microphone=(), midi=(), payment=(), serial=(), usb=()');
  // No other site may hold a reference to these windows or load the answers as its own resources.
  response.headers.set('cross-origin-opener-policy', 'same-origin');
  response.headers.set('cross-origin-resource-policy', 'same-origin');
  // Pages carry the full policy of vite.config.ts; this one is for every other answer.
  if (!response.headers.has('content-security-policy')) {
    response.headers.set(
      'content-security-policy',
      "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'"
    );
  }
  response.headers.set('strict-transport-security', 'max-age=31536000');

  const contentType = response.headers.get('content-type') ?? '';
  if (contentType.includes('text/html') && !response.headers.has('cache-control')) {
    response.headers.set('cache-control', 'private, no-cache, must-revalidate');
    response.headers.set('vary', 'cookie');
  }

  return response;
};

/** Mirror the page's final <title> into og:title / twitter:title so link previews show the page name. */
function withShareTitle(html: string): string {
  if (html.includes('property="og:title"')) return html;
  const match = /<title>([^<]*)<\/title>/.exec(html);
  if (!match) return html;
  const title = match[1].replace(/"/g, '&quot;');
  const tags = `<meta property="og:title" content="${title}"><meta name="twitter:title" content="${title}">`;
  return html.slice(0, match.index + match[0].length) + tags + html.slice(match.index + match[0].length);
}
