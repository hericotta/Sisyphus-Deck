import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import { spawn, type ChildProcess } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import net from 'node:net';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { domainPages, domains } from '../src/lib/domain.ts';
import type { RegistryEntry } from './lib/art.ts';

const root = fileURLToPath(new URL('..', import.meta.url));

function freePort() {
  return new Promise<number>((resolve, reject) => {
    const server = net.createServer();
    server.once('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      server.close(() => {
        if (address && typeof address === 'object') resolve(address.port);
        else reject(new Error('Could not allocate a local port.'));
      });
    });
  });
}

async function waitForServer(origin: string, child: ChildProcess) {
  let exited = false;
  child.once('exit', () => {
    exited = true;
  });

  for (let attempt = 0; attempt < 100; attempt += 1) {
    if (exited) throw new Error('Production server exited before becoming ready.');
    try {
      const response = await fetch(`${origin}/`, { signal: AbortSignal.timeout(1000) });
      if (response.ok) return;
    } catch {
      // Server is still starting.
    }
    await delay(100);
  }

  throw new Error('Production server did not become ready in time.');
}

async function expectStatus(origin: string, path: string, status: number) {
  const response = await fetch(`${origin}${path}`, { signal: AbortSignal.timeout(5000) });
  assert.equal(response.status, status, `${path} returned ${response.status}, expected ${status}`);
  return response;
}

const checks: string[] = [];

