import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import { buildLibrary, buildRegistries, imageInfo } from '../scripts/assets/r2-index.ts';
import { packageOf, packagePick } from '../scripts/assets/r2-packages.ts';

// Policy: every image the site shows is served from the public R2 bucket.
const ROOT = process.cwd();
const R2 = 'https://pub-c8b63c2a5d9646dbafb27caeb7e4dccc.r2.dev/';
const readAssetJson = (name) => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'assets', name), 'utf8'));
const readNormalized = (name) => JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'normalized', name), 'utf8'));

/** Size of a JPEG, from its first frame header (SOF0-SOF2). */
function jpegSize(buf) {
  assert.equal(imageInfo(buf).format, 'JPEG');
  let at = 2;
  while (!(buf[at + 1] >= 0xc0 && buf[at + 1] <= 0xc2)) at += 2 + buf.readUInt16BE(at + 2);
  return { width: buf.readUInt16BE(at + 7), height: buf.readUInt16BE(at + 5) };
}

function walk(dir) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? walk(full) : [full];
  });
}

test('registries point only at readable objects listed in the R2 snapshot', () => {
  const snapshot = readAssetJson('r2-objects.json');
  const byKey = new Map(snapshot.objects.map((object) => [object.key, object]));
  const splash = readAssetJson('splash-registry.json');
  const icons = readAssetJson('skill-icon-registry.json');
  for (const entry of [...splash.assets, ...icons.icons]) {
    assert.ok(entry.path.startsWith(R2), `${entry.objectKey} is not an R2 URL: ${entry.path}`);
    assert.equal(entry.path, R2 + entry.objectKey.split('/').map(encodeURIComponent).join('/'));
    const object = byKey.get(entry.objectKey);
    assert.ok(object, `${entry.objectKey} is not in the bucket listing`);
    assert.ok(['PNG', 'WebP', 'Animated WebP', 'GIF'].includes(object.format), `${entry.objectKey} is not a readable image`);
    assert.equal(entry.md5, object.etag);
  }
  const slots = splash.assets.map((entry) => `${entry.base}|${entry.scope}|${entry.mode}`);
  assert.equal(new Set(slots).size, slots.length, 'one file per splash slot');
  for (const entry of splash.assets) {
    if (entry.mode === 'dynamic') assert.ok(['Animated WebP', 'GIF'].includes(entry.format), `${entry.objectKey} should be animated`);
  }
});

test('unreadable or duplicate R2 uploads are never linked', () => {
  const objects = [
    { key: 'Zero_FullArt-T.png', size: 10, etag: 'a', format: 'unknown' },
    { key: 'ZeroSub1_FullArt-T.png', size: 10, etag: 'b', format: 'PNG', width: 2, height: 1 },
    { key: 'ZeroSub1_FullArt-T.webp', size: 10, etag: 'c', format: 'WebP', width: 2, height: 1 },
    { key: '9_Zero_Ultimate__Z__.png', size: 10, etag: 'd', format: 'unknown' },
    { key: '9_Zero_Ultimate__Z__.webp', size: 10, etag: 'e', format: 'WebP', width: 1, height: 1 }
  ];
  const { splashRegistry, skillIconRegistry } = buildRegistries(
    { listedAt: 'x', bucket: 'b', publicBaseUrl: R2.slice(0, -1), objects },
    { heroes: [{ ID: 5001, DataName: 'Zero_Data' }], subCards: [{ ID: 300101, HeroID: 5001 }], skills: [{ ID: 9, DataName: 'Z' }] }
  );
  assert.deepEqual(splashRegistry.assets.map((entry) => entry.objectKey), ['ZeroSub1_FullArt-T.png']);
  assert.equal(splashRegistry.assets[0].entityId, 300101);
  assert.deepEqual(skillIconRegistry.icons.map((icon) => icon.objectKey), ['9_Zero_Ultimate__Z__.webp']);
  const reasons = Object.fromEntries(splashRegistry.unmapped.map((entry) => [entry.objectKey, entry.reason]));
  assert.match(reasons['Zero_FullArt-T.png'], /not a readable/);
  assert.match(reasons['ZeroSub1_FullArt-T.webp'], /duplicate/);
  assert.equal(skillIconRegistry.icons[0].kind, 'ultimate');
});

