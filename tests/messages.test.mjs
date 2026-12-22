/** Message keys that the code puts together at run time. TypeScript checks the written-out ones. */
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

const SRC = path.join(process.cwd(), 'src');
const catalogue = (locale) => new Set([...fs.readFileSync(path.join(SRC, 'lib', 'messages', `${locale}.ts`), 'utf8').matchAll(/^\s*"([\w.-]+)":/gm)].map((match) => match[1]));
const keys = catalogue('en');
const files = fs.readdirSync(SRC, { recursive: true }).filter((file) => /\.(svelte|ts)$/.test(file) && !file.includes('messages'));
const systems = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'normalized', 'systems.json'), 'utf8'));

test('every message key built from a pattern has messages', () => {
  const found = [];
  for (const file of files) {
    const code = fs.readFileSync(path.join(SRC, file), 'utf8');
    for (const [, pattern] of code.matchAll(/`([a-zA-Z]+\.[^`\n]*\$\{[^`\n]*)` as TranslationKey/g)) {
      const literal = (part) => part.replaceAll('.', '\\.');
      const matcher = new RegExp(`^${pattern.split(/\$\{[^}]*\}/).map(literal).join('[\\w-]+')}$`);
      found.push(pattern);
      assert.ok([...keys].some((key) => matcher.test(key)), `${file}: no message for ${pattern}`);
    }
  }
  assert.ok(found.length >= 8, 'the patterns are still found');
});

test('ids from the data that name a message have one', () => {
  const wanted = [
    ...systems.sdeck.events.map((event) => `deck.eventFavor${event.type}`),
    ...systems.resourceTotals.categories.map((category) => `rt.cat.${category.id}`),
    ...systems.resourceTotals.recurring.map((entry) => `rt.rec.${entry.id}`)
  ];
  assert.deepEqual(wanted.filter((key) => !keys.has(key)), []);
});
