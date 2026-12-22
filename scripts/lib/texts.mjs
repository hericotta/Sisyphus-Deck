/** Loads the text map and joins its Vietnamese and English translations from every layer. */
import path from 'node:path';
import { loadCrowdinTranslations } from '../localization/crowdin-translations.mjs';
import { ROOT, SECONDARY_DIR, SOURCE_DIR, readJson } from './sources.mjs';
import { collapse, collectCrowdinByText, correctVi, correctViTextIndex, enSourceByKey, localeSources, pickTextTranslation, viSourceByKey } from './textmap.mjs';
import { loadXliff } from './xliff.mjs';

export function loadTexts({ tableData }) {
  const zhFile = path.join(SOURCE_DIR, 'StringCn_zh-Hans.textmap.json');
  const itemFile = path.join(SOURCE_DIR, 'ZeroERA_Items_Original_zh-Hans.json');
  const xliffFile = path.join(SOURCE_DIR, 'Thủy Triều Đỏ_ ZeroERA_vi.xliff');
  const legacyViFile = path.join(SECONDARY_DIR, 'legacy-dist-v30', 'StringVi_Master.json');

  const zhObject = readJson(zhFile);
  const zhMap = new Map(Object.entries(zhObject));
  // Names the beta build (2026-11-28) shows that this textmap still has under
  // their old wording. The seed renames are also recorded in the Goods / SubCardMaterial
  // comments ("原名…，11-24 方案 B 只换名字"); the rest are read off the beta shop,
  // upgrade and inventory screens. The 高级 handbook tier is not on screen and
  // follows the same pattern.
  const BETA_ZH_NAMES = {
    'Expitem.420006': '初级希望之种',
    'Expitem.420001': '中级希望之种',
    'Material.310011': '初级塑炼试体',
    'Material.310012': '中级塑炼试体',
    'Material.310013': '高级塑炼试体',
    'Material.310021': '初级利攻试体',
    'Material.310022': '中级利攻试体',
    'Material.310023': '高级利攻试体',
    'Material.310031': '初级辅益试体',
    'Material.310032': '中级辅益试体',
    'Material.310033': '高级辅益试体',
    'Useable.110001': '通讯补给',
    'UI.Shop.Tab.Goods': '每日补给'
  };
  for (const [key, value] of Object.entries(BETA_ZH_NAMES)) zhMap.set(key, value);
  // The beta names the star-upgrade system 重构 (tab, levels, 「用于提升蝎的重构等级」)
  // where this textmap says 共鸣. Skill, talent and item names that merely use
  // the word 共鸣 are left alone.
  const BETA_RECONSTRUCTION_KEYS = ["Enhance.Noitem", "HeroWarehouse.SuccessTitle.Synergy", "HeroWarehouse.SynergyBtn", "HeroWarehouse.SynergyHint", "HeroWarehouse.SynergyLevel", "HeroWarehouse.Tab.Synergy", "Heroino.Star", "UI.HeroTalent.Cond.Star", "UI.HeroTalent.NeedStar", "UI.HeroTalent.NeedStarBtn", "UI.HeroWarehouse.Progress.Synergy", "UI.HeroWarehouse.Synergy.Full", "UI.HeroWarehouse.Synergy.SkillChanged", "MaterialDes.213001", "MaterialDes.213002", "MaterialDes.213003", "MaterialDes.213004", "MaterialDes.213005", "MaterialDes.213006", "MaterialDes.213007", "MaterialDes.214001", "MaterialDes.214002", "MaterialDes.214003", "MaterialDes.214004", "MaterialDes.214005", "MaterialDes.214006", "MaterialDes.214007", "MaterialDes.214008", "MaterialDes.215001", "MaterialDes.215002", "MaterialDes.215003", "MaterialDes.215004", "MaterialDes.215005", "MaterialDes.215006", "MaterialDes.215007", "MaterialDes.215008", "MaterialDes.215009", "MaterialDes.215010", "MaterialDes.215011"];
  for (const key of BETA_RECONSTRUCTION_KEYS) {
    if (zhMap.has(key)) zhMap.set(key, String(zhMap.get(key)).replaceAll('共鸣', '重构'));
  }
  const zhRawKeyCount = zhMap.size;
  const itemRows = readJson(itemFile);
  // The item dump carries the same old names; rename its rows so they still
  // match their game-table rows (and so their reviewed translations).
  for (const row of itemRows) {
    for (const [key, value] of Object.entries(BETA_ZH_NAMES)) {
      if (key.endsWith(`.${row.id}`) && zhObject[key] === row.name) row.name = value;
    }
    if (typeof row.description === 'string' && /的共鸣等级。$/.test(row.description)) {
      row.description = row.description.replace('共鸣等级', '重构等级');
    }
  }

  const crowdinFileMap = readJson(path.join(ROOT, 'data', 'crowdin', 'file-map.json'));
  let languageRegistry = null;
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
  const legacyViRows = readJson(legacyViFile);
  const legacyVi = new Map(Object.entries(legacyViRows));
  const legacyViText = correctViTextIndex(collectCrowdinByText(legacyVi, zhMap));
  for (const [source, target] of legacyViText.byText) {
    if (source === collapse(target)) legacyViText.byText.delete(source);
  }

  const viMap = new Map();
  for (const [key, zh] of zhMap) {
    if (crowdinVi.has(key)) {
      viMap.set(key, crowdinVi.get(key));
      viSourceByKey.set(key, 'crowdin');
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

  const viSourceCounts = {};
  for (const source of viSourceByKey.values()) {
    viSourceCounts[source] = (viSourceCounts[source] ?? 0) + 1;
  }

  const downloadedEn = localeSources.get('en');
  const enMap = new Map(downloadedEn?.byKey ?? []);
  for (const key of enMap.keys()) enSourceByKey.set(key, 'crowdin');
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
