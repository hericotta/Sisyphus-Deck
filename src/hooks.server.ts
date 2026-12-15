import type { Handle } from '@sveltejs/kit/hooks';
import { redirect } from '@sveltejs/kit';
import { defaultLocale, htmlLangForLocale, isAvailableLocale } from '#lib/languages';

export const handle: Handle = async ({ event, resolve }) => {
  // /tide-scars was renamed to /tidemarks; keep old links (and their query) working.
  const { pathname, search } = event.url;
  if (pathname === '/tide-scars' || pathname.startsWith('/tide-scars/')) {
    redirect(301, `/tidemarks${pathname.slice('/tide-scars'.length)}${search}`);
  }

  const cookie = event.cookies.get('locale');
  event.locals.locale = isAvailableLocale(cookie) ? (cookie as string) : defaultLocale();

  const response = await resolve(event, {
    transformPageChunk: ({ html }) => html.replace('%lang%', htmlLangForLocale(event.locals.locale))
  });

  response.headers.set('x-content-type-options', 'nosniff');
  response.headers.set('x-frame-options', 'DENY');
  response.headers.set('referrer-policy', 'strict-origin-when-cross-origin');
  response.headers.set('permissions-policy', 'camera=(), microphone=(), geolocation=()');
  response.headers.set(
    'content-security-policy',
    "frame-ancestors 'none'; base-uri 'self'; object-src 'none'"
  );
  response.headers.set('strict-transport-security', 'max-age=31536000');

  const contentType = response.headers.get('content-type') ?? '';
  if (contentType.includes('text/html') && !response.headers.has('cache-control')) {
    response.headers.set('cache-control', 'private, no-cache, must-revalidate');
    response.headers.set('vary', 'cookie');
  }

  return response;
};
