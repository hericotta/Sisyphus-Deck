import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';

import { loadCrowdinTranslations } from './localization/crowdin-translations.mjs';
import { translateDevComment } from './localization/dev-comments.mjs';
import { pinyin } from 'pinyin-pro';

const ROOT = process.cwd();
const SOURCE_DIR = path.join(ROOT, 'data', 'source');
const SECONDARY_DIR = path.join(ROOT, 'data', 'secondary');
const TABLES_DIR = path.join(SOURCE_DIR, 'game-tables', 'ScarletTide-ZeroEra-GameTables');
const SPLASH_REGISTRY_PATH = path.join(ROOT, 'data', 'assets', 'splash-registry.json');
const CARD_FRAMING_PATH = path.join(ROOT, 'data', 'assets', 'card-framing.json');
const SKILL_ICON_REGISTRY_PATH = path.join(ROOT, 'data', 'assets', 'skill-icon-registry.json');
const MEDIA_REGISTRY_PATH = path.join(ROOT, 'data', 'assets', 'media-registry.json');
const OUT_DIR = path.join(ROOT, 'data', 'normalized');

const TABLES = [
  'Goods',
  'Res',
  'Equip',
  'Recipe',
  'SubCard',
  'Box',
  'EquipMaterial',
  'SubCardMaterial',
  'UnionGoods',
  'ItemCompose'
];

const SOURCE_NAME_KEY = {
  Goods: { name: 'StringID', desc: 'StringDesID' },
  Res: { name: 'StringID', desc: 'DesStringID' },
  Equip: { name: 'StringID', desc: null },
  Recipe: { name: 'StringID', desc: 'DesStringID' },
  SubCard: { name: 'Name', desc: 'Description' },
  Box: { name: 'StringID', desc: 'StringDesID' },
  UnionGoods: { name: 'Name', desc: 'Des' },
  ItemCompose: { name: null, desc: null },
  EquipMaterial: { name: null, desc: null },
  SubCardMaterial: { name: null, desc: null }
};

const TABLES_WITHOUT_LOCALIZED_NAME = new Set(['ItemCompose', 'EquipMaterial', 'SubCardMaterial']);

const VI_CORRECTIONS = [
  { from: 'Lưu Phong', to: 'Liufeng', reason: 'Canonical hero identifier Liufeng (Hero.DataName).' },
  { from: 'Yongzhou', to: 'Oday', reason: 'Canonical hero identifier Oday (Hero.DataName).' },
  // CV names: the VI export kept Han characters (some a wrong variant of the
  // source). The map keeps the Hán-Việt reading; the character page shows the
  // original Chinese name for Vietnamese (owner decision 2026-12-20).
  { from: '万景墨', to: 'Vạn Cảnh Đình', reason: 'CV.3005: Hán-Việt reading of source 万景霆.' },
  { from: '闫么么', to: 'Diêm Yêu Yêu', reason: 'CV.5004: Hán-Việt reading of source 阎么么.' },
  { from: '魔暗', to: 'Lộc Âm', reason: 'CV.5005: Hán-Việt reading of source 鹿喑.' }
];
const viCorrectionCounts = new Map();

/**
 * The same non-canonical hero readings can appear in English secondary-source
 * text (e.g. "Yongzhou's Journal"). The canonical English name is Hero.NameEng,
 * so the EN display text uses the same replacement without touching Crowdin.
 */
function correctEn(value) {
  if (value === null || value === undefined) return value;
  return String(value).split('Yongzhou').join('Oday');
}

function applyNameCorrections(value, counts) {
  if (value === null || value === undefined) return value;
  let text = String(value);
  for (const correction of VI_CORRECTIONS) {
    if (!text.includes(correction.from)) continue;
    const occurrences = text.split(correction.from).length - 1;
    text = text.split(correction.from).join(correction.to);
    if (counts) {
      const label = `${correction.from} → ${correction.to}`;
      counts.set(label, (counts.get(label) ?? 0) + occurrences);
    }
  }
  return text;
}

function correctVi(value) {
  return applyNameCorrections(value, viCorrectionCounts);
}

/** Same correction for lookup indexes: applied silently, never double-counted. */
function correctViSilent(value) {
  return applyNameCorrections(value, null);
}

function correctViTextIndex(index) {
  for (const [source, target] of index.byText) index.byText.set(source, correctViSilent(target));
  return index;
}

function fail(message) {
  console.error(`\nBUILD FAILED: ${message}\n`);
  process.exit(1);
}

function readJson(file) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
  } catch (error) {
    fail(`Cannot parse ${file}: ${error.message}`);
  }
}

function writeJson(name, value) {
  fs.writeFileSync(path.join(OUT_DIR, name), JSON.stringify(value, null, 2) + '\n');
  return fs.statSync(path.join(OUT_DIR, name)).size;
}

function sha256(file) {
  return crypto.createHash('sha256').update(fs.readFileSync(file)).digest('hex');
}

function slug(value) {
  return String(value)
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

function decodeXml(value) {
  return String(value)
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => String.fromCodePoint(parseInt(hex, 16)))
    .replace(/&#([0-9]+);/g, (_, dec) => String.fromCodePoint(parseInt(dec, 10)))
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&amp;/g, '&');
}

function normalizeResname(value) {
  let key = decodeXml(value || '').trim();
  for (let i = 0; i < 3; i += 1) {
    if (key.length >= 2 && key.startsWith('"') && key.endsWith('"')) {
      key = key.slice(1, -1).trim();
    }
  }
  return key;
}

function collapse(value) {
  return String(value ?? '').replace(/\s+/g, ' ').trim();
}

function xmlAttr(attrs, name) {
  const match = attrs.match(new RegExp(`${name}\\s*=\\s*"([^"]*)"`));
  return match ? decodeXml(match[1]) : null;
}

function tagContent(body, tag) {
  const match = body.match(new RegExp(`<${tag}\\b[^>]*>([\\s\\S]*?)</${tag}>`));
  return match ? decodeXml(match[1]).trim() : '';
}

function loadXliff(file, zhMap) {
  const xml = fs.readFileSync(file, 'utf8');
  const units = [];
  const unitRe = /<trans-unit\b([^>]*)>([\s\S]*?)<\/trans-unit>/g;
  let match;
  while ((match = unitRe.exec(xml))) {
    const attrs = match[1];
    const body = match[2];
    const targetMatch = body.match(/<target\b([^>]*)>([\s\S]*?)<\/target>/);
    units.push({
      id: xmlAttr(attrs, 'id'),
      rawResname: xmlAttr(attrs, 'resname') || '',
      key: normalizeResname(xmlAttr(attrs, 'resname') || ''),
      approved: xmlAttr(attrs, 'approved'),
      source: tagContent(body, 'source'),
      target: targetMatch ? decodeXml(targetMatch[2]).trim() : '',
      state: targetMatch ? xmlAttr(targetMatch[1], 'state') : null
    });
  }

  const byKey = new Map();
  const states = {};
  const contextKeys = new Set();
  const whitespaceOnlyKeys = new Set();
  const trimmedZhKeys = new Set([...zhMap.keys()].filter((key) => key !== key.trim()).map((key) => key.trim()));
  let targetEqualsSource = 0;
  let quotedResnames = 0;
  let sourceMismatches = 0;
  const sourceMismatchSamples = [];

  for (const unit of units) {
    if (/\s/.test(unit.rawResname) && /^".*"$/.test(unit.rawResname)) {
      // still counted below if the decoded value is quoted
    }
    if (unit.rawResname.trim().startsWith('"') && unit.rawResname.trim().endsWith('"')) {
      quotedResnames += 1;
    }
    states[unit.state || 'none'] = (states[unit.state || 'none'] || 0) + 1;
    if (unit.target && unit.target === unit.source) targetEqualsSource += 1;

    if (!unit.key) continue;
    if (!zhMap.has(unit.key)) {
      if (trimmedZhKeys.has(unit.key)) whitespaceOnlyKeys.add(unit.key);
      else contextKeys.add(unit.key);
      continue;
    }
    if (unit.source && collapse(zhMap.get(unit.key)) !== collapse(unit.source)) {
      sourceMismatches += 1;
      if (sourceMismatchSamples.length < 10) {
        sourceMismatchSamples.push({
          key: unit.key,
          xliffSource: unit.source.slice(0, 120),
          textmapSource: String(zhMap.get(unit.key)).slice(0, 120)
        });
      }
    }
    if (!byKey.has(unit.key)) byKey.set(unit.key, []);
    byKey.get(unit.key).push(unit);
  }

  const vi = {};
  const conflicts = [];
  const duplicates = [];
  let usableKeys = 0;

  for (const [key, list] of byKey) {
    const targets = [...new Set(list.map((u) => u.target).filter(Boolean))];
    if (list.length > 1) duplicates.push({ key, units: list.length });
    if (targets.length > 1) {
      conflicts.push({ key, targets: targets.slice(0, 5) });
      continue;
    }
    const chosen = list.find((u) => u.target && u.target !== u.source && ['translated', 'final'].includes(u.state));
    if (chosen && targets.length === 1) {
      const allMatch = list.every((u) => !u.source || collapse(u.source) === collapse(zhMap.get(key)));
      if (allMatch) {
        vi[key] = chosen.target;
        usableKeys += 1;
      }
    }
  }

  const matchedKeys = byKey.size;
  return {
    units,
    vi,
    stats: {
      units: units.length,
      rawResnames: new Set(units.map((u) => u.rawResname)).size,
      quotedResnames,
      normalizedKeys: new Set(units.map((u) => u.key)).size,
      matchedKeys,
      contextKeys: contextKeys.size,
      contextKeySamples: [...contextKeys].slice(0, 30),
      whitespaceOnlyKeys: whitespaceOnlyKeys.size,
      whitespaceOnlyKeySamples: [...whitespaceOnlyKeys],
      duplicateKeys: duplicates.length,
      duplicateExtraUnits: duplicates.reduce((sum, item) => sum + item.units - 1, 0),
      conflicts: conflicts.length,
      conflictKeys: conflicts.slice(0, 20),
      states,
      targetEqualsSource,
      usableKeys,
      missingKeys: Math.max(0, zhMap.size - usableKeys),
      sourceMismatches,
      sourceMismatchSamples,
      duplicatedKeySamples: duplicates.slice(0, 20)
    }
  };
}

let viSourceByKey = new Map();
let enSourceByKey = new Map();
let localeSources = new Map();

function genericTranslations(sourceText, zhMap, key) {
  const translations = {};
  const translationSources = {};
  for (const [locale, entry] of localeSources) {
    if (locale === 'zh') continue;
    const direct = key ? entry.byKey.get(key) : null;
    // Crowdin exports the source text for untranslated entries. An echo of the
    // Chinese source is not a translation and must fall back with a badge
    // instead of being labelled as the target language.
    const zhText = key ? zhMap.get(key) : sourceText;
    const directIsRealTranslation =
      typeof direct === 'string' &&
      direct.trim() !== '' &&
      collapse(direct) !== collapse(zhText ?? '');
    if (directIsRealTranslation) {
      // The canonical-name corrections apply to every VI projection, not only
      // to the direct vi map.
      translations[locale] = locale === 'vi' ? correctVi(direct) : direct;
      translationSources[locale] = 'crowdin';
      continue;
    }
    const reused = zhText ? entry.byText.get(collapse(zhText)) : null;
    if (reused) {
      translations[locale] = locale === 'vi' ? correctVi(reused) : reused;
      translationSources[locale] = 'reuse-crowdin';
    }
  }
  return { translations, translationSources };
}


/**
 * Latin display name for a voice actor: Chinese names become toneless pinyin
 * with capitalized syllables ("真理" -> "Zhen Li"), Latin names are returned
 * unchanged. Derived from the original Chinese, never from a Han-Vietnamese
 * rendering. Returns null when the source is empty or already Latin (the UI
 * then keeps the original Latin name).
 */
function cvPinyin(rawKey, zhMap) {
  const zh = rawKey ? zhMap.get(rawKey) : null;
  if (!zh || !/[\u4e00-\u9fff]/.test(zh)) return null;
  const syllables = pinyin(zh, { toneType: 'none', type: 'array' });
  return syllables
    .map((syllable) => (/^[a-z]/.test(syllable) ? syllable.charAt(0).toUpperCase() + syllable.slice(1) : syllable))
    .join(' ');
}

function localized(key, zhMap, viMap, enMap = new Map()) {
  const clean = typeof key === 'string' && key.length ? key : null;
  if (!clean) {
    return {
      zh: null,
      vi: null,
      en: null,
      key: null,
      viSource: null,
      enSource: null,
      translations: {},
      translationSources: {}
    };
  }
  const vi = viMap.get(clean) ?? null;
  const en = enMap.get(clean) ?? null;
  const { translations, translationSources } = genericTranslations(null, zhMap, clean);
  return {
    key: clean,
    zh: zhMap.get(clean) ?? null,
    vi,
    en,
    viSource: vi ? viSourceByKey.get(clean) ?? null : null,
    enSource: en ? enSourceByKey.get(clean) ?? null : null,
    translations,
    translationSources
  };
}

function entityPath(type, id) {
  return `/${type}/${encodeURIComponent(String(id))}`;
}

function safeText(value) {
  if (value === null || value === undefined) return '';
  if (typeof value === 'string') return value;
  return JSON.stringify(value);
}

function verifySources() {
  const sumsFile = path.join(SOURCE_DIR, 'SHA256SUMS');
  if (!fs.existsSync(sumsFile)) fail('Missing data/source/SHA256SUMS');
  const lines = fs.readFileSync(sumsFile, 'utf8').trim().split(/\r?\n/).filter(Boolean);
  const verified = [];
  for (const line of lines) {
    const expected = line.slice(0, 64);
    const rel = line.slice(64).trim().replace(/^\*/, '');
    const file = path.resolve(ROOT, rel);
    if (!file.startsWith(ROOT + path.sep)) fail(`Source path escapes project root: ${rel}`);
    if (!fs.existsSync(file)) fail(`Missing source file: ${rel}`);
    const actual = sha256(file);
    if (actual !== expected) fail(`Source hash mismatch for ${rel}\n expected ${expected}\n actual   ${actual}`);
    verified.push({ file: rel, sha256: actual, bytes: fs.statSync(file).size, role: 'primary' });
  }
  return verified;
}

function verifySecondarySources() {
  const sumsFile = path.join(SECONDARY_DIR, 'SHA256SUMS');
  if (!fs.existsSync(sumsFile)) fail('Missing data/secondary/SHA256SUMS');
  const lines = fs.readFileSync(sumsFile, 'utf8').trim().split(/\r?\n/).filter(Boolean);
  const verified = [];
  for (const line of lines) {
    const expected = line.slice(0, 64);
    const rel = line.slice(64).trim().replace(/^\*/, '');
    const file = path.resolve(SECONDARY_DIR, rel);
    if (!file.startsWith(SECONDARY_DIR + path.sep)) fail(`Secondary source path escapes data/secondary: ${rel}`);
    if (!fs.existsSync(file)) fail(`Missing secondary translation file: ${rel}`);
    const actual = sha256(file);
    if (actual !== expected) fail(`Secondary source hash mismatch for ${rel}\n expected ${expected}\n actual   ${actual}`);
    verified.push({
      file: path.relative(ROOT, file),
      sha256: actual,
      bytes: fs.statSync(file).size,
      role: 'secondary'
    });
  }
  return verified;
}

function collectTextTranslations(rows, pairs) {
  const values = new Map();
  for (const row of rows) {
    if (!row || typeof row !== 'object') continue;
    for (const [sourceField, targetField] of pairs) {
      const source = collapse(row[sourceField]);
      const target = String(row[targetField] ?? '').trim();
      if (!source || !target || target === source) continue;
      if (!values.has(source)) values.set(source, new Set());
      values.get(source).add(target);
    }
  }
  const byText = new Map();
  const ambiguous = [];
  for (const [source, targets] of values) {
    if (targets.size === 1) byText.set(source, [...targets][0]);
    else ambiguous.push({ source: source.slice(0, 120), targets: targets.size });
  }
  return { byText, ambiguous };
}

function collectCrowdinByText(vi, zhMap) {
  const values = new Map();
  for (const [key, target] of vi) {
    const source = collapse(zhMap.get(key));
    if (!source || !target) continue;
    if (!values.has(source)) values.set(source, new Set());
    values.get(source).add(target);
  }
  const byText = new Map();
  let ambiguous = 0;
  for (const [source, targets] of values) {
    if (targets.size === 1) byText.set(source, [...targets][0]);
    else ambiguous += 1;
  }
  return { byText, ambiguous };
}

function pickTextTranslation(text, ...maps) {
  const key = collapse(text);
  if (!key) return null;
  for (const map of maps) {
    const value = map.get(key);
    if (value) return value;
  }
  return null;
}