test('flat R2 file names map to the right slot', () => {
  const objects = ['AXESub1_idle.webp', 'AXE_idle.webp', 'AXE_FullArt-T.png', 'AXE_FavorCG_HQ.png', '82_AXE_Attack_1__Sound_Performance__.png', '83_AXE_Attack_2__S__.png']
    .map((key, i) => ({ key, size: 10, etag: String(i), format: key.includes('idle') ? 'Animated WebP' : 'PNG', width: 1, height: 1 }));
  const { splashRegistry, skillIconRegistry } = buildRegistries(
    { listedAt: 'x', bucket: 'b', publicBaseUrl: R2.slice(0, -1), objects },
    { heroes: [{ ID: 5006, DataName: 'AXE_Data' }], subCards: [{ ID: 500601, HeroID: 5006 }], skills: [{ ID: 82 }, { ID: 83 }] }
  );
  const slots = Object.fromEntries(splashRegistry.assets.map((e) => [e.objectKey, `${e.base}|${e.scope}|${e.mode}`]));
  assert.deepEqual(slots, {
    'AXESub1_idle.webp': 'AXE|tidemark|dynamic',
    'AXE_idle.webp': 'AXE|character|dynamic',
    'AXE_FullArt-T.png': 'AXE|character|static',
    'AXE_FavorCG_HQ.png': 'AXE|character|favor-cg'
  });
  assert.deepEqual(skillIconRegistry.icons.map((i) => i.kind), ['basic_attack', 'skill']);
});

test('of the unpacked game packages only the named pictures are taken, and only where one is missing', () => {
  const at = (folder, file, kind = 'Sprite') => `clean_0.1.3/hot_update/x/bundles/${folder}/${kind}/${file}`;
  const legacy = 'sprite-subcard_assets_assets/remote/sprite/subcardsprite/legacy';
  const keys = [
    at('window-herolist_assets_all', 'Trait_Icon_Heal.png'),
    at('window-herolist_assets_all', 'Trait_Icon_Heal.png', 'Texture2D'),
    at('ui-sprite-common_assets_all', 'farewell_photo_Zero.png'),
    at(legacy, 'Role_List2_RicochetSub1_1.png'),
    at(legacy, 'Role_List2_RicochetSub1_1_-1007056053708988529.png'),
    at('ui-sprite-common_assets_all', 'cree.png'),
    'icons/cree.webp',
    at('commonart_assets_assets/remote/spineasset/tachiespine', 'Tachie_Cangqi.png', 'Texture2D'),
    at('commonart_assets_assets/remote/spineasset/tachiespine', 'Tachie_Cangqi.png'),
    // Of a name that several packages hold, the latest file is the one; not where a later package has
    // something else under it (`until`).
    'clean_0.1.3/hot_update/full_20261231/bundles/commonart_assets_assets/remote/sprite/itemicon/Sprite/coralite.png',
    'clean_0.1.3/hot_update/increment_20261204/bundles/commonart_assets_assets/remote/sprite/itemicon/Sprite/coralite.png',
    'clean_0.1.3/hot_update/full_20261231/bundles/commonart_assets_assets/remote/spineasset/tachiespine/Texture2D/Tachie_Cangqi.png'
  ];
  const objects = keys.map((key, i) => ({ key, size: 10, etag: String(i), format: key.endsWith('.webp') ? 'WebP' : 'PNG', width: 2, height: 1 }));
  const snapshot = { listedAt: 'x', bucket: 'b', publicBaseUrl: R2.slice(0, -1), objects };
  const { sections } = buildLibrary(snapshot);
  const found = Object.entries(sections).flatMap(([section, entries]) => Object.entries(entries).map(([name, entry]) => [section, name, entry.path.slice(R2.length)]));
  assert.deepEqual(found, [
    ['icons', 'coralite', keys[9]],
    ['icons', 'cree', 'icons/cree.webp'],
    ['icons', 'trait_icon_heal', keys[0]],
    ['tachie', 'tachie_cangqi', keys[7]],
    ['roles', 'role_list2_ricochetsub1_1', keys[4]]
  ]);
  const { splashRegistry } = buildRegistries(snapshot, { heroes: [{ ID: 5001, DataName: 'Zero_Data' }], subCards: [], skills: [] });
  assert.deepEqual([splashRegistry.assets, splashRegistry.unmapped], [[], []], 'a package file is no splash');
  const listed = readAssetJson('r2-objects.json').objects.map((object) => object.key).filter(packageOf);
  assert.ok(listed.length > 0);
  assert.deepEqual(listed.filter((key) => !packagePick(key)), [], 'the snapshot lists only what is used');
});

