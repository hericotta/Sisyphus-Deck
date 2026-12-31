import fs from 'node:fs';
import path from 'node:path';

import { loadArt, splashBase } from './lib/art.ts';
import { dropRedirects } from './lib/drops.ts';
import { buildItems, itemRedirects, linkItems } from './lib/items.ts';
import { addRepositoryLanguages } from './lib/repository-languages.ts';
import { buildMeta } from './lib/meta.ts';
import { loadProfiles } from './lib/profile.ts';
import { buildCharacters } from './lib/records/characters.ts';
import { buildEnemies } from './lib/records/enemies.ts';
import { buildEquipment } from './lib/records/equipment.ts';
import { buildRecipes } from './lib/records/recipes.ts';
import { buildBuffs, buildRewards } from './lib/records/rewards.ts';
import { buildSkills } from './lib/records/skills.ts';
import { buildStages } from './lib/records/stages.ts';
import { buildStory } from './lib/records/story.ts';
import { buildTidemarks } from './lib/records/tidemarks.ts';
import { buildUpcoming } from './lib/records/upcoming.ts';
import { buildSearchIndex } from './lib/search-index.ts';
import { OUT_DIR, ROOT, verifySecondarySources, verifySources, writeJson, writeSplit } from './lib/sources.ts';
import { buildAbyss } from './lib/systems/abyss.ts';
import { buildCabinLive } from './lib/systems/cabin-live.ts';
import { addOutfits, buildCustomization } from './lib/systems/customization.ts';
import { buildDeckBattle } from './lib/systems/deck-battle.ts';
import { buildResourceDungeons } from './lib/systems/dungeons.ts';
import { buildResourceTotals, buildShops, buildTopUp } from './lib/systems/economy.ts';
import { buildEquipmentSystem } from './lib/systems/equipment.ts';
import { buildBlockGame, buildExpedition, buildKitchen, buildScratchCards } from './lib/systems/events.ts';
import { buildMiniGames } from './lib/systems/mini-games.ts';
import { buildGacha, buildGachaOdds, buildLimitedBanners, buildTextBanners } from './lib/systems/gacha.ts';
import { buildGuides } from './lib/systems/guides.ts';
import { addTeamBonus } from './lib/systems/team-bonus.ts';
import { buildLife } from './lib/systems/life.ts';
import { buildPhone } from './lib/systems/phone.ts';
import { buildPlayerLevel, buildTasks } from './lib/systems/progression.ts';
import { loadTables } from './lib/tables.ts';
import { VI_CORRECTIONS, enSourceByKey, localeSources, localized, viCorrectionCounts, viSourceByKey } from './lib/textmap.ts';
import { loadTexts } from './lib/texts.ts';
import type { Build, Character, StoryEntry, TextKey } from './lib/types.ts';

/** What a list of characters, the planner and the links to a character show of one. */
const LIST_FIELDS: string[] = [
  'kind', 'id', 'path', 'name', 'description', 'birthday', 'rareLevel', 'role', 'formation', 'damage', 'assets', 'levelRange', 'upgrade'
];

/** The two largest files once more, in the form the server reads: lists, and one file for each record. */
function splitRecords(characters: Character[], storyEntries: StoryEntry[]) {
  writeSplit('characters', characters, {
    key: 'id',
    list: (hero) => Object.fromEntries(LIST_FIELDS.map((field) => [field, hero[field as keyof Character] ?? null])),
    part: (hero) => Object.fromEntries(Object.entries(hero).filter(([field]) => !LIST_FIELDS.includes(field) && field !== 'raw' && field !== 'provenance'))
  });
  writeSplit('story', storyEntries, {
    key: 'slug',
    list: ({ lines, raw, provenance, ...entry }) => ({ ...entry, lineCount: lines.length }),
    part: ({ lines }) => (lines.length ? { lines } : null)
  });
}

/**
 * Builds data/normalized from the game tables and text maps. Each step takes what it needs
 * from the steps before it; the steps themselves live in lib/records (what the site lists)
 * and lib/systems (what the mode and progression pages show).
 */