function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  console.log('Verifying immutable source hashes...');
  const verifiedSources = [...verifySources(), ...verifySecondarySources()];

  const zhFile = path.join(SOURCE_DIR, 'StringCn_zh-Hans.textmap.json');
  const itemFile = path.join(SOURCE_DIR, 'ZeroERA_Items_Original_zh-Hans.json');
  const xliffFile = path.join(SOURCE_DIR, 'Thủy Triều Đỏ_ ZeroERA_vi.xliff');
  const secondaryViFile = path.join(SECONDARY_DIR, 'game_items_vi.json');
  const secondaryEnFile = path.join(SECONDARY_DIR, 'game_items.json');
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
  localeSources = downloadedTranslations.byWebsiteLocale;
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

  console.log('Loading secondary item translations...');
  const secondaryViRows = readJson(secondaryViFile);
  const secondaryEnRows = readJson(secondaryEnFile);
  if (!Array.isArray(secondaryViRows) || !Array.isArray(secondaryEnRows)) {
    fail('Secondary item translation files must have array roots');
  }
  const secondaryViText = correctViTextIndex(collectTextTranslations(secondaryViRows, [
    ['name', 'name_vi'],
    ['description', 'description_vi']
  ]));
  const secondaryEnText = collectTextTranslations(secondaryEnRows, [
    ['name', 'name_en'],
    ['description', 'description_en']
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
  viSourceByKey = new Map();
  for (const [key, zh] of zhMap) {
    if (crowdinVi.has(key)) {
      viMap.set(key, crowdinVi.get(key));
      viSourceByKey.set(key, 'crowdin');
      continue;
    }
    const secondary = pickTextTranslation(zh, secondaryViText.byText);
    if (secondary) {
      viMap.set(key, secondary);
      viSourceByKey.set(key, 'secondary');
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

  const secondaryViByItem = new Map();
  for (const row of secondaryViRows) {
    if (!row || row.id === undefined || row.id === null) continue;
    secondaryViByItem.set(`${row.id}|${row.type}`, row);
  }
  const secondaryEnByItem = new Map();
  for (const row of secondaryEnRows) {
    if (!row || row.id === undefined || row.id === null) continue;
    secondaryEnByItem.set(`${row.id}|${row.type}`, row);
  }

  const viSourceCounts = {};
  for (const source of viSourceByKey.values()) {
    viSourceCounts[source] = (viSourceCounts[source] ?? 0) + 1;
  }

  const tableData = {};
  const tableIndex = [];
  for (const file of fs.readdirSync(TABLES_DIR).filter((f) => f.endsWith('.json')).sort()) {
    const name = file.replace(/\.json$/, '');
    const filePath = path.join(TABLES_DIR, file);
    const rows = readJson(filePath);
    if (!Array.isArray(rows)) fail(`${name}.json root is not an array`);
    tableData[name] = rows;
    const fields = new Set();
    for (const row of rows) {
      if (row && typeof row === 'object' && !Array.isArray(row)) {
        for (const key of Object.keys(row)) fields.add(key);
      }
    }
    const idField = rows.length && rows[0] && typeof rows[0] === 'object' && 'ID' in rows[0] ? 'ID' : null;
    const ids = idField ? rows.map((row) => String(row[idField])) : [];
    tableIndex.push({
      name,
      file,
      records: rows.length,
      fields: fields.size,
      fieldNames: [...fields],
      idField,
      empty: rows.length === 0,
      duplicateIds: ids.length - new Set(ids).size,
      sha256: sha256(filePath),
      bytes: fs.statSync(filePath).size
    });
  }
  const totalRecords = tableIndex.reduce((sum, table) => sum + table.records, 0);
  console.log(`Loaded ${tableIndex.length} tables / ${totalRecords} records.`);

  const heroRows = tableData.Hero || [];
  const heroStarRows = tableData.HeroStar || [];
  const heroLevelRows = tableData.HeroLevel || [];
  const heroTalentRows = tableData.HeroTalentNode || [];
  const heroTalentLevelRows = tableData.HeroTalentLevel || [];
  const heroBreakRows = tableData.HeroBreak || [];
  const skillRows = tableData.Skill || [];
  const equipRows = tableData.Equip || [];
  const equipSuitRows = tableData.EquipSuit || [];
  const equipAttrRows = tableData.EquipAttr || [];
  const monsterRows = tableData.Monster || [];
  const monsterLevelRows = tableData.MonsterLevel || [];
  const monsterSkillRows = tableData.MonsterSkill || [];
  const monsterGrowthRows = tableData.MonsterGrowth || [];
  const unitRows = tableData.Unit || [];
  const subCardRows = tableData.SubCard || [];
  const subCardLevelRows = tableData.SubCardLevel || [];
  const subCardBreakRows = tableData.SubCardBreak || [];
  const subCardTalentRows = tableData.SubCardTalent || [];
  const subCardTalentLevelRows = tableData.SubCardTalentLevel || [];
  const subCardTalentPoolRows = tableData.SubCardTalentPool || [];
  const buffRows = tableData.Buff || [];
  const dropRows = tableData.Drop || [];
  const dropPoolRows = tableData.DropPool || [];
  const stageRows = tableData.Stage || [];
  const voiceRows = tableData.Voice || [];
  const crewTopicRows = tableData.CrewTopic || [];
  const hobbyLevelRows = tableData.HobbyLevel || [];
  const crewLineRows = tableData.CrewLine || [];
  const crewReplyRows = tableData.CrewReply || [];
  const avgRows = tableData.AvgConfig || [];
  const chapterRows = tableData.ChapterSheet || [];
  const hobbyRows = tableData.HobbyDialogue || [];
  const letterRows = tableData.LetterTemplate || [];
  const momentRows = tableData.MomentPost || [];
  const touchRows = tableData.TouchLine || [];
  const npcVoiceRows = tableData.NPCVoice || [];
  const recipeRows = tableData.Recipe || [];
  const composeRows = tableData.ItemCompose || [];

  // Profile fields the official tables leave empty, filled from 612346.xyz
  // (data/archive-overlay/character-profile.json keeps the provenance).
  const archiveProfilePath = path.join(ROOT, 'data', 'archive-overlay', 'character-profile.json');
  const archiveProfile = fs.existsSync(archiveProfilePath) ? readJson(archiveProfilePath) : {};
  const archivedBirthday = (heroId) => archiveProfile.birthdays?.[String(heroId)] ?? null;
  // Archive chapters for heroes whose HobbyLevel rows are absent from the
  // official tables (Chinese source only, provenance kept per chapter).
  const archiveStoryPath = path.join(ROOT, 'data', 'archive-overlay', 'character-story.json');
  const archiveStory = fs.existsSync(archiveStoryPath) ? readJson(archiveStoryPath) : {};
  // In-repo VI/EN for those chapters, keyed by "heroId:level" (never invented at build time).
  const archiveStoryTranslationsPath = path.join(ROOT, 'data', 'archive-overlay', 'character-story-translations.json');
  const archiveStoryTranslations = fs.existsSync(archiveStoryTranslationsPath) ? readJson(archiveStoryTranslationsPath) : {};

  const downloadedEn = localeSources.get('en');
  const enMap = new Map(downloadedEn?.byKey ?? []);
  enSourceByKey = new Map([...enMap.keys()].map((key) => [key, 'crowdin']));
  for (const hero of heroRows) {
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
      continue;
    }
    const secondary = pickTextTranslation(zh, secondaryEnText.byText);
    if (secondary) {
      enMap.set(key, secondary);
      enSourceByKey.set(key, 'secondary');
    }
  }

  const heroById = new Map(heroRows.map((row) => [row.ID, row]));
  const heroName = new Map(heroRows.map((row) => [row.ID, localized(row.Name, zhMap, viMap, enMap)]));
  const skillByDataName = new Map();
  for (const skill of skillRows) {
    if (skill.DataName && !skillByDataName.has(skill.DataName)) skillByDataName.set(skill.DataName, skill);
  }
  const skillById = new Map(skillRows.map((skill) => [skill.ID, skill]));

  // All art comes from the public R2 bucket. data/assets/*-registry.json are
  // produced by scripts/assets/r2-index.mjs from a listing of the bucket, and
  // only absolute R2 URLs are accepted here (no repository-local images).
  //   {Base}_idle.webp          animated hero splash
  //   {Base}_FullArt-T.png      still hero splash
  //   {Base}Sub1_idle.webp      animated Tidemark splash
  //   {Base}Sub1_FullArt-T.png  still Tidemark splash
  // {Base} is the hero DataName without the _Data suffix (e.g. Serval_Data -> Serval).
  // Tidemark assets are keyed by the linked hero base, not the SubCard DataName.
  const splashRegistry = fs.existsSync(SPLASH_REGISTRY_PATH)
    ? JSON.parse(fs.readFileSync(SPLASH_REGISTRY_PATH, 'utf8'))
    : { assets: [] };
  const R2_PREFIX = 'https://pub-c8b63c2a5d9646dbafb27caeb7e4dccc.r2.dev/';
  splashRegistry.assets = splashRegistry.assets.filter((entry) => String(entry.path).startsWith(R2_PREFIX));
  const splashByBase = new Map();
  for (const entry of splashRegistry.assets) {
    if (!splashByBase.has(entry.base)) splashByBase.set(entry.base, []);
    splashByBase.get(entry.base).push(entry);
  }
  const splashFiles = new Set(splashRegistry.assets.map((entry) => entry.path));
  function splashBase(dataName) {
    return String(dataName || '').replace(/_Data$/i, '') || null;
  }
  const cardFraming = fs.existsSync(CARD_FRAMING_PATH) ? JSON.parse(fs.readFileSync(CARD_FRAMING_PATH, 'utf8')).heroes ?? {} : {};
  function splashForBase(base) {
    if (!base) {
      return { base: null, animatedSrc: null, staticSrc: null, cardSrc: null, cardFrame: null, subAnimatedSrc: null, subStaticSrc: null, subCardSrc: null, favorCg: null };
    }
    const entries = splashByBase.get(base) ?? [];
    const find = (scope, mode) => entries.find((entry) => entry.scope === scope && entry.mode === mode)?.path ?? null;
    const animatedSrc = find('character', 'dynamic');
    // No splash yet: the character photo (farewell_photo_{Base}, a scene) stands in.
    const staticSrc = find('character', 'static') ?? find('character', 'photo');
    // List-card framing of the splash the card would otherwise show (still first).
    const frame = cardFraming[base];
    const cardFrame = frame && (frame.src === staticSrc || (!staticSrc && frame.src === animatedSrc))
      ? { src: frame.src, animated: Boolean(frame.animated), w: frame.w, h: frame.h, cx: frame.cx, cy: frame.cy, s: frame.s }
      : null;
    return {
      base,
      animatedSrc,
      staticSrc,
      // Card crop kept in the repo (static/cards, from scripts/assets/card-thumbs.py), else an R2 card slot.
      cardSrc: fs.existsSync(path.join(ROOT, 'static', 'cards', `${base}.webp`)) ? `/cards/${base}.webp` : find('character', 'card'),
      cardFrame,
      subAnimatedSrc: find('tidemark', 'dynamic'),
      subStaticSrc: find('tidemark', 'static'),
      // Tidemark card crop kept in the repo (static/cards/tm, same script), else null.
      subCardSrc: fs.existsSync(path.join(ROOT, 'static', 'cards', 'tm', `${base}.webp`)) ? `/cards/tm/${base}.webp` : null,
      // Affinity CG ({Base}_FavorCG_HQ on R2): wide illustration, with its size for the layout box.
      favorCg: (() => {
        const entry = entries.find((e) => e.scope === 'character' && e.mode === 'favor-cg');
        return entry ? { src: entry.path, w: entry.width ?? null, h: entry.height ?? null } : null;
      })()
    };
  }
  const skillIconRegistry = fs.existsSync(SKILL_ICON_REGISTRY_PATH)
    ? JSON.parse(fs.readFileSync(SKILL_ICON_REGISTRY_PATH, 'utf8'))
    : { icons: [] };
  const skillIconById = new Map(
    skillIconRegistry.icons.filter((icon) => String(icon.path).startsWith(R2_PREFIX)).map((icon) => [icon.skillId, icon.path])
  );
  // Item / equipment / recipe icons on R2 (icons/<game Icon name>.webp), indexed by
  // scripts/assets/r2-index.mjs. Keys are matched case- and separator-insensitively.
  const mediaRegistry = fs.existsSync(MEDIA_REGISTRY_PATH)
    ? JSON.parse(fs.readFileSync(MEDIA_REGISTRY_PATH, 'utf8'))
    : { sections: {} };
  const mediaStem = (name) => String(name)
    .replace(/\.[a-z0-9]+$/i, '')
    .toLowerCase()
    .replace(/[\s_-]+/g, '_')
    .replace(/^_+|_+$/g, '');
  const mediaSection = (section) => mediaRegistry.sections?.[section] ?? {};
  const mediaSrc = (section, name) => {
    if (!name) return null;
    const entry = mediaSection(section)[mediaStem(name)];
    return entry && String(entry.path).startsWith(R2_PREFIX) ? entry.path : null;
  };
  // Voice FileName is "(HeroVoices_X)File"; the clip is voice/File.mp3 on R2.
  const voiceSrc = (fileName) => mediaSrc('voice', String(fileName || '').replace(/^\([^)]*\)/, ''));
  const iconSrc = (name) => {
    if (!name) return null;
    const entry = mediaSection('icons')[mediaStem(name)];
    return entry && String(entry.path).startsWith(R2_PREFIX) ? entry.path : null;
  };

  const talentLevelsByGroup = new Map();
  for (const row of heroTalentLevelRows) {
    if (!talentLevelsByGroup.has(row.LevelGroup)) talentLevelsByGroup.set(row.LevelGroup, []);
    talentLevelsByGroup.get(row.LevelGroup).push(row);
  }
  for (const rows of talentLevelsByGroup.values()) rows.sort((a, b) => a.Level - b.Level);

  const subCardLevelsByCard = new Map();
  for (const row of subCardLevelRows) {
    if (!subCardLevelsByCard.has(row.SubCardID)) subCardLevelsByCard.set(row.SubCardID, []);
    subCardLevelsByCard.get(row.SubCardID).push(row);
  }
  for (const rows of subCardLevelsByCard.values()) rows.sort((a, b) => a.Level - b.Level);

  const subCardBreaksByCard = new Map();
  for (const row of subCardBreakRows) {
    if (!subCardBreaksByCard.has(row.SubCardID)) subCardBreaksByCard.set(row.SubCardID, []);
    subCardBreaksByCard.get(row.SubCardID).push(row);
  }
  for (const rows of subCardBreaksByCard.values()) rows.sort((a, b) => a.BreakLevel - b.BreakLevel);

  const subCardTalentPoolById = new Map(subCardTalentPoolRows.map((row) => [row.ID, row]));
  const subCardTalentById = new Map(subCardTalentRows.map((row) => [row.ID, row]));
  const subCardTalentLevelsByTalent = new Map();
  for (const row of subCardTalentLevelRows) {
    if (!subCardTalentLevelsByTalent.has(row.SubCardTalentID)) subCardTalentLevelsByTalent.set(row.SubCardTalentID, []);
    subCardTalentLevelsByTalent.get(row.SubCardTalentID).push(row);
  }
  for (const rows of subCardTalentLevelsByTalent.values()) rows.sort((a, b) => a.Level - b.Level);

  console.log('Building Tidemarks (SubCard)...');
  const tidemarks = subCardRows.map((card) => {
    const levels = subCardLevelsByCard.get(card.ID) || [];
    const breaks = (subCardBreaksByCard.get(card.ID) || []).map((row) => ({
      ...row,
      starDesValue: localized(row.StarDes, zhMap, viMap, enMap)
    }));
    const poolIds = Array.isArray(card.UnlockTalentPools) ? card.UnlockTalentPools : [];
    const talents = [];
    const seenTalentIds = new Set();
    for (const poolId of poolIds) {
      const pool = subCardTalentPoolById.get(poolId);
      const entries = Array.isArray(pool?.TalentPools) ? pool.TalentPools : [];
      for (const entry of entries) {
        const talent = subCardTalentById.get(entry.ID);
        if (!talent || seenTalentIds.has(talent.ID)) continue;
        seenTalentIds.add(talent.ID);
        talents.push({
          id: talent.ID,
          poolId,
          weight: entry.Weight ?? null,
          icon: talent.Icon || null,
          iconSrc: iconSrc(talent.Icon),
          type: talent.Type ?? null,
          name: localized(talent.Name, zhMap, viMap, enMap),
          description: localized(talent.Des, zhMap, viMap, enMap),
          comment: talent.Comment || null,
          levels: (subCardTalentLevelsByTalent.get(talent.ID) || []).map((level) => ({
            level: level.Level,
            attrs: level.AttrList || [],
            deduct: level.DeductList || [],
            id: level.ID
          })),
          raw: talent
        });
      }
    }
    const hero = heroById.get(card.HeroID) || null;
    const equipDesc = (Array.isArray(card.EquipDesc) ? card.EquipDesc : []).map((key, index) => ({
      tier: index,
      value: localized(key, zhMap, viMap, enMap)
    }));
    return {
      kind: 'tidemark',
      id: card.ID,
      path: entityPath('tidemarks', card.ID),
      slug: `tidemark-${card.ID}`,
      name: localized(card.Name, zhMap, viMap, enMap),
      description: localized(card.Description, zhMap, viMap, enMap),
      baseinfo: localized(card.Baseinfo, zhMap, viMap, enMap),
      story: localized(card.Cexprience, zhMap, viMap, enMap),
      dataName: card.DataName || null,
      rareLevel: card.RareLevel ?? null,
      heroId: card.HeroID ?? null,
      hero: hero
        ? { id: hero.ID, path: entityPath('characters', hero.ID), name: heroName.get(hero.ID) }
        : null,
      assets: splashForBase(splashBase(hero?.DataName)),
      equipDesc,
      equipBuff: card.EquipBuff || [],
      unlockTalentPools: poolIds,
      talents,
      levels,
      levelRange: levels.length ? { min: levels[0].Level, max: levels[levels.length - 1].Level } : null,
      breaks,
      breakRange: breaks.length ? { min: breaks[0].BreakLevel, max: breaks[breaks.length - 1].BreakLevel } : null,
      counts: {
        levels: levels.length,
        breaks: breaks.length,
        talents: talents.length,
        equipDescTiers: equipDesc.length
      },
      provenance: {
        sourceFile: 'ScarletTide-ZeroEra-GameTables.zip',
        sourceTable: 'SubCard',
        originalId: card.ID
      },
      raw: card
    };
  });
  const tidemarkById = new Map(tidemarks.map((card) => [card.id, card]));

  const sourceItems = [];
  const sourceItemsById = new Map();
  for (const table of TABLES) {
    const rows = tableData[table] || [];
    const keys = SOURCE_NAME_KEY[table];
    for (let rowIndex = 0; rowIndex < rows.length; rowIndex += 1) {
      const row = rows[rowIndex];
      if (!row || row.ID === undefined) continue;
      const nameKey = keys?.name ? row[keys.name] : null;
      const descKey = keys?.desc ? row[keys.desc] : null;
      const name = localized(nameKey, zhMap, viMap, enMap);
      const description = localized(descKey, zhMap, viMap, enMap);
      const tableSlug = slug(table);
      const itemSlug = `${tableSlug}-${row.ID}`;
      const item = {
        key: `${table}:${row.ID}`,
        sourceTable: table,
        sourceId: row.ID,
        slug: itemSlug,
        path: `/source-items/${itemSlug}`,
        name: name.zh || row.Comment || `${table} #${row.ID}`,
        names: name,
        description,
        comment: row.Comment || null,
        icon: row.Icon || null,
        iconSrc: iconSrc(row.Icon),
        rareLevel: row.RareLevel ?? null,
        itemType: row.ItemType ?? null,
        hasLocalizedName: Boolean(name.zh),
        provenance: { sourceFile: 'ScarletTide-ZeroEra-GameTables.zip', sourceTable: table, row: rowIndex, originalId: row.ID },
        raw: row
      };
      sourceItems.push(item);
      if (!sourceItemsById.has(String(row.ID))) sourceItemsById.set(String(row.ID), []);
      sourceItemsById.get(String(row.ID)).push(item);
    }
  }

  const itemTypeSlugs = new Map();
  const items = itemRows.map((row, index) => {
    const typeSlug = slug(row.type || 'unknown');
    itemTypeSlugs.set(row.type, typeSlug);
    const id = String(row.id);
    const itemSlug = `itemdb-${id}-${typeSlug}`;
    const candidates = sourceItemsById.get(id) || [];
    const exact = candidates.filter((candidate) => candidate.name === row.name);
    const viNames = [...new Set(exact.map((candidate) => candidate.names.vi).filter(Boolean))];
    const secondaryVi = secondaryViByItem.get(`${id}|${row.type}`) || null;
    const secondaryEn = secondaryEnByItem.get(`${id}|${row.type}`) || null;
    const crowdinName = viNames.length === 1 ? viNames[0] : null;
    const directSecondaryName = correctVi(String(secondaryVi?.name_vi ?? '').trim());
    const nameVi = crowdinName || (directSecondaryName && directSecondaryName !== row.name ? directSecondaryName : null);
    const nameViSource = crowdinName ? 'crowdin' : nameVi ? 'secondary' : null;
    // EN: the reviewed textmap (via the matching game-table row) wins over the
    // secondary item dump, the same way VI does.
    const enNames = [...new Set(exact.map((candidate) => candidate.names.en).filter(Boolean))];
    const textmapNameEn = enNames.length === 1 ? enNames[0] : null;
    const secondaryNameEn = correctEn(String(secondaryEn?.name_en ?? '').trim());
    const nameEn = textmapNameEn || (secondaryNameEn && secondaryNameEn !== row.name ? secondaryNameEn : null);
    const textmapDescEn = [...new Set(exact
      .filter((candidate) => candidate.description?.zh && collapse(candidate.description.zh) === collapse(row.description ?? ''))
      .map((candidate) => candidate.description.en)
      .filter(Boolean))];
    const crowdinDescription = pickTextTranslation(row.description, crowdinViText.byText);
    const secondaryDescription = correctVi(String(secondaryVi?.description_vi ?? '').trim());
    const descriptionVi = crowdinDescription
      || (secondaryDescription && secondaryDescription !== row.description ? secondaryDescription : null)
      || pickTextTranslation(row.description, secondaryViText.byText);
    const descriptionViSource = crowdinDescription
      ? 'reuse-crowdin'
      : descriptionVi
        ? 'secondary'
        : null;
    const secondaryDescriptionEn = correctEn(String(secondaryEn?.description_en ?? '').trim());
    const descriptionEn = (textmapDescEn.length === 1 ? textmapDescEn[0] : null)
      || (secondaryDescriptionEn && secondaryDescriptionEn !== row.description
        ? secondaryDescriptionEn
        : correctEn(pickTextTranslation(row.description, secondaryEnText.byText)));
    return {
      key: `itemdb:${id}:${row.type}`,
      slug: itemSlug,
      path: `/items/${itemSlug}`,
      id: row.id,
      type: row.type,
      name: { zh: row.name || null, vi: nameVi, en: nameEn, key: null, viSource: nameViSource, enSource: textmapNameEn ? 'crowdin' : nameEn ? 'secondary' : null },
      // Icon of the matching game-table row (exact id+name match first).
      iconSrc: [...exact, ...candidates].map((candidate) => candidate.iconSrc).find(Boolean) ?? null,
      description: {
        zh: row.description || null,
        vi: descriptionVi,
        en: descriptionEn,
        key: null,
        viSource: descriptionViSource,
        enSource: textmapDescEn.length === 1 ? 'crowdin' : descriptionEn ? 'secondary' : null
      },
      sourceMatches: exact.map((candidate) => ({
        table: candidate.sourceTable,
        id: candidate.sourceId,
        path: candidate.path,
        name: candidate.name,
        nameVi: candidate.names.vi,
        status: 'id+name'
      })),
      candidateMatches: candidates
        .filter((candidate) => !exact.includes(candidate))
        .map((candidate) => ({
          table: candidate.sourceTable,
          id: candidate.sourceId,
          path: candidate.path,
          name: candidate.name,
          nameVi: candidate.names.vi,
          status: 'id-only'
        })),
      provenance: {
        sourceFile: 'ZeroERA_Items_Original_zh-Hans.json',
        row: index,
        originalId: row.id,
        originalType: row.type
      },
      raw: row
    };
  });
  // Hero-notes descriptions filled from the secondary EN dump still say Resonance.
  for (const item of items) {
    const description = item.description;
    if (description?.zh?.includes('重构等级') && description.en) {
      description.en = description.en.replace('Resonance level', 'Reconstruction level');
    }
  }

  console.log('Building characters...');
  const unitById = new Map(unitRows.map((row) => [row.ID, row]));
  // Hero class = Unit.Occupation. FormationBonus.json names its values (守护 1,
  // 输出 2, 辅助 3, 治疗 4), the formation screen shows three classes
  // (UI.Formation.Career.Guard/Damage/Support), and Occupation matches every
  // class the beta character screen showed (2026-12: 零, 利齿, 萨卡多, 西维林, 蝎).
  // Unit.BattleRole is a finer combat-AI tag (6 covers both Severin, a damage
  // dealer, and Opray, a buffer), so it is not the class.
  const HERO_ROLE = {
    1: { key: 'defense', name: 'Enum.CareerWarrior', desc: 'HeroWarehouse.ClassDesc.Career1' },
    2: { key: 'attack', name: 'Enum.CareerDamage', desc: 'HeroWarehouse.ClassDesc.Career2' },
    3: { key: 'support', name: 'Enum.CareerSupport', desc: 'HeroWarehouse.ClassDesc.Career3' },
    4: { key: 'support', name: 'Enum.CareerSupport', desc: 'HeroWarehouse.ClassDesc.Career4' }
  };
  // Supports whose kit heals (a SkillTypeHeal skill in Skill.json; BattleRole 5
  // when the skills are not found) get the healing description.
  const skillPrefix = (row) => String(row.DataName).split('_')[0].toLowerCase();
  const skillPrefixes = new Set((tableData.Skill || []).filter((row) => row.Type).map(skillPrefix));
  const healSkillPrefixes = new Set(
    (tableData.Skill || []).filter((row) => row.Type === 'SkillTypeHeal').map(skillPrefix)
  );
  const heroRole = (hero, unit) => {
    if (!unit) return null;
    const prefix = String(hero.DataName || '').split('_')[0].toLowerCase();
    const heals = skillPrefixes.has(prefix) ? healSkillPrefixes.has(prefix) : unit.BattleRole === 5;
    const entry = classEntry(HERO_ROLE, unit.Occupation === 3 && heals ? 4 : unit.Occupation);
    return entry ? { ...entry, id: unit.Occupation } : null;
  };
  // Unit.DamageType: 1 physical, 2 magic (HeroWarehouse.Damage*; descriptions from
  // UI.HeroWarehouse.ClassDesc.Damage1/2). Matches the beta character screen.
  const HERO_DAMAGE = {
    1: { key: 'physical', name: 'HeroWarehouse.DamagePhysical', desc: 'UI.HeroWarehouse.ClassDesc.Damage1' },
    2: { key: 'magic', name: 'HeroWarehouse.DamageMagic', desc: 'UI.HeroWarehouse.ClassDesc.Damage2' }
  };
  // Unit.DamageType still says magic for two heroes whose only damage, the
  // normal attack rewritten on 11-19 (Skill.json comments), is physical in the
  // skill text: 皮皮 (猫猫拳) and RTW-5 (扫描针). Follow the skill text.
  const HERO_DAMAGE_FIX = { 3003: 1, 3004: 1 };
  const HERO_POSITION = {
    1: { key: 'front', name: 'Enum.PositionFront', desc: 'HeroWarehouse.ClassDesc.Position1' },
    2: { key: 'middle', name: 'Enum.PositionMiddle', desc: 'HeroWarehouse.ClassDesc.Position2' },
    3: { key: 'back', name: 'Enum.PositionBack', desc: 'HeroWarehouse.ClassDesc.Position3' }
  };
  const classEntry = (table, value) => {
    const def = table[value];
    if (!def) return null;
    return {
      id: value,
      key: def.key,
      name: localized(def.name, zhMap, viMap, enMap),
      description: localized(def.desc, zhMap, viMap, enMap)
    };
  };
  // Name / link / rarity / R2 icon of an upgrade material.
  const itemDbById = new Map(items.map((item) => [String(item.id), item]));
  const materialRef = (id) => {
    const item = itemDbById.get(String(id));
    const rows = sourceItemsById.get(String(id)) || [];
    const rare = rows.map((row) => row.rareLevel).find((value) => value != null) ?? null;
    const icon = item?.iconSrc ?? rows.map((row) => row.iconSrc).find(Boolean) ?? null;
    return { name: item?.name ?? null, path: item?.path ?? null, rare, iconSrc: icon };
  };
  // Currency 5 (Res table) is 贝里 / Cree: the coin every upgrade spends.
  const creeRow = (tableData.Res || []).find((row) => row.ID === 5);
  const creeRef = { name: localized(creeRow?.StringID ?? 'Resource.1005', zhMap, viMap, enMap), path: null, rare: creeRow?.RareLevel ?? 3, iconSrc: iconSrc(creeRow?.Icon) };
  // Character EXP items (Goods ItemType 3), largest first: [itemKey, exp].
  const heroExpItems = (tableData.Goods || [])
    .filter((row) => row.ItemType === 3 && row.RestoreNum > 0)
    .sort((a, b) => b.RestoreNum - a.RestoreNum)
    .map((row) => [String(row.ID), row.RestoreNum]);
  // Tidemark upgrade planner: per-level EXP (SubCardExp) paid with Tidemark EXP
  // items (SubCardMaterial), plus the SubCardLevel DeductList of level N for
  // N→N+1; breakthroughs spend duplicate items. SubCardTalentLevel costs are
  // test placeholders (0000_Test_Buff, hero EXP archives), so talents are left out.
  const subCardExpByLevel = new Map((tableData.SubCardExp || []).map((row) => [row.ID, row.RequireExp ?? 0]));
  const tidemarkExpItems = (tableData.SubCardMaterial || [])
    .filter((row) => row.Exp > 0)
    .sort((a, b) => b.Exp - a.Exp)
    .map((row) => [String(row.ID), row.Exp]);
  for (const card of tidemarks) {
    const materials = { cree: creeRef };
    const costOf = (deduct) =>
      (Array.isArray(deduct) ? deduct : []).flatMap((entry) => {
        if (entry.Type === 1 && entry.ID === 5) return [['cree', entry.Num]];
        if (entry.Type !== 2) return [];
        const key = String(entry.ID);
        if (!materials[key]) materials[key] = materialRef(key);
        return [[key, entry.Num]];
      });
    const caps = card.breaks.map((row) => row.HeroLevelUpLimit).filter(Number.isFinite);
    const maxLevel = caps.length ? Math.max(...caps) : card.levels.at(-1)?.Level ?? 1;
    const levels = card.levels
      .filter((row) => row.Level < maxLevel)
      .map((row) => {
        const cost = costOf(row.DeductList);
        const cree = cost.filter(([key]) => key === 'cree').reduce((sum, [, num]) => sum + num, 0);
        const extra = cost.filter(([key]) => key !== 'cree');
        return extra.length ? [subCardExpByLevel.get(row.Level) ?? 0, cree, extra] : [subCardExpByLevel.get(row.Level) ?? 0, cree];
      });
    if (levels.length) for (const [key] of tidemarkExpItems) materials[key] = materialRef(key);
    card.upgrade = {
      maxLevel,
      levels,
      expItems: tidemarkExpItems,
      breaks: card.breaks.filter((row) => row.DeductList?.length).map((row) => ({ at: row.HeroLevelUpLimit, cost: costOf(row.DeductList) })),
      skills: [],
      major: [],
      minor: [],
      materials
    };
  }
  const characters = heroRows.map((hero) => {
    const name = localized(hero.Name, zhMap, viMap, enMap);
    const description = localized(hero.Description, zhMap, viMap, enMap);
    const story = localized(hero.Cstory, zhMap, viMap, enMap);
    const baseinfo = localized(hero.Baseinfo, zhMap, viMap, enMap);
    const cv = localized(hero.CV, zhMap, viMap, enMap);
    // The Vietnamese page shows the original Chinese cast name (owner decision).
    // display() prefers translations[locale], so both fields must carry it.
    if (cv.key && zhMap.has(cv.key)) {
      cv.vi = zhMap.get(cv.key);
      if (cv.translations?.vi) cv.translations.vi = cv.vi;
    }
    const cvLatin = cvPinyin(hero.CV, zhMap);
    const stars = heroStarRows
      .filter((row) => row.HeroID === hero.ID)
      .sort((a, b) => a.StarLevel - b.StarLevel);
    const skillEntries = [];
    for (const star of stars) {
      for (const field of ['SkillID1', 'SkillID2', 'SkillID3']) {
        const dataName = star[field];
        const skill = dataName ? skillByDataName.get(dataName) : null;
        if (!skill) continue;
        const ultimateMatch = String(dataName).match(/_Ultimate(?:_(\d+))?$/);
        const category = /_Attack_1$/.test(dataName)
          ? 'normal'
          : /_Attack_2$/.test(dataName)
            ? 'skill'
            : ultimateMatch
              ? ultimateMatch[1]
                ? 'resonance'
                : 'ultimate'
              : 'other';
        skillEntries.push({
          star: star.StarLevel,
          category,
          resonanceLevel: ultimateMatch ? Number(ultimateMatch[1] ?? 0) : null,
          skillId: skill.ID,
          skillPath: entityPath('skills', skill.ID),
          iconSrc: skillIconById.get(skill.ID) ?? iconSrc(skill.Icon),
          dataName,
          name: localized(skill.Name, zhMap, viMap, enMap),
          description: localized(skill.Description, zhMap, viMap, enMap)
        });
    }
    }
    const uniqueSkills = new Map(skillEntries.map((item) => [item.skillId, item]));
    const levels = heroLevelRows.filter((row) => row.HeroID === hero.ID).sort((a, b) => a.Level - b.Level);
    const breaks = heroBreakRows
      .filter((row) => row.HeroID === hero.ID)
      .sort((a, b) => a.BreakLevel - b.BreakLevel)
      .map((row) => ({
        ...row,
        dialog: localized(row.Dialog, zhMap, viMap, enMap)
      }));
    const subcards = tidemarks
      .filter((card) => card.heroId === hero.ID)
      .map((card) => ({
        id: card.id,
        path: card.path,
        thumbSrc: card.assets?.subCardSrc ?? card.assets?.subStaticSrc ?? null,
        name: card.name,
        rareLevel: card.rareLevel,
        levelRange: card.levelRange,
        counts: card.counts,
        sourceTable: 'SubCard'
      }));
    const topics = crewTopicRows
      .filter((row) => Array.isArray(row.Heroes) && row.Heroes.includes(hero.ID))
      .map((row) => ({ id: row.ID, title: localized(row.Title, zhMap, viMap, enMap) }));

    function scalingForSlot(slot) {
      const node = heroTalentRows.find((row) => row.HeroID === hero.ID && row.SkillSlot === slot && row.NodeType === 1);
      const scaling = node
        ? (talentLevelsByGroup.get(node.LevelGroup) || []).map((row) => ({
            level: row.Level,
            skillRateMil: row.SkillRateMil ?? null,
            skillRate2Mil: row.SkillRate2Mil ?? null
          }))
        : [];
      return {
        node: node ? { id: node.ID, levelGroup: node.LevelGroup, maxLevel: node.MaxLevel } : null,
        levels: scaling
      };
    }

    for (const entry of uniqueSkills.values()) {
      const slot = entry.category === 'normal' ? 1 : entry.category === 'skill' ? 2 : entry.category === 'ultimate' || entry.category === 'resonance' ? 3 : null;
      entry.scaling = slot ? scalingForSlot(slot) : { node: null, levels: [] };
    }

    const byCategory = (category) => [...uniqueSkills.values()].filter((entry) => entry.category === category);
    const resonance = stars
      .filter((star) => star.StarLevel >= 1 && star.StarLevel <= 5)
      .map((star) => {
        const dataName = star.SkillID3;
        const skill = dataName ? skillByDataName.get(dataName) : null;
        return {
          level: star.StarLevel,
          starId: star.ID,
          dataName: dataName || null,
          skillId: skill?.ID ?? null,
          path: skill ? entityPath('skills', skill.ID) : null,
          name: skill ? localized(skill.Name, zhMap, viMap, enMap) : null,
          description: skill ? localized(skill.Description, zhMap, viMap, enMap) : null,
          deductList: star.DeductList || [],
          scaling: skill ? scalingForSlot(3) : { node: null, levels: [] }
        };
      });
    const baseUltimate = byCategory('ultimate')[0] ?? null;
    const skillGroups = {
      normal: byCategory('normal')[0] ?? null,
      skill: byCategory('skill')[0] ?? null,
      ultimate: baseUltimate,
      resonance
    };
    const talentNodes = heroTalentRows
      .filter((row) => row.HeroID === hero.ID)
      .map((row) => ({
        ...row,
        name: localized(row.Name, zhMap, viMap, enMap),
        description: localized(row.Des, zhMap, viMap, enMap),
        levels: (talentLevelsByGroup.get(row.LevelGroup) || []).map((level) => ({
          level: level.Level,
          skillRateMil: level.SkillRateMil ?? null,
          skillRate2Mil: level.SkillRate2Mil ?? null
        }))
      }));
    // Upgrade planner (level, ascension, skills, talents). Costs are compact
    // [materialKey, num] pairs; materialKey is 'cree' (currency 5) or an item id.
    const upgradeMaterials = { cree: creeRef };
    const costOf = (deduct) =>
      (Array.isArray(deduct) ? deduct : []).flatMap((entry) => {
        if (entry.Type === 1 && entry.ID === 5) return [['cree', entry.Num]];
        if (entry.Type !== 2) return [];
        const key = String(entry.ID);
        if (!upgradeMaterials[key]) upgradeMaterials[key] = materialRef(key);
        return [[key, entry.Num]];
      });
    const breakCaps = breaks.map((row) => row.HeroLevelUpLimit).filter(Number.isFinite);
    const upgradeMax = breakCaps.length ? Math.max(...breakCaps) : levels.at(-1)?.Level ?? 1;
    const levelCosts = levels
      .filter((row) => row.Level < upgradeMax)
      .map((row) => [row.RequireExp ?? 0, row.RequireGold ?? 0]);
    if (levelCosts.length) for (const [key] of heroExpItems) upgradeMaterials[key] = materialRef(key);
    const nodeCost = (node, level) => costOf((talentLevelsByGroup.get(node.LevelGroup) || []).find((row) => row.Level === level)?.DeductList);
    const heroNodes = heroTalentRows.filter((row) => row.HeroID === hero.ID);
    const byUnlock = (a, b) => (a.UnlockList?.[0]?.Num ?? 0) - (b.UnlockList?.[0]?.Num ?? 0) || a.Slot - b.Slot;
    const upgrade = {
      maxLevel: upgradeMax,
      levels: levelCosts,
      expItems: heroExpItems,
      breaks: breaks.filter((row) => row.DeductList?.length).map((row) => ({ at: row.HeroLevelUpLimit, cost: costOf(row.DeductList) })),
      skills: heroNodes
        .filter((row) => row.NodeType === 1)
        .sort((a, b) => a.SkillSlot - b.SkillSlot)
        .map((row) => ({
          slot: row.SkillSlot,
          max: row.MaxLevel,
          costs: Array.from({ length: Math.max(0, row.MaxLevel - 1) }, (_, index) => nodeCost(row, index + 2))
        })),
      major: heroNodes.filter((row) => row.NodeType === 3).sort(byUnlock).map((row) => ({ name: localized(row.Name, zhMap, viMap, enMap), at: row.UnlockList?.[0]?.Num ?? null, cost: nodeCost(row, 1) })),
      minor: heroNodes.filter((row) => row.NodeType === 2).sort(byUnlock).map((row) => ({ at: row.UnlockList?.[0]?.Num ?? null, cost: nodeCost(row, 1) })),
      materials: upgradeMaterials
    };
    // Story chapters unlock with affinity levels (HobbyLevel.Archive). The
    // first chapter has no HobbyLevel row; Cstory itself is the full text.
    const chapterRows = hobbyLevelRows
      .filter((row) => row.HeroID === hero.ID && row.Archive && zhMap.has(row.Archive))
      .sort((a, b) => a.Level - b.Level);
    const storyChapters = chapterRows.length
      ? chapterRows.map((row) => ({
          level: row.Level,
          title: localized(row.ArchiveTitle, zhMap, viMap, enMap),
          text: localized(row.Archive, zhMap, viMap, enMap)
        }))
      : (archiveStory.chapters?.[String(hero.ID)] ?? []).map((chapter) => {
          const translated = archiveStoryTranslations.chapters?.[`${hero.ID}:${chapter.level}`];
          return {
            level: chapter.level,
            title: { key: null, zh: chapter.title, vi: null, en: null },
            text: { key: null, zh: chapter.text, vi: translated?.vi ?? null, en: translated?.en ?? null },
            source: '612346.xyz'
          };
        });
    // Phone reaction messages (PlayEventLine, Review 2 = retired). Hero lines
    // carry the hero in their ID (300111 -> 3001); {0} is the stage or level.
    const reactions = (tableData.PlayEventLine || [])
      .filter((row) => row.Review !== 2 && (row.HeroId ?? Math.floor(row.ID / 100)) === hero.ID && zhMap.has(row.TextKey))
      .map((row) => ({ event: row.Event, text: localized(row.TextKey, zhMap, viMap, enMap) }));
    const voices = voiceRows
      .filter((row) => row.HeroID === hero.ID)
      .map((row) => ({
        ...row,
        name: localized(row.VoiceName, zhMap, viMap, enMap),
        description: localized(row.VoiceDes, zhMap, viMap, enMap),
        // Chinese voice clip on R2 (voice/{File}.mp3; FileName is "(HeroVoices_X)File").
        audioSrc: voiceSrc(row.FileName)
      }));

    const card = {
      kind: 'character',
      id: hero.ID,
      path: entityPath('characters', hero.ID),
      name,
      description,
      story,
      storyChapters,
      reactions,
      baseinfo,
      cv,
      cvPinyin: cvLatin,
      birthday: hero.Birthday || archivedBirthday(hero.ID) || null,
      dataName: hero.DataName || null,
      rareLevel: hero.RareLevel ?? null,
      power: hero.Power ?? null,
      unitId: hero.UnitID ?? null,
      role: heroRole(hero, unitById.get(hero.UnitID)),
      formation: classEntry(HERO_POSITION, unitById.get(hero.UnitID)?.Position),
      damage: classEntry(HERO_DAMAGE, HERO_DAMAGE_FIX[hero.ID] ?? unitById.get(hero.UnitID)?.DamageType),
      assets: splashForBase(splashBase(hero.DataName)),
      skillUnlocks: skillEntries,
      skills: [...uniqueSkills.values()],
      skillGroups,
      subcards,
      topics,
      levels,
      levelRange: levels.length ? { min: levels[0].Level, max: levels[levels.length - 1].Level } : null,
      breaks,
      breakRange: breaks.length ? { min: breaks[0].BreakLevel, max: breaks[breaks.length - 1].BreakLevel } : null,
      talents: talentNodes,
      upgrade,
      voices,
      counts: {
        skills: uniqueSkills.size,
        subcards: subcards.length,
        levels: levels.length,
        voices: voices.length,
        talents: talentNodes.length,
        resonance: resonance.length
      },
      provenance: { sourceFile: 'ScarletTide-ZeroEra-GameTables.zip', sourceTable: 'Hero', originalId: hero.ID },
      raw: hero
    };
    return card;
  });

  // Upcoming roster: characters and Tidemarks whose IDs carry textmap entries
  // (Heroname.{id} / SubCardName.{id}) but have no Hero / SubCard row in this
  // beta. Only their text is real; every battle field is absent, so the site
  // shows a placeholder page. Text that is a placeholder in the source ("？？",
  // "…描述") or a copy of a released entry's text is dropped.
  console.log('Building upcoming roster...');
  const upcoming = (() => {
    const heroIds = new Set(heroRows.map((row) => row.ID));
    const subIds = new Set(subCardRows.map((row) => row.ID));
    const placeholderText = (zh) => !zh || /^[？?\s]+$/.test(zh) || /描述$/.test(zh.trim());
    const field = (key, released) => {
      if (!zhMap.has(key)) return null;
      const zh = String(zhMap.get(key));
      if (placeholderText(zh) || released.has(zh)) return null;
      return localized(key, zhMap, viMap, enMap);
    };
    const releasedText = (prefix, ids) => new Set([...ids].map((id) => zhMap.get(`${prefix}.${id}`)).filter(Boolean).map(String));
    const idsFor = (re, known) =>
      [...new Set([...zhMap.keys()].map((key) => String(key).match(re)?.[1]).filter(Boolean).map(Number))]
        .filter((id) => !known.has(id))
        .sort((a, b) => b - a);
    const heroSeen = { des: releasedText('HeroDes', heroIds), info: releasedText('Heroinfo', heroIds), story: releasedText('HeroStory', heroIds) };
    const characters = idsFor(/^Heroname\.(\d{4})$/, heroIds).map((id) => ({
      kind: 'character',
      id,
      path: `/characters/${id}`,
      upcoming: true,
      name: localized(`Heroname.${id}`, zhMap, viMap, enMap),
      description: field(`HeroDes.${id}`, heroSeen.des),
      info: field(`Heroinfo.${id}`, heroSeen.info),
      story: field(`HeroStory.${id}`, heroSeen.story),
      assets: splashForBase(String(id))
    }));
    const subSeen = { des: releasedText('SubCardDes', subIds), info: new Set(), story: releasedText('SubCardStory', subIds) };
    const tidemarks = idsFor(/^SubCardName\.(\d{6})$/, subIds).map((id) => {
      const name = localized(`SubCardName.${id}`, zhMap, viMap, enMap);
      const info = field(`SubCardinfo.${id}`, subSeen.info);
      return {
        kind: 'tidemark',
        id,
        path: `/tidemarks/${id}`,
        upcoming: true,
        name,
        description: field(`SubCardDes.${id}`, subSeen.des),
        // SubCardinfo repeats the name for every upcoming card; keep it only when it says more.
        info: info && info.zh !== name.zh ? info : null,
        story: field(`SubCardStory.${id}`, subSeen.story),
        assets: splashForBase(String(id))
      };
    });
    return { characters, tidemarks };
  })();

  console.log('Building skills...');
  const skillHeroes = new Map();
  for (const star of heroStarRows) {
    for (const field of ['SkillID1', 'SkillID2', 'SkillID3']) {
      const dataName = star[field];
      const skill = dataName ? skillByDataName.get(dataName) : null;
      if (!skill) continue;
      if (!skillHeroes.has(skill.ID)) skillHeroes.set(skill.ID, new Map());
      if (heroById.has(star.HeroID)) skillHeroes.get(skill.ID).set(star.HeroID, heroById.get(star.HeroID));
    }
  }
  const skills = skillRows.map((skill) => ({
    kind: 'skill',
    id: skill.ID,
    path: entityPath('skills', skill.ID),
    name: localized(skill.Name, zhMap, viMap, enMap),
    description: localized(skill.Description, zhMap, viMap, enMap),
    dataName: skill.DataName || null,
    type: skill.Type || null,
    cd: skill.CD ?? null,
    isUltimate: Boolean(skill.IsUltimate),
    icon: skill.Icon || null,
    icon2: skill.Icon2 || null,
    iconSrc: skillIconById.get(skill.ID) ?? iconSrc(skill.Icon),
    heroes: [...(skillHeroes.get(skill.ID)?.values() || [])].map((hero) => ({
      id: hero.ID,
      path: entityPath('characters', hero.ID),
      name: heroName.get(hero.ID)
    })),
    provenance: { sourceFile: 'ScarletTide-ZeroEra-GameTables.zip', sourceTable: 'Skill', originalId: skill.ID },
    raw: skill
  }));

  console.log('Building equipment...');
  const suitById = new Map(equipSuitRows.map((row) => [row.ID, row]));
  const attrById = new Map(equipAttrRows.map((row) => [row.ID, row]));
  const equipment = equipRows.map((equip) => {
    const suit = suitById.get(equip.Suit) || null;
    return {
      kind: 'equipment',
      id: equip.ID,
      path: entityPath('equipment', equip.ID),
      name: localized(equip.StringID, zhMap, viMap, enMap),
      description: { zh: null, vi: null, en: null, key: null },
      icon: equip.Icon || null,
      iconSrc: iconSrc(equip.Icon),
      rare: equip.Rare ?? null,
      star: equip.Star ?? null,
      position: equip.Position ?? null,
      group: equip.Group ?? null,
      maxLevel: equip.MaxLevel ?? null,
      mainAttrs: Array.isArray(equip.MainAttrs)
        ? equip.MainAttrs.map((id) => ({ id, raw: attrById.get(id) || null }))
        : [],
      // Main attribute options for this piece's quality (EquipAttr Rare × AttrType).
      // MainGrowMil is read as a per-level gain in thousandths (base + grow/1000 × level).
      mainStats: (Array.isArray(equip.MainAttrs) ? equip.MainAttrs : []).map((type) => {
        const row = equipAttrRows.find((attr) => attr.Rare === equip.Rare && attr.AttrType === type);
        const perLevel = row ? (row.MainGrowMil ?? 0) / 1000 + (row.MainGrow ?? 0) : null;
        return {
          type,
          base: row?.MainBase ?? null,
          perLevel,
          max: row ? Math.round((row.MainBase + perLevel * (equip.MaxLevel ?? 0)) * 10) / 10 : null
        };
      }),
      baseExp: equip.BaseExp ?? null,
      coinCost: equip.CoinCost ?? null,
      suit: suit
        ? {
            id: suit.ID,
            name: localized(suit.Name, zhMap, viMap, enMap),
            icon: suit.Icon || null,
            iconSrc: iconSrc(suit.Icon),
            attr2: suit.Attr2 || [],
            attr4: suit.Attr4 || [],
            raw: suit
          }
        : null,
      provenance: { sourceFile: 'ScarletTide-ZeroEra-GameTables.zip', sourceTable: 'Equip', originalId: equip.ID },
      raw: equip
    };
  });

  console.log('Building enemies...');
  const monsterSkillById = new Map(monsterSkillRows.map((row) => [row.ID, row]));
  const stagesByMonster = new Map();
  for (const stage of stageRows) {
    const previews = Array.isArray(stage.MonsterPreview) ? stage.MonsterPreview : [];
    for (const preview of previews) {
      const key = String(preview);
      if (!stagesByMonster.has(key)) stagesByMonster.set(key, []);
      stagesByMonster.get(key).push(stage);
    }
  }
  const dropById = new Map(dropRows.map((row) => [row.ID, row]));
  const enemies = monsterRows.map((monster) => {
    const levels = monsterLevelRows.filter((row) => row.MonsterID === monster.ID).sort((a, b) => a.Level - b.Level);
    const skillIds = Array.isArray(monster.Skills) ? monster.Skills : [];
    const monsterSkills = skillIds.map((id) => {
      const row = monsterSkillById.get(id);
      return row
        ? {
            id: row.ID,
            name: localized(row.Name, zhMap, viMap, enMap),
            description: localized(row.Des, zhMap, viMap, enMap),
            icon: row.Icon || null,
            raw: row
          }
        : { id, name: { zh: null, vi: null, en: null, key: null }, description: null, icon: null, raw: null };
    });
    const unit = unitById.get(monster.UnitID) || null;
    const combatSkillIds = [unit?.AttackSkill, unit?.Skill1, unit?.Skill2].filter((id) => id !== undefined && id !== null);
    const combatSkills = combatSkillIds.map((id) => {
      const row = skillById.get(id);
      return row
        ? {
            id: row.ID,
            resolved: true,
            path: entityPath('skills', row.ID),
            dataName: row.DataName || null,
            cd: row.CD ?? null,
            initCd: row.InitCD ?? null,
            type: row.Type || null,
            name: localized(row.Name, zhMap, viMap, enMap),
            description: localized(row.Description, zhMap, viMap, enMap),
            comment: row.Comment || null
          }
        : { id, resolved: false, path: null, dataName: null, cd: null, initCd: null, type: null, name: null, description: null, comment: null };
    });
    const growthRows = monsterGrowthRows
      .filter((row) => row.CurveID === monster.GrowthCurve)
      .sort((a, b) => a.Level - b.Level);
    const growth = growthRows.map((row) => ({
      level: row.Level,
      hp: row.AttrTypeHp ?? null,
      att: row.AttrTypeAtt ?? null,
      def: row.AttrTypeDef ?? null,
      criMil: row.AttrTypeCriMil ?? null,
      criDmgMil: row.AttrTypeCriDmgMil ?? null,
      criResMil: row.AttrTypeCriResMil ?? null,
      blockMil: row.AttrTypeBlockMil ?? null,
      hitMil: row.AttrTypeHitMil ?? null,
      evaMil: row.AttrTypeEvaMil ?? null
    }));
    const stages = stagesByMonster.get(String(monster.ID)) || [];
    const relatedDrops = [...new Set(stages.map((stage) => stage.DropID).filter((id) => dropById.has(id)))];
    return {
      kind: 'enemy',
      id: monster.ID,
      path: entityPath('enemies', monster.ID),
      name: localized(monster.Name, zhMap, viMap, enMap),
      description: localized(monster.Description, zhMap, viMap, enMap),
      dataName: monster.DataName || null,
      rating: monster.Rating ?? null,
      career: monster.Career ?? null,
      unitId: monster.UnitID ?? null,
      unit: unit
        ? {
            id: unit.ID,
            dataName: unit.DataName || null,
            comment: unit.Comment || null,
            battleRole: unit.BattleRole ?? null,
            damageType: unit.DamageType ?? null,
            occupation: unit.Occupation ?? null,
            position: unit.Position ?? null,
            searchRadius: unit.SearchRadius ?? null,
            moveSpeed: unit.MoveSpeed ?? null,
            physResist: unit.PhysResist ?? null,
            magicResist: unit.MagicResist ?? null,
            rank: unit.Rank ?? null,
            type: unit.Type ?? null,
            raw: unit
          }
        : null,
      growthCurve: monster.GrowthCurve ?? null,
      strongElement: monster.StrongElement ?? null,
      weakElement: monster.WeakElement ?? null,
      hpRate: monster.HpRate ?? null,
      atkRate: monster.AtkRate ?? null,
      defRate: monster.DefRate ?? null,
      icon: monster.MosterHeadIcon || null,
      skills: monsterSkills,
      combatSkills,
      growth,
      growthRange: growth.length ? { min: growth[0].level, max: growth[growth.length - 1].level } : null,
      levels,
      levelRange: levels.length ? { min: levels[0].Level, max: levels[levels.length - 1].Level } : null,
      stages: stages.map((stage) => ({
        id: stage.ID,
        stageIndex: stage.StageIndex || null,
        chapter: stage.Chapter ?? null,
        name: localized(stage.StageName, zhMap, viMap, enMap),
        path: entityPath('stages', stage.ID),
        dropId: stage.DropID ?? null
      })),
      drops: relatedDrops.map((id) => ({
        id,
        path: entityPath('drops', id),
        label: null, // filled in once drops are built (see below)
        pools: dropById.get(id)?.DropPoolIds?.length || 0
      })),
      counts: {
        levels: levels.length,
        skills: monsterSkills.length,
        combatSkills: combatSkills.length,
        growthLevels: growth.length,
        stages: stages.length,
        drops: relatedDrops.length
      },
      notes: stages.length ? [] : ['No direct Stage.MonsterPreview reference found for this monster ID.'],
      provenance: { sourceFile: 'ScarletTide-ZeroEra-GameTables.zip', sourceTable: 'Monster', originalId: monster.ID },
      raw: monster
    };
  });

  console.log('Building buffs, drops and recipes...');
  const buffs = buffRows.map((buff) => ({
    kind: 'buff',
    id: buff.ID,
    // No buff pages: Abyss support buffs are shown on /abyss, the rest on no page.
    path: String(buff.Name ?? '').startsWith('AbyssBuff') ? '/abyss' : null,
    name: localized(buff.Name, zhMap, viMap, enMap),
    description: localized(buff.Des, zhMap, viMap, enMap),
    effect: localized(buff.Effect, zhMap, viMap, enMap),
    cond: localized(buff.Cond, zhMap, viMap, enMap),
    dataName: buff.DataName || null,
    icon: buff.Icon || null,
    rareLevel: buff.RereLevel ?? null,
    provenance: { sourceFile: 'ScarletTide-ZeroEra-GameTables.zip', sourceTable: 'Buff', originalId: buff.ID },
    raw: buff
  }));

  // Designer comments shown where the game has no string (drop packs,
  // compose recipes, comment-named source items): see dev-comments.mjs.
  const pairOf = (value) => (value?.vi && value?.en ? { vi: value.vi, en: value.en } : null);
  const heroNameByZhMap = new Map();
  for (const key of zhMap.keys()) {
    const m = key.match(/^Break1Script(\d+)$/);
    if (m) {
      const value = localized(key, zhMap, viMap, enMap);
      if (pairOf(value) && !heroNameByZhMap.has(value.zh)) heroNameByZhMap.set(value.zh, pairOf(value));
    }
  }
  // Old working names of the two Defense Department units in the
  // per-hero drop packs (rows ordered 3001…3005).
  for (const [oldName, heroId] of [['急救5号', 3004], ['主战3号', 3005]]) {
    const hero = heroById.get(heroId);
    const value = hero ? localized(hero.Name, zhMap, viMap, enMap) : null;
    if (pairOf(value)) heroNameByZhMap.set(oldName, pairOf(value));
  }
  const itemPairById = new Map();
  const itemPairByZh = new Map();
  for (const item of items) {
    const pair = pairOf(item.name);
    if (!pair) continue;
    if (!itemPairById.has(String(item.id))) itemPairById.set(String(item.id), pair);
    if (!itemPairByZh.has(item.name.zh)) itemPairByZh.set(item.name.zh, pair);
  }
  for (const item of sourceItems) {
    const pair = pairOf(item.names);
    if (!pair) continue;
    if (!itemPairById.has(String(item.sourceId))) itemPairById.set(String(item.sourceId), pair);
    if (!itemPairByZh.has(item.names.zh)) itemPairByZh.set(item.names.zh, pair);
  }
  const devCtx = {
    heroNameByZh: (zh) => heroNameByZhMap.get(zh) ?? null,
    itemNameById: (id) => itemPairById.get(String(id)) ?? null,
    itemNameByZh: (zh) => itemPairByZh.get(zh) ?? null
  };
  function devLocalized(zh) {
    if (typeof zh !== 'string' || !zh.trim()) return null;
    const t = translateDevComment(zh, devCtx);
    return {
      key: null,
      zh,
      vi: t?.vi ?? null,
      en: t?.en ?? null,
      viSource: t ? 'dev-comment' : null,
      enSource: t ? 'dev-comment' : null,
      translations: {},
      translationSources: {}
    };
  }
  // Source items named only by their Comment: prefer the item database's
  // name for the same id, else translate the comment.
  for (const item of sourceItems) {
    if (item.hasLocalizedName || !item.comment) continue;
    const byId = itemPairById.get(String(item.sourceId));
    const head = item.comment.replace(/\s*[（(][^（()）]*[）)]\s*$/, '');
    const dbItem = items.find((entry) => String(entry.id) === String(item.sourceId) && entry.name?.zh === head);
    item.names = dbItem ? dbItem.name : devLocalized(item.comment) ?? item.names;
    if (!dbItem && byId && !item.names.vi) item.names = { ...item.names, vi: byId.vi, en: byId.en };
  }
  const sourceItemByKey = new Map(sourceItems.map((item) => [item.key, item]));
  for (const item of items) {
    for (const match of [...item.sourceMatches, ...item.candidateMatches]) {
      const source = sourceItemByKey.get(`${match.table}:${match.id}`);
      if (source?.names?.zh) match.names = source.names;
    }
  }

  const poolById = new Map(dropPoolRows.map((row) => [row.ID, row]));
  const itemByNumericId = new Map();
  for (const item of items) {
    if (!itemByNumericId.has(String(item.id))) itemByNumericId.set(String(item.id), []);
    itemByNumericId.get(String(item.id)).push(item);
  }
  const sourceByNumericId = sourceItemsById;

  function candidateRefs(id) {
    const key = String(id);
    const refs = [];
    for (const item of itemByNumericId.get(key) || []) {
      refs.push({ kind: 'itemdb', id: item.id, type: item.type, path: item.path, name: item.name, iconSrc: item.iconSrc ?? null });
    }
    for (const item of sourceByNumericId.get(key) || []) {
      refs.push({ kind: 'source-item', table: item.sourceTable, id: item.sourceId, path: item.path, name: item.names?.zh ? item.names : devLocalized(item.name), iconSrc: item.iconSrc ?? null });
    }
    return refs.slice(0, 6);
  }

  const stagesByDrop = new Map();
  for (const stage of stageRows) {
    if (stage.DropID === undefined || stage.DropID === null) continue;
    if (!stagesByDrop.has(stage.DropID)) stagesByDrop.set(stage.DropID, []);
    stagesByDrop.get(stage.DropID).push(stage);
  }

  const drops = dropRows.map((drop) => {
    const poolIds = Array.isArray(drop.DropPoolIds) ? drop.DropPoolIds : [];
    const pools = poolIds.map((id) => {
      const pool = poolById.get(id);
      return {
        id,
        found: Boolean(pool),
        comment: pool?.Comment || null,
        label: devLocalized(pool?.Comment),
        dropRate: pool?.DropRate ?? null,
        rewards: Array.isArray(pool?.RewardPools)
          ? pool.RewardPools.map((reward) => ({
              type: reward.Type ?? null,
              id: reward.ID ?? null,
              num: reward.Num ?? null,
              weight: reward.Weight ?? null,
              candidates: candidateRefs(reward.ID)
            }))
          : [],
        raw: pool || null
      };
    });
    return {
      kind: 'drop',
      id: drop.ID,
      path: entityPath('drops', drop.ID),
      comment: drop.Comment || null,
      label: devLocalized(drop.Comment),
      pools,
      stages: (stagesByDrop.get(drop.ID) || []).map((stage) => ({
        id: stage.ID,
        stageIndex: stage.StageIndex || null,
        name: localized(stage.StageName, zhMap, viMap, enMap),
        path: entityPath('stages', stage.ID)
      })),
      counts: {
        pools: pools.length,
        rewards: pools.reduce((sum, pool) => sum + pool.rewards.length, 0),
        stages: (stagesByDrop.get(drop.ID) || []).length
      },
      provenance: { sourceFile: 'ScarletTide-ZeroEra-GameTables.zip', sourceTable: 'Drop', originalId: drop.ID },
      raw: drop
    };
  });
  // Enemy pages name their drop packs like the drop pages do.
  const dropLabelById = new Map(drops.map((drop) => [drop.id, drop.label]));
  for (const enemy of enemies) for (const drop of enemy.drops) drop.label = dropLabelById.get(drop.id) ?? null;

  const recipeEntities = recipeRows.map((recipe) => ({
    kind: 'recipe',
    id: recipe.ID,
    path: `/recipes/recipe-${recipe.ID}`,
    slug: `recipe-${recipe.ID}`,
    name: localized(recipe.StringID, zhMap, viMap, enMap),
    description: localized(recipe.DesStringID, zhMap, viMap, enMap),
    comment: recipe.Comment || null,
    icon: recipe.Icon || null,
    iconSrc: iconSrc(recipe.Icon),
    rareLevel: recipe.RareLevel ?? null,
    lifeSkillType: recipe.LifeSkillType ?? null,
    building: recipe.Building ?? null,
    timeCost: recipe.Timecost ?? null,
    coinCost: recipe.CoinCost ?? null,
    exp: recipe.Exp ?? null,
    rewards: Array.isArray(recipe.RewardList)
      ? recipe.RewardList.map((reward) => ({
          type: reward.Type ?? null,
          id: reward.ID ?? null,
          num: reward.Num ?? null,
          candidates: candidateRefs(reward.ID)
        }))
      : [],
    costs: Array.isArray(recipe.DeductList)
      ? recipe.DeductList.map((cost) => ({
          type: cost.Type ?? null,
          id: cost.ID ?? null,
          num: cost.Num ?? null,
          candidates: candidateRefs(cost.ID)
        }))
      : [],
    unlock: recipe.UnlockList || [],
    provenance: { sourceFile: 'ScarletTide-ZeroEra-GameTables.zip', sourceTable: 'Recipe', originalId: recipe.ID },
    raw: recipe
  }));

  const composeEntities = composeRows.map((compose) => {
    const target = candidateRefs(compose.ItemID);
    const targetItem = target[0] || null;
    return {
      kind: 'compose',
      id: compose.ID,
      path: `/recipes/compose-${compose.ID}`,
      slug: `compose-${compose.ID}`,
      name: targetItem?.name?.zh ? targetItem.name : devLocalized(compose.Comment) ?? { zh: `ItemCompose #${compose.ID}`, vi: null, en: null, key: null },
      description: devLocalized(compose.Comment) ?? { zh: null, vi: null, en: null, key: null },
      comment: compose.Comment || null,
      icon: null,
      iconSrc: target.map((ref) => ref.iconSrc).find(Boolean) ?? null,
      rareLevel: null,
      category: compose.Category ?? null,
      mode: compose.Mode ?? null,
      itemId: compose.ItemID ?? null,
      targetCandidates: target,
      rewards: Array.isArray(compose.RewardList)
        ? compose.RewardList.map((reward) => ({
            type: reward.Type ?? null,
            id: reward.ID ?? null,
            num: reward.Num ?? null,
            candidates: candidateRefs(reward.ID)
          }))
        : [],
      deduct: Array.isArray(compose.DeductList)
        ? compose.DeductList.map((cost) => ({
            type: cost.Type ?? null,
            id: cost.ID ?? null,
            num: cost.Num ?? null,
            candidates: candidateRefs(cost.ID)
          }))
        : [],
      provenance: { sourceFile: 'ScarletTide-ZeroEra-GameTables.zip', sourceTable: 'ItemCompose', originalId: compose.ID },
      raw: compose
    };
  });

  const recipes = [...recipeEntities, ...composeEntities];

  console.log('Building stages...');
  const enemyById = new Map(enemies.map((enemy) => [String(enemy.id), enemy]));
  const chapterById = new Map(chapterRows.map((chapter) => [chapter.ID, chapter]));
  // ChapterSheet.Comment is literal Chinese; resolve it to the translated
  // StageChapterName (same text) or, failing that, the chapter number.
  const stageChapterRows = tableData.StageChapter || [];
  function chapterLabel(chapter) {
    const byName = stageChapterRows.find((row) => zhMap.get(row.StageChapterName) === chapter.Comment);
    const row = byName || stageChapterRows.find((r) => r.ID === chapter.ID);
    const key = byName ? row.StageChapterName : row?.StageChapterNumber;
    return key ? localized(key, zhMap, viMap, enMap) : null;
  }
  const stages = stageRows.map((stage) => {
    const previewIds = Array.isArray(stage.MonsterPreview) ? stage.MonsterPreview : [];
    const monsters = previewIds.map((previewId) => {
      const enemy = enemyById.get(String(previewId)) || null;
      return {
        rawId: previewId,
        resolved: Boolean(enemy),
        id: enemy?.id ?? null,
        path: enemy?.path ?? null,
        name: enemy?.name ?? null
      };
    });
    const rawDropIds = [...new Set([stage.DropID, stage.RepeatDropID, stage.FirstStar2DropID].filter((id) => id !== undefined && id !== null && id !== 0))];
    const dropsForStage = rawDropIds.map((id) => {
      const drop = dropById.get(id) || null;
      return {
        id,
        resolved: Boolean(drop),
        path: drop ? entityPath('drops', drop.ID) : null,
        comment: drop?.Comment || null,
        label: devLocalized(drop?.Comment)
      };
    });
    const chapter = chapterById.get(stage.Chapter) || null;
    const unresolvedPreviews = monsters.filter((monster) => !monster.resolved).map((monster) => monster.rawId);
    return {
      kind: 'stage',
      id: stage.ID,
      path: `/stages/${stage.ID}`,
      name: localized(stage.StageName, zhMap, viMap, enMap),
      description: localized(stage.StageDescription, zhMap, viMap, enMap),
      stageIndex: stage.StageIndex || stage.Comment || null,
      // Stages without an index (placeholder resource-dungeon rows) show their comment.
      stageIndexLabel: stage.StageIndex ? null : devLocalized(stage.Comment),
      // Shown only in place of a missing description.
      commentLabel: zhMap.get(stage.StageDescription) ? null : devLocalized(stage.Comment),
      comment: stage.Comment || null,
      chapter: chapter ? { id: chapter.ID, label: chapter.Comment || null, name: chapterLabel(chapter), cg: chapter.ChapterCG ?? null } : stage.Chapter ? { id: stage.Chapter, label: null, cg: null } : null,
      stageType: stage.StageType ?? null,
      stageHard: stage.StageHard ?? null,
      commentLevel: stage.CommentLevel ?? null,
      mobStage: stage.MobStage ?? null,
      limitTime: stage.LimitTime ?? null,
      maxTime: stage.MaxTime ?? null,
      consumeType: stage.ConsumeType ?? null,
      consumeAmount: stage.ConsumeAmount ?? null,
      dropCoin: stage.DropCoin ?? null,
      playerExp: stage.PlayerEXP ?? null,
      rebornTime: stage.RebornTime ?? null,
      icon: stage.StageIcon || null,
      prefab: stage.StagePrefab || null,
      itemPreview: stage.ItemPreview || null,
      baseCond: stage.BaseCond || null,
      avgIds: [stage.Avg1, stage.Avg2].filter(Boolean),
      monsters,
      drops: dropsForStage,
      unlock: stage.UnlockList || [],
      counts: {
        monsters: monsters.filter((monster) => monster.resolved).length,
        unresolvedMonsters: unresolvedPreviews.length,
        drops: dropsForStage.filter((drop) => drop.resolved).length
      },
      notes: unresolvedPreviews.length
        ? [`Stage.MonsterPreview contains ${unresolvedPreviews.length} ID(s) with no matching Monster record: ${unresolvedPreviews.join(', ')}.`]
        : [],
      provenance: { sourceFile: 'ScarletTide-ZeroEra-GameTables.zip', sourceTable: 'Stage', originalId: stage.ID },
      raw: stage
    };
  });

  console.log('Building story archive...');
  const storyEntries = [];
  function heroRefs(ids) {
    return [...new Set(ids.filter((id) => heroById.has(id)))].map((id) => ({
      id,
      path: entityPath('characters', id),
      name: heroName.get(id)
    }));
  }
  const zhTextToKey = new Map();
  for (const [key, value] of zhMap) {
    const normalized = collapse(value);
    if (!normalized) continue;
    if (!zhTextToKey.has(normalized)) zhTextToKey.set(normalized, new Set());
    zhTextToKey.get(normalized).add(key);
  }
  // Story text the game ships only as literal Chinese, translated in-repo.
  const storyLiteralFile = path.join(ROOT, 'data', 'localization', 'story-literal-translations.json');
  const storyLiteral = new Map(Object.entries(fs.existsSync(storyLiteralFile) ? readJson(storyLiteralFile).entries : {}));
  // Several lines shown as one block: translate line by line, then join.
  function storyJoined(lines) {
    const parts = lines.map((line) => storyLocalized(line));
    const zh = lines.join('\n\n');
    const joinLang = (lang) => (parts.every((part) => part?.[lang]) ? parts.map((part) => part[lang]).join('\n\n') : null);
    const vi = joinLang('vi');
    const en = joinLang('en');
    if (!vi && !en) return storyLocalized(zh);
    return { key: null, zh, vi, en, viSource: vi ? 'story-literal' : null, enSource: en ? 'story-literal' : null, translations: {}, translationSources: {} };
  }
  function storyLocalized(keyOrText) {
    if (keyOrText === null || keyOrText === undefined || keyOrText === '') return null;
    if (typeof keyOrText === 'string' && !zhMap.has(keyOrText) && storyLiteral.has(keyOrText)) {
      const { vi, en } = storyLiteral.get(keyOrText);
      return { key: null, zh: keyOrText, vi, en, viSource: 'story-literal', enSource: 'story-literal', translations: {}, translationSources: {} };
    }
    if (typeof keyOrText !== 'string') {
      const zh = safeText(keyOrText);
      const { translations, translationSources } = genericTranslations(zh, zhMap, null);
      return {
        key: null,
        zh,
        vi: null,
        en: null,
        viSource: null,
        enSource: null,
        translations,
        translationSources
      };
    }
    if (zhMap.has(keyOrText)) return localized(keyOrText, zhMap, viMap, enMap);
    const matchingKeys = zhTextToKey.get(collapse(keyOrText));
    if (matchingKeys?.size === 1) {
      return localized([...matchingKeys][0], zhMap, viMap, enMap);
    }
    // Dangling source key (2026-12-19 review of PRs #214-#264, D-3): the game
    // tables reference TextMap keys (VoiceName.*, VoiceDes.*, HobbyStoryDes.*,
    // AvgSummary.4001ps+) that the shipped StringCn_zh-Hans.textmap.json does
    // not contain. Keep the key for provenance but expose no text, so pages
    // fall back to "voice #id" style labels instead of rendering raw key names.
    if (/^[A-Za-z][A-Za-z0-9_.-]*\.[0-9][0-9A-Za-z]*$/.test(keyOrText) && !/\p{Script=Han}/u.test(keyOrText)) {
      return {
        key: keyOrText,
        zh: null,
        vi: null,
        en: null,
        viSource: null,
        enSource: null,
        dangling: true,
        translations: {},
        translationSources: {}
      };
    }
    const vi = pickTextTranslation(keyOrText, crowdinViText.byText, secondaryViText.byText);
    // Same zh text under several keys: use their English when it agrees.
    const sameTextEn = [...new Set([...(matchingKeys || [])].map((key) => enMap.get(key)).filter(Boolean))];
    const en = pickTextTranslation(keyOrText, secondaryEnText.byText) || (sameTextEn.length === 1 ? sameTextEn[0] : null);
    const { translations, translationSources } = genericTranslations(keyOrText, zhMap, null);
    if (vi) translations.vi = vi;
    if (en) translations.en = en;
    return {
      key: null,
      zh: keyOrText,
      vi,
      en,
      viSource: vi ? (crowdinViText.byText.has(collapse(keyOrText)) ? 'reuse-crowdin' : 'secondary') : null,
      enSource: en ? 'secondary' : null,
      translations,
      translationSources
    };
  }
  function localizeLine(line) {
    if (!line || typeof line !== 'object') return line;
    const textValue = line.textValue
      ?? (line.text && typeof line.text === 'object' ? line.text : storyLocalized(line.text));
    // Dangling keys expose no text (see storyLocalized); drop the raw key so it
    // neither renders nor leaks into the search index.
    if (textValue?.dangling) return { ...line, text: null, textValue };
    return { ...line, text: textValue?.zh ?? line.text ?? null, textValue };
  }
  function addStory(kind, row, index, data) {
    const storySlug = `${kind}-${row.ID}`;
    const titleValue = data.title && typeof data.title === 'object' ? data.title : storyLocalized(data.title) || null;
    const textValue = data.text && typeof data.text === 'object' ? data.text : storyLocalized(data.text) || null;
    storyEntries.push({
      kind,
      id: row.ID,
      slug: storySlug,
      path: `/story/${storySlug}`,
      title: titleValue?.zh || `${kind} #${row.ID}`,
      titleValue,
      subtitle: data.subtitle || null,
      text: textValue?.zh || null,
      textValue,
      lines: (data.lines || []).map(localizeLine),
      bgSrc: data.bgSrc ?? null,
      heroes: data.heroes || [],
      section: data.section || null,
      audioSrc: data.audioSrc ?? null,
      comment: row.Comment || null,
      provenance: { sourceFile: 'ScarletTide-ZeroEra-GameTables.zip', sourceTable: data.table, row: index, originalId: row.ID },
      raw: row
    });
  }

  // Script lines from the 612346.xyz archive, matched by exact AvgConfig.FileName
  // (generated by scripts/archive/build-story-overlay.mjs; optional).
  const storyOverlayPath = path.join(ROOT, 'data', 'archive-overlay', 'story-lines.json');
  const storyOverlayChapters = new Map(
    (fs.existsSync(storyOverlayPath) ? JSON.parse(fs.readFileSync(storyOverlayPath, 'utf8')).chapters ?? [] : [])
      .map((chapter) => [chapter.fileName, chapter])
  );
  for (let i = 0; i < avgRows.length; i += 1) {
    const row = avgRows[i];
    const overlay = storyOverlayChapters.get(row.FileName);
    addStory('avg', row, i, {
      table: 'AvgConfig',
      title: storyLocalized(row.TitleKey),
      subtitle: row.FileName || null,
      text: storyLocalized(row.SummaryKey),
      section: 'Average / summary',
      // Archive script text goes through the normal story localization path:
      // TextMap/Crowdin first, then in-repo literal translations
      // (data/localization/story-literal-translations.json), then Chinese fallback.
      // An untranslated line claims no vi/en field at all.
      lines: (overlay?.lines ?? []).map((line) => {
        const localized = storyLocalized(line.text);
        const textValue = localized?.vi || localized?.en ? localized : { key: null, zh: line.text };
        const localizedLabel = line.label ? storyLocalized(line.label) : null;
        const labelValue = localizedLabel?.vi || localizedLabel?.en ? localizedLabel : null;
        return { label: line.label || null, labelValue, text: line.text, textValue };
      }),
      // Chapter background (scenes/… on R2), resolved only when the object is registered.
      // The fan-archive overlay occasionally points a chapter at a CG still
      // (avg_cg_*); those live in the cg/ section, so fall back to it.
      bgSrc: overlay?.bg ? (mediaSrc('scenes', overlay.bg) ?? mediaSrc('cg', overlay.bg)) : null
    });
  }
  for (let i = 0; i < chapterRows.length; i += 1) {
    const row = chapterRows[i];
    addStory('chapter', row, i, {
      table: 'ChapterSheet',
      title: (row.Comment && chapterLabel(row)?.vi ? chapterLabel(row) : null) || row.Comment || `Chapter #${row.ID}`,
      subtitle: `Chapter ${row.ID}`,
      text: null,
      section: 'Chapters'
    });
  }
  const linesByTopic = new Map();
  for (const row of crewLineRows) {
    if (!linesByTopic.has(row.TopicId)) linesByTopic.set(row.TopicId, []);
    linesByTopic.get(row.TopicId).push(row);
  }
  const repliesByTopic = new Map();
  for (const row of crewReplyRows) {
    if (!repliesByTopic.has(row.TopicId)) repliesByTopic.set(row.TopicId, []);
    repliesByTopic.get(row.TopicId).push(row);
  }
  for (let i = 0; i < crewTopicRows.length; i += 1) {
    const row = crewTopicRows[i];
    const lines = (linesByTopic.get(row.ID) || []).map((line) => ({
      id: line.ID,
      heroId: line.HeroId,
      text: storyLocalized(line.Text),
      offset: line.Offset
    }));
    const replies = (repliesByTopic.get(row.ID) || []).map((reply) => ({
      id: reply.ID,
      heroes: [reply.Hero1, reply.Hero2].filter(Boolean),
      text: storyLocalized(reply.Text),
      reply1: storyLocalized(reply.Reply1),
      reply2: storyLocalized(reply.Reply2)
    }));
    addStory('crew-topic', row, i, {
      table: 'CrewTopic',
      title: storyLocalized(row.Title),
      subtitle: `Crew topic · ${row.Kind ?? ''}`,
      text: null,
      lines,
      heroes: heroRefs(Array.isArray(row.Heroes) ? row.Heroes : []),
      section: 'Crew conversations'
    });
  }
  for (let i = 0; i < crewLineRows.length; i += 1) {
    const row = crewLineRows[i];
    addStory('crew-line', row, i, {
      table: 'CrewLine',
      title: storyLocalized(row.Text),
      subtitle: `Topic ${row.TopicId}`,
      text: storyLocalized(row.Text),
      heroes: heroRefs([row.HeroId]),
      section: 'Crew conversations'
    });
  }
  for (let i = 0; i < crewReplyRows.length; i += 1) {
    const row = crewReplyRows[i];
    addStory('crew-reply', row, i, {
      table: 'CrewReply',
      title: storyLocalized(row.Text),
      subtitle: `Topic ${row.TopicId}`,
      text: storyLocalized(row.Text),
      lines: [
        { label: 'Reply 1', text: storyLocalized(row.Reply1) },
        { label: 'Reply 2', text: storyLocalized(row.Reply2) }
      ],
      heroes: heroRefs([row.Hero1, row.Hero2]),
      section: 'Crew conversations'
    });
  }
  for (let i = 0; i < hobbyRows.length; i += 1) {
    const row = hobbyRows[i];
    addStory('hobby', row, i, {
      table: 'HobbyDialogue',
      title: storyLocalized(Array.isArray(row.Text) ? row.Text[0] : row.Text),
      subtitle: `Hobby dialogue · ${row.Comment || ''}`,
      text: Array.isArray(row.Text) ? storyJoined(row.Text) : storyLocalized(row.Text),
      section: 'Hobby dialogue'
    });
  }
  for (let i = 0; i < letterRows.length; i += 1) {
    const row = letterRows[i];
    addStory('letter', row, i, {
      table: 'LetterTemplate',
      title: `Letter #${row.ID}`,
      subtitle: `Day ${row.Day ?? '—'}`,
      text: storyLocalized(row.TextKey) || storyLocalized(row.Text) || null,
      heroes: heroRefs([row.HeroId]),
      section: 'Letters'
    });
  }
  for (let i = 0; i < momentRows.length; i += 1) {
    const row = momentRows[i];
    addStory('moment', row, i, {
      table: 'MomentPost',
      title: storyLocalized(row.Text),
      subtitle: `Moment · +${row.OffsetMinutes ?? 0} min`,
      text: storyLocalized(row.Text),
      heroes: heroRefs([row.HeroId]),
      section: 'Moments'
    });
  }
  for (let i = 0; i < touchRows.length; i += 1) {
    const row = touchRows[i];
    addStory('touch', row, i, {
      table: 'TouchLine',
      title: storyLocalized(row.Text),
      subtitle: row.ProfileKey || `Zone ${row.Zone ?? '—'}`,
      text: storyLocalized(row.Text),
      section: 'Touch lines'
    });
  }
  for (let i = 0; i < voiceRows.length; i += 1) {
    const row = voiceRows[i];
    addStory('voice', row, i, {
      table: 'Voice',
      title: storyLocalized(row.VoiceName),
      subtitle: row.FileName || null,
      text: storyLocalized(row.VoiceDes),
      heroes: heroRefs([row.HeroID]),
      audioSrc: voiceSrc(row.FileName),
      section: 'Voices'
    });
  }
  for (let i = 0; i < npcVoiceRows.length; i += 1) {
    const row = npcVoiceRows[i];
    addStory('npc-voice', row, i, {
      table: 'NPCVoice',
      title: storyLocalized(row.VoiceName),
      subtitle: row.FileName || null,
      text: storyLocalized(row.VoiceDes),
      audioSrc: voiceSrc(row.FileName),
      section: 'Voices'
    });
  }

  console.log('Building search index...');
  const searchDocs = [];
  function pushDoc(doc) {
    const text = [doc.title, doc.subtitle, doc.text, doc.aliases].filter(Boolean).join(' ').replace(/\s+/g, ' ').trim();
    searchDocs.push({ ...doc, text: text.slice(0, 4000) });
  }
  // Short display excerpt per locale, so results never show the raw index text.
  function snip(value) {
    if (!value) return null;
    const cut = (s) => (typeof s === 'string' && s.trim() ? s.replace(/\s+/g, ' ').trim().slice(0, 220) : null);
    const out = { zh: cut(value.zh), vi: cut(value.vi), en: cut(value.en) };
    return out.zh || out.vi || out.en ? out : null;
  }
  for (const entry of [...upcoming.characters, ...upcoming.tidemarks]) {
    pushDoc({
      key: `${entry.kind}:${entry.id}`,
      type: entry.kind,
      snippet: snip(entry.description ?? entry.story ?? entry.info),
      path: entry.path,
      title: entry.name.zh || `#${entry.id}`,
      titleVi: entry.name.vi,
      titleEn: entry.name.en,
      subtitle: `${entry.kind === 'character' ? 'Hero' : 'SubCard'} · ${entry.id}`,
      text: [entry.name.zh, entry.name.vi, entry.name.en, entry.description?.zh, entry.description?.vi, entry.story?.zh].filter(Boolean).join(' · ')
    });
  }
  for (const hero of characters) {
    pushDoc({
      key: `character:${hero.id}`,
      type: 'character',
      snippet: snip(hero.description),
      path: hero.path,
      title: hero.name.zh || `Hero #${hero.id}`,
      titleVi: hero.name.vi,
      titleEn: hero.name.en,
      subtitle: `Hero · ${hero.dataName || hero.id}`,
      text: [hero.name.zh, hero.name.vi, hero.name.en, hero.description.zh, hero.description.vi, hero.story.zh, hero.dataName].filter(Boolean).join(' · '),
      aliases: hero.dataName
    });
  }
  for (const tidemark of tidemarks) {
    pushDoc({
      key: `tidemark:${tidemark.id}`,
      type: 'tidemark',
      snippet: snip(tidemark.description),
      path: tidemark.path,
      title: tidemark.name.zh || `Tidemark #${tidemark.id}`,
      titleVi: tidemark.name.vi,
      titleEn: tidemark.name.en,
      subtitle: `SubCard · ${tidemark.dataName || tidemark.id}`,
      text: [
        tidemark.name.zh,
        tidemark.name.vi,
        tidemark.description.zh,
        tidemark.description.vi,
        tidemark.story.zh,
        tidemark.story.vi,
        tidemark.hero?.name?.zh,
        tidemark.hero?.name?.vi,
        tidemark.dataName
      ].filter(Boolean).join(' · '),
      aliases: tidemark.dataName
    });
  }
  for (const skill of skills) {    pushDoc({
      key: `skill:${skill.id}`,
      type: 'skill',
      snippet: snip(skill.description),
      path: skill.path,
      title: skill.name.zh || `Skill #${skill.id}`,
      titleVi: skill.name.vi,
      titleEn: skill.name.en,
      subtitle: `${skill.type || 'Skill'} · ${skill.dataName || skill.id}`,
      text: [skill.name.zh, skill.name.vi, skill.description.zh, skill.description.vi, skill.dataName, skill.type].filter(Boolean).join(' · '),
      aliases: skill.dataName
    });
  }
  for (const equip of equipment) {
    pushDoc({
      key: `equipment:${equip.id}`,
      type: 'equipment',
      path: equip.path,
      title: equip.name.zh || `Equipment #${equip.id}`,
      titleVi: equip.name.vi,
      titleEn: equip.name.en,
      subtitle: `Equipment · ${equip.icon || equip.id}`,
      text: [equip.name.zh, equip.name.vi, equip.suit?.name.zh, equip.suit?.name.vi, equip.icon].filter(Boolean).join(' · ')
    });
  }
  for (const item of items) {
    pushDoc({
      key: `item:${item.key}`,
      type: 'item',
      snippet: snip(item.description),
      path: item.path,
      title: item.name.zh || `Item #${item.id}`,
      titleVi: item.name.vi,
      titleEn: item.name.en,
      subtitle: `${item.type} · ${item.id}`,
      text: [item.name.zh, item.name.vi, item.description.zh, item.type].filter(Boolean).join(' · ')
    });
  }
  for (const item of sourceItems) {
    pushDoc({
      key: `source-item:${item.key}`,
      type: 'source-item',
      path: item.path,
      title: item.name,
      titleVi: item.names.vi,
      titleEn: item.names.en,
      subtitle: `${item.sourceTable} · ${item.sourceId}`,
      text: [item.name, item.names.vi, item.description.zh, item.sourceTable, item.comment].filter(Boolean).join(' · ')
    });
  }
  for (const enemy of enemies) {
    pushDoc({
      key: `enemy:${enemy.id}`,
      type: 'enemy',
      snippet: snip(enemy.description),
      path: enemy.path,
      title: enemy.name.zh || `Monster #${enemy.id}`,
      titleVi: enemy.name.vi,
      titleEn: enemy.name.en,
      subtitle: `Monster · ${enemy.dataName || enemy.id}`,
      text: [enemy.name.zh, enemy.name.vi, enemy.description.zh, enemy.description.vi, enemy.dataName].filter(Boolean).join(' · '),
      aliases: enemy.dataName
    });
  }
  // Buffs have no page of their own: the Abyss support buffs (AbyssBuff*) are
  // shown on /abyss; the others are not referenced by any page.
  for (const buff of buffs.filter((row) => row.path)) {
    pushDoc({
      key: `buff:${buff.id}`,
      type: 'buff',
      snippet: snip(buff.description),
      path: buff.path,
      title: buff.name.zh || `Buff #${buff.id}`,
      titleVi: buff.name.vi,
      titleEn: buff.name.en,
      subtitle: `Buff · ${buff.dataName || buff.id}`,
      text: [buff.name.zh, buff.name.vi, buff.description.zh, buff.description.vi, buff.effect.zh, buff.dataName].filter(Boolean).join(' · ')
    });
  }
  for (const drop of drops) {
    pushDoc({
      key: `drop:${drop.id}`,
      type: 'drop',
      path: drop.path,
      title: drop.label?.zh || `Drop #${drop.id}`,
      titleVi: drop.label?.vi ?? null,
      titleEn: drop.label?.en ?? null,
      subtitle: `${drop.counts.pools} pools · ${drop.counts.rewards} rewards`,
      text: [drop.comment, drop.label?.vi, drop.label?.en, drop.counts.pools, drop.counts.rewards].filter(Boolean).join(' · ')
    });
  }
  for (const recipe of recipes) {
    pushDoc({
      key: `recipe:${recipe.kind}:${recipe.id}`,
      type: 'recipe',
      snippet: snip(recipe.description),
      path: recipe.path,
      title: recipe.name.zh || `${recipe.kind} #${recipe.id}`,
      titleVi: recipe.name.vi,
      titleEn: recipe.name.en,
      subtitle: `${recipe.kind} · ${recipe.id}`,
      text: [recipe.name.zh, recipe.name.vi, recipe.description.zh, recipe.comment].filter(Boolean).join(' · ')
    });
  }
  for (const story of storyEntries) {
    pushDoc({
      key: `story:${story.kind}:${story.id}`,
      type: 'story',
      snippet: snip({ zh: story.text, vi: story.textValue?.vi, en: story.textValue?.en }),
      path: story.path,
      title: story.title,
      titleVi: story.titleValue?.vi,
      titleEn: story.titleValue?.en,
      subtitle: `${story.section || story.kind} · ${story.id}`,
      text: [
        story.title,
        story.titleValue?.vi,
        story.titleValue?.en,
        story.text,
        story.textValue?.vi,
        story.textValue?.en,
        story.comment,
        ...story.lines.flatMap((line) => [line.text, line.textValue?.vi, line.textValue?.en])
      ].filter(Boolean).join(' · ')
    });
  }

  // ---- Game systems: achievements, tasks, recruitment, outfits ----
  console.log('Building game systems...');
  const textOrNull = (key) => (key && zhMap.has(key) ? localized(key, zhMap, viMap, enMap) : null);
  const characterById = new Map(characters.map((hero) => [hero.id, hero]));
  function rewardRef(reward) {
    const id = reward?.ID;
    if (id === undefined || id === null) return null;
    if (reward.Type === 3 && characterById.has(id)) {
      const hero = characterById.get(id);
      return { num: reward.Num ?? 1, name: hero.name, path: hero.path };
    }
    const candidates = sourceItemsById.get(String(id)) || [];
    const order = reward.Type === 1 ? ['Res'] : ['Goods', 'Equip', 'SubCard', 'Box', 'EquipMaterial', 'SubCardMaterial', 'UnionGoods'];
    const match = order.map((table) => candidates.find((item) => item.sourceTable === table)).find(Boolean) || candidates[0];
    return { num: reward.Num ?? 1, name: match ? match.names : null, path: match ? match.path : null, id, iconSrc: match?.iconSrc ?? null };
  }
  const rewardsOf = (list) => (Array.isArray(list) ? list.map(rewardRef).filter(Boolean) : []);
  function taskEntry(row, extra = {}) {
    const title = textOrNull(row.TaskTitle);
    if (!title) return null;
    return {
      id: row.ID,
      title,
      description: textOrNull(row.TaskDes),
      detail: textOrNull(row.TaskDetail),
      goal: row.FinishEvent?.Num ?? null,
      rewards: rewardsOf(row.RewardList),
      ...extra
    };
  }
  // Achievements that are open in game (the beta lists 69: 51 with text plus
  // these 18) but have no title or description in this textmap. Their goal is
  // taken from the table's own condition note; only 1071's title is known,
  // from the beta achievement screen.
  const ACHIEVEMENT_FALLBACK = {
    1071: { title: ["出发了！", "Lên Đường!", "Setting Off!"], goal: ["完成主线序章「肇始之地」", "Hoàn thành Chương Mở Đầu「Vùng Đất Khởi Nguyên」 cốt truyện chính", "Complete the Main Story Prologue \"Land of Beginnings\""] },
    1058: { title: null, goal: ["完成主线第三章", "Hoàn thành Chương 3 cốt truyện chính", "Complete Main Story Chapter 3"] },
    1067: { title: null, goal: ["累计赚取100,000贝里", "Tích lũy kiếm được 100.000 Cree", "Earn a total of 100,000 Cree"] },
    1068: { title: null, goal: ["累计赚取300,000贝里", "Tích lũy kiếm được 300.000 Cree", "Earn a total of 300,000 Cree"] },
    1069: { title: null, goal: ["累计赚取500,000贝里", "Tích lũy kiếm được 500.000 Cree", "Earn a total of 500,000 Cree"] },
    1070: { title: null, goal: ["累计赚取1,000,000贝里", "Tích lũy kiếm được 1.000.000 Cree", "Earn a total of 1,000,000 Cree"] },
    1053: { title: null, goal: ["满星完成“深渊秘境”第一部分", "Hoàn thành phần 1 của「Bí Cảnh Vực Thẳm」 với số sao tối đa", "Complete Part 1 of \"Abyssal Secret Realm\" with full stars"] },
    1054: { title: null, goal: ["通关所有金币副本", "Vượt qua tất cả phó bản Cree", "Clear every Cree Dungeon"] },
    1055: { title: null, goal: ["通关所有升级材料副本", "Vượt qua tất cả phó bản nguyên liệu nâng cấp", "Clear every Upgrade Material Dungeon"] },
    1056: { title: null, goal: ["通关所有天赋材料副本", "Vượt qua tất cả phó bản nguyên liệu Thiên Phú", "Clear every Talent Material Dungeon"] },
    1059: { title: null, goal: ["完成所有“新航导向”任务", "Hoàn thành tất cả nhiệm vụ Tân thủ", "Complete every Beginner mission"] },
    1060: { title: null, goal: ["累计5天完成所有日常任务", "Hoàn thành tất cả nhiệm vụ hằng ngày trong tổng cộng 5 ngày", "Complete all daily missions on 5 days in total"] },
    1061: { title: null, goal: ["完成10个成就", "Hoàn thành 10 thành tựu", "Complete 10 achievements"] },
    1062: { title: null, goal: ["完成30个成就", "Hoàn thành 30 thành tựu", "Complete 30 achievements"] },
    1063: { title: null, goal: ["完成50个成就", "Hoàn thành 50 thành tựu", "Complete 50 achievements"] },
    3064: { title: null, goal: ["在舱内实况探班并获取好感1次", "Ghé thăm Trực Tiếp Khoang Tàu và nhận Độ Thân Thiết 1 lần", "Visit Cabin Live and gain Affinity 1 time"] },
    3065: { title: null, goal: ["在舱内实况探班并获取好感10次", "Ghé thăm Trực Tiếp Khoang Tàu và nhận Độ Thân Thiết 10 lần", "Visit Cabin Live and gain Affinity 10 times"] },
    3066: { title: null, goal: ["在舱内实况探班并获取好感50次", "Ghé thăm Trực Tiếp Khoang Tàu và nhận Độ Thân Thiết 50 lần", "Visit Cabin Live and gain Affinity 50 times"] },
  };
  function achievementFallback(row) {
    const entry = ACHIEVEMENT_FALLBACK[row.ID];
    if (!entry) return null;
    const plain = (zh, vi, en) => ({ key: null, zh, vi, en, translations: {} });
    const goal = plain(...entry.goal);
    return {
      id: row.ID,
      title: entry.title ? plain(...entry.title) : goal,
      description: entry.title ? goal : null,
      detail: null,
      goal: row.FinishEvent?.Num ?? null,
      rewards: rewardsOf(row.RewardList)
    };
  }
  const achievementTypes = (tableData.AchievementType || [])
    .slice()
    .sort((a, b) => (a.Sort ?? a.ID) - (b.Sort ?? b.ID))
    .map((type) => ({
      id: type.ID,
      name: textOrNull(type.Name),
      entries: (tableData.TaskAchievement || [])
        .filter((row) => row.Type === type.ID && row.Open !== 0)
        .sort((a, b) => (a.Sort ?? a.ID) - (b.Sort ?? b.ID))
        .map((row) => taskEntry(row) ?? achievementFallback(row))
        .filter(Boolean)
    }))
    .filter((type) => type.entries.length);
  const tasks = {
    main: (tableData.TaskMain || []).map((row) => taskEntry(row)).filter(Boolean),
    daily: (tableData.TaskDaily || []).map((row) => taskEntry(row)).filter(Boolean),
    weekly: (tableData.TaskWeekly || []).map((row) => taskEntry(row)).filter(Boolean),
    novice: (tableData.TaskNovice || [])
      .map((row) => taskEntry(row, { day: row.UnlockDate ?? null }))
      .filter(Boolean)
  };
  const gachaPoolById = new Map((tableData.GachaPool || []).map((pool) => [pool.ID, pool]));
  const gachaTypeByType = new Map((tableData.GachaType || []).map((row) => [row.GachaType, row]));
  function poolMembers(poolId) {
    const pool = gachaPoolById.get(poolId);
    if (!pool) return [];
    const ids = (pool.CardPoolList || []).flatMap((entry) => entry.CardIDList || []);
    return ids
      .map((id) => {
        const hero = characterById.get(id);
        if (hero) return { id, name: hero.name, path: hero.path, image: hero.assets?.cardSrc ?? null };
        const card = tidemarks.find((tidemark) => tidemark.id === id);
        return card ? { id, name: card.name, path: card.path, image: card.assets?.subCardSrc ?? null } : null;
      })
      .filter(Boolean);
  }
  // Internal test pools (e.g. 测试混池) are not player-facing.
  const gachaBanners = (tableData.Gacha || []).filter((row) => !/测试/.test(zhMap.get(row.GachaTabDes) || '')).map((row) => {
    const type = gachaTypeByType.get(row.GachaType) || {};
    return {
      id: row.ID,
      kind: row.GachaType === 2 ? 'tidemark' : 'character',
      name: textOrNull(row.GachaTabDes) || textOrNull(row.GachaBgDes),
      description: textOrNull(row.GachaDescription),
      rates: {
        5: textOrNull(row.Gacha5StarHeroOddDes),
        4: textOrNull(row.Gacha4StarHeroOddDes),
        3: textOrNull(row.Gacha3StarHeroOddDes)
      },
      rateNotes: {
        5: textOrNull(row.Gacha5StarHeroDes),
        4: textOrNull(row.Gacha4StarHeroDes),
        3: textOrNull(row.Gacha3StarHeroDes)
      },
      pity4: type.Rare4CertainNum ?? null,
      pity5: type.Rare5CertainNum ?? null,
      costDiamond: row.GachaCostDiamond ?? null,
      // Chance that a 5★ is the chosen featured one (‰), limited banners only.
      upRate: row.Rare5UpOdds ? row.Rare5UpOdds / 1000 : null,
      costItem: row.GachaCostItem ? rewardRef({ ID: row.GachaCostItem, Type: 2, Num: row.GachaUniCost ?? 1 }) : null,
      pools: { 5: poolMembers(row.Rare5Pool), 4: poolMembers(row.Rare4Pool), 3: poolMembers(row.Rare3Pool) }
    };
  });
  const outfits = (tableData.Skin || [])
    .map((row) => ({ id: row.ID, heroId: row.HeroID, name: textOrNull(row.SkinName), description: textOrNull(row.SkinDes) }))
    .filter((row) => row.name);
  // Outfit art on R2: the default form is skins/Skin_List_{Base}_{n}.webp
  // (n = the outfit's number: 300101 -> 1). A hero's single alternate outfit is
  // stored as the "Sub1" skin family instead (Skin_List_{Base}Sub1_1 /
  // Skin_Display_{Base}Sub1_2), so those are the fallback for the second outfit.
  // The character's full-body art is tachie/{Base}.webp.
  const outfitArt = (base, outfitId, index) => {
    if (!base) return null;
    const direct = mediaSrc('skins', `Skin_List_${base}_${outfitId % 100}`);
    if (direct) return direct;
    // A lone outfit whose id doesn't end in 1 still uses the base skin.
    if (index === 0) return mediaSrc('skins', `Skin_List_${base}_1`);
    return mediaSrc('skins', `Skin_List_${base}Sub1_1`) ?? mediaSrc('skins', `Skin_Display_${base}Sub1_2`) ?? null;
  };
  for (const hero of characters) {
    const base = hero.assets?.base;
    hero.outfits = outfits
      .filter((outfit) => outfit.heroId === hero.id)
      .map((outfit, index) => ({ ...outfit, imageSrc: outfitArt(base, outfit.id, index) }));
    if (hero.assets) hero.assets.fullBodySrc = base ? mediaSrc('tachie', base) : null;
  }
  // ---- Abyss (深渊秘境): Tower + TowerStage + ProgressBox + Buff ----
  // Replace {0} in every language of a localized string.
  function fillLocalized(loc, value) {
    if (!loc) return null;
    const sub = (text) => (typeof text === 'string' ? text.replaceAll('{0}', String(value)) : text);
    return {
      ...loc,
      zh: sub(loc.zh),
      vi: sub(loc.vi),
      en: sub(loc.en),
      translations: Object.fromEntries(Object.entries(loc.translations || {}).map(([lang, text]) => [lang, sub(text)]))
    };
  }
  // Goal types (TowerGoalType): 1 clear, 2 time limit (s), 3 max fallen partners, 4 team HP % left
  function towerGoal(type, num) {
    if (type === 1) return { type, num, text: textOrNull('Enum.TowerGoalTypeClear') };
    if (type === 2) return { type, num, text: fillLocalized(textOrNull('Enum.TowerGoalTypeTimeLimit'), num) };
    if (type === 3)
      return {
        type,
        num,
        text: num === 0 ? textOrNull('Enum.TowerGoalTypeDeadMax.Zero') : fillLocalized(textOrNull('Enum.TowerGoalTypeDeadMax'), num)
      };
    if (type === 4) return { type, num, text: fillLocalized(textOrNull('Enum.TowerGoalTypeHpPercent'), num) };
    return null;
  }
  const buffById = new Map((tableData.Buff || []).map((row) => [row.ID, row]));
  const abyssStageById = new Map(stages.map((stage) => [stage.id, stage]));
  const abyssBuff = (id) => {
    const row = buffById.get(id);
    if (!row) return null;
    return {
      id,
      name: textOrNull(row.Name),
      description: textOrNull(row.Des),
      condition: textOrNull(row.Cond),
      effect: textOrNull(row.Effect),
      effectKey: String(row.Effect || '').split('.').pop() || null
    };
  };
  const abyssTowers = (tableData.Tower || []).map((tower) => {
    const stageRowsOfTower = (tableData.TowerStage || [])
      .filter((row) => row.TowerID === tower.ID)
      .sort((a, b) => (a.Index ?? 0) - (b.Index ?? 0));
    return {
      id: tower.ID,
      kind: tower.Type === 2 ? 'limited' : 'permanent',
      typeLabel: textOrNull(tower.Type === 2 ? 'Enum.TowerTypeLimited' : 'Enum.TowerTypePermanent'),
      name: textOrNull(tower.Name),
      description: textOrNull(tower.Des),
      detail: textOrNull(tower.Detail),
      // Unix seconds; 0 in the table means "no window" (permanent).
      startTime: tower.StartTime || null,
      endTime: tower.EndTime || null,
      buffs: (tower.BuffPool || []).map(abyssBuff).filter(Boolean),
      stages: stageRowsOfTower.map((row) => {
        const stage = abyssStageById.get(row.ID) || null;
        return {
          id: row.ID,
          index: row.Index,
          path: stage ? stage.path : null,
          name: stage ? stage.name : null,
          recommendedLevel: stage ? stage.commentLevel ?? null : null,
          enemyLevel: stage ? stage.mobStage ?? null : null,
          timeLimit: stage ? stage.limitTime ?? null : null,
          buffSlots: row.BuffSlot ?? 0,
          goals: [
            towerGoal(row.Goal1Type, row.Goal1Num),
            towerGoal(row.Goal2Type, row.Goal2Num),
            towerGoal(row.Goal3Type, row.Goal3Num)
          ].filter(Boolean),
          enemies: stage ? (stage.monsters || []).filter((monster) => monster.resolved).map((monster) => ({ id: monster.id, path: monster.path, name: monster.name })) : []
        };
      }),
      // ProgressBox (Type 1001 = Abyss) rows for this tower: IDs start with the tower ID (1001xx for tower 1001).
      progress: (tableData.ProgressBox || [])
        .filter((row) => row.Type === 1001 && String(row.ID).startsWith(String(tower.ID)))
        .sort((a, b) => (a.Activity ?? 0) - (b.Activity ?? 0))
        .map((row) => ({ stars: row.Activity, rewards: rewardsOf(row.RewardList) }))
    };
  });
  // Abyss routes each get their own page. Shallow Survey (1001) is permanent;
  // Perilous Rift (1002) refreshes stages and rewards every season, so it is a
  // list of seasons that will keep growing.
  // Assumption until the game ships a season table: every limited Tower row
  // (Type 2, with StartTime/EndTime) is one Rift season. The 1002 stage rows in
  // TowerStage are placeholders (占位) and are not shown.
  const ABYSS_ROUTES = [
    { id: 1001, slug: 'shallow-survey', kind: 'permanent' },
    { id: 1002, slug: 'perilous-rift', kind: 'seasonal' }
  ];
  const abyssRoutes = ABYSS_ROUTES.filter(
    (route) => abyssTowers.some((tower) => tower.id === route.id) || zhMap.has(`AbyssTowerName.${route.id}`)
  ).map((route) => {
    const base = {
      id: route.id,
      slug: route.slug,
      path: `/abyss/${route.slug}`,
      kind: route.kind,
      typeLabel: textOrNull(route.kind === 'seasonal' ? 'Enum.TowerTypeLimited' : 'Enum.TowerTypePermanent'),
      name: textOrNull(`AbyssTowerName.${route.id}`),
      description: textOrNull(`AbyssTowerDes.${route.id}`),
      detail: textOrNull(`AbyssTowerDetail.${route.id}`)
    };
    if (route.kind === 'permanent') {
      return { ...base, tower: abyssTowers.find((tower) => tower.id === route.id) ?? null, seasons: [] };
    }
    const seasons = abyssTowers
      .filter((tower) => tower.kind === 'limited')
      .sort((a, b) => (a.startTime ?? 0) - (b.startTime ?? 0) || a.id - b.id)
      .map((tower, index) => ({ ...tower, no: index + 1, path: `/abyss/${route.slug}/${tower.id}` }))
      .reverse();
    return { ...base, tower: null, seasons };
  });
  const abyss = {
    title: textOrNull('UI.Abyss.Title'),
    routes: abyssRoutes
  };

  // ---- Life aboard: gathering, insects, farming, furniture ----
  const gatherObject = (row) => ({
    id: row.ID,
    type: row.Type,
    name: textOrNull(row.StringID),
    description: textOrNull(row.StringDesID),
    staminaCost: row.StaminaCost ?? null,
    regenMin: row.MinRegenerateTime ?? null,
    regenMax: row.MaxRegenerateTime ?? null,
    speed: row.Speed ?? null,
    seedCost: row.CoinCost ?? null,
    sproutTime: row.CropMiddleTime ?? null,
    exp: row.Exp ?? null,
    fertilizer: row.FertilizerConsume ?? null,
    maxEat: row.MaxEatNum ?? null,
    lifetime: row.DisappearTime ?? null
  });
  const gatherRows = (tableData.GatherObjects || []).filter((row) => row.StringID && zhMap.has(row.StringID));
  const furnitureCategoryById = new Map((tableData.FurnitureCategory || []).map((row) => [row.ID, row]));
  const furnitureThemeById = new Map((tableData.FurnitureTheme || []).map((row) => [row.ID, row]));
  const life = {
    plants: gatherRows.filter((row) => row.Type === 1).map(gatherObject),
    insects: gatherRows.filter((row) => row.Type === 3).map(gatherObject),
    crops: gatherRows.filter((row) => row.Type === 4).map(gatherObject),
    pests: gatherRows.filter((row) => row.Type === 5).map(gatherObject),
    farmLevels: (tableData.FarmlandLevel || []).map((row) => ({ level: row.ID, plots: row.LandNum })),
    furniture: (tableData.Furniture || [])
      .filter((row) => zhMap.has(row.Name))
      .map((row) => ({
        id: row.ID,
        name: textOrNull(row.Name),
        description: textOrNull(row.Desc),
        category: textOrNull(furnitureCategoryById.get(row.Category)?.Name),
        theme: textOrNull(furnitureThemeById.get(row.ThemeID)?.Name),
        size: [row.SizeX, row.SizeY]
      }))
  };

  // ---- SDeck: "Sisyphus Deck Defense" 1v1 card battle mode
  function fillParams(loc, row) {
    if (!loc) return null;
    const values = { Dur: row.DurMs ? String(row.DurMs / 1000) : '0' };
    for (let i = 1; i <= 8; i++) values[`P${i}`] = String(row[`P${i}`] ?? 0);
    const sub = (text) => (typeof text === 'string' ? text.replace(/\{(Dur|P[1-8])\}/g, (m, key) => values[key] ?? m) : text);
    return {
      ...loc,
      zh: sub(loc.zh),
      vi: sub(loc.vi),
      en: sub(loc.en),
      translations: Object.fromEntries(Object.entries(loc.translations || {}).map(([lang, text]) => [lang, sub(text)]))
    };
  }
  const sdEnemyIds = new Set(monsterRows.map((row) => row.ID));
  const stormOverrides = new Map();
  for (const row of tableData.SdModeUnit || []) {
    if (row.Mode !== 2) continue;
    if (!stormOverrides.has(row.UnitId)) stormOverrides.set(row.UnitId, {});
    stormOverrides.get(row.UnitId)[row.Field] = row.Value;
  }
  const sdUnitName = (row) => {
    if (row.HeroId) return heroName.get(row.HeroId) || textOrNull(`Heroname.${row.HeroId}`);
    if (row.MonsterId) return textOrNull(`Monstername.${row.MonsterId}`);
    return textOrNull(`UI.SDeck.Name.${row.Kind}`);
  };
  const sdUnits = (tableData.SdUnit || [])
    .filter((row) => row.InPool === 1)
    .map((row) => {
      const storm = stormOverrides.get(row.ID) || {};
      return {
        id: row.ID,
        kind: row.Kind,
        side: row.Side === 1 ? 'def' : 'atk',
        order: row.Order ?? row.ID,
        name: sdUnitName(row),
        path: row.HeroId
          ? entityPath('characters', row.HeroId)
          : row.MonsterId && sdEnemyIds.has(row.MonsterId)
            ? entityPath('enemies', row.MonsterId)
            : null,
        role: textOrNull(`UI.SDeck.Role.${row.Kind}`),
        brief: textOrNull(`UI.SDeck.Brief.${row.Kind}`),
        cost: row.Cost,
        cdSec: row.CdMs ? row.CdMs / 1000 : 0,
        hp: row.Hp,
        stormCost: storm.Cost !== undefined && storm.Cost !== row.Cost ? storm.Cost : null
      };
    })
    .filter((unit) => unit.name)
    .sort((a, b) => a.cost - b.cost || a.id - b.id);
  const sdUnitById = new Map(sdUnits.map((unit) => [unit.id, unit]));
  const sdCommanders = (tableData.SdCommander || [])
    .map((row) => ({
      id: row.ID,
      side: row.Side === 1 ? 'def' : 'atk',
      tier: row.Tier,
      name: textOrNull(row.NameKey),
      description: fillParams(textOrNull(row.DescKey), row)
    }))
    .filter((cmd) => cmd.name && cmd.description)
    .sort((a, b) => a.tier - b.tier || a.id - b.id);
  const sdEvents = (tableData.SdEvent || [])
    .map((row) => ({
      id: row.ID,
      type: row.Type,
      name: textOrNull(row.NameKey),
      description: fillParams(textOrNull(row.DescKey), row)
    }))
    .filter((event) => event.name);
  const seenRewardKeys = new Set();
  const sdRewards = (tableData.SdReward || [])
    .filter((row) => row.Level === 1 && !seenRewardKeys.has(row.DescKey) && seenRewardKeys.add(row.DescKey))
    .map((row) => ({ id: row.ID, text: textOrNull(row.DescKey) }))
    .filter((reward) => reward.text);
  const sdPresets = (tableData.SdPreset || [])
    .map((row) => ({
      id: row.ID,
      side: row.Side === 1 ? 'def' : 'atk',
      name: textOrNull(row.NameKey),
      units: String(row.Units || '')
        .split(',')
        .map((id) => sdUnitById.get(Number(id)))
        .filter(Boolean)
        .map((unit) => ({ id: unit.id, name: unit.name, path: unit.path }))
    }))
    .filter((preset) => preset.name && preset.units.length);
  const sdeck = {
    title: textOrNull('UI.SDeck.TitleTwoLine'),
    modes: [
      { id: 'normal', name: textOrNull('UI.SDeck.ModeNormal'), sub: textOrNull('UI.SDeck.ModeNormalSub'), rules: textOrNull('UI.SDeck.Rules') },
      { id: 'storm', name: textOrNull('UI.SDeck.ModeStorm'), sub: textOrNull('UI.SDeck.ModeStormSub'), rules: textOrNull('UI.SDeck.StormRules') }
    ],
    sides: {
      def: { name: textOrNull('UI.SDeck.SideDef'), role: textOrNull('UI.SDeck.SideDefRole'), goal: textOrNull('UI.SDeck.GoalDef'), commandTitle: textOrNull('UI.SDeck.CmdSideDef') },
      atk: { name: textOrNull('UI.SDeck.SideAtk'), role: textOrNull('UI.SDeck.SideAtkRole'), goal: textOrNull('UI.SDeck.GoalAtk'), commandTitle: textOrNull('UI.SDeck.CmdSideAtk') }
    },
    tiers: [1, 2, 3].map((tier) => ({ tier, name: textOrNull(`UI.SDeck.CmdTier${tier}`), sub: textOrNull(`UI.SDeck.CmdTier${tier}Sub`) })),
    units: sdUnits,
    commanders: sdCommanders,
    events: sdEvents,
    rewards: sdRewards,
    presets: sdPresets
  };
  // ---- Tower-defense mini-game (UI.TDGame.*): defined only by TextMap strings ----
  const td = (key) => textOrNull(`UI.TDGame.${key}`);
  const literal = (zh, vi, en) => ({ key: null, zh, vi, en, translations: {} });
  const tdHero = (heroId, descKey, titleKey = null) => {
    const hero = characterById.get(heroId);
    return hero ? { heroId, name: hero.name, path: hero.path, title: titleKey ? td(titleKey) : null, description: td(descKey) } : null;
  };
  const tdPhases = (prefix, count = 4) =>
    Array.from({ length: count }, (_, i) => ({ name: td(`${prefix}Phase${i + 1}`), text: td(`${prefix}P${i + 1}`) })).filter((phase) => phase.text);
  const crewHexHero = { AndoniJackpot: 3006, LaimontTea: 4005, MikoFreeze: 5011, OprayQuake: 4002, OprayStun: 4002, RicoRage: 5007, ScorpionFever: 5005, SeverinStorm: 5004, ZeroFive: 5001, ZeroJudgement: 5001 };
  const hexIds = [...new Set([...zhMap.keys()].filter((key) => /^UI\.TDGame\.Hex\.[A-Za-z]+$/.test(key)).map((key) => key.slice('UI.TDGame.Hex.'.length)))].sort();
  const expedition = {
    name: td('ActName'),
    kicker: td('ActKicker'),
    slogan: td('ActSlogan'),
    rules: td('ActRules'),
    levelRules: td('LevelRules'),
    stars: [3, 2].map((stars) => ({ stars, condition: td(`StarCond${stars}`) })),
    stages: Array.from({ length: 7 }, (_, i) => ({ no: i + 1, name: td(`Level${i + 1}`), intro: td(`Intro${i + 1}`) })),
    challenges: [
      { no: 1, name: td('Level8V2'), intro: td('Intro8'), mechanic: td('ChallengeMech1V2'), difficulty: td('ChallengeDiff1'), boss: { name: td('MonFinalBoss'), phases: tdPhases('Boss') }, hints: [td('HexGuide05'), td('HexGuide06')].filter(Boolean) },
      { no: 2, name: td('Level9'), intro: td('Intro9'), mechanic: td('ChallengeMech2'), difficulty: td('ChallengeDiff2'), boss: { name: td('MonFrostBoss'), phases: tdPhases('Frost') }, hints: [] },
      { no: 3, name: td('Level10'), intro: td('Intro10'), mechanic: td('ChallengeMech3'), difficulty: td('ChallengeDiff3'), boss: { name: td('MonFactoryBoss'), phases: tdPhases('Factory') }, hints: [] }
    ],
    endless: { name: td('LevelEndless'), rules: td('EndRules'), unlock: td('EndLocked'), attempts: td('EndStarRule2'), reset: td('EndResetAt') },
    crew: [
      tdHero(5001, 'DescZero2'),
      tdHero(5005, 'DescScorpion', 'CrewTitleScorpion'),
      tdHero(4002, 'DescOpray'),
      tdHero(5007, 'DescRicochet'),
      tdHero(5004, 'DescSeverin2'),
      tdHero(5011, 'DescMikololo'),
      tdHero(3006, 'DescAndoni4', 'CrewTitleAndoni'),
      tdHero(4005, 'DescLaimont', 'CrewTitleLaimont')
    ].filter(Boolean),
    crewUnlock: td('ScorpionLocked'),
    enemies: [
      { id: 'normal', name: td('MonNormal'), quip: td('QuipNormal') },
      { id: 'fast', name: td('MonFast'), quip: td('QuipFast') },
      { id: 'big', name: td('MonBig'), quip: td('QuipBig') },
      { id: 'frost', name: td('MonFrost'), quip: td('QuipFrost') },
      { id: 'heavy', name: td('MonHeavy'), quip: td('QuipHeavy') },
      { id: 'stealth', name: td('MonStealth'), quip: td('QuipStealth') },
      // These four have no name string in the TextMap; the names come from the hint texts.
      { id: 'knight', name: literal('幽灵骑士', 'Kỵ Sĩ U Linh', 'Ghost Knight'), quip: td('QuipKnight'), tip: td('TipKnight') },
      { id: 'medic', name: literal('医疗兵', 'Lính Quân Y', 'Field Medic'), quip: td('QuipMedic'), tip: td('TipMedic2') },
      { id: 'redRabbit', name: literal('红兔子玩偶', 'Búp Bê Thỏ Đỏ', 'Red Rabbit Doll'), quip: td('QuipRedRabbit'), tip: td('TipRabbit') },
      { id: 'blueRabbit', name: literal('蓝兔子', 'Thỏ Xanh', 'Blue Rabbit'), quip: td('QuipBlueRabbit') },
      { id: 'boss', name: td('MonBoss'), quip: td('QuipBoss') },
      { id: 'lava', name: td('MonLavaBoss'), phases: [1, 2, 3].map((i) => td(`LavaP${i}`)).filter(Boolean) }
    ].filter((enemy) => enemy.name),
    breakthroughs: {
      guide: ['HexGuide02V2', 'HexGuide03V2', 'HexGuide04V2'].map(td).filter(Boolean),
      tiers: ['SilverV2', 'GoldV2', 'PrismV2'].map((key) => td(`HexRare.${key}`)).filter(Boolean),
      categories: ['StatV2', 'Econ', 'Tactic', 'Crew'].map((key) => td(`HexCat.${key}`)).filter(Boolean),
      items: hexIds
        .map((id) => ({
          id,
          name: td(`Hex.${id}`),
          // Desc2 is the "Potential Breakthrough" (V2) wording; a few have only Desc.
          description: td(`Hex.${id}.Desc2`) ?? td(`Hex.${id}.Desc`),
          hero: crewHexHero[id] && characterById.has(crewHexHero[id]) ? { id: crewHexHero[id], name: characterById.get(crewHexHero[id]).name, path: characterById.get(crewHexHero[id]).path } : null
        }))
        .filter((item) => item.name && item.description)
    }
  };

  // ---- Laimont's Kitchen event (UI.LemonKitchen.*): defined only by TextMap strings ----
  const lk = (key) => textOrNull(`UI.LemonKitchen.${key}`);
  const lkKeys = (prefix) => [...zhMap.keys()].filter((key) => key.startsWith(`UI.LemonKitchen.${prefix}.`) && key.split('.').length === 4).map((key) => key.split('.')[3]);
  const lkList = (prefix) => lkKeys(prefix).map((id) => ({ id, name: lk(`${prefix}.${id}`) })).filter((entry) => entry.name);
  const heroByEngName = new Map(heroRows.filter((row) => row.NameEng).map((row) => [String(row.NameEng).toLowerCase(), row.ID]));
  heroByEngName.set('andoni', 3006);
  const lkGoods = lkKeys('Goods').map((id) => ({ id, name: lk(`Goods.${id}`), description: lk(`Goods.${id}.Desc`), mainGame: /×\d+$/.test(zhMap.get(`UI.LemonKitchen.Goods.${id}`) || '') })).filter((good) => good.name);
  const lemonKitchen = {
    name: lk('Title'),
    slogan: lk('Slogan'),
    intro: lk('ActIntro'),
    time: lk('ActTime'),
    rules: lk('ActRules'),
    stations: [
      ['Counter', 'CounterTip2'],
      ['Bake', 'BakeHint'],
      ['Fry', 'FryHint3'],
      ['Build', 'BuildTip2'],
      ['Drink', 'DrinkTip2']
    ].map(([id, tip]) => ({ id, name: lk(`Station.${id}`), tip: lk(tip) })).filter((station) => station.name),
    scoring: ['ScoreBake', 'ScoreGrill', 'ScoreSide', 'ScoreCake', 'ScoreDrink', 'ScoreWait'].map(lk).filter(Boolean),
    grades: [0, 1, 2, 3].map((grade) => ({ grade, name: lk(`Grade${grade}`) })).filter((grade) => grade.name),
    menu: [
      { id: 'cake', name: lk('Cake'), groups: [['Batter'], ['Layer'], ['Decor'], ['Sauce']] },
      { id: 'sandwich', name: lk('Sandwich'), groups: [['Sand'], ['SandSauce']] },
      { id: 'side', name: lk('ScoreSide'), groups: [['Side'], ['Season']] },
      { id: 'drink', name: lk('DrinkLabel'), groups: [['Flavor'], ['Topping']] }
    ].map((course) => ({ ...course, groups: course.groups.map(([prefix]) => ({ id: prefix, items: lkList(prefix) })).filter((group) => group.items.length) })),
    shopTabs: ['TabRecipe', 'TabKitchen', 'TabDecor', 'TabMain'].map((key) => lk(`Shop.${key}`)).filter(Boolean),
    shopNote: lk('Shop.ComingSoonTip'),
    goods: lkGoods,
    tiers: [0, 1, 2, 3, 4].map((tier) => lk(`Tier${tier}`)).filter(Boolean),
    heroGuests: [...zhMap.keys()].filter((key) => /^UI\.LemonKitchen\.Npc\.[^.]+\.Great$/.test(key)).map((key) => key.split('.')[3])
      .map((id) => {
        const heroId = heroByEngName.get(id.toLowerCase());
        const hero = heroId ? characterById.get(heroId) : null;
        return { id, heroId: hero?.id ?? null, name: hero?.name ?? literal(id, id, id), path: hero?.path ?? null, line: lk(`Npc.${id}.Great`) };
      })
      .filter((guest) => guest.line),
    enemyGuests: lkKeys('Enemy').map((id) => ({ id, name: lk(`Enemy.${id}`), line: lk(`Enemy.${id}.Great`) })).filter((guest) => guest.name),
    enemyGreet: lk('EnemyGreet'),
    story: {
      intro: [1, 2, 3, 4, 5, 6, 7].map((i) => lk(`Story.Intro${i}`)).filter(Boolean),
      ending: [1, 2, 3, 4, 5].map((i) => lk(`Story.End${i}`)).filter(Boolean),
      choices: [1, 2].map((i) => ({ option: lk(`Story.End6.Opt${i}`), reply: lk(`Story.End6.Reply${i}`) })).filter((choice) => choice.option),
      finale: lk('Story.End7'),
      endTitle: lk('EndTitle')
    }
  };

  // ---- Piece's block puzzle event (UI.GooseGame.*): defined only by TextMap strings ----
  const gg = (key) => textOrNull(`UI.GooseGame.${key}`);
  const blockGame = {
    name: gg('ActName'),
    intro: gg('ActIntro'),
    time: gg('ActTime'),
    rules: gg('ActRules'),
    startTip: gg('StartTip'),
    loseTip: gg('LoseTip'),
    reward: { title: gg('ActReward'), text: gg('ActRewardDesc') },
    collection: { title: gg('Collection'), how: gg('CollectHow') },
    modes: { title: gg('ModeTitle'), items: ['ModeQQ', 'ModeToy'].map(gg).filter(Boolean) },
    props: ['PropGather', 'PropMoveOut', 'PropShuffle'].map(gg).filter(Boolean),
    fail: ['FailFull', 'FailTime'].map(gg).filter(Boolean),
    rescue: { name: gg('RescueOk'), done: gg('RescueDone') },
    revive: { name: gg('ReviveOk'), done: gg('ReviveDone') },
    shake: { name: gg('SetShake'), tip: gg('SetShakeTip') },
    board: { title: gg('BoardTitle'), challenge: gg('BoardChallenge'), cleared: gg('BoardCleared') }
  };

  // ---- Daily resource dungeons (ResDungeon): names/descriptions are still placeholders ----
  const resStageById = new Map(stages.map((stage) => [stage.id, stage]));
  const resWorkingName = {
    2001: literal('弹痕·金币本', 'Ricochet · Phó bản Cree', 'Ricochet · Cree Dungeon'),
    2002: literal('蝎·升级材料本', 'Paracel · Phó bản nguyên liệu nâng cấp', 'Paracel · Upgrade Material Dungeon'),
    2003: literal('懒惰·突破材料本', 'Lười Biếng · Phó bản nguyên liệu Đột Phá', 'Sloth · Breakthrough Material Dungeon'),
    2004: literal('科维耶洛·天赋材料本', 'Coviello · Phó bản nguyên liệu Thiên Phú', 'Coviello · Talent Material Dungeon'),
    2005: literal('愤怒·装备本', 'Phẫn Nộ · Phó bản trang bị', 'Wrath · Equipment Dungeon')
  };
  const resDungeons = (tableData.ResDungeon || [])
    .slice()
    .sort((a, b) => (a.Sort ?? a.ID) - (b.Sort ?? b.ID))
    .map((row) => ({
      id: row.ID,
      name: textOrNull(row.Name),
      workingName: resWorkingName[row.ID] ?? null,
      description: textOrNull(row.Des),
      settleType: row.SettleType ?? null,
      locked: (row.UnlockList || []).some((rule) => rule.EventType === 1 && Number(rule.Num) >= 999),
      preview: rewardsOf(row.PreviewList).filter((reward) => reward.name),
      stages: (row.StageList || [])
        .map((id) => resStageById.get(id))
        .filter(Boolean)
        .map((stage) => ({
          id: stage.id,
          path: stage.path,
          index: stage.stageIndex,
          recommendedLevel: stage.commentLevel,
          staminaCost: stage.consumeType === 1 ? stage.consumeAmount : null,
          timeLimit: stage.limitTime,
          goal: stage.baseCond ? textOrNull(stage.baseCond) : null,
          drops: stage.counts?.drops ?? (stage.drops || []).length
        }))
    }));

  // ---- Whole-game totals of the gacha currencies (Scarlet Crystal, two key items) ----
  // Only fixed rewards count: every source below gives a set amount, never a random roll.
  // LoginReward.DeductList is the make-up check-in cost, not a reward, so it is skipped.
  const totalTargets = [
    { id: 'crystal', type: 1, itemId: 7, name: textOrNull('Resource.1007') },
    { id: 'keyStandard', type: 2, itemId: 250001, name: textOrNull('Material.250001') },
    { id: 'keyLimited', type: 2, itemId: 250002, name: textOrNull('Material.250002') }
  ];
  const amountsOf = (list) => {
    const out = {};
    for (const reward of Array.isArray(list) ? list : list ? [list] : []) {
      const target = totalTargets.find((entry) => entry.type === reward.Type && entry.itemId === reward.ID);
      if (target) out[target.id] = (out[target.id] || 0) + (reward.Num || 0);
    }
    return out;
  };
  const hasAmount = (amounts) => Object.values(amounts).some((value) => value > 0);
  const dropRowById = new Map((tableData.Drop || []).map((row) => [row.ID, row]));
  const dropPoolRowById = new Map((tableData.DropPool || []).map((row) => [row.ID, row]));
  const stageDropAmounts = (row) => {
    const pools = (dropRowById.get(row.DropID)?.DropPoolIds || []).map((id) => dropPoolRowById.get(id)).filter((pool) => pool && pool.DropRate === 1000 && (pool.RewardPools || []).length === 1);
    return amountsOf(pools.flatMap((pool) => pool.RewardPools));
  };
  const normalizedStageById = new Map(stages.map((stage) => [stage.id, stage]));
  const stageItems = (type) =>
    (tableData.Stage || [])
      .filter((row) => row.StageType === type)
      .map((row) => {
        const stage = normalizedStageById.get(row.ID);
        return { id: `stage-${row.ID}`, name: stage?.name ?? null, sub: stage?.chapter?.name ?? null, path: stage?.path ?? null, amounts: stageDropAmounts(row) };
      })
      .filter((item) => hasAmount(item.amounts));
  const chapterNameById = new Map((tableData.StageChapter || []).map((row) => [row.ID, textOrNull(row.StageChapterName)]));
  const progressRows = (predicate) => (tableData.ProgressBox || []).filter(predicate).sort((a, b) => a.Type - b.Type || (a.Activity ?? 0) - (b.Activity ?? 0));
  const resDungeonByStage = new Map(resDungeons.flatMap((dungeon) => dungeon.stages.map((stage) => [stage.id, dungeon])));
  const totalCategories = [
    { id: 'mainStages', items: stageItems(1) },
    { id: 'storyStages', items: stageItems(6) },
    {
      id: 'resDungeons',
      placeholder: true,
      items: stageItems(7).map((item) => ({ ...item, sub: resDungeonByStage.get(Number(item.id.slice(6)))?.workingName ?? item.sub }))
    },
    {
      id: 'chapterProgress',
      items: progressRows((row) => row.Type >= 301 && row.Type < 400).map((row) => ({ id: `pb-${row.ID}`, name: chapterNameById.get(row.Type - 300) ?? null, threshold: row.Activity ?? null, unit: 'star', amounts: amountsOf(row.RewardList) }))
    },
    {
      id: 'abyss',
      items: progressRows((row) => row.Type === 1001).map((row) => ({ id: `pb-${row.ID}`, name: null, threshold: row.Activity ?? null, unit: 'star', amounts: amountsOf(row.RewardList) }))
    },
    {
      id: 'novice',
      items: [
        ...(tableData.TaskNovice || []).map((row) => ({ id: `tn-${row.ID}`, name: textOrNull(row.TaskTitle), amounts: amountsOf(row.RewardList) })),
        ...progressRows((row) => row.Type === 2).map((row) => ({ id: `pb-${row.ID}`, name: null, threshold: row.Activity ?? null, unit: 'progress', amounts: amountsOf(row.RewardList) }))
      ]
    },
    {
      id: 'achievements',
      items: (tableData.TaskAchievement || []).filter((row) => row.Open !== 0).map((row) => ({ id: `ta-${row.ID}`, name: textOrNull(row.TaskTitle), amounts: amountsOf(row.RewardList) }))
    },
    {
      id: 'affinity',
      items: [...new Set((tableData.HobbyLevel || []).map((row) => row.HeroID))].map((heroId) => {
        const hero = characterById.get(heroId);
        const rows = (tableData.HobbyLevel || []).filter((row) => row.HeroID === heroId);
        return { id: `hobby-${heroId}`, name: hero?.name ?? literal(String(heroId), String(heroId), String(heroId)), path: hero?.path ?? null, levels: rows.length, amounts: amountsOf(rows.flatMap((row) => row.RewardList || [])) };
      })
    },
    {
      id: 'noviceLogin',
      items: (tableData.LoginReward || []).filter((row) => row.Type === 2).map((row, index) => ({ id: `login-${row.ID}`, day: index + 1, amounts: amountsOf([...(row.RegularRewardList || []), ...(row.ExtraRewardList || [])]) }))
    },
    { id: 'starting', items: (tableData.PlayerInit || []).map((row) => ({ id: `init-${row.ID}`, amounts: amountsOf(row.Reward) })) }
  ]
    .map((category) => ({ ...category, items: category.items.filter((item) => hasAmount(item.amounts)) }))
    .filter((category) => category.items.length);
  const monthlyLogin = (tableData.LoginReward || []).filter((row) => row.Type === 1);
  const sdRows = (level) => (tableData.SdReward || []).filter((row) => row.Level === level && [1, 2, 3].includes(row.Type));
  const recurringTotals = [
    { id: 'dailyActivity', period: 'day', amounts: amountsOf(progressRows((row) => row.Type === 1).flatMap((row) => row.RewardList || [])) },
    { id: 'weeklyActivity', period: 'week', amounts: amountsOf(progressRows((row) => row.Type === 3).flatMap((row) => row.RewardList || [])) },
    { id: 'monthlyLogin', period: 'month', days: monthlyLogin.length, amounts: amountsOf(monthlyLogin.flatMap((row) => [...(row.RegularRewardList || []), ...(row.ExtraRewardList || [])])) },
    { id: 'deckDaily1', period: 'day', amounts: amountsOf(sdRows(1).flatMap((row) => row.Rewards || [])) },
    { id: 'deckDaily2', period: 'day', uncertain: true, amounts: amountsOf(sdRows(2).flatMap((row) => row.Rewards || [])) }
  ].filter((entry) => hasAmount(entry.amounts));
  // Shop rate: the item shop sells one standard key for 150 Scarlet Crystal.
  const keyShopRow = (tableData.ShopRefreshPool || []).find((row) => row.Reward?.ID === 250001 && row.Deduct?.Type === 1 && row.Deduct?.ID === 7);
  const resourceTotals = {
    targets: totalTargets.map(({ id, name }) => ({ id, name })),
    categories: totalCategories,
    recurring: recurringTotals,
    crystalPerKey: keyShopRow?.Deduct?.Num ?? null
  };

  // ---- Paid top-ups (Recharge / RechargeDiamond / RechargeLimit) and the unbuilt month card / pass ----
  const rechargeById = new Map((tableData.Recharge || []).map((row) => [row.ID, row]));
  const coreToCrystal = (tableData.ShopRefreshPool || []).find((row) => row.Deduct?.Type === 1 && row.Deduct?.ID === 6 && row.Reward?.Type === 1 && row.Reward?.ID === 7);
  const monthCardFunction = (tableData.Function || []).find((row) => row.ConstName === 'FunctionIdMonthCard');
  const topUp = {
    currency: textOrNull('Resource.1006'),
    currencyDescription: textOrNull('ResourceDes.1006'),
    crystal: textOrNull('Resource.1007'),
    // Shop rate for turning the paid currency into Scarlet Crystal (1 : 1 in the current data).
    coreToCrystal: coreToCrystal ? { cost: coreToCrystal.Deduct.Num, gain: coreToCrystal.Reward.Num } : null,
    crystalPerKey: keyShopRow?.Deduct?.Num ?? null,
    packs: (tableData.RechargeDiamond || [])
      .filter((row) => row.Online !== 0)
      .sort((a, b) => (a.Order ?? a.ID) - (b.Order ?? b.ID))
      .map((row) => ({
        id: row.ID,
        priceCny: rechargeById.get(row.PayID)?.China ?? row.PayID,
        priceOther: rechargeById.get(row.PayID)?.Other ?? null,
        base: row.Num ?? 0,
        firstBonus: row.FirstExtraNum ?? 0,
        bonus: row.OtherExtraNum ?? 0
      })),
    limits: (tableData.RechargeLimit || []).filter((row) => row.AgeMax !== undefined).map((row) => ({ id: row.ID, ageMin: row.AgeMin, ageMax: row.AgeMax, single: row.SingleMax ?? 0, monthly: row.MonthMax ?? 0 })),
    monthCard: {
      names: [textOrNull('UI.Function.MonthCard'), textOrNull('UI.PlayerDetail.Entry.MonthCard')].filter(Boolean),
      developed: monthCardFunction ? !/未开发/.test(monthCardFunction.Comment || '') : false
    },
    pass: { name: textOrNull('UI.Main.Passport') }
  };

  // ---- Gacha odds curves (GachaOddsHero / GachaOddsSubCard) ----
  // Each row is one pull since the last 5★: the 5★ weight (‰) for that pull.
  // A banner uses the table whose length equals its 5★ hard pity (70 / 50);
  // the consolidated rates this gives (2.14% / 3.15%) match the in-game text.
  const oddsCurve = (rows) => {
    const chances = rows.slice().sort((a, b) => a.ID - b.ID).map((row) => ((row.WeightList || []).find((w) => w.Rare === 5)?.Weight ?? 0) / 1000);
    if (!chances.length) return null;
    let survive = 1;
    let expected = 0;
    const pulls = chances.map((chance, index) => {
      const atThis = survive * chance;
      expected += (index + 1) * atThis;
      survive *= 1 - chance;
      return { pull: index + 1, chance, cumulative: 1 - survive };
    });
    const base = chances[0];
    const softStart = pulls.find((row) => row.chance > base && row.pull < pulls.length)?.pull ?? null;
    return {
      hard: pulls.length,
      base,
      softStart,
      step: softStart && softStart > 1 ? chances[softStart] - chances[softStart - 1] : null,
      expected,
      rate: expected ? 1 / expected : null,
      median: pulls.find((row) => row.cumulative >= 0.5)?.pull ?? null,
      pulls
    };
  };
  const gachaOdds = [
    { id: 'character', curve: oddsCurve(tableData.GachaOddsHero || []) },
    { id: 'tidemark', curve: oddsCurve(tableData.GachaOddsSubCard || []) }
  ]
    .filter((entry) => entry.curve)
    .map((entry) => ({ ...entry.curve, id: entry.id, banners: gachaBanners.filter((banner) => banner.pity5 === entry.curve.hard).map((banner) => ({ id: banner.id, name: banner.name })) }));

  // ---- Shops (Shop / ShopSlot / ShopRefreshPool) ----
  // Only pools reachable from a ShopSlot are on sale. RefreshCycle: 1 daily,
  // 2 weekly, 3 monthly, none = lifetime limit (matches the 每周限购 label of the
  // special shop and the "refreshes on the 1st" comment of the exchange shop).
  // The guild shop (no guild in the Function table) and the two hidden mini-game
  // shops (not shown as shop tabs) are left out.
  const skinById = new Map((tableData.Skin || []).map((row) => [row.ID, row]));
  function shopRewardRef(reward) {
    if (reward?.Type === 10) {
      const skin = skinById.get(reward.ID);
      const hero = skin ? characterById.get(skin.HeroID) : null;
      const card = skin && !hero ? tidemarks.find((tidemark) => tidemark.id === skin.HeroID) : null;
      return { num: reward.Num ?? 1, name: skin ? textOrNull(skin.SkinName) : null, path: hero?.path ?? card?.path ?? null, owner: hero?.name ?? card?.name ?? null, skin: true, id: reward.ID };
    }
    return rewardRef(reward);
  }
  const shopNames = {
    1: literal('赤晶商店', 'Cửa hàng Tinh Thể Đỏ', 'Scarlet Crystal Shop'),
    3: textOrNull('UI.Shop.Tab.Goods'),
    // The beta shop tabs read 每日补给 / 深海藏秘 / 源晶兑换.
    4: textOrNull('UI.Shop.Type.2'),
    7: textOrNull('UI.Shop.Tab.Skin'),
    11: textOrNull('UI.Shop.Tab.Furniture'),
    14: literal('源晶兑换', 'Đổi Nguyên Tinh', 'Source Crystal Exchange')
  };
  const shopNotes = {
    11: textOrNull('UI.Shop.FurnitureNotOpen')
  };
  // Daily limits the beta 每日补给 tab shows where they differ from this table:
  // advanced badges 4 (table 6), advanced materials 6 (table 9), basic badges 9 (table 3).
  const BETA_SHOP_LIMITS = {
    302: 4, 303: 4, 304: 4,
    321: 6, 322: 6, 323: 6, 324: 6, 325: 6, 326: 6,
    327: 9, 328: 9, 329: 9
  };
  const shopPoolById = new Map((tableData.ShopRefreshPool || []).map((row) => [row.ID, row]));
  const shops = (tableData.Shop || [])
    .filter((shop) => shopNames[shop.ID])
    .map((shop) => {
      const slots = (tableData.ShopSlot || []).filter((slot) => slot.ShopID === shop.ID);
      const seen = new Set();
      // A shop without slots (the skin shop) sells every pool row that names it.
      const entries = slots.length
        ? slots.flatMap((slot) => (slot.Pool || []).map((poolId) => ({ slot, row: shopPoolById.get(poolId) })))
        : (tableData.ShopRefreshPool || []).filter((row) => row.ShopID === shop.ID).map((row) => ({ slot: {}, row }));
      const items = entries
        .filter(({ row }) => row && !seen.has(row.ID) && seen.add(row.ID))
        .map(({ slot, row }) => ({
          id: row.ID,
          reward: shopRewardRef(row.Reward),
          cost: rewardRef(row.Deduct),
          // Escalating prices per purchase (only the stamina row has them).
          prices: Array.isArray(row.Param) && row.Param.length > 1 && row.Param[0] === row.Deduct?.Num ? row.Param : null,
          limit: BETA_SHOP_LIMITS[row.ID] ?? (row.PurchaseLimit > 0 ? row.PurchaseLimit : null),
          unlockLevel: slot.UnlockLevel ?? null,
          test: /测试/.test(row.Comment || '')
        }));
      return {
        id: shop.ID,
        name: shopNames[shop.ID],
        note: shopNotes[shop.ID] ?? null,
        cycle: { 1: 'day', 2: 'week', 3: 'month' }[shop.RefreshCycle] ?? 'total',
        items
      };
    });

  // ---- Player (Navigator) level (PlayerLevel) ----
  // MaxWood / MaxMonster belong to the removed base-building mode and are left out.
  const playerLevelRows = (tableData.PlayerLevel || []).slice().sort((a, b) => a.ID - b.ID);
  const playerLevel = {
    stamina: textOrNull('Resource.1008'),
    levels: playerLevelRows.map((row) => ({ level: row.ID, exp: row.UpgradeExperience > 0 ? row.UpgradeExperience : null, maxStamina: row.MaxStamina ?? null, staminaReward: row.AwardStamina ?? null })),
    totalExp: playerLevelRows.reduce((sum, row) => sum + (row.UpgradeExperience > 0 ? row.UpgradeExperience : 0), 0)
  };

  // ---- Cabin Live (舱内实况): ShipCabin / HeroState / CabinLine / TheaterScene ----
  // HeroState rows place a character in a cabin for an hour range [From, To)
  // (wrapping past midnight; 0–0 is an all-day fallback). HeroId 0 rows are the
  // shared schedule. Rows marked Review 2 or Weight 0 are disabled, and the few
  // rows with a Cond (special conditions) are left out.
  const theaterById = new Map((tableData.TheaterScene || []).map((row) => [row.ID, row]));
  const deckKey = { 1: 'UI.ShipCabin.Deck.Upper', 2: 'UI.ShipCabin.Deck.Middle', 3: 'UI.ShipCabin.Deck.Lower' };
  const cabins = (tableData.ShipCabin || [])
    .filter((row) => row.Open !== 0)
    .sort((a, b) => (a.Order ?? a.ID) - (b.Order ?? b.ID))
    .map((row) => ({
      id: row.ID,
      name: textOrNull(row.NameKey),
      plate: row.En || null,
      deck: textOrNull(deckKey[row.Deck]),
      description: theaterById.has(row.Theater) ? textOrNull(theaterById.get(row.Theater).DescKey) : null
    }));
  // Source 9 is the everyday schedule. Other sources are situational and left
  // out of the timeline: 7 night watch (a rotation, listed separately), 5/8
  // dorm residents, 6 appointments, 3/4 item recovery, 1/2 removed dispatch.
  const liveStateRows = (tableData.HeroState || []).filter((row) => row.Review !== 2 && (row.Weight ?? 0) > 0 && !row.Cond);
  const nightWatchRows = liveStateRows.filter((row) => row.Source === 7);
  const cabinStates = liveStateRows
    .filter((row) => row.Source === 9)
    .map((row) => ({
      id: row.ID,
      hero: row.HeroId || 0,
      cabin: row.Cabin || 0,
      from: row.FromHour ?? 0,
      to: row.ToHour ?? 0,
      weight: row.Weight,
      place: textOrNull(row.PlaceKey),
      doing: textOrNull(row.DoingKey)
    }))
    .filter((row) => row.doing);
  const cabinLines = (tableData.CabinLine || [])
    .filter((row) => row.Review !== 2 && (row.Weight ?? 1) > 0)
    .map((row) => ({ id: row.ID, hero: row.HeroId || 0, cabin: row.Cabin || 0, period: row.Period || 0, text: textOrNull(row.TextKey) }))
    .filter((row) => row.text);
  const statedHeroes = new Set(cabinStates.map((row) => row.hero).filter(Boolean));
  const cabinLive = {
    title: textOrNull('UI.ShipCabin.Title'),
    labels: {
      offShip: textOrNull('UI.ShipCabin.Crew.OffShip'),
      day: textOrNull('UI.ShipCabin.Period.Morning'),
      night: textOrNull('UI.ShipCabin.Period.Evening')
    },
    cabins,
    states: cabinStates,
    nightWatch: nightWatchRows.length
      ? {
          from: nightWatchRows[0].FromHour,
          to: nightWatchRows[0].ToHour,
          cabin: nightWatchRows[0].Cabin,
          doing: textOrNull(nightWatchRows[0].DoingKey),
          heroes: [...new Set(nightWatchRows.map((row) => row.HeroId).filter(Boolean))]
        }
      : null,
    lines: cabinLines,
    heroes: characters
      .filter((hero) => hero.name && (statedHeroes.has(hero.id) || cabinLines.some((line) => line.hero === hero.id) || hero.unitId))
      .map((hero) => ({ id: hero.id, name: hero.name, path: hero.path, own: statedHeroes.has(hero.id) }))
  };

  // ---- Phone (通讯): chat items, gifts and preferences, birthdays, letters, Tidemark openers ----
  // Gifts are Goods with ItemType 11; RestoreNum is the bond they give (liked
  // gifts and birthdays ×2, per UI.PhoneChat). Hero.GiftPreference lists the
  // liked gifts; Hero.Birthday is "month.day". Chat items are ItemType 10.
  const goodsRows = tableData.Goods || [];
  const giftRows = goodsRows.filter((row) => row.ItemType === 11).sort((a, b) => (a.RareLevel ?? 0) - (b.RareLevel ?? 0) || a.ID - b.ID);
  const heroRowsForPhone = (tableData.Hero || []).filter((row) => characterById.has(row.ID));
  const parseBirthday = (value) => {
    const [month, day] = String(value ?? '').split('.').map(Number);
    return month >= 1 && month <= 12 && day >= 1 && day <= 31 ? { month, day } : null;
  };
  const phone = {
    items: goodsRows
      .filter((row) => row.ItemType === 10)
      .map((row) => ({ id: row.ID, ...rewardRef({ ID: row.ID, Type: 2, Num: 1 }), description: textOrNull(row.StringDesID) })),
    gifts: giftRows.map((row) => ({
      id: row.ID,
      ...rewardRef({ ID: row.ID, Type: 2, Num: 1 }),
      rare: row.RareLevel ?? null,
      bond: row.RestoreNum ?? null,
      likedBy: heroRowsForPhone.filter((hero) => (hero.GiftPreference || []).includes(row.ID)).map((hero) => hero.ID)
    })),
    heroes: heroRowsForPhone.map((row) => {
      const hero = characterById.get(row.ID);
      return { id: row.ID, name: hero.name, path: hero.path, birthday: parseBirthday(row.Birthday) || archivedBirthday(row.ID), liked: row.GiftPreference || [] };
    }),
    reactionEvents: (tableData.PlayEvent || []).filter((row) => row.Enabled).map((row) => ({ id: row.ID, param: row.Param ?? null })),
    reactionGeneric: (tableData.PlayEventLine || [])
      .filter((row) => row.Review !== 2 && row.ID < 10000 && zhMap.has(row.TextKey))
      .map((row) => ({ event: row.Event, text: textOrNull(row.TextKey) })),
    letterDays: [...new Set((tableData.LetterTemplate || []).map((row) => row.Day).filter((day) => day > 0))].sort((a, b) => a - b),
    tidemarks: tidemarks
      .map((card) => {
        const open = textOrNull(`UI.PhoneChat.SubCardOpen.${card.id}`);
        if (!open) return null;
        const hero = characterById.get(card.heroId);
        return {
          id: card.id,
          name: card.name,
          path: card.path,
          hero: hero ? { id: hero.id, name: hero.name, path: hero.path } : null,
          open,
          topics: [1, 2, 3].map((n) => textOrNull(`UI.PhoneChat.SubCardTopic.${card.id}.${n}`)).filter(Boolean)
        };
      })
      .filter(Boolean)
  };


  // ---- Customization: player avatars (HeadIcon) and home-screen backgrounds (BoardBg) ----
  // HeadIcon.EventType: 0 owned by default, 11 own the character (Cond1 = hero),
  // 1016 own the outfit (Cond1 = skin), 4 affinity level Num with hero Cond1,
  // 5 own item Cond1. Rows the textmap cannot name (outfits and items with no
  // string yet) are left out; affinity avatars are named after their hero.
  const heroByBase = new Map(characters.filter((hero) => hero.dataName).map((hero) => [splashBase(hero.dataName), hero]));
  const skinRowById = new Map((tableData.Skin || []).map((row) => [row.ID, row]));
  const heroBrief = (hero) => (hero ? { id: hero.id, name: hero.name, path: hero.path, card: hero.assets?.cardSrc ?? null } : null);
  // Avatar thumbnails: a face crop of the character card (/cards), of the
  // character's tidemark card for outfit avatars (each outfit is the
  // tidemark's look: Skin Comment 「…副卡1」), and of the Affinity CG for memory
  // avatars. The face box of every such image is measured (card-focus.json →
  // avatarFaces) so the page can zoom them all to the same head size.
  const avatarFaces = (() => {
    try {
      return readJson(path.join(ROOT, 'data', 'assets', 'card-focus.json')).avatarFaces ?? {};
    } catch {
      return {};
    }
  })();
  const CARD_AR = 800 / 600;
  function avatarCrop(kind, hero) {
    const assets = hero?.assets;
    if (!assets) return null;
    const face = (group) => avatarFaces[group]?.[assets.base] ?? null;
    // scripts/assets/avatar-crops.py bakes every face box into a small square that
    // already frames the face (60% wide, 60% down); use it whenever it is there.
    const baked = (group) => {
      if (!face(group)) return null;
      const file = `cards/avatar/${group}-${assets.base}.webp`;
      return fs.existsSync(path.join(ROOT, 'static', file)) ? { src: `/${file}`, cx: 0.5, cy: 0.6, s: 0.6, ar: 1 } : null;
    };
    if (kind !== 'outfit' && kind !== 'affinity' && baked('card')) return baked('card');
    if (kind === 'outfit' && baked('tidemarkCard')) return baked('tidemarkCard');
    if (kind === 'affinity' && baked('favorCg')) return baked('favorCg');
    if (kind === 'outfit') {
      const focus = face('tidemarkCard');
      if (!focus) return null;
      return assets.subCardSrc ? { src: assets.subCardSrc, ...focus, ar: CARD_AR } : null;
    }
    if (kind === 'affinity') {
      const focus = face('favorCg');
      const cg = assets.favorCg;
      return cg?.src && focus ? { src: cg.src, ...focus, ar: cg.h / cg.w } : null;
    }
    const focus = face('card');
    return assets.cardSrc && focus ? { src: assets.cardSrc, ...focus, ar: CARD_AR } : null;
  }
  const avatarKinds = { 0: 'default', 11: 'character', 1016: 'outfit', 4: 'affinity', 5: 'item' };
  const avatars = (tableData.HeadIcon || [])
    .map((row) => {
      const kind = avatarKinds[row.EventType];
      if (!kind) return null;
      const iconBase = /^Role_List2_([A-Za-z0-9-]+?)(?:Sub1|Favor)?_1$/.exec(row.Icon || '')?.[1] ?? null;
      const favorBase = /^Role_List2_Favor([A-Za-z0-9-]+)_1$/.exec(row.Icon || '')?.[1] ?? null;
      let hero = null;
      let skin = null;
      if (kind === 'character' || kind === 'affinity') hero = characterById.get(row.Cond1) ?? null;
      if (kind === 'outfit') {
        const skinRow = skinRowById.get(row.Cond1);
        skin = skinRow ? textOrNull(skinRow.SkinName) : null;
        hero = skinRow ? characterById.get(skinRow.HeroID) ?? null : null;
      }
      if (kind === 'default') hero = heroByBase.get(favorBase ?? iconBase) ?? null;
      const name = textOrNull(row.Name);
      if (!name && kind !== 'affinity' && !(kind === 'default' && hero)) return null;
      if (kind === 'outfit' && !skin) return null;
      if (kind === 'item') return null;
      return { id: row.ID, kind, name, hero: heroBrief(hero), skin, level: kind === 'affinity' ? row.Num ?? null : null, crop: avatarCrop(kind, hero) };
    })
    .filter(Boolean);
  const customization = {
    avatars,
    backgrounds: (tableData.BoardBg || [])
      .slice()
      .sort((a, b) => (a.Sort ?? 0) - (b.Sort ?? 0))
      .map((row) => ({
        id: row.ID,
        name: textOrNull(row.Name),
        description: textOrNull(row.Des),
        music: textOrNull(row.BgmName),
        animated: Boolean(row.Spine || row.Video),
        unlock: row.UnlockType ? { type: row.UnlockType, param: row.UnlockParam ?? null } : null
      }))
  };

  // ---- Equipment system: qualities, sub-attribute pool, enhancement, recommendations ----
  // Equip* tables. Attribute ids follow EquipSubAttr (1 ATK, 2 DEF, 3 HP, 4 hit, …,
  // 16 ATK%, 17 DEF%, 18 HP%, 19 healing, 20 healing received); 14/15 have no name source.
  const pairList = (value) =>
    String(value || '')
      .split('|')
      .map((part) => part.split(',').map(Number))
      .filter((pair) => pair.length === 2 && pair.every(Number.isFinite));
  const equipExpRows = tableData.EquipExp || [];
  const equipSystem = {
    rules: textOrNull('UI.Equip.EnhanceRule2'),
    qualities: (tableData.EquipQuality || [])
      .slice()
      .sort((a, b) => a.ID - b.ID)
      .map((row) => {
        const steps = equipExpRows.filter((exp) => exp.Rare === row.ID).sort((a, b) => a.Level - b.Level);
        const pieces = equipRows.filter((equip) => equip.Rare === row.ID);
        return {
          rare: row.ID,
          star: pieces[0]?.Star ?? row.ID - 1,
          color: textOrNull(`UI.Equip.Rare.${row.ID}`),
          maxLevel: pieces.length ? Math.max(...pieces.map((equip) => equip.MaxLevel ?? 0)) : steps.length,
          baseExp: pieces[0]?.BaseExp ?? null,
          subInit: { min: row.SubInitMin, max: row.SubInitMax, weights: pairList(row.SubInitWeights) },
          // Sub-attribute values scale by this permille for the quality.
          subRatio: row.SubRatio,
          mainRand: { min: row.MainRandMin, max: row.MainRandMax },
          expSteps: steps.map((exp) => exp.RequireExp),
          totalExp: steps.reduce((sum, exp) => sum + (exp.RequireExp ?? 0), 0)
        };
      }),
    // Roll spread for sub-attribute upgrades: [permille, weight].
    subFloat: pairList((tableData.EquipQuality || [])[0]?.SubFloat),
    subAttrs: (() => {
      const rows = tableData.EquipSubAttr || [];
      const totalWeight = rows.reduce((sum, row) => sum + (row.Weight ?? 0), 0);
      return rows.map((row) => ({ type: row.ID, value: row.SubMax, weight: row.Weight, share: totalWeight ? row.Weight / totalWeight : null }));
    })(),
    // Every main stat a slot can roll (union of Equip.MainAttrs per Position, table order kept),
    // with +0 and max-level values per quality from EquipAttr (same formula as the detail page).
    mainPool: (() => {
      const byPosition = new Map();
      for (const equip of equipRows) {
        const list = byPosition.get(equip.Position) ?? [];
        for (const type of equip.MainAttrs || []) if (!list.includes(type)) list.push(type);
        byPosition.set(equip.Position, list);
      }
      const maxLevelByRare = new Map();
      for (const equip of equipRows) maxLevelByRare.set(equip.Rare, Math.max(maxLevelByRare.get(equip.Rare) ?? 0, equip.MaxLevel ?? 0));
      return {
        positions: [...byPosition.entries()].sort((a, b) => a[0] - b[0]).map(([position, types]) => ({ position, types })),
        values: equipAttrRows.map((row) => {
          const perLevel = (row.MainGrowMil ?? 0) / 1000 + (row.MainGrow ?? 0);
          const maxLevel = maxLevelByRare.get(row.Rare) ?? 0;
          return { rare: row.Rare, type: row.AttrType, base: row.MainBase, max: Math.round((row.MainBase + perLevel * maxLevel) * 10) / 10, maxLevel };
        })
      };
    })(),
    materials: (tableData.EquipMaterial || [])
      .slice()
      .sort((a, b) => (a.Sort ?? 0) - (b.Sort ?? 0))
      .map((row) => ({ ...rewardRef({ ID: row.ID, Type: 2, Num: 1 }), exp: row.Exp })),
    recommend: (() => {
      const row = (tableData.EquipRecommend || [])[0];
      if (!row) return null;
      const slots = { MainHeadwear: 8, MainNeck: 9, MainTop: 10, MainBottom: 11, MainLegwear: 12, MainShoes: 13 };
      return {
        title: textOrNull('UI.Equip.SystemRec'),
        main: Object.entries(slots).map(([field, position]) => ({ position, types: row[field] || [] })),
        sub: row.SubAttrs || [],
        suits: (row.Suits || []).map((id, index) => ({
          id,
          pieces: (row.SuitPieces || [])[index] ?? null,
          name: textOrNull(suitById.get(id)?.Name),
          path: equipment.find((equip) => equip.suit?.id === id)?.path ?? null
        }))
      };
    })()
  };

  // ---- Guides: every tutorial line and in-game explanation of terms/mechanics, grouped ----
  // Sources are TextMap keys only (Guide.Tip.*, Tips_*, Buff*, AbyssBuff*, UI.* hints and
  // mode rules). Group titles are site-written (literal) because the game has none.
  const guideTipKeys = [...zhMap.keys()].filter((key) => /^Guide\.Tip\.\d+\.\d+$/.test(key));
  const guideTipOrder = (key) => key.split('.').slice(2).map(Number);
  const tipsFor = (ids) =>
    guideTipKeys
      .filter((key) => ids.includes(Number(key.split('.')[2])))
      .sort((a, b) => {
        const [ga, la] = guideTipOrder(a);
        const [gb, lb] = guideTipOrder(b);
        return ga - gb || la - lb;
      });
  const lines = (keys) => keys.map((key) => ({ title: null, text: textOrNull(key) })).filter((line) => line.text);
  const named = (pairs) => pairs.map(([titleKey, textKey]) => ({ title: typeof titleKey === 'string' ? textOrNull(titleKey) : titleKey, text: textOrNull(textKey) })).filter((line) => line.text);
  const group = (id, title, items) => ({ id, title, items });
  const tdKey = (key) => `UI.TDGame.${key}`;
  const guides = [
    {
      id: 'tutorial',
      title: literal('新手引导', 'Hướng dẫn tân thủ', 'Beginner Tutorial'),
      groups: [
        group('battle', literal('战斗基础', 'Chiến đấu cơ bản', 'Battle Basics'), lines([...tipsFor([2001, 2005]), 'UltimateHitAllTip', ...tipsFor([5002])])),
        group('build', literal('建造与派遣', 'Xây dựng & phân công', 'Building & Assignments'), lines([...tipsFor([3011, 3015, 3020, 3025]), 'Tips_Mechant', 'Tips_MechantFood', 'Tips_MechanMedic'])),
        group('craft', literal('制造与收取资源', 'Chế tạo & thu tài nguyên', 'Crafting & Collecting'), lines([...tipsFor([3050, 3055, 3065]), 'Tips_Food', 'Tips_Medic'])),
        group('comms', literal('通讯器', 'Máy Liên Lạc', 'Communicator'), lines(tipsFor([3070]))),
        group('recruit', literal('招募与编队', 'Chiêu mộ & đội hình', 'Recruitment & Team'), lines(tipsFor([4001, 4010]))),
        group('shop', literal('商店与商人', 'Cửa hàng & thương nhân', 'Shop & Merchant'), lines(tipsFor([4004]))),
        group('tidemark', literal('汐痕', 'Vết Triều', 'Tidemarks'), lines(tipsFor([4005]))),
        group('farm', literal('农场', 'Nông trại', 'Farm'), lines(tipsFor([4020, 4021, 4022]))),
        group('growth', literal('升级与深海 BOSS', 'Nâng cấp & BOSS biển sâu', 'Leveling & Deep-Sea BOSS'), lines(tipsFor([5001, 5005])))
      ]
    },
    {
      id: 'mechanics',
      title: literal('术语与机制', 'Thuật ngữ & cơ chế', 'Terms & Mechanics'),
      groups: [
        group('status', literal('状态效果', 'Hiệu ứng trạng thái', 'Status Effects'), named([['BuffName.3001', 'BuffDes.3001'], ['BuffName.6012', 'BuffDes.6012']])),
        group('abyss', literal('深渊支援效果', 'Hỗ trợ Vực Thẳm', 'Abyss Support Effects'), named([90001, 90002, 90003, 90004, 90005, 90006, 90007].map((id) => [`AbyssBuffName.${id}`, `AbyssBuffDes.${id}`]))),
        group('growth', literal('角色成长', 'Phát triển nhân vật', 'Character Growth'), lines(['UI.HeroWarehouse.Growth.CapHint', 'UI.HeroWarehouse.Likability.Hint', 'UI.DoubleFavorabilityTip', 'UI.HeroWarehouse.SubCard.EmptyHint', 'UI.HeroWarehouse.SubCard.StoryHint'])),
        group('equip', literal('装备强化', 'Cường hóa trang bị', 'Equipment Enhancement'), lines(['UI.Equip.EnhanceRule2', 'UI.Equip.HintOverflow', 'UI.Equip.RecRule']))
      ]
    },
    {
      id: 'modes',
      title: literal('玩法规则', 'Luật chế độ chơi', 'Mode Rules'),
      groups: [
        group('deck', literal('甲板卡牌塔防', 'Thẻ Bài Boong Tàu', 'Deck Defense'), lines(['UI.SDeck.ActIntro', 'UI.SDeck.Rules', 'UI.SDeck.StormRules'])),
        group('expedition', literal('环球远征', 'Viễn Chinh Vòng Quanh Thế Giới', 'Round-the-World Expedition'), lines(['ActRules', 'LevelRules', 'Tip', 'EndTip', 'Tut9', 'Tut10'].map(tdKey))),
        group('expeditionGuide', literal('远征新手引导（皮皮）', 'Hướng dẫn Viễn Chinh (Piece)', 'Expedition Tutorial (Piece)'), lines(['Guide01', 'Guide02', 'Guide03', 'Guide04', 'Guide05', 'Guide06', 'Guide07', 'Guide08', 'Guide10', 'Guide11', 'Guide12', 'Guide13'].map(tdKey))),
        group(
          'expeditionEnemies',
          literal('远征敌人机制', 'Cơ chế kẻ địch Viễn Chinh', 'Expedition Enemy Mechanics'),
          named([
            ['MonNormal', 'MechNormal'],
            ['MonFast', 'MechFast'],
            ['MonBig', 'MechBig'],
            ['MonBoss', 'MechBoss'],
            ['MonStealth', 'MechStealth'],
            ['MonFrost', 'MechFrost'],
            ['MonHeavy', 'MechHeavy'],
            [literal('幽灵骑士', 'Kỵ Sĩ U Linh', 'Ghost Knight'), 'MechKnight'],
            [literal('医疗兵', 'Lính Quân Y', 'Field Medic'), 'MechMedic2'],
            [literal('红兔子玩偶', 'Búp Bê Thỏ Đỏ', 'Red Rabbit Doll'), 'MechRedRabbit'],
            [literal('蓝兔子玩偶', 'Búp Bê Thỏ Xanh', 'Blue Rabbit Doll'), 'MechBlueRabbit']
          ].map(([title, text]) => [typeof title === 'string' ? tdKey(title) : title, tdKey(text)]))
        ),
        group('loan', literal('以贷养贷 · 金币银行', 'Vay Nợ Đảo Nợ · Ngân Hàng Vàng', 'Borrow to Repay · Gold Bank'), lines(['LoanRule', 'LoanRule2', 'LoanOverdueLine', 'LoanOverdueLine2', 'LoanSevereLine', 'LoanSevereLine2'].map(tdKey))),
        group('goose', literal('皮皮的积木计划', 'Kế Hoạch Ghép Khối Của Piece', "Piece's Block Project"), lines(['UI.GooseGame.ActIntro', 'UI.GooseGame.ActRules', 'UI.GooseGame.StartTip'])),
        group('kitchen', literal('莱蒙的美食店', 'Tiệm Ăn Của Laimont', "Laimont's Kitchen"), lines(['UI.LemonKitchen.ActIntro', 'UI.LemonKitchen.ActRules', 'UI.LemonKitchen.CounterTip2', 'UI.LemonKitchen.BakeHint', 'UI.LemonKitchen.FryHint3', 'UI.LemonKitchen.BuildTip2', 'UI.LemonKitchen.DrinkTip2']))
      ]
    },
    {
      id: 'loading',
      title: literal('加载提示', 'Mẹo màn hình chờ', 'Loading Tips'),
      groups: [group('loading', literal('世界小知识', 'Chuyện lặt vặt về thế giới', 'World Trivia'), lines([...zhMap.keys()].filter((key) => key.startsWith('UI.Loading.Tip.')).sort()))]
    }
  ].map((category) => ({ ...category, groups: category.groups.filter((entry) => entry.items.length) }));

  const systems = { achievements: achievementTypes, tasks, gacha: gachaBanners, abyss, life, sdeck, expedition, lemonKitchen, blockGame, resDungeons, resourceTotals, topUp, gachaOdds, shops, playerLevel, cabinLive, phone, customization, equipment: equipSystem, guides };

  const emptyTables = tableIndex.filter((table) => table.empty).map((table) => table.name);
  const meta = {
    generatedAt: new Date().toISOString(),
    generator: 'scripts/build-data.mjs',
    sourceVerification: verifiedSources,
    counts: {
      tables: tableIndex.length,
      tableRecords: totalRecords,
      characters: characters.length,
      tidemarks: tidemarks.length,
      skills: skills.length,
      equipment: equipment.length,
      items: items.length,
      sourceItems: sourceItems.length,
      enemies: enemies.length,
      buffs: buffs.length,
      drops: drops.length,
      recipes: recipes.length,
      recipesOnly: recipeEntities.length,
      compose: composeEntities.length,
      story: storyEntries.length,
      stages: stages.length,
      searchDocs: searchDocs.length,
      splashFiles: splashFiles.size
    },
    localization: {
      zhRawKeys: zhRawKeyCount,
      zhUniqueTrimmedKeys: new Set([...zhMap.keys()].map((key) => key.trim())).size,
      zhWhitespaceKeys: [...zhMap.keys()].filter((key) => key !== key.trim()).length,
      languageRegistry: {
        source: languageRegistry?.source ?? null,
        generatedAt: languageRegistry?.generatedAt ?? null,
        configuredTargetLanguages:
          languageRegistry?.project?.counts?.configuredTargetLanguages ?? localeSources.size,
        selectableTargetLanguages:
          languageRegistry?.project?.counts?.selectableTargetLanguages ?? localeSources.size
      },
      downloaded: Object.fromEntries(
        [...localeSources].map(([locale, entry]) => [locale, entry.stats])
      ),
      vi: {
        ...xliff.stats,
        usableKeys: viMap.size,
        translatedKeys: viMap.size,
        missingKeys: Math.max(0, zhMap.size - viMap.size),
        unmatchedKeys: Math.max(0, zhMap.size - xliff.stats.matchedKeys),
        crowdinUsableKeys: crowdinVi.size,
        secondaryTextKeys: secondaryViText.byText.size,
        secondaryAmbiguousTexts: secondaryViText.ambiguous.length,
        reuseCrowdinTexts: crowdinViText.byText.size,
        reuseCrowdinAmbiguousTexts: crowdinViText.ambiguous,
        sourceCounts: viSourceCounts,
        corrections: {
          total: [...viCorrectionCounts.values()].reduce((sum, count) => sum + count, 0),
          byPair: Object.fromEntries(viCorrectionCounts),
          rules: VI_CORRECTIONS
        },
        directItemTranslations: secondaryViByItem.size,
        enSourceCounts: Object.fromEntries(
          [...enSourceByKey.values()].reduce((entries, source) => {
            entries.set(source, (entries.get(source) ?? 0) + 1);
            return entries;
          }, new Map())
        )
      }
    },
    emptyTables,
    warnings: [
      `${viMap.size} of ${zhMap.size} TextMap keys have a Vietnamese value (Crowdin: ${viSourceCounts.crowdin ?? 0}, secondary: ${viSourceCounts.secondary ?? 0}, reused exact text: ${(viSourceCounts['reuse-crowdin'] ?? 0) + (viSourceCounts['reuse-secondary'] ?? 0) + (viSourceCounts['reuse-legacy'] ?? 0)}, legacy VI TextMap: ${viSourceCounts['legacy-dist-v30'] ?? 0}). Missing VI text falls back to Chinese and is marked.`,
      `${xliff.stats.contextKeys} XLIFF context keys not present in TextMap were quarantined.`,
      `${xliff.stats.conflicts} conflicting TextMap keys were excluded from VI import.`,
      `${zhMap.size - new Set([...zhMap.keys()].map((key) => key.trim())).size} TextMap keys collide after whitespace trimming.`,
      `${splashFiles.size} splash assets are public R2 URLs from data/assets/splash-registry.json (built by scripts/assets/r2-index.mjs); missing slots fall back to a placeholder.`,
      `${emptyTables.length} source tables are empty: ${emptyTables.join(', ')}.`
    ],
    modules: [
      { key: 'characters', label: 'Characters', count: characters.length, href: '/characters' },
      { key: 'tidemarks', label: 'Tidemarks', count: tidemarks.length, href: '/tidemarks' },
      { key: 'skills', label: 'Skills', count: skills.length, href: '/skills' },
      { key: 'equipment', label: 'Weapons / Equipment', count: equipment.length, href: '/equipment' },
      { key: 'items', label: 'Items / Materials', count: items.length + sourceItems.length, href: '/items' },
      { key: 'enemies', label: 'Enemies', count: enemies.length, href: '/enemies' },
      { key: 'drops', label: 'Drops', count: drops.length, href: '/drops' },
      { key: 'recipes', label: 'Recipes', count: recipes.length, href: '/recipes' },
      { key: 'story', label: 'Story / Lore', count: storyEntries.length, href: '/story' },
      { key: 'search', label: 'Search', count: searchDocs.length, href: '/search' }
    ]
  };

  console.log('Writing normalized data...');
  const sizes = {};
  sizes['meta.json'] = writeJson('meta.json', meta);
  sizes['tables-index.json'] = writeJson('tables-index.json', tableIndex);
  sizes['characters.json'] = writeJson('characters.json', characters);
  sizes['tidemarks.json'] = writeJson('tidemarks.json', tidemarks);
  sizes['upcoming.json'] = writeJson('upcoming.json', upcoming);
  sizes['skills.json'] = writeJson('skills.json', skills);
  sizes['equipment.json'] = writeJson('equipment.json', equipment);
  // Phone items (Goods/Useable) name the chatting character at runtime through {0};
  // outside the game there is no character, so show a generic noun instead.
  const fillCharacterSlot = (text, lang) => {
    const noun = lang === 'zh' ? '角色' : lang === 'vi' ? 'nhân vật' : 'the character';
    return text.replace(/^\{0\}/, noun[0].toUpperCase() + noun.slice(1)).replaceAll('{0}', noun);
  };
  const fillSlots = (value, lang) => {
    if (typeof value === 'string') return value.includes('{0}') ? fillCharacterSlot(value, /[\u4e00-\u9fff]/.test(value) ? 'zh' : lang) : value;
    if (Array.isArray(value)) return value.map((entry) => fillSlots(entry, lang));
    if (!value || typeof value !== 'object') return value;
    for (const [field, child] of Object.entries(value)) {
      if (field === 'raw' || field === 'provenance') continue;
      value[field] = fillSlots(child, /^vi|Vi$/.test(field) ? 'vi' : /^en|En$/.test(field) ? 'en' : lang);
    }
    return value;
  };
  for (const item of items) if (item.type === 'Useable') fillSlots(item, 'en');
  for (const item of sourceItems) if (String(item.description?.key ?? '').startsWith('UseableDes.')) fillSlots(item, 'en');
  sizes['items.json'] = writeJson('items.json', items);
  sizes['source-items.json'] = writeJson('source-items.json', sourceItems);
  sizes['enemies.json'] = writeJson('enemies.json', enemies);
  sizes['buffs.json'] = writeJson('buffs.json', buffs);
  sizes['drops.json'] = writeJson('drops.json', drops);
  sizes['recipes.json'] = writeJson('recipes.json', recipes);
  sizes['stages.json'] = writeJson('stages.json', stages);
  sizes['story.json'] = writeJson('story.json', storyEntries);
  sizes['systems.json'] = writeJson('systems.json', systems);
  sizes['search-index.json'] = writeJson('search-index.json', searchDocs);
  sizes['localization.json'] = writeJson('localization.json', {
    stats: meta.localization,
    vi: Object.fromEntries(viMap),
    viSources: Object.fromEntries(viSourceByKey),
    en: Object.fromEntries(enMap),
    enSources: Object.fromEntries(enSourceByKey),
    languages: {
      registry: languageRegistry
        ? {
            source: languageRegistry.source,
            generatedAt: languageRegistry.generatedAt,
            counts: languageRegistry.project?.counts ?? null,
            targets: (languageRegistry.project?.targetLanguages ?? []).map((entry) => ({
              crowdinId: entry.crowdinId,
              websiteLocale: entry.websiteLocale,
              nativeName: entry.nativeName,
              translationReady: entry.translationReady,
              selectable: entry.selectable
            }))
          }
        : null,
      downloaded: Object.fromEntries(
        [...localeSources].map(([locale, entry]) => [
          locale,
          { crowdinId: entry.crowdinId, stats: entry.stats }
        ])
      )
    },
    corrections: {
      total: [...viCorrectionCounts.values()].reduce((sum, count) => sum + count, 0),
      byPair: Object.fromEntries(viCorrectionCounts),
      rules: VI_CORRECTIONS
    },
    secondary: {
      viRows: secondaryViRows.length,
      enRows: secondaryEnRows.length,
      itemTranslations: secondaryViByItem.size,
      ambiguousViTexts: secondaryViText.ambiguous.length,
      ambiguousEnTexts: secondaryEnText.ambiguous.length
    }
  });

  console.log('\nBuild complete.');
  console.log(`Tables: ${meta.counts.tables} | records: ${meta.counts.tableRecords}`);
  console.log(`Characters: ${characters.length} | skills: ${skills.length} | equipment: ${equipment.length}`);
  console.log(`Item DB: ${items.length} | source items: ${sourceItems.length} | enemies: ${enemies.length}`);
  console.log(`Drops: ${drops.length} | recipes: ${recipes.length} | stages: ${stages.length} | story: ${storyEntries.length} | search: ${searchDocs.length}`);
  console.log(`VI usable keys: ${viMap.size}/${zhMap.size} (Crowdin: ${viSourceCounts.crowdin ?? 0}; secondary: ${viSourceCounts.secondary ?? 0}; reused: ${(viSourceCounts['reuse-crowdin'] ?? 0) + (viSourceCounts['reuse-legacy'] ?? 0)}; legacy: ${viSourceCounts['legacy-dist-v30'] ?? 0})`);
  console.log(`Wrote ${Object.keys(sizes).length} files to data/normalized (${(Object.values(sizes).reduce((a, b) => a + b, 0) / 1024 / 1024).toFixed(2)} MB).`);
}

main();