const splashRegistry: { assets: RegistryEntry[] } = JSON.parse(
  fs.readFileSync(path.join(root, 'data', 'assets', 'splash-registry.json'), 'utf8')
);
// Art is served from the public R2 bucket; the build must not ship any of it.
for (const candidate of [path.join(root, 'build', 'client'), path.join(root, 'build')]) {
  assert.ok(!fs.existsSync(path.join(candidate, 'assets')), `${candidate}/assets exists: game art must come from R2`);
}
for (const entry of splashRegistry.assets) {
  assert.match(entry.path, /^https:\/\/pub-[0-9a-f]+\.r2\.dev\//, `registry path is not an R2 URL: ${entry.path}`);
}
checks.push(`all ${splashRegistry.assets.length} registry splash assets are R2 URLs; build ships no local art`);

const port = await freePort();
const origin = `http://127.0.0.1:${port}`;
const child = spawn(process.execPath, ['build'], {
  cwd: root,
  env: {
    ...process.env,
    ORIGIN: origin,
    BODY_SIZE_LIMIT: '8M',
    HOST: '127.0.0.1',
    PORT: String(port)
  },
  stdio: ['ignore', 'pipe', 'pipe']
});

let stdout = '';
let stderr = '';
child.stdout.on('data', (chunk) => {
  stdout += chunk;
});
child.stderr.on('data', (chunk) => {
  stderr += chunk;
});

try {
  await waitForServer(origin, child);

  const routes = [
    '/',
    '/characters',
    '/characters/3001',
    '/tidemarks',
    '/tidemarks/400401',
    '/equipment',
    '/equipment/601016',
    '/equipment/system',
    '/characters/5008',
    '/tidemarks/500801',
    '/expedition',
    '/laimont-kitchen',
    '/resource-totals',
    '/top-up',
    '/shops',
    '/player-level',
    '/customization',
    '/planner',
    '/compare?ids=5002,5004&level=80',
    '/cabin-live',
    '/phone',
    '/piece-blocks',
    '/mini-games',
    '/abyss',
    '/abyss/shallow-survey',
    '/abyss/perilous-rift',
    '/resource-dungeons',
    '/items',
    '/items?tab=names',
    '/items/5',
    '/items/200001',
    '/enemies',
    '/enemies/1001',
    '/drops',
    '/recipes',
    '/recipes/recipe-70001',
    '/story',
    '/story?kind=letter',
    '/story?q=Zero',
    '/story/avg-1',
    '/story/chapter-1',
    '/stages/1001',
    '/stages/200301',
    '/enemies/6011',
    '/enemies/3101',
    '/search?q=Zero',
    '/announcements',
    '/devlog',
    '/profile'
  ];

  for (const route of routes) {
    await expectStatus(origin, route, 200);
    checks.push(`${route} 200`);
  }

  const iconResponse = await expectStatus(origin, '/favicon.svg', 200);
  assert.match(iconResponse.headers.get('content-type') || '', /^image\/svg\+xml\b/, 'favicon has the wrong MIME type');
  checks.push('/favicon.svg 200 image/svg+xml');

  const slot = (base: string, scope: string, mode: string) =>
    splashRegistry.assets.find((entry) => entry.base === base && entry.scope === scope && entry.mode === mode);
  const escape = (value: string) => value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const imgSrcOf = (html: string) => html.match(/<figure[^>]*data-splash-mode="(\w+)"[\s\S]*?<img[^>]*src="([^"]+)"/);

  const axeStill = slot('AXE', 'character', 'static');
  assert.ok(axeStill && slot('AXE', 'character', 'dynamic'), 'registry lacks the AXE character still/animated pair');
  const characterHtml = await (await expectStatus(origin, '/characters/5006', 200)).text();
  const characterImg = imgSrcOf(characterHtml);
  assert.ok(characterImg, 'character page renders no splash image');
  assert.equal(characterImg[1], 'still', 'character splash does not default to the still image');
  assert.equal(characterImg[2].replace(/&amp;/g, '&'), axeStill.path, 'character splash is not the R2 still');
  assert.match(characterHtml, /fetchpriority="high"/, 'character splash is not marked high priority');
  assert.match(characterHtml, /data-splash-toggle/, 'character page with both modes has no animated/still toggle');
  checks.push('/characters/5006 shows the R2 still by default with an animated/still toggle');
  // Mikololo's lines have a clip but no text yet; the game's "to be filled in" is not one. Six lines show at first.
  const untold = await (await expectStatus(origin, '/characters/5011', 200)).text();
  assert.equal((untold.match(/class="voice-play/g) ?? []).length, 6, 'clips without a text are not listed');
  assert.doesNotMatch(untold.replace(/<script[\s\S]*?<\/script>/g, ''), /待策划|Dai Ce Hua|Đang cập nhật/);
  checks.push('/characters/5011 plays the clips that have no text yet and shows no designer note');

  const tideStill = slot('AXE', 'tidemark', 'static');
  assert.ok(tideStill && slot('AXE', 'tidemark', 'dynamic'), 'registry lacks the AXE Tidemark still/animated pair');
  const tideHtml = await (await expectStatus(origin, '/tidemarks/500601', 200)).text();
  const tideImg = imgSrcOf(tideHtml);
  assert.equal(tideImg?.[1], 'still', 'Tidemark splash does not default to the still image');
  assert.match(tideHtml, new RegExp(escape(tideStill.path)), 'Tidemark page does not reference the R2 still');
  assert.match(tideHtml, /data-splash-toggle/, 'Tidemark page with both modes has no animated/still toggle');
  checks.push('/tidemarks/500601 shows the R2 still by default with an animated/still toggle');

  // The four Tidemarks with no table row (upcoming.ts: Coviello 501001, Mikololo, Farrar,
  // Luo Wuyuan) once had only a narrow list card. Their full-scene splash is now rendered
  // from the spine — a landscape still plus a landscape animation — so each shows the still
  // by default with a working toggle, like any other Tidemark that has both forms.
  const renderedHtml = await (await expectStatus(origin, '/tidemarks/501001', 200)).text();
  assert.match(renderedHtml, /spine-still\/Tachie_CovielloSub1\.webp/, 'Tidemark 501001 does not show its rendered landscape still');
  assert.match(renderedHtml, /data-splash-toggle/, 'Tidemark 501001 with both modes has no animated/still toggle');
  checks.push('/tidemarks/501001 shows its rendered landscape still with an animated/still toggle');
  for (const html of [characterHtml, tideHtml, renderedHtml]) {
    assert.doesNotMatch(html, /src="\/assets\//, 'page references a repository-local image');
  }

  // Story reader: speakers with portraits, a scene, music, and the way to the next script.
  const scriptHtml = await (await expectStatus(origin, '/story/avg-20043', 200)).text();
  for (const [part, pattern] of [
    ['a scene', /<img[^>]+src="[^"]+\/(?:scenes|cg)\//],
    ['a character of the cast', /href="\/characters\/5001"/],
    ['its stage', /href="\/stages\/2004"/],
    ['the next script', /href="\/story\/avg-[^"]+"[^>]*rel="next"|rel="next"[^>]*href="\/story\/avg-/]
  ] as [string, RegExp][]) {
    assert.match(scriptHtml, pattern, `story script shows no link or picture for ${part}`);
  }
  checks.push('/story/avg-20043 shows its scene, cast, stage and next script');
  assert.match(await (await expectStatus(origin, '/stages/2004', 200)).text(), /href="\/story\/avg-20043"/, 'stage page does not link to its script');
  checks.push('/stages/2004 links to its script');

  // A conversation is one page: both sides, the choices, and the story it leads to.
  const chatHtml = await (await expectStatus(origin, '/story/hobby-300101', 200)).text();
  for (const [part, pattern] of [
    ['who sends it', /href="\/characters\/3001"/],
    ['the options of the player side by side', /class="choice-mark[^>]*>(?:<!--[^>]*-->)*1<.*?class="choice-or.*?class="choice-mark[^>]*>(?:<!--[^>]*-->)*2</s],
    ['its story', /href="\/story\/avg-29"[^>]*rel="next"|rel="next"[^>]*href="\/story\/avg-29"/]
  ] as [string, RegExp][]) {
    assert.match(chatHtml, pattern, `conversation does not show ${part}`);
  }
  // An option is not a line that was said: here the player only chooses.
  assert.doesNotMatch(chatHtml, /script-player/, 'an option looks like a line of the player');
  assert.match(await (await expectStatus(origin, '/story/hobby-500101', 200)).text(), /class="script-speech[^"]* script-player/, 'conversation does not show a line of the player');
  checks.push('/story/hobby-300101 is a whole conversation');

  // The set page links every piece, and the title says which piece is open.
  const setHtml = await (await expectStatus(origin, '/equipment/601016', 200)).text();
  const pieceLinks = new Set([...setHtml.matchAll(/href="(\/equipment\/\d+)"[^>]*data-equip-part/g)].map((match) => match[1]));
  if (pieceLinks.size < 2 || !pieceLinks.has('/equipment/601012')) throw new Error(`/equipment/601016 links ${pieceLinks.size} pieces of its set`);
  const titleOf = (html: string) => html.match(/<title>([^<]*)<\/title>/)?.[1];
  const otherHtml = await (await expectStatus(origin, '/equipment/601012', 200)).text();
  if (titleOf(setHtml) === titleOf(otherHtml)) throw new Error(`Two pieces share the title "${titleOf(setHtml)}"`);
  checks.push('/equipment/601016 links every piece of its set');

  // Levels of one resource dungeon share a name: the rows must still differ.
  const totalsHtml = await (await expectStatus(origin, '/resource-totals', 200)).text();
  const dungeonRow = (id: number) => {
    const row = totalsHtml.match(new RegExp(`href="/stages/${id}"[^>]*>(.*?)</li>`, 's'))?.[1] ?? '';
    // The words between the tags.
    return [...row.matchAll(/(?:^|>)([^<]+)/g)].map((match) => match[1]).join('');
  };
  if (!dungeonRow(200101) || dungeonRow(200101) === dungeonRow(200102)) throw new Error(`/resource-totals repeats a dungeon row: ${dungeonRow(200101)}`);
  if (!/Setting Off!|Lên Đường!|出发了/.test(totalsHtml)) throw new Error('/resource-totals lacks the title of an achievement');
  checks.push('/resource-totals names its rows');

  // Suggestions of the search box: each language gets its own names, every one with a page.
  for (const locale of ['vi', 'en', 'zh', 'ja', 'ru']) {
    const answer = await fetch(`${origin}/api/names/${locale}`);
    const rows: [string, string, string][] = await answer.json();
    assert.equal(answer.status, 200, `/api/names/${locale}`);
    assert.ok(rows.length > 1000, `/api/names/${locale} holds ${rows.length} names`);
    assert.ok(rows.every(([type, path, name]) => type && path.startsWith('/') && name), `/api/names/${locale} has a row without a name or a page`);
    assert.equal((await fetch(origin + rows[0][1])).status, 200, rows[0][1]);
  }
  assert.equal((await fetch(`${origin}/api/names/xx`)).status, 400, 'an unknown language gets names');
  // Link previews: a link in a language shows the picture of that language.
  for (const locale of ['vi', 'en', 'zh', 'ja', 'ru']) {
    const html = await (await fetch(`${origin}/characters/5001?lang=${locale}`)).text();
    const pictures = [...html.matchAll(/<meta (?:property="og:image"|name="twitter:image") content="([^"]+)"/g)].map((match) => new URL(match[1]).pathname);
    assert.deepEqual(pictures, [`/og/${locale}.jpg`, `/og/${locale}.jpg`], `link preview in ${locale}`);
    const picture = await fetch(origin + pictures[0]);
    assert.deepEqual([picture.status, picture.headers.get('content-type')], [200, 'image/jpeg'], pictures[0]);
  }
  checks.push('a shared link shows the preview picture of its language');

  // A browser that names no language is sent to the address with the default one; whoever has chosen one stays.
  const visit = async (route: string, headers: Record<string, string> = {}) => {
    const answer = await fetch(origin + route, { redirect: 'manual', headers: { 'sec-fetch-dest': 'document', ...headers } });
    const location = answer.headers.get('location');
    return [answer.status, location && location.replace(/^https?:\/\/[^/]+/, '')];
  };
  assert.deepEqual(await visit('/'), [307, '/?lang=en']);
  assert.deepEqual(await visit('/compare?ids=5001,5004&lang=xx'), [307, '/compare?ids=5001,5004&lang=en']);
  assert.deepEqual(await visit('/items?lang=zh'), [200, null]);
  assert.deepEqual(await visit('/items', { cookie: 'locale=vi' }), [200, null]);
  assert.deepEqual(await visit('/', { 'sec-fetch-dest': 'empty' }), [200, null]);
  assert.deepEqual(await visit('/sitemap.xml'), [200, null]);
  assert.equal((await visit('/skills'))[0], 404);
  checks.push('a first visit goes to the address with the default language');
  checks.push('/api/names has the names of every language');

  // The profile is a cookie: the texts name the visitor, and nobody else's page changes.
  const withCookie = async (route: string, cookie: string) => (await fetch(`${origin}${route}`, { headers: { cookie }, signal: AbortSignal.timeout(5000) })).text();
  const spoken = (html: string) => html.slice(html.indexOf('<main'), html.indexOf('</main>')); // what is on the page, not its data
  const [stranger, named] = await Promise.all(['locale=en', `locale=en; player=${encodeURIComponent('1.<b>Mo')}`].map((cookie) => withCookie('/story/hobby-300101', cookie)));
  assert.match(spoken(stranger), /Navigator/, 'the conversation does not name the player');
  assert.doesNotMatch(spoken(named), /Navigator|<b>Mo/, 'a name in the profile does not reach the conversation, or is not escaped');
  assert.match(spoken(named), /&lt;b>Mo/);
  const saved = await fetch(`${origin}/profile?/save`, {
    method: 'POST',
    headers: { origin, 'content-type': 'application/x-www-form-urlencoded', accept: 'text/html' },
    body: new URLSearchParams({ name: '  Mo  ', avatar: '' }),
    signal: AbortSignal.timeout(5000)
  });
  assert.match(saved.headers.get('set-cookie') ?? '', /^player=\.Mo; .*HttpOnly.*SameSite=Lax/i, 'the profile form keeps no cookie');
  const refused = await fetch(`${origin}/profile?/save`, {
    method: 'POST',
    headers: { origin, 'content-type': 'application/x-www-form-urlencoded', accept: 'text/html' },
    body: new URLSearchParams({ name: ' ', avatar: '999999' }),
    signal: AbortSignal.timeout(5000)
  });
  assert.equal(refused.status, 400, 'an empty profile is saved');
  checks.push('/profile keeps a name in a cookie, and the stories use it');

  // Japanese: rare words carry their reading, the plain text stays the same without it.
  const [japanese, chinese] = await Promise.all(['locale=ja', 'locale=zh'].map((cookie) => withCookie('/story/avg-10', cookie)));
  assert.match(japanese, /<html lang="ja"/);
  assert.match(spoken(japanese), /<ruby>[^<]*(?:<!--[^>]*-->)*[^<]*<rp>（<\/rp><rt>[\u3041-\u309fー]+<\/rt><rp>）<\/rp><\/ruby>/, 'a Japanese story shows no readings');
  assert.match(spoken(japanese), /<ruby>災禍<rp>（<\/rp><rt>さいか<\/rt>/, 'a word of the game has the wrong reading or none');
  assert.doesNotMatch(chinese, /<ruby/, 'readings belong to the Japanese pages only');
  checks.push('/story in Japanese has readings above rare kanji');
  // Hiragana finds the kanji that are read so, in the search and in a list, and marks them as they are written.
  const [spelled, spelledList] = await Promise.all(['/search', '/items'].map((route) => withCookie(`${route}?q=${encodeURIComponent('せきこん')}`, 'locale=ja')));
  assert.match(spelled, /<mark class="search-hit[^>]*>(?:<!--[^>]*-->|<bdi[^>]*>)*<ruby>汐痕<rp>/, 'the search does not find 汐痕 by its reading');
  assert.match(spoken(spelledList), /href="\/items\/\d+"/, 'a list does not find 汐痕 by its reading');
  checks.push('/search finds Japanese by its reading');

  // Russian: its own names and marks, numbers with a decimal comma, and the player's name in the nominative only.
  const [russian, russianNamed, russianCharacter, russianSearch] = await Promise.all([
    withCookie('/story/hobby-300101', 'locale=ru'),
    withCookie('/story/hobby-300101', `locale=ru; player=${encodeURIComponent('1.Mo')}`),
    withCookie('/characters/5001', 'locale=ru'),
    withCookie(`/search?q=${encodeURIComponent('зеро')}`, 'locale=ru')
  ]);
  assert.match(russian, /<html lang="ru"/);
  assert.match(spoken(russian), /Здравствуйте, Навигатор/, 'a Russian conversation does not name the player');
  assert.match(spoken(russianNamed), /Здравствуйте, Mo/, 'a name in the profile does not reach a Russian conversation');
  assert.match(spoken(russianCharacter), /<h1[^>]*>(?:<[^>]*>)*Зеро/, 'a character has no Russian name');
  assert.match(spoken(russianSearch), /«зеро»/, 'the search does not quote the Russian way');
  assert.match(spoken(russianSearch), /href="\/characters\/5001"/, 'the search does not find a Russian name');
  for (const html of [russian, russianCharacter]) {
    const words = [...spoken(html).matchAll(/>([^<]+)/g)].map((match) => match[1]).join(' ');
    assert.match(words, /[а-я]{4}/);
    assert.doesNotMatch(words, /[\u3040-\u30ff\u3400-\u9fff]/, 'Chinese or Japanese is left on a Russian page');
  }
  checks.push('/story, /characters and /search in Russian');

  await expectStatus(origin, '/not-a-route', 404);
  checks.push('/not-a-route 404');

  // Unknown Abyss routes and seasons, and seasons under a permanent route, are 404s.
  for (const route of ['/abyss/no-such-route', '/abyss/perilous-rift/999999', '/abyss/shallow-survey/1001']) {
    await expectStatus(origin, route, 404);
    checks.push(`${route} 404`);
  }

  // The admin console and raw-table pages were removed: they must stay gone.
  for (const route of ['/admin', '/admin/login', '/database', '/database/Hero', '/api/raw/Hero']) {
    await expectStatus(origin, route, 404);
    checks.push(`${route} 404`);
  }

  // The Skills, Audio Archive and Image Gallery sections were removed.
  for (const route of ['/skills', '/skills/1', '/audio', '/gallery']) {
    await expectStatus(origin, route, 404);
    checks.push(`${route} 404`);
  }

  // Addresses of older versions lead to the page that holds their content now.
  for (const [route, target] of [
    ['/buffs', '/abyss'],
    ['/buffs/90001', '/abyss'],
    ['/features', '/abyss'],
    ['/source-items', '/items'],
    ['/items?tab=source', '/items'],
    ['/source-items/goods-100001', '/items/100001'],
    ['/source-items/subcard-300101', '/tidemarks/300101'],
    ['/items/itemdb-200001-material', '/items/200001'],
    ['/drops/1', '/drops'],
    ['/drops/2001011', '/stages/200101'],
    ['/story/hobby-30010113', '/story/hobby-300101'],
    ['/story/crew-reply-1010', '/story/crew-topic-101']
  ]) {
    const response = await fetch(`${origin}${route}`, { redirect: 'manual', signal: AbortSignal.timeout(5000) });
    assert.equal(response.status, 301, `${route} returned ${response.status}, expected 301`);
    assert.equal(new URL(response.headers.get('location')!, origin).pathname, target);
    checks.push(`${route} 301 -> ${target}`);
  }
  for (const route of ['/items/999999', '/source-items/goods-999999', '/drops/999999', '/story/hobby-999999']) {
    await expectStatus(origin, route, 404);
    checks.push(`${route} 404`);
  }

  // An item says where it comes from and what it is for.
  const itemHtml = await (await expectStatus(origin, '/items/220001', 200)).text();
  for (const [part, pattern] of [
    ['a resource dungeon', /href="\/resource-dungeons#res-\d+"/],
    ['a character who needs it', /href="\/characters\/\d+"/],
    ['the recipe it goes into', /href="\/recipes\/compose-\d+"/]
  ] as [string, RegExp][]) {
    assert.match(itemHtml, pattern, `item page does not link to ${part}`);
  }
  checks.push('/items/220001 links to its sources and uses');

  // The content security policy of a page allows its own inline scripts by hash, and no script from elsewhere.
  for (const route of ['/', '/characters/3001', '/story/avg-20043']) {
    const response = await expectStatus(origin, route, 200);
    const policy = Object.fromEntries(
      response.headers.get('content-security-policy')!.split('; ').map((rule) => [rule.split(' ')[0], rule.split(' ').slice(1)])
    );
    const html = await response.text();
    const hashOf = (code: string) => `'sha256-${createHash('sha256').update(code).digest('base64')}'`;
    const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((match) => hashOf(match[1]));
    const handlers = [...html.matchAll(/ on(?:error|load)="([^"]*)"/g)].map((match) => hashOf(match[1]));
    assert.deepEqual(scripts.filter((hash) => !policy['script-src'].includes(hash)), [], `${route}: the policy blocks an inline script`);
    assert.deepEqual(handlers.filter((hash) => !policy['script-src-attr'].includes(hash)), [], `${route}: the policy blocks an inline handler`);
    assert.deepEqual(policy['script-src'].filter((source) => !/^'(self|sha256-.+)'$/.test(source)), [], `${route}: scripts may come from elsewhere`);
    assert.match(policy['frame-ancestors'].join(), /^'none'$/);
    assert.doesNotMatch(html, /data\/source\//, `${route} carries the list of source files`);
    checks.push(`${route} policy covers ${scripts.length} inline scripts and ${handlers.length} image handlers`);
  }

  // The sitemap lists every page of the navigation, and only pages that answer by themselves:
  // each page of a section, and the first and last entry of every kind of detail page.
  const sitemap = await (await expectStatus(origin, '/sitemap.xml', 200)).text();
  const listed = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => new URL(match[1]).pathname);
  const pages = [...new Set(domains.flatMap((domain) => [domain.href, ...domainPages(domain).map((link) => link.href)]))];
  const missing = pages.filter((page) => !listed.includes(page));
  assert.deepEqual(missing, [], `The sitemap lacks ${missing.join(', ')}`);
  const details = Map.groupBy(listed.filter((entry) => !pages.includes(entry)), (entry) => entry.split('/')[1]);
  const sample = new Set([...pages, ...[...details.values()].flatMap((entries) => [entries[0], entries.at(-1)])]);
  await Promise.all(
    [...sample].map(async (entry) => {
      const response = await fetch(`${origin}${entry}`, { redirect: 'manual', signal: AbortSignal.timeout(15000) });
      assert.equal(response.status, 200, `The sitemap lists ${entry}, which returned ${response.status}`);
    })
  );
  checks.push(`/sitemap.xml lists ${listed.length} pages, all ${pages.length} of the navigation; ${sample.size} opened`);

  for (const check of checks) console.log(`ok ${check}`);
  console.log(`Smoke test passed (${checks.length} checks).`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  if (stdout.trim()) console.error(`--- server stdout ---\n${stdout.trim()}`);
  if (stderr.trim()) console.error(`--- server stderr ---\n${stderr.trim()}`);
  process.exitCode = 1;
} finally {
  child.kill('SIGTERM');
  await Promise.race([
    new Promise((resolve) => child.once('exit', resolve)),
    delay(3000).then(() => child.kill('SIGKILL'))
  ]);
}