function main() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  console.log('Verifying immutable source hashes...');
  const verifiedSources = [...verifySources(), ...verifySecondarySources()];

  const { tableData, earlierRows, tableIndex, totalRecords } = loadTables();
  const {
    zhMap, viMap, enMap, itemRows, zhRawKeyCount, languageRegistry, xliff, crowdinVi, crowdinViText, viSourceCounts
  } = loadTexts({ tableData });
  /** The text of a key in the three languages. */
  const gameText = (key: TextKey) => localized(key, zhMap, viMap, enMap);
  const textOrNull = (key: TextKey) => (key && zhMap.has(key) ? gameText(key) : null);

  const heroRows = tableData.Hero;
  const heroById: Build['heroById'] = new Map(heroRows.map((row) => [row.ID, row]));
  const heroName = new Map(heroRows.map((row) => [row.ID, gameText(row.Name)]));
  const skillByDataName: Build['skillByDataName'] = new Map();
  for (const skill of tableData.Skill) {
    if (skill.DataName && !skillByDataName.has(skill.DataName)) skillByDataName.set(skill.DataName, skill);
  }
  const profileOf = loadProfiles(ROOT);
  const { splashCount, splashForBase, mediaSrc, iconSrc, avatarSrc, castSrc, skillIconSrc, voiceSrc } = loadArt(ROOT);

  const { written, upcoming } = buildUpcoming({ tableData, zhMap, gameText, mediaSrc, iconSrc, voiceSrc, profileOf, splashForBase });
  const { tidemarks, tidemarkById } = buildTidemarks({ tableData, gameText, heroById, heroName, iconSrc, splashForBase, written });

  // A character's Notes (Hero.SameItemIDs), a Tidemark's Echo (26RNNN -> Tidemark
  // RNNN01) and the Tidemark itself have no item icon on R2: their portrait stands in.
  const heroByNotes = new Map(heroRows.filter((row) => row.SameItemIDs).map((row) => [row.SameItemIDs, row]));
  const itemPortraitSrc = (table: string, id: number) => {
    if (table === 'SubCard') return tidemarkById.get(id)?.assets.subAvatarSrc ?? null;
    if (table !== 'Goods') return null;
    if (heroByNotes.has(id)) return avatarSrc(splashBase(heroByNotes.get(id)!.DataName));
    const notes = /^21(\d{4})$/.exec(String(id));
    if (notes) return written.characters.find((hero) => hero.id === Number(notes[1]))?.assets.avatarSrc ?? null;
    const echo = /^26(\d)(\d{3})$/.exec(String(id));
    return echo ? tidemarkById.get(Number(`${echo[1]}${echo[2]}01`))?.assets.subAvatarSrc ?? null : null;
  };
  const { items, itemOf, itemFor, itemNamed } = buildItems({
    tables: tableData,
    textKeys: new Set(zhMap.keys()),
    localize: gameText,
    iconSrc,
    portraitSrc: itemPortraitSrc
  });

  const { unitById, HERO_ROLE, classEntry, characters, characterById, heroBrief } = buildCharacters({
    tableData, earlierRows, zhMap, gameText, profileOf, skillByDataName, iconSrc, skillIconSrc, voiceSrc, mediaSrc, splashForBase, tidemarks, itemOf, written
  });
  const skills = buildSkills({ tableData, gameText, skillByDataName, skillIconSrc, characterById, heroBrief });
  const equipment = buildEquipment({ tableData, gameText, textOrNull, iconSrc });
  const { devName, monsterHeadSrc, monsterById, enemies, enemyById } = buildEnemies({
    tableData, zhMap, gameText, mediaSrc, unitById, HERO_ROLE, classEntry
  });
  const buffs = buildBuffs({ tableData, gameText });
  const { rewardItem, rewardRef, rewardsOf, packContents, dropRef } = buildRewards({
    tableData, gameText, tidemarkById, equipment, itemFor, characterById, heroBrief, devName, enemyById
  });
  const { recipeEntities, composeEntities, recipes } = buildRecipes({
    tableData, zhMap, gameText, mediaSrc, iconSrc, itemOf, rewardItem, rewardsOf
  });
  const { storyChapterById, stages } = buildStages({
    tableData, zhMap, gameText, textOrNull, mediaSrc, enemyById, rewardRef, packContents, dropRef, characterById, heroBrief
  });
  const { storyEntries, storyRedirects } = buildStory({
    tableData, earlierRows, zhMap, crowdinViText, enMap, gameText, mediaSrc, avatarSrc, castSrc, voiceSrc, items, characters, characterById,
    heroBrief, storyChapterById, stages
  });

  const { achievementTypes, tasks, checkIn } = buildTasks({ tableData, mediaSrc, rewardsOf, textOrNull });
  const gachaBanners = buildGacha({ tableData, zhMap, mediaSrc, tidemarks, characterById, rewardRef, textOrNull });
  const textBanners = buildTextBanners({ tableData, zhMap, mediaSrc, tidemarks, characters, rewardRef, textOrNull });
  addOutfits({ tableData, mediaSrc, characters, tidemarkById, textOrNull });
  addTeamBonus({ tableData, textOrNull, characters });
  const abyss = buildAbyss({ tableData, zhMap, mediaSrc, iconSrc, rewardsOf, stages, enemyById, textOrNull });
  const life = buildLife({ tableData, zhMap, mediaSrc, iconSrc, textOrNull });
  const sdeck = buildDeckBattle({
    tableData, heroById, heroName, mediaSrc, avatarSrc, monsterHeadSrc, monsterById, rewardsOf, textOrNull
  });
  const expedition = buildExpedition({ tableData, zhMap, mediaSrc, characterById, heroBrief, rewardsOf, textOrNull });
  const lemonKitchen = buildKitchen({ tableData, zhMap, mediaSrc, characterById, enemyById, rewardsOf, textOrNull });
  const blockGame = buildBlockGame({ tableData, mediaSrc, characterById, enemyById, upcoming, rewardsOf, textOrNull });
  const scratchCards = buildScratchCards({ tableData, zhMap, mediaSrc, rewardRef, textOrNull });
  const miniGames = buildMiniGames({ tableData, zhMap, mediaSrc, characterById, enemyById, heroBrief, textOrNull });
  const resDungeons = buildResourceDungeons({
    tableData, mediaSrc, packContents, dropRef, stages, textOrNull
  });
  const { keyShopRow, resourceTotals } = buildResourceTotals({
    tableData, characterById, packContents, storyChapterById, stages, textOrNull, resDungeons, achievementTypes
  });
  const topUp = buildTopUp({ tableData, zhMap, mediaSrc, items, characters, textOrNull, keyShopRow, gachaBanners });
  const gachaOdds = buildGachaOdds({ tableData, gachaBanners, textBanners });
  const shops = buildShops({ tableData, mediaSrc, tidemarks, characterById, rewardRef, textOrNull });
  const playerLevel = buildPlayerLevel({ tableData, stages, textOrNull });
  const cabinLive = buildCabinLive({ tableData, characters, heroBrief, textOrNull, mediaSrc });
  const phone = buildPhone({ tableData, zhMap, tidemarks, characterById, heroBrief, rewardRef, textOrNull });
  const customization = buildCustomization({ tableData, mediaSrc, characters, characterById, heroBrief, textOrNull });
  const guides = buildGuides({ zhMap, tableData, characterById, textOrNull });
  const systems = {
    achievements: achievementTypes, tasks, checkIn, gacha: gachaBanners, textBanners, abyss,
    limitedBanners: buildLimitedBanners({ zhMap, rewardRef, textOrNull }), life, sdeck, expedition, lemonKitchen, blockGame, scratchCards, miniGames,
    resDungeons, resourceTotals, topUp, gachaOdds, shops, playerLevel, cabinLive, phone, customization, guides,
    equipment: buildEquipmentSystem({ tableData, equipment, rewardRef, textOrNull })
  };

  linkItems({ items, itemFor, itemOf, rewardItem, tables: tableData, stages, characters, tidemarks, enemies, recipes, systems });

  addRepositoryLanguages({ characters, tidemarks, upcoming, skills, equipment, items, enemies, stages, buffs, recipes, story: storyEntries, systems }, ROOT);

  console.log('Building search index...');
  const searchDocs = buildSearchIndex({
    characters, tidemarks, upcoming, equipment, items, enemies, stages, recipes, story: storyEntries, systems
  });

  const meta = buildMeta({
    verifiedSources, tableIndex, totalRecords, zhMap, viMap, zhRawKeyCount, languageRegistry, xliff, crowdinVi,
    crowdinViText, viSourceCounts, splashCount, characters, tidemarks, skills, equipment, items, enemies, buffs,
    recipes, recipeEntities, composeEntities, stages, storyEntries, searchDocs
  });

  console.log('Writing normalized data...');
  const sizes: Record<string, number> = {};
  const write = (name: string, value: unknown) => { sizes[name] = writeJson(name, value); };
  write('meta.json', meta);
  write('tables-index.json', tableIndex);
  write('characters.json', characters);
  write('tidemarks.json', tidemarks);
  write('upcoming.json', upcoming);
  write('skills.json', skills);
  write('equipment.json', equipment);
  write('items.json', items);
  write('redirects.json', {
    ...itemRedirects({ tables: tableData, dump: itemRows, itemOf, itemNamed, tidemarks: [...tidemarks, ...upcoming.tidemarks] }),
    ...dropRedirects(tableData),
    ...storyRedirects
  });
  write('enemies.json', enemies);
  write('buffs.json', buffs);
  write('recipes.json', recipes);
  write('stages.json', stages);
  write('story.json', storyEntries);
  splitRecords(characters, storyEntries);
  write('systems.json', systems);
  write('search-index.json', searchDocs);
  write('localization.json', {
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
    }
  });
  // Files that only an earlier version of this script wrote.
  for (const name of fs.readdirSync(OUT_DIR)) if (name.endsWith('.json') && !(name in sizes)) fs.rmSync(path.join(OUT_DIR, name));

  console.log('\nBuild complete.');
  console.log(`Tables: ${meta.counts.tables} | records: ${meta.counts.tableRecords}`);
  console.log(`Characters: ${characters.length} | skills: ${skills.length} | equipment: ${equipment.length}`);
  console.log(`Items: ${items.length} (${items.filter((item) => item.inGame).length} in the game) | enemies: ${enemies.length}`);
  console.log(`Recipes: ${recipes.length} | stages: ${stages.length} | story: ${storyEntries.length} | search: ${searchDocs.length}`);
  console.log(`VI usable keys: ${viMap.size}/${zhMap.size} (Crowdin: ${viSourceCounts.crowdin ?? 0}; reused: ${(viSourceCounts['reuse-crowdin'] ?? 0) + (viSourceCounts['reuse-legacy'] ?? 0)}; legacy: ${viSourceCounts['legacy-dist-v30'] ?? 0})`);
  console.log(`Wrote ${Object.keys(sizes).length} files to data/normalized (${(Object.values(sizes).reduce((a, b) => a + b, 0) / 1024 / 1024).toFixed(2)} MB).`);
}

main();
