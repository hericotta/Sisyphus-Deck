#!/usr/bin/env node
/**
 * Generates review candidates for mechanical narrative name fixes.
 *
 * This script NEVER writes to a translation file or to Crowdin. It reads the
 * source TextMap and the normalized localization layer and writes
 * data/localization/narrative-fix-candidates.json with one record per string:
 *   { key, locale, rule, before, after, zh }
 * A human must review a candidate before it is applied through the authorized
 * Crowdin workflow.
 *
 * Only unambiguous, context-free name corrections are included. Still excluded:
 * `Scorpion` (the character Paracel vs the scorpion creature/item),
 * `Wylenbeta` (needs a manual rewrite, not a word swap) and the `灾祸` EN
 * variants `scourge`/`disaster` (common nouns; contextual review).
 * `pilot` is included because the owner decided `Navigator`, but each record
 * still needs a human check for the common-noun sense.
 *
 * Usage: node scripts/localization/narrative-fix-candidates.mjs
 */
import fs from 'node:fs';
import path from 'node:path';

const ROOT = process.cwd();
const readJson = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));

const NARRATIVE_FAMILIES = [
  'AvgSummary', 'AvgTitle', 'CabinLine', 'PlayEventLine', 'CrewReply', 'CrewLine',
  'HeroStory', 'TouchLine', 'VoiceDes', 'VoiceName', 'HobbyStoryTitle',
  'StageName', 'StageDes', 'Material', 'MaterialDes', 'SubCardinfo', 'SubCardDes',
  'EquipName', 'EquipDes', 'SkinName', 'SkinDes', 'HeadDes', 'Buildings',
  'Blueprintname', 'BlueprintDes', 'BreakSting', 'Resource', 'ResourceDes',
  'Expitem', 'ExpitemDes', 'Gacha', 'Guide', 'HeroDes', 'HeroWarehouse',
  'MonsterCription', 'Monstername'
];

// rule id -> { locale, pattern, replacement, why }
const RULES = {
  'FIX-EN-MEOW': {
    locale: 'en',
    pattern: /\bMomo\b/g,
    replacement: 'Meow',
    why: 'Piece\'s meow; Momo is a forbidden variant (all 33 narrative hits are CabinLine/PlayEventLine/VoiceDes/SkinDes/SubCardDes/BreakSting 3003xxx lines)'
  },
  'FIX-EN-SHADOW': {
    locale: 'en',
    pattern: /\bGrugged Mod\b/g,
    replacement: 'Shadow of Terror',
    why: 'monster 骇影喵; owner decision 2026-12-14 (`Shadowcat` was superseded)'
  },
  'FIX-EN-NAVIGATOR': {
    locale: 'en',
    pattern: /\b[Pp]ilots?\b/g,
    replacement: (match) => (match.endsWith('s') ? 'Navigators' : 'Navigator'),
    why: 'player role 领航者; owner decision 2026-12-14. Review each record: pilot can be a common noun'
  },
  'FIX-EN-SHIP': {
    locale: 'en',
    pattern: /\b(Siphus|Sivers|Sievers|Sisyvers|Sissiphus)\b/g,
    replacement: 'Sisyphus',
    why: 'ship 西西弗斯号; one canonical ship name'
  },
  'FIX-EN-SEVERIN': {
    locale: 'en',
    pattern: /\b(?:West(?:ern)?\s+)?(?:Sevillein|Sevillin|Sevilin|Sicvelin|Sivelin|Siverin|Svilin|Velin)\b(?!\s+White Tower)/g,
    replacement: 'Severin',
    why: 'character 西维林; owner decision 2026-12-14. Tower `Velin White Tower` is excluded by lookahead'
  },
  'FIX-EN-OPRAY': {
    locale: 'en',
    pattern: /\bOpule\b/g,
    replacement: 'Opray',
    why: 'character 奥普雷; owner decision 2026-12-14'
  },
  'FIX-EN-ANTHONY': {
    locale: 'en',
    pattern: /\bAndoni\b/g,
    replacement: 'Anthony',
    why: 'character 安多尼; owner decision 2026-12-14'
  },
  'FIX-EN-HEMING': {
    locale: 'en',
    pattern: /\bMiniter\b/g,
    replacement: 'Heming',
    why: 'character 海冥; owner decision 2026-12-14'
  },
  'FIX-EN-ERSELUN': {
    locale: 'en',
    pattern: /\bEsailun\b/g,
    replacement: 'Erselun',
    why: 'proper name 厄赛仑; owner decision 2026-12-14'
  },
  'FIX-VI-VELEN': {
    locale: 'vi',
    pattern: /\bViren\b/g,
    replacement: 'Velen',
    why: 'tower 维伦白塔; owner decision 2026-12-14'
  },
  'FIX-VI-ZEROALIGNMENT': {
    locale: 'vi',
    pattern: /\bQiling\b/g,
    replacement: 'Zero-Alignment',
    why: 'company 齐零科技; owner decision 2026-12-14'
  },
  'FIX-VI-SHIP': {
    locale: 'vi',
    pattern: /\bSisyphos\b/g,
    replacement: 'Sisyphus',
    why: 'ship 西西弗斯号; typo variant of the canonical name'
  },
  'FIX-VI-REDTIDE': {
    locale: 'vi',
    pattern: /(?<![\p{L}\p{N}])triều đỏ(?![\p{L}\p{N}])/gu,
    replacement: 'Thủy Triều Đỏ',
    why: 'faction/event 赤潮; owner decision 2026-12-14'
  },
  'FIX-VI-SHADOW': {
    locale: 'vi',
    pattern: /\b(?:Hài Ảnh Miêu|Miêu Cua)\b/g,
    replacement: 'Shadow of Terror',
    why: 'monster 骇影喵; owner decision 2026-12-14'
  },
  'FIX-VI-MIKOLOLO': {
    locale: 'vi',
    pattern: /\bMikolo\b(?!lo)/g,
    replacement: 'Mikololo',
    why: 'character 米可洛洛; registry form is Mikololo'
  },
  'FIX-VI-ERSELUN': {
    locale: 'vi',
    pattern: /\bEsailun\b/g,
    replacement: 'Erselun',
    why: 'proper name 厄赛仑; owner decision 2026-12-14'
  }
};

