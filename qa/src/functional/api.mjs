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
        assertIncludes(response.headers['content-security-policy'] ?? '', "frame-ancestors 'none'", `${path} CSP is missing frame-ancestors`);
        assertIncludes(response.headers['content-security-policy'] ?? '', "object-src 'none'", `${path} CSP is missing object-src`);
        assertIncludes(response.headers['strict-transport-security'] ?? '', 'max-age=', `${path} is missing HSTS`);
      }
      ctx.setActual('App responses carried nosniff, DENY, referrer, permissions, CSP and HSTS headers.');
    }
  },
  {
    id: 'API-006',
    name: 'Local splash asset is served with the expected image type',
    suite: 'api',
    tags: ['regression', 'api', 'assets'],
    severity: 'P2',
    preconditions: 'The local static splash asset exists.',
    steps: [
      'Request /assets/splash/Andoni_idle.webp.',
      'Assert HTTP 200, image content type and a non-zero body.'
    ],
    expected: 'The local splash asset endpoint serves an image successfully.',
    async run(ctx) {
      const response = await probe(`${ctx.baseUrl}/assets/splash/Andoni_idle.webp`);
      assertEqual(response.status, 200, `Splash asset returned ${response.status}`);
      assertIncludes(response.headers['content-type'] ?? '', 'image/webp', 'Splash asset has an unexpected content type');
      assertAtLeast(response.bytes, 1000, `Splash asset body is only ${response.bytes} bytes`);
      ctx.setActual(`Splash asset served ${response.bytes} bytes as ${response.headers['content-type']}.`);
    }
  },
  {
    id: 'API-007',
    name: 'Global-search JSON API reuses the index, groups real types and rejects non-public paths',
    suite: 'api',
    tags: ['regression', 'api', 'shell'],
    severity: 'P1',
    preconditions: 'The search index is built and the app is reachable over HTTP.',
    steps: [
      'Request /api/search?q=Rydon.',
      'Assert JSON groups contain the character result /characters/3001.',
      'Assert every returned path is public (never /admin).',
      'Request a whitespace-only query and assert an empty result set.'
    ],
    expected: 'The shell search endpoint wraps the existing index without exposing private routes or changing search semantics.',
    async run(ctx) {
      const response = await probe(`${ctx.baseUrl}/api/search?q=${encodeURIComponent('Rydon')}`);
      assertEqual(response.status, 200, `Global search API returned ${response.status}`);
      assertIncludes(response.headers['content-type'] ?? '', 'application/json', 'Global search API is not JSON');
      assert(Array.isArray(response.json.groups), 'Global search API has no groups array');
      const items = response.json.groups.flatMap((group) => group.items);
      assertAtLeast(items.length, 1, 'Global search API returned no items for Rydon');
      assert(
        items.some((item) => item.path === '/characters/3001'),
        'Global search API did not return /characters/3001 for Rydon'
      );
      const nonPublic = items.filter((item) => !String(item.path).startsWith('/') || String(item.path).startsWith('/admin'));
      assertEqual(nonPublic.length, 0, `Global search API exposed non-public paths: ${nonPublic.map((item) => item.path).join(', ')}`);

      const empty = await probe(`${ctx.baseUrl}/api/search?q=${encodeURIComponent('   ')}`);
      assertEqual(empty.status, 200, 'Whitespace query did not return 200');
      assertEqual(empty.json.groups.length, 0, 'Whitespace query returned groups');
      assertEqual(empty.json.total, 0, 'Whitespace query returned a non-zero total');
      ctx.setActual(`Rydon returned ${items.length} grouped items including /characters/3001; whitespace query returned an empty payload.`);
    }
  }
];

// The admin console was removed; no admin tests remain.
export const adminTests = [];
