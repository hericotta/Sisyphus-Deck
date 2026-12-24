import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

import {
  atlasTexturePages,
  cleanText,
  decodeEntities,
  extractAssetUrls,
  extractFilePaths,
  familyOf,
  live2dFileRefs,
  parseStoryLines,
  parseStoryMeta,
  targetKey
} from '../scripts/archive/lib.ts';

// 612346.xyz archive parsing: pure helpers, no network.
const STORY = `<!doctype html><html><head><title>序章 01 前 · 剧情台词 · 赤潮：零纪元</title></head>
<body><h1 class="z-title">序章 01 · 前</h1>
<span>STORY 001 / 128 · 序章</span><span>共 3 条台词</span>
<p class="ln"><span class="who">广播</span><span class="say">近日，多个沿海城市都爆发了特大规模海啸&hellip;</span></p>
<p class="ln"><span class="who">？？？</span><span class="say">集中精神。别发呆。</span></p>
<p class="ln"><span class="who">旁白</span><span class="say">第一行<br>第二行 &amp; 继续</span></p>
</body></html>`;

test('story lines are parsed with speaker and full text', () => {
  const lines = parseStoryLines(STORY);
  assert.equal(lines.length, 3);
  assert.deepEqual(lines[0], { speaker: '广播', text: '近日，多个沿海城市都爆发了特大规模海啸…' });
  assert.deepEqual(lines[1], { speaker: '？？？', text: '集中精神。别发呆。' });
  assert.match(lines[2].text, /第一行/);
  assert.match(lines[2].text, /& 继续/);
});

test('story metadata is parsed from the heading and counter', () => {
  const meta = parseStoryMeta(STORY);
  assert.equal(meta.title, '序章 01 · 前');
  assert.equal(meta.number, 1);
  assert.equal(meta.totalChapters, 128);
  assert.equal(meta.section, '序章');
  assert.equal(meta.declaredLines, 3);
});

test('asset URLs are decoded, deduplicated and kept absolute to the archive', () => {
  const html = `
    <img src="/zeroera/tachie/Zero.webp">
    <a href="/zeroera/audio/voice/Zero_Encounter.mp3">v</a>
    <img data-src="/zeroera/scenes/AVG_SCENE_003.webp">
    <a href="/zeroera/skin/Skin_List_Zero_1.webp?x=1&amp;y=2">s</a>
    <a href="/zeroera/tachie/Zero.webp">dup</a>`;
  const urls = [...extractAssetUrls(html)];
  assert.equal(urls.length, 4);
  assert.ok(urls.includes('/zeroera/tachie/Zero.webp'));
  assert.ok(urls.includes('/zeroera/skin/Skin_List_Zero_1.webp?x=1&y=2'));
});

test('plain-text file paths are extracted for the spine and live2d viewers', () => {
  const html = `<p>/zeroera/spine/Rydon/Rydon.atlas</p>
    <code>/zeroera/spine/Rydon/Rydon.json</code>
    <a href="/zeroera/live2d/Tachie_Sacador/Tachie_Sacador.model3.json">m</a>
    <span>/zeroera/icons/not-an-attribute.webp</span>`;
  const paths = [...extractFilePaths(html)];
  assert.ok(paths.includes('/zeroera/spine/Rydon/Rydon.atlas'));
  assert.ok(paths.includes('/zeroera/spine/Rydon/Rydon.json'));
  assert.ok(paths.includes('/zeroera/live2d/Tachie_Sacador/Tachie_Sacador.model3.json'));
  assert.ok(paths.includes('/zeroera/icons/not-an-attribute.webp'));
});

test('families and R2 target keys keep the bucket layout', () => {
  assert.equal(familyOf('/zeroera/audio/bgm/Bgm_Gacha.mp3'), 'audio');
  assert.equal(familyOf('/zeroera/Zero_Attack_1.webp'), '(root)');
  // existing families keep their layout
  assert.equal(targetKey('/zeroera/audio/voice/Zero_Encounter.mp3'), 'voice/Zero_Encounter.mp3');
  assert.equal(targetKey('/zeroera/audio/bgm/Bgm_Gacha.mp3'), 'bgm/Bgm_Gacha.mp3');
  assert.equal(targetKey('/zeroera/audio/ambient/Amb_Home_Sea.mp3'), 'ambient/Amb_Home_Sea.mp3');
  assert.equal(targetKey('/zeroera/skin/Skin_Display_Zero_2.webp'), 'skins/Skin_Display_Zero_2.webp');
  assert.equal(targetKey('/zeroera/audio/Sfx_Ui_Back.mp3'), 'sfx/Sfx_Ui_Back.mp3');
  // new families keep the archive structure
  assert.equal(targetKey('/zeroera/scenes/Background.webp'), 'scenes/Background.webp');
  assert.equal(targetKey('/zeroera/activity/Andoni.webp'), 'activity/Andoni.webp');
  assert.equal(targetKey('/zeroera/spine/Rydon/Rydon.json'), 'spine/Rydon/Rydon.json');
});

test('spine atlas texture pages are extracted, region names are not', () => {
  const atlas = `Rydon.webp\nsize:2048,2048\nformat:RGBA8888\nfilter:Linear,Linear\npma:true\nB_Hood\nbounds:1680,1475,157,96\nSkin_Display_Zero_2.webp\nbounds:1,2,3,4`;
  assert.deepEqual(atlasTexturePages(atlas), ['Rydon.webp', 'Skin_Display_Zero_2.webp']);
});

test('live2d model references are collected without query strings', () => {
  const model = {
    Version: 3,
    FileReferences: {
      Moc: 'Tachie_Sacador.moc3?v=2',
      Textures: ['Tachie_Sacador.1024/texture_00.png?v=2'],
      Physics: 'Tachie_Sacador.physics3.json',
      Motions: { Idle: [{ File: 'Tachie_Sacador.motion3.json' }] }
    },
    Groups: [{ Target: 'Parameter', Name: 'LipSync', Ids: [] }]
  };
  assert.deepEqual(live2dFileRefs(model), [
    'Tachie_Sacador.moc3',
    'Tachie_Sacador.1024/texture_00.png',
    'Tachie_Sacador.physics3.json',
    'Tachie_Sacador.motion3.json'
  ]);
});

test('text helpers decode the entities the archive emits', () => {
  assert.equal(decodeEntities('A&amp;B &#39;x&#x27; &hellip;'), 'A&B \'x\' …');
  assert.equal(cleanText('<b>  nhiều   khoảng trắng </b>\n&amp;'), 'nhiều khoảng trắng &');
});

test('the site never names the archive (owner decision, see CLAUDE.md)', () => {
  const files = ['src', 'static', 'data/normalized'].flatMap((dir) =>
    fs.readdirSync(dir, { recursive: true }).map((name) => path.join(dir, name)).filter((file) => /\.(?:svelte|ts|js|css|html|json|txt|svg)$/.test(file)));
  assert.ok(files.length > 100);
  assert.deepEqual(files.filter((file) => fs.readFileSync(file, 'utf8').includes('612346')), []);
  for (const locale of ['vi', 'en', 'zh', 'ja', 'ru']) {
    assert.doesNotMatch(fs.readFileSync(`src/lib/messages/${locale}.ts`, 'utf8'), /fan[- ]?archive|kho tư liệu|kho lưu trữ|资料站|アーカイブサイト|ファンアーカイブ|фан-?архив|архив фанатов|фанатск\p{L}+ (?:архив|баз)/iu, locale);
  }
});