const source = readJson(path.join(ROOT, 'data/source/StringCn_zh-Hans.textmap.json'));
const localization = readJson(path.join(ROOT, 'data/normalized/localization.json'));
const keys = Object.keys(source).filter((key) =>
  NARRATIVE_FAMILIES.some((family) => key.startsWith(`${family}.`))
);

// Chinese anchor per rule: when the source contains it, the replacement is
// contextually supported and the record is marked `safe`; otherwise a human
// must read the record (`review`).
const ANCHORS = {
  'FIX-EN-MEOW': ['喵'],
  'FIX-EN-SHADOW': ['骇影喵'],
  'FIX-EN-NAVIGATOR': ['领航者', '领航员'],
  'FIX-EN-SHIP': ['西西弗斯'],
  'FIX-EN-SEVERIN': ['西维林'],
  'FIX-EN-OPRAY': ['奥普雷'],
  'FIX-EN-ANTHONY': ['安多尼'],
  'FIX-EN-HEMING': ['海冥'],
  'FIX-EN-ERSELUN': ['厄赛仑'],
  'FIX-VI-VELEN': ['维伦'],
  'FIX-VI-ZEROALIGNMENT': ['齐零'],
  'FIX-VI-SHIP': ['西西弗斯'],
  'FIX-VI-REDTIDE': ['赤潮'],
  'FIX-VI-SHADOW': ['骇影喵'],
  'FIX-VI-MIKOLOLO': ['米可洛洛'],
  'FIX-VI-ERSELUN': ['厄赛仑']
};

const candidates = [];
const summary = {};
for (const key of keys) {
  for (const [ruleId, rule] of Object.entries(RULES)) {
    const before = localization[rule.locale]?.[key];
    if (!before) continue;
    const after = before.replace(rule.pattern, rule.replacement);
    if (after === before) continue;
    const sourceHasAnchor = (ANCHORS[ruleId] ?? []).some((anchor) => source[key].includes(anchor));
    const verdict = sourceHasAnchor ? 'safe' : 'review';
    summary[ruleId] = summary[ruleId] ?? { count: 0, safe: 0, review: 0 };
    summary[ruleId].count += 1;
    summary[ruleId][verdict] += 1;
    candidates.push({
      key,
      locale: rule.locale,
      rule: ruleId,
      why: rule.why,
      sourceHasAnchor,
      verdict,
      before,
      after,
      zh: source[key]
    });
  }
}

const outFile = path.join(ROOT, 'data/localization/narrative-fix-candidates.json');
fs.writeFileSync(outFile, `${JSON.stringify({
  generatedAt: new Date().toISOString(),
  method: 'mechanical name replacement; candidates only, never applied automatically',
  note: 'verdict=safe means the Chinese source contains the matching anchor; verdict=review means a human must read it. Apply only through the authorized workflow.',
  total: candidates.length,
  summary,
  candidates
}, null, 2)}\n`);

const totalSafe = Object.values(summary).reduce((sum, entry) => sum + entry.safe, 0);
const totalReview = Object.values(summary).reduce((sum, entry) => sum + entry.review, 0);
console.log(`candidates: ${candidates.length} (${totalSafe} safe, ${totalReview} review)`);
for (const [rule, entry] of Object.entries(summary).sort()) {
  console.log(`  ${rule}: ${entry.count} (${entry.safe} safe, ${entry.review} review)`);
}
console.log(`\nReport: ${path.relative(ROOT, outFile)}`);
