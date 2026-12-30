/**
 * What the steps of the data build hand to each other (scripts/build-data.ts). A step names the
 * parts it takes with `Needs<'tableData' | 'gameText'>`; the records have the type the step that
 * makes them gives them.
 */
import type { loadArt } from './art.ts';
import type { GameTables } from './game-tables.ts';
import type { loadProfiles } from './profile.ts';
import type { buildCharacters } from './records/characters.ts';
import type { buildEnemies } from './records/enemies.ts';
import type { buildEquipment } from './records/equipment.ts';
import type { buildRecipes } from './records/recipes.ts';
import type { buildBuffs, buildRewards } from './records/rewards.ts';
import type { buildSkills } from './records/skills.ts';
import type { buildStages } from './records/stages.ts';
import type { StoryEntry } from './records/story.ts';
import type { buildTidemarks } from './records/tidemarks.ts';
import type { buildUpcoming } from './records/upcoming.ts';
import type { Item, buildItems } from './items.ts';
import type { buildSearchIndex } from './search-index.ts';
import type { buildResourceDungeons } from './systems/dungeons.ts';
import type { buildResourceTotals } from './systems/economy.ts';
import type { buildGacha, buildTextBanners } from './systems/gacha.ts';
import type { buildTasks } from './systems/progression.ts';
import type { loadTables } from './tables.ts';
import type { TextMap } from './textmap.ts';
import type { loadTexts } from './texts.ts';

/** A text by language: Chinese is the game's, `ja` and `ru` are added last (repository-languages.ts). */
export interface Text {
  key?: string | null;
  zh: string | null;
  vi?: string | null;
  en?: string | null;
  ja?: string;
  ru?: string;
}

/** A text of the game or the site with its key in the text map and where each translation comes from. */
export interface GameText extends Text {
  key: string | null;
  vi: string | null;
  en: string | null;
  viSource?: string | null;
  enSource?: string | null;
  translations?: Record<string, string>;
  translationSources?: Record<string, string>;
  /** The key is named by a table, but the text map does not have it. */
  dangling?: boolean;
}

/** A key as a table has it: some rows leave it out. */
export type TextKey = string | null | undefined;

/** Address of a picture or a clip, or null when the bucket has none. */
export type Src = string | null;

/** What a link to another record shows. */
export interface PageRef {
  name: Text | null;
  path: string | null;
  iconSrc: Src;
  rareLevel: number | null;
}

/** An amount of something, as rewards and prices show it. */
export interface RewardRef extends PageRef { id: number; num: number }

/** A reward of a stage or an enemy: `max` and `chance` only where they say something. */
export type DropRef = Omit<RewardRef, 'id'> & { id?: number; max?: number; chance?: number };

/** What an upgrade costs: [material, amount], the material being 'cree' or an item ID. */
export type Cost = [string, number];

/** Everything the planner needs of a character or a Tidemark. */
export interface UpgradePlan {
  maxLevel: number;
  /** EXP and Cree of each level, and what else it takes. */
  levels: ([number, number] | [number, number, Cost[]])[];
  expItems: Cost[];
  breaks: { at: number; cost: Cost[] }[];
  skills: { slot: number | undefined; max: number; costs: Cost[][] }[];
  major: { name: GameText; at: number | null; cost: Cost[] }[];
  minor: { at: number | null; cost: Cost[] }[];
  materials: Record<string, { name: Text | null; path: string | null; rare: number | null; iconSrc: Src }>;
}

/** An outfit of a character, with its picture. */
export interface Outfit {
  id: number; heroId: number; name: GameText | null; description: GameText | null; imageSrc: Src;
  /** The set of outfits it belongs to. */
  series: GameText | null;
  /** The page of the Tidemark it comes with. The two have the same name. */
  tidemarkPath: string | null;
}
/** The outfit a Tidemark comes with, and where its character shows it. */
export interface TidemarkOutfit { path: string; imageSrc: Src }

type Art = ReturnType<typeof loadArt>;
type Characters = ReturnType<typeof buildCharacters>;
type Enemies = ReturnType<typeof buildEnemies>;
type Items = ReturnType<typeof buildItems>;
type Recipes = ReturnType<typeof buildRecipes>;
type Rewards = ReturnType<typeof buildRewards>;
type Stages = ReturnType<typeof buildStages>;
type Tables = ReturnType<typeof loadTables>;
type Texts = ReturnType<typeof loadTexts>;

