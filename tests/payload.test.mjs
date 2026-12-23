import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { register } from 'node:module';

register('./ts-extension-hook.mjs', import.meta.url);

const { forLocale } = await import('../src/lib/server/locale-projection.ts');

test('page payloads carry one language and none of the internal fields', () => {
  const name = { key: 'Heroname.1', zh: '零', vi: 'Zero', en: 'Zero', translations: { vi: 'Zero', en: 'Zero' }, viSource: 'crowdin' };
  const row = { id: 1, name, raw: { Comment: 'note' }, provenance: { sourceTable: 'Hero' }, comment: 'note', talents: [{ Type: 1, Comment: 'note', name }] };
  const slim = { key: 'Heroname.1', zh: '零', translations: { vi: 'Zero' } };
  assert.deepEqual(forLocale(row, 'vi'), { id: 1, name: slim, talents: [{ Type: 1, name: slim }] });
});

test('the search index holds no developer comments', () => {
  const docs = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'normalized', 'search-index.json'), 'utf8'));
  const internal = /待写|飞书|照抄/;
  assert.deepEqual(docs.filter((doc) => internal.test(JSON.stringify(doc.text))).map((doc) => doc.key), []);
  for (const doc of docs) assert.ok(doc.name.zh || doc.snippet, `${doc.key} has nothing to show`);
});

test('no runtime placeholder of the game text is left for the reader', () => {
  const read = (name) => JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'normalized', name), 'utf8'));
  const visible = [
    ...read('story.json').map(({ titleValue, textValue, lines }) => ({ titleValue, textValue, lines })),
    ...read('items.json').map(({ name, description }) => ({ name, description })),
    ...read('systems.json').phone.items,
    ...read('search-index.json')
  ];
  const left = visible.filter((row) => /\{(0|player)\}/i.test(JSON.stringify(row)));
  assert.deepEqual(left.slice(0, 3), []);
});

test('built records keep the source of a translation and do not repeat the text', () => {
  const problems = [];
  let sources = 0;
  const walk = (value, where) => {
    if (!value || typeof value !== 'object') return;
    if (value.viSource) sources += 1;
    for (const [language, text] of Object.entries(('zh' in value && value.translations) || {})) {
      if (text === value[language]) problems.push(`${where}.translations.${language} repeats ${language}`);
    }
    for (const [key, child] of Object.entries(value)) walk(child, `${where}.${key}`);
  };
  for (const name of ['characters.json', 'story.json', 'items.json', 'systems.json', 'tidemarks.json', 'enemies.json']) {
    walk(JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'normalized', name), 'utf8')), name);
  }
  assert.deepEqual(problems.slice(0, 5), []);
  assert.ok(sources > 10_000, `${sources} records say where their Vietnamese text comes from`);
});

test('Vietnamese letters come from the small font file', () => {
  const faces = [...fs.readFileSync(path.join(process.cwd(), 'src', 'fonts.css'), 'utf8').matchAll(/@font-face \{([\s\S]*?)\n\}/g)]
    .map(([, rule]) => ({
      file: /files\/([\w-]+)\.woff2/.exec(rule)[1],
      ranges: [...rule.matchAll(/U\+([0-9A-F]+)(?:-([0-9A-F]+))?/g)].map(([, from, to]) => [parseInt(from, 16), parseInt(to ?? from, 16)])
    }));
  // Of the faces that cover a character, the browser takes the one declared last.
  const fileOf = (letter) => {
    const code = letter.codePointAt(0);
    return faces.findLast(({ file, ranges }) => file.startsWith('noto-sans') && ranges.some(([from, to]) => code >= from && code <= to))?.file;
  };
  const letters = [...'ăâđêôơưĂÂĐÊÔƠƯàảãáạằẳẵắặầẩẫấậèẻẽéẹềểễếệìỉĩíịòỏõóọồổỗốộờởỡớợùủũúụừửữứựỳỷỹýỵ'];
  assert.deepEqual(letters.filter((letter) => !/^noto-sans-(latin|vietnamese)-wght-normal$/.test(fileOf(letter) ?? '')), []);
});
