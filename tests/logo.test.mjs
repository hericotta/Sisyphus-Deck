import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { LOGO, MARK } from '../src/lib/logo.ts';

test('the favicon shows the same outlines as the logo on the pages', () => {
  const favicon = fs.readFileSync(new URL('../static/favicon.svg', import.meta.url), 'utf8');
  const drawn = [...favicon.matchAll(/ d="([^"]+)"/g)].map((match) => match[1]);
  assert.deepEqual(drawn, [MARK.flame, MARK.echo, MARK.star]);
});

test('the logo is vector outlines only', () => {
  for (const [name, d] of Object.entries({ ...MARK, word: LOGO.word, extra: LOGO.extra })) {
    assert.match(d, /^M[\d\s.CLMZ-]+Z$/, `${name} holds something else than an outline`);
  }
});