export type Character = Characters['characters'][number] & {
  outfits?: Outfit[];
  teamBonus?: GameText | null;
  /** The stage whose first clear gives the character. */
  freeFrom?: { path: string; stageIndex: string | null; name: GameText | null } | null;
};
export type Tidemark = ReturnType<typeof buildTidemarks>['tidemarks'][number] & { upgrade?: UpgradePlan; outfit?: TidemarkOutfit };
export type Enemy = Enemies['enemies'][number];
export type Stage = Stages['stages'][number];
export type { Item, StoryEntry };

export interface Build {
  // ---- Read from the game's files ----
  tableData: GameTables;
  /** The rows of the changed tables as they were before the later build. */
  earlierRows: Partial<GameTables>;
  tableIndex: Tables['tableIndex'];
  totalRecords: number;
  zhMap: TextMap;
  viMap: TextMap;
  enMap: TextMap;
  itemRows: Texts['itemRows'];
  zhRawKeyCount: number;
  languageRegistry: Texts['languageRegistry'];
  xliff: Texts['xliff'];
  crowdinVi: TextMap;
  crowdinViText: Texts['crowdinViText'];
  viSourceCounts: Record<string, number>;

  // ---- Lookups ----
  /** The text of a key in the three languages of the game. */
  gameText: (key: TextKey) => GameText;
  /** The same, or null when the text map does not have the key. */
  textOrNull: (key: TextKey) => GameText | null;
  /** A name the game does not have, in our words. */
  devName: Enemies['devName'];
  splashCount: number;
  splashForBase: Art['splashForBase'];
  mediaSrc: Art['mediaSrc'];
  iconSrc: Art['iconSrc'];
  avatarSrc: Art['avatarSrc'];
  castSrc: Art['castSrc'];
  skillIconSrc: Art['skillIconSrc'];
  voiceSrc: Art['voiceSrc'];
  monsterHeadSrc: Enemies['monsterHeadSrc'];
  profileOf: ReturnType<typeof loadProfiles>;
  heroById: Map<number | undefined, GameTables['Hero'][number]>;
  heroName: Map<number, GameText>;
  skillByDataName: Map<string, GameTables['Skill'][number]>;
  unitById: Characters['unitById'];
  monsterById: Enemies['monsterById'];
  HERO_ROLE: Characters['HERO_ROLE'];
  classEntry: Characters['classEntry'];
  /** What a page needs to link a character. */
  heroBrief: Characters['heroBrief'];
  itemOf: Items['itemOf'];
  itemFor: Items['itemFor'];
  rewardItem: Rewards['rewardItem'];
  rewardRef: Rewards['rewardRef'];
  rewardsOf: Rewards['rewardsOf'];
  packContents: Rewards['packContents'];
  dropRef: Rewards['dropRef'];

  // ---- Records ----
  characters: Character[];
  characterById: Map<number | undefined, Character>;
  tidemarks: Tidemark[];
  tidemarkById: Map<number, Tidemark>;
  /** Of the text map alone: described like the others, or still to come. */
  written: ReturnType<typeof buildUpcoming>['written'];
  upcoming: ReturnType<typeof buildUpcoming>['upcoming'];
  skills: ReturnType<typeof buildSkills>;
  equipment: ReturnType<typeof buildEquipment>;
  items: Item[];
  enemies: Enemy[];
  enemyById: Map<string | undefined, Enemy>;
  buffs: ReturnType<typeof buildBuffs>;
  recipeEntities: Recipes['recipeEntities'];
  composeEntities: Recipes['composeEntities'];
  recipes: Recipes['recipes'];
  stages: Stage[];
  storyChapterById: Stages['storyChapterById'];
  storyEntries: StoryEntry[];
  searchDocs: ReturnType<typeof buildSearchIndex>;

  // ---- Parts of systems.json that others need ----
  achievementTypes: ReturnType<typeof buildTasks>['achievementTypes'];
  gachaBanners: ReturnType<typeof buildGacha>;
  textBanners: ReturnType<typeof buildTextBanners>;
  resDungeons: ReturnType<typeof buildResourceDungeons>;
  keyShopRow: ReturnType<typeof buildResourceTotals>['keyShopRow'];
}

/** The parts of the build one step takes. */
export type Needs<K extends keyof Build> = Pick<Build, K>;

declare global {
  interface Array<T> {
    /** `list.filter(Boolean)` leaves no empty values: TypeScript's own declaration does not say so. */
    filter(predicate: BooleanConstructor): Exclude<T, null | undefined | false | 0 | ''>[];
  }
}
