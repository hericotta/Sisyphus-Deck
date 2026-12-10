import { assert } from '../lib/assert.mjs';

export const performanceTests = [
  {
    id: 'PERF-001',
    name: 'Equipment listing stays within the local server and render budget',
    suite: 'performance',
    tags: ['regression', 'performance'],
    severity: 'P2',
    preconditions: 'The local staging server is running with normalized data.',
    steps: [
      'Open /equipment.',
      'Read the Navigation Timing entry.',
      'Assert the server response (TTFB) and DOMContentLoaded stay within budget.'
    ],
    expected: 'The equipment listing responds from the local server in under 1.5s TTFB and finishes DOMContentLoaded in under 5s.',
    async run(ctx) {
      await ctx.goto('/equipment');
      const timing = await ctx.page.evaluate(() => {
        const nav = performance.getEntriesByType('navigation')[0];
        return {
          ttfb: Math.round(nav?.responseStart ?? 0),
          domContentLoaded: Math.round(nav?.domContentLoadedEventEnd ?? 0),
          load: Math.round(nav?.loadEventEnd ?? 0)
        };
      });
      assert(timing.ttfb > 0, 'Navigation Timing returned no server response time');
      assert(timing.ttfb < 1500, `Equipment TTFB ${timing.ttfb}ms exceeds the 1500ms local budget`);
      assert(
        timing.domContentLoaded < 5000,
        `Equipment DOMContentLoaded ${timing.domContentLoaded}ms exceeds the 5000ms local budget`
      );
      ctx.setActual(
        `Equipment timing: TTFB=${timing.ttfb}ms, DOMContentLoaded=${timing.domContentLoaded}ms, load=${timing.load}ms.`
      );
    }
  },
  {
    id: 'PERF-002',
    name: 'Home route payload stays within the serialization budget',
    suite: 'performance',
    tags: ['regression', 'performance'],
    severity: 'P2',
    preconditions: 'The server is running with normalized data.',
    steps: [
      'Open /.',
      'Read the document decodedBodySize from Navigation Timing.',
      'Assert it stays under 250 KB.'
    ],
    expected:
      'The home document stays under 250 KB. It was ~917 KB when the loader serialized unused character and story records; a healthy production build is ~48 KB and dev ~135 KB.',
    async run(ctx) {
      await ctx.goto('/');
      const size = await ctx.page.evaluate(() => {
        const nav = performance.getEntriesByType('navigation')[0];
        return Math.round(nav?.decodedBodySize ?? 0);
      });
      assert(size > 0, 'Navigation Timing returned no document size');
      assert(size < 250_000, `Home document ${size} bytes exceeds the 250000-byte budget`);
      ctx.setActual(`Home document: ${size} bytes.`);
    }
  }
];
