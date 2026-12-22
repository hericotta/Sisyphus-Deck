import { assert, assertAtLeast, assertEqual, assertIncludes, assertMatch } from '../lib/assert.mjs';
import { probe } from '../lib/http.mjs';

async function securityHeaders(url) {
  return probe(url);
}

export const apiTests = [
  {
    id: 'API-001',
    name: 'Removed admin and raw-table routes return HTTP 404',
    suite: 'api',
    tags: ['regression', 'api'],
    severity: 'P1',
    preconditions: 'The app is reachable over HTTP.',
    steps: ['Request /admin, /admin/login, /database, /database/Hero and /api/raw/Hero.', 'Assert HTTP 404 for each.'],
    expected: 'The admin console and raw-table browser are gone from the public site.',
    async run(ctx) {
      for (const path of ['/admin', '/admin/login', '/database', '/database/Hero', '/api/raw/Hero']) {
        const response = await probe(`${ctx.baseUrl}${path}`);
        assertEqual(response.status, 404, `${path} returned ${response.status}`);
      }
      ctx.setActual('All removed routes returned HTTP 404.');
    }
  },
  {
    id: 'API-004',
    name: 'Security headers are present on app pages',
    suite: 'api',
    tags: ['regression', 'api', 'security'],
    severity: 'P1',
    preconditions: 'The app is reachable over HTTP.',
    steps: [
      'Request / and /search.',
      'Assert nosniff, frame denial, referrer policy, permissions policy, CSP and HSTS headers.'
    ],
    expected: 'Core security headers are consistently applied to app responses.',
    async run(ctx) {
      for (const path of ['/', '/search']) {
        const response = await probe(`${ctx.baseUrl}${path}`);
        assertEqual(response.status, 200, `${path} returned ${response.status}`);
        assertEqual(response.headers['x-content-type-options'], 'nosniff', `${path} is missing nosniff`);
        assertEqual(response.headers['x-frame-options'], 'DENY', `${path} is missing frame denial`);
        assertIncludes(response.headers['referrer-policy'] ?? '', 'strict-origin', `${path} referrer policy is missing`);
        assertIncludes(response.headers['permissions-policy'] ?? '', 'camera=()', `${path} permissions policy is missing`);
        assertEqual(response.headers['cross-origin-opener-policy'], 'same-origin', `${path} can be controlled by the page that opened it`);
        assertEqual(response.headers['cross-origin-resource-policy'], 'same-origin', `${path} can be loaded by other sites`);
        assertIncludes(response.headers['content-security-policy'] ?? '', "frame-ancestors 'none'", `${path} CSP is missing frame-ancestors`);
        assertIncludes(response.headers['content-security-policy'] ?? '', "object-src 'none'", `${path} CSP is missing object-src`);
        assertMatch(response.headers['content-security-policy'] ?? '', /script-src 'self'( 'sha256-[^']+')+;/, `${path} CSP allows scripts from elsewhere`);
        assertIncludes(response.headers['strict-transport-security'] ?? '', 'max-age=', `${path} is missing HSTS`);
      }
      ctx.setActual('App responses carried nosniff, DENY, referrer, permissions, CSP and HSTS headers.');
    }
  },
  {
    id: 'API-006',
    name: 'Legacy local splash route is gone (game art is served from R2)',
    suite: 'api',
    tags: ['regression', 'api', 'assets'],
    severity: 'P2',
    preconditions: 'The app is reachable over HTTP.',
    steps: [
      'Request /assets/splash/Andoni_idle.webp.',
      'Assert HTTP 404.'
    ],
    expected: 'The removed repository splash route no longer serves game images; the art lives on the R2 bucket.',
    async run(ctx) {
      const response = await probe(`${ctx.baseUrl}/assets/splash/Andoni_idle.webp`);
      assertEqual(response.status, 404, `Legacy splash route returned ${response.status}`);
      ctx.setActual('The removed /assets/splash route returned HTTP 404.');
    }
  },
  {
    id: 'API-007',
    name: 'Removed /api/search JSON endpoint returns 404 (search is a page)',
    suite: 'api',
    tags: ['regression', 'api', 'shell'],
    severity: 'P1',
    preconditions: 'The app is reachable over HTTP.',
    steps: [
      'Request /api/search?q=Rydon.',
      'Assert HTTP 404.'
    ],
    expected: 'The JSON search endpoint stays removed; search is served by the /search page.',
    async run(ctx) {
      const response = await probe(`${ctx.baseUrl}/api/search?q=${encodeURIComponent('Rydon')}`);
      assertEqual(response.status, 404, `/api/search returned ${response.status}`);
      ctx.setActual('/api/search returned HTTP 404 as intended.');
    }
  }
];
