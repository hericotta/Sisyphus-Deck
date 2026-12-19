import type { RequestHandler } from './$types';
import { isAvailableLocale } from '#lib/languages';
import { safeRedirectTarget } from '#lib/server/safe-redirect';
import { redirect } from '@sveltejs/kit';

export const GET: RequestHandler = ({ params, cookies, url }) => {
  const locale = params.locale;
  if (!isAvailableLocale(locale)) {
    return new Response('Unsupported locale', { status: 400 });
  }
  cookies.set('locale', locale, {
    path: '/',
    httpOnly: false,
    sameSite: 'lax',
    secure: url.protocol === 'https:',
    maxAge: 60 * 60 * 24 * 365
  });
  throw redirect(303, safeRedirectTarget(url.searchParams.get('redirect'), url.origin, url.searchParams));
};