test('every picture the game tables name for a talent, an Abyss support, a dungeon or a home background is shown', () => {
  const { abyss, resDungeons, customization } = readNormalized('systems.json');
  const talents = readNormalized('characters.json').filter((hero) => hero.raw).flatMap((hero) => hero.talents.filter((talent) => talent.NodeType === 3));
  assert.ok(talents.length > 0);
  // Yuri's two major nodes name icons the bucket does not have. Nothing else may be missing.
  assert.deepEqual(
    talents.filter((talent) => !talent.iconSrc).map((talent) => talent.Icon).sort(),
    ['Trait_Icon_Yuri_1', 'Trait_Icon_Yuri_2']
  );
  for (const [what, sources] of Object.entries({
    talents: talents.filter((talent) => talent.iconSrc).map((talent) => talent.iconSrc),
    supports: abyss.routes.flatMap((route) => route.tower?.buffs ?? []).map((buff) => buff.iconSrc),
    routes: abyss.routes.map((route) => route.artSrc),
    dungeons: resDungeons.map((dungeon) => dungeon.artSrc),
    backgrounds: customization.backgrounds.map((background) => background.imageSrc)
  })) {
    assert.ok(sources.length > 0, `no ${what}`);
    assert.deepEqual(sources.filter((src) => !src?.startsWith(R2)), [], what);
  }
});

test('image headers are parsed, and all-zero uploads are rejected', () => {
  const png = Buffer.alloc(32);
  Buffer.from('89504e470d0a1a0a0000000d49484452', 'hex').copy(png);
  png.writeUInt32BE(793, 16);
  png.writeUInt32BE(1800, 20);
  assert.deepEqual(imageInfo(png), { format: 'PNG', width: 793, height: 1800, animated: false });
  assert.equal(imageInfo(Buffer.alloc(1024)).format, 'unknown');
});

