/** Loads the text map and joins its Vietnamese and English translations from every layer. */
import path from 'node:path';
import type { GameTables } from './game-tables.ts';
import { loadCrowdinTranslations } from '../localization/crowdin-translations.ts';
import type { LanguageRegistry } from '../localization/language-registry.ts';
import { ROOT, SECONDARY_DIR, SOURCE_DIR, readJson } from './sources.ts';
import { collapse, collectCrowdinByText, correctVi, correctViTextIndex, enSourceByKey, localeSources, pickTextTranslation, rewrittenKeys, viSourceByKey, type TextMap } from './textmap.ts';
import { loadXliff } from './xliff.ts';

export function loadTexts({ tableData }: { tableData: GameTables }) {
  const zhFile = path.join(SOURCE_DIR, 'StringCn_zh-Hans.textmap.json');
  const itemFile = path.join(SOURCE_DIR, 'ZeroERA_Items_Original_zh-Hans.json');
  const xliffFile = path.join(SOURCE_DIR, 'Thủy Triều Đỏ_ ZeroERA_vi.xliff');
  const legacyViFile = path.join(SECONDARY_DIR, 'legacy-dist-v30', 'StringVi_Master.json');

  const zhObject = readJson<Record<string, string>>(zhFile);
  const zhMap = new Map(Object.entries(zhObject));
  const zhRawKeyCount = zhMap.size;

  // The later build rewrote part of the texts and added new ones. For a text the text map
  // already has, the translations of the new wording are in data/crowdin like any other;
  // a new text brings its own.
  const later = Object.entries(readJson<{ texts: Record<string, { zh: string; vi?: string; en?: string }> }>(path.join(ROOT, 'data', 'archive-overlay', 'game-texts.json')).texts);
  // The overlay is the later build of the archive; data/source may meanwhile be at least as new.
  // Where the source text map has a different text for the same key, the source wins: applying
  // the overlay there would restore older wording and its translations.
  const superseded = new Set(later.filter(([key, text]) => zhObject[key] !== undefined && zhObject[key] !== text.zh).map(([key]) => key));
  for (const [key, text] of later) if (!superseded.has(key)) zhMap.set(key, text.zh);
  // It also calls the star upgrade 重构 instead of 共鸣. These texts it no longer has, so they
  // follow the new name here. Skills and items with 共鸣 in their own name keep it.
  const RECONSTRUCTION = /^(?:MaterialDes\.21[345]|HeroWarehouse\.|UI\.Hero(?:Talent|Warehouse)\.|Heroino\.Star$|Enhance\.Noitem$)/;
  for (const [key, zh] of zhMap) if (RECONSTRUCTION.test(key)) zhMap.set(key, String(zh).replaceAll('共鸣', '重构'));
  // Numbers of Deck Defense that a balance change left behind in a text: the tables (SdRule, SdUnit) have the current ones.
  const STALE_NUMBERS: [key: string, from: string, to: string][] = [
    ['UI.SDeck.Rules8', '领航者 10 张船员', '领航者 9 张船员'], // DefSlots
    ['UI.SDeck.Rules8', '灾祸 10 张怪物', '灾祸 9 张怪物'], // AtkSlots
    ['UI.SDeck.Detail.VideoSub.Joshua', '30%高额吸血', '50%高额吸血'], // P1
    ['UI.SDeck.Detail.VideoSub.WraithKit', '100%反弹', '50%反弹'] // P1
  ];
  for (const [key, from, to] of STALE_NUMBERS) {
    const text = zhMap.get(key);
    if (text?.includes(from)) zhMap.set(key, text.replace(from, to));
  }
  // The official artwork calls the Tidemark of Coviello (501001) 迷声夜袭 (picture sent by the owner,
  // 2026-12-30). The text map had 捆绑销售 then and has 惊魂玩具屋 since the export of 2026-12-31.
  const WORKING_TITLE = /捆绑销售|惊魂玩具屋/g;
  const officialTitle = (text: string) => text.replace(WORKING_TITLE, '迷声夜袭');
  for (const [key, zh] of zhMap) if (/[._](?:501001|501002|265010|Gacha5StarHeroDes21)$/.test(key)) zhMap.set(key, officialTitle(zh));

  // The item dump carries the old names; rename its rows so they still match their
  // game-table rows (and so their reviewed translations).
  const itemRows = readJson<{ id: number; type: string; name: string; description?: string }[]>(itemFile);
  const renamed = new Map(later.filter(([key, text]) => !superseded.has(key) && zhObject[key] && zhObject[key] !== text.zh).map(([key, text]) => [`${key.split('.').at(-1)}|${zhObject[key]}`, text.zh]));
  for (const row of itemRows) {
    row.name = officialTitle(renamed.get(`${row.id}|${row.name}`) ?? row.name);
    if (typeof row.description === 'string') row.description = officialTitle(row.description).replace(/共鸣等级。$/, '重构等级。');
  }

  const crowdinFileMap = readJson(path.join(ROOT, 'data', 'crowdin', 'file-map.json'));
  let languageRegistry: LanguageRegistry | null = null;
  try {
    languageRegistry = readJson(path.join(ROOT, 'data', 'localization', 'languages.json'));
  } catch {
    languageRegistry = null;
  }
  const downloadedTranslations = loadCrowdinTranslations({
    root: ROOT,
    fileMap: crowdinFileMap,
    metadata: languageRegistry,
    sourceTextMap: zhMap
  });
  for (const [language, entry] of downloadedTranslations.byWebsiteLocale) localeSources.set(language, entry);
  for (const [key, text] of later) {
    if (superseded.has(key)) continue;
    for (const language of ['vi', 'en'] as const) {
      const { byKey } = localeSources.get(language)!;
      const translation = text[language] ?? byKey.get(key);
      // The Vietnamese pages show a voice actor's name in Chinese: that is no translation.
      if (translation === text.zh) byKey.delete(key);
      else if (translation) byKey.set(key, translation);
    }
  }
  // data/crowdin translates a key as the game had it when the corpus was made. Where the game has
  // rewritten the text since, that translation says something the game no longer does (a skill with
  // its old numbers, a task that was replaced), so the repository keeps a current one here.
  const rewritten = readJson<{ texts: Record<string, { zh: string; vi: string; en: string }> }>(path.join(ROOT, 'data', 'localization', 'rewritten-texts.json')).texts;
  for (const [key, text] of Object.entries(rewritten)) {
    if (zhMap.get(key) !== text.zh) {
      console.warn(`WARN  data/localization/rewritten-texts.json: ${key} was translated from another Chinese text`);
      continue;
    }
    rewrittenKeys.add(key);
    for (const language of ['vi', 'en'] as const) {
      const { byKey, byText } = localeSources.get(language)!;
      byKey.set(key, text[language]);
      byText.set(collapse(text.zh), text[language]);
    }
  }
  for (const warning of downloadedTranslations.warnings) console.warn(`WARN  ${warning}`);
  console.log(
    `Downloaded Crowdin languages: ${[...localeSources.keys()].join(', ') || 'none'}`
  );

  console.log('Parsing XLIFF (matched by exact resname/key)...');
  const xliff = loadXliff(xliffFile, zhMap);
  const downloadedVi = localeSources.get('vi');
  const crowdinVi = new Map([
    ...Object.entries(xliff.vi),
    ...(downloadedVi?.byKey ?? new Map())
  ]);

  const crowdinViText = collectCrowdinByText(crowdinVi, zhMap);
  for (const [source, target] of downloadedVi?.byText ?? []) {
    if (!crowdinViText.byText.has(source)) crowdinViText.byText.set(source, target);
  }
  correctViTextIndex(crowdinViText);
  const legacyViRows = readJson<Record<string, string>>(legacyViFile);
  const legacyVi = new Map(Object.entries(legacyViRows));
  const legacyViText = correctViTextIndex(collectCrowdinByText(legacyVi, zhMap));
  for (const [source, target] of legacyViText.byText) {
    if (source === collapse(target)) legacyViText.byText.delete(source);
  }

  const viMap: TextMap = new Map();
  for (const [key, zh] of zhMap) {
    if (crowdinVi.has(key)) {
      viMap.set(key, crowdinVi.get(key)!);
      viSourceByKey.set(key, rewrittenKeys.has(key) ? 'repository' : 'crowdin');
      continue;
    }
    const reusedCrowdin = pickTextTranslation(zh, crowdinViText.byText);
    if (reusedCrowdin) {
      viMap.set(key, reusedCrowdin);
      viSourceByKey.set(key, 'reuse-crowdin');
      continue;
    }
    const legacy = legacyVi.get(key);
    if (legacy !== undefined && String(legacy).trim() && collapse(legacy) !== collapse(zh)) {
      viMap.set(key, legacy);
      viSourceByKey.set(key, 'legacy-dist-v30');
      continue;
    }
    const reusedLegacy = pickTextTranslation(zh, legacyViText.byText);
    if (reusedLegacy) {
      viMap.set(key, reusedLegacy);
      viSourceByKey.set(key, 'reuse-legacy');
    }
  }
  for (const [key, value] of viMap) viMap.set(key, correctVi(value));

  const viSourceCounts: Record<string, number> = {};
  for (const source of viSourceByKey.values()) {
    viSourceCounts[source] = (viSourceCounts[source] ?? 0) + 1;
  }

  const downloadedEn = localeSources.get('en');
  const enMap = new Map(downloadedEn?.byKey ?? []);
  for (const key of enMap.keys()) enSourceByKey.set(key, rewrittenKeys.has(key) ? 'repository' : 'crowdin');
  for (const hero of tableData.Hero) {
    if (enMap.has(hero.Name)) continue;
    if (hero.Name && hero.NameEng) {
      enMap.set(hero.Name, hero.NameEng);
      enSourceByKey.set(hero.Name, 'hero-name');
    }
  }
  for (const [key, zh] of zhMap) {
    if (enMap.get(key)) continue;
    const downloadedReuse = pickTextTranslation(zh, downloadedEn?.byText ?? new Map());
    if (downloadedReuse) {
      enMap.set(key, downloadedReuse);
      enSourceByKey.set(key, 'reuse-crowdin');
    }
  }

  return {
    zhMap, zhRawKeyCount, itemRows, languageRegistry, xliff, crowdinVi, crowdinViText, viMap, viSourceCounts,
    enMap
  };
}