test('the repository ships no game images except the card crops', () => {
  // static/cards/{Base}.webp (characters) and static/cards/tm/{Base}.webp (Tidemarks) are crops of
  // R2 art, static/cards/sm/... their 300w copies, static/cards/cast/{name}.webp the heads of story
  // figures: all made by scripts/assets/card-thumbs.py.
  const cards = [
    ...readNormalized('characters.json').map((row) => row.assets.cardSrc),
    ...readNormalized('tidemarks.json').map((row) => row.assets.subCardSrc)
  ].filter(Boolean);
  // The four Tidemarks without a table row have no art on the site.
  assert.equal(cards.length, 26 + 20);
  const heads = Object.keys(readAssetJson('card-focus.json').cast).filter((name) => name !== '_comment');
  const known = new Set([
    ...cards.flatMap((src) => [`static${src}`, `static${src.replace('/cards/', '/cards/sm/')}`]),
    ...heads.map((name) => `static/cards/cast/${name}.webp`)
  ]);
  const script = fs.readFileSync(path.join(ROOT, 'data', 'normalized', 'story.json'), 'utf8');
  assert.deepEqual([...new Set([...script.matchAll(/"\/cards\/cast\/([^"]+)\.webp"/g)].map((match) => match[1]))].sort(), heads.sort(), 'every head belongs to someone of the story');
  const files = walk(path.join(ROOT, 'static')).map((file) => path.relative(ROOT, file));
  for (const card of known) assert.ok(files.includes(card), `${card} missing: run scripts/assets/card-thumbs.py`);
  const isCard = (file) => known.has(file);
  // static/og/<language>.jpg are the link-preview images built by scripts/assets/og-image.ts: one for
  // each language of the site, in the size the page head states.
  const languages = fs.readdirSync(path.join(ROOT, 'src', 'lib', 'messages')).map((file) => path.basename(file, '.ts'));
  const shares = new Set(languages.map((language) => `static/og/${language}.jpg`));
  for (const share of shares) {
    assert.ok(files.includes(share), `${share} missing: run scripts/assets/og-image.ts`);
    assert.deepEqual(jpegSize(fs.readFileSync(path.join(ROOT, share))), { width: 1200, height: 630 }, share);
  }
  const isShare = (file) => shares.has(file);
  const images = files.filter((file) => /\.(png|jpe?g|webp|gif|avif)$/i.test(file) && !isCard(file) && !isShare(file));
  assert.deepEqual(images, [], `local images found: ${images.join(', ')}`);
  // static/audio/bgm-*.m4a are the background-music tracks listed in src/lib/bgm.svelte.ts
  // (game OST supplied by the site owner; the R2 token is read-only).
  const bgmSource = fs.readFileSync(path.join(ROOT, 'src', 'lib', 'bgm.svelte.ts'), 'utf8');
  const tracks = new Set([...bgmSource.matchAll(/src: '\/(audio\/bgm-[a-z0-9-]+\.m4a)'/g)].map((m) => `static/${m[1]}`));
  assert.ok(tracks.size >= 1, 'bgm tracks listed');
  for (const track of tracks) assert.ok(fs.existsSync(path.join(ROOT, track)), `${track} missing`);
  const isTrack = (file) => tracks.has(file);
  const unexpected = files.filter(
    (file) =>
      !isCard(file) &&
      !isShare(file) &&
      !isTrack(file) &&
      // robots.txt is a plain-text SEO file, not a game image or asset.
      file !== 'static/robots.txt' &&
      !/^static\/favicon\.svg$/.test(file)
  );
  assert.deepEqual(unexpected, [], 'static/ should only hold the favicon, card crops, bgm tracks and robots.txt');
});

test('entity asset fields hold R2 URLs or null', () => {
  for (const name of ['characters.json', 'tidemarks.json']) {
    for (const row of readNormalized(name)) {
      for (const [key, value] of Object.entries(row.assets ?? {})) {
        if (!/Src$/.test(key) || value === null) continue;
        if (/^(cardSrc|subCardSrc)$/.test(key) && /^\/cards\/(tm\/)?[A-Za-z0-9_-]+\.webp$/.test(String(value))) {
          assert.ok(fs.existsSync(path.join(ROOT, 'static', String(value))), `${name} ${row.id} ${key}: ${value} missing`);
          continue;
        }
        assert.ok(String(value).startsWith(R2), `${name} ${row.id} ${key}: ${value}`);
      }
    }
  }
  for (const skill of readNormalized('skills.json')) {
    if (skill.iconSrc) assert.ok(skill.iconSrc.startsWith(R2), `skill ${skill.id}: ${skill.iconSrc}`);
  }
});

test('nothing opens with an animation: a still picture stands next to each one', () => {
  for (const [file, moving, still] of [
    ['characters.json', 'animatedSrc', 'staticSrc'],
    ['tidemarks.json', 'subAnimatedSrc', 'subStaticSrc']
  ]) {
    const lone = readNormalized(file).filter(({ assets }) => assets[moving] && !assets[still]);
    assert.deepEqual(lone.map((row) => row.path), [], `${file}: only an animation`);
  }
});

test('the still picture of a Tidemark comes with its real size', () => {
  const byUrl = new Map(readAssetJson('r2-objects.json').objects.map((object) => [R2 + object.key, object]));
  const cards = Object.values(readNormalized('tidemarks.json')).filter((card) => card.assets.subStaticSrc);
  assert.ok(cards.length > 0);
  for (const { id, assets } of cards) {
    const object = byUrl.get(assets.subStaticSrc);
    assert.ok(object?.width && object?.height, `Tidemark ${id} has a picture without a known size`);
    assert.deepEqual(assets.subStaticSize, { w: object.width, h: object.height }, `Tidemark ${id}`);
  }
});

test('source code never references repository-local game assets', () => {
  const offenders = [];
  for (const file of walk(path.join(ROOT, 'src'))) {
    if (!/\.(svelte|ts|js|css)$/.test(file)) continue;
    const text = fs.readFileSync(file, 'utf8');
    if (/["'`(]\/assets\//.test(text) || text.includes('asset-manifest')) offenders.push(path.relative(ROOT, file));
  }
  assert.deepEqual(offenders, []);
});

test('every page banner scene exists on R2', () => {
  const source = fs.readFileSync(path.join(ROOT, 'src', 'lib', 'page-art.ts'), 'utf8');
  const scenes = [...source.matchAll(/: '([^']+\.\w+)'/g)].map((match) => match[1]);
  const keys = new Set(JSON.parse(fs.readFileSync(path.join(ROOT, 'data', 'assets', 'r2-objects.json'), 'utf8')).objects.map((object) => object.key));
  assert.ok(scenes.length > 20, `${scenes.length} scenes found in page-art.ts`);
  assert.deepEqual(scenes.filter((scene) => !keys.has(scene)), []);
});

test('the class emblems and stickers used by components exist on R2', () => {
  const keys = new Set(readAssetJson('r2-objects.json').objects.map((object) => object.key));
  const wanted = [...[1, 2, 4].map((n) => `icons/role_class_icon_${n}.webp`), ...[5, 7].map((n) => `activity/emote_${n}.webp`)];
  assert.deepEqual(wanted.filter((key) => !keys.has(key)), []);
});

test('the pictures of the events, the workshops and the crew that the bucket has are shown', () => {
  const { expedition, lemonKitchen, scratchCards, blockGame, sdeck, life, gacha, textBanners, cabinLive, miniGames, topUp } = readNormalized('systems.json');
  for (const [what, sources] of Object.entries({
    maps: [...expedition.challenges, expedition.endless].map((map) => map.mapSrc),
    stations: lemonKitchen.stations.map((station) => station.sceneSrc),
    tickets: scratchCards.tickets.map((ticket) => ticket.imageSrc),
    figures: blockGame.collection.figures.map((figure) => figure.iconSrc),
    emotes: sdeck.emotes.items.map((emote) => emote.iconSrc),
    buildings: life.buildings.map((building) => building.iconSrc),
    banners: gacha.map((banner) => banner.artSrc),
    // The two Tidemark banners (23 and 25) have none.
    textBanners: textBanners.filter((banner) => ![23, 25].includes(banner.id)).map((banner) => banner.artSrc),
    eventsAtPlay: [expedition, lemonKitchen, scratchCards, blockGame, sdeck, miniGames.hunt].map((event) => event.screenSrc),
    springFestival: [miniGames.spring, miniGames.spring.riddles, miniGames.spring.rings, miniGames.spring.lion].map((part) => part.artSrc),
    topUpEvents: [topUp.monthCard, topUp.firstGift, topUp.cumulative, topUp.rebate, ...topUp.giftPacks.filter((pack) => [267, 268, 269, 276].includes(pack.id))].map((event) => event.artSrc),
    photos: readNormalized('characters.json').filter((hero) => hero.raw && hero.id !== 4009 && hero.id !== 5009 && hero.id !== 5012).map((hero) => hero.assets.photoSrc),
    talents: readNormalized('characters.json').filter((hero) => hero.raw).map((hero) => hero.talentArtSrc),
    // The speed bump came with the export of 2026-12-31, which has no picture for it.
    breakthroughs: expedition.breakthroughs.items.filter((item) => item.id !== 'TollStrip').map((item) => item.iconSrc),
    cabins: cabinLive.cabins.map((cabin) => cabin.artSrc),
    stages: readNormalized('stages.json').map((stage) => stage.chapter.artSrc),
    chapters: readNormalized('stages.json').filter((stage) => stage.chapter.number).map((stage) => stage.chapter.iconSrc)
  })) {
    assert.ok(sources.length > 0, what);
    assert.deepEqual(sources.filter((src) => !src?.startsWith(R2)), [], what);
  }
  assert.equal(expedition.breakthroughs.items.length, 88);
  const keys = new Set(readAssetJson('r2-objects.json').objects.map((object) => object.key));
  const icons = fs.readFileSync(path.join(ROOT, 'src', 'lib', 'components', 'RoleIcon.svelte'), 'utf8');
  const list = icons.match(/const LIST = '([^']+)'/)[1];
  const emblems = [...icons.matchAll(/^    \w+: (['`])(.+)\1,?$/gm)].map((match) => match[2].replace('${LIST}', list));
  assert.equal(emblems.length, 8);
  assert.deepEqual(emblems.filter((key) => !keys.has(key)), []);
});
