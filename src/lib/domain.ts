import type { TranslationKey } from './i18n';

export type DomainId = 'bridge' | 'crew' | 'voyage' | 'modes' | 'comms' | 'cargo' | 'systems' | 'codex' | 'dock';

export type DomainLink = {
  href: string;
  labelKey: TranslationKey;
  icon: string;
};

export type Domain = {
  id: DomainId;
  href: string;
  icon: string;
  labelKey: TranslationKey;
  microKey: TranslationKey; // uppercase game-style micro-label, localized
  tone: 'crimson' | 'tide' | 'brass' | 'sonar' | 'neutral';
  links: DomainLink[];
};

export const domains: Domain[] = [
  { id: 'bridge', href: '/', icon: 'home', labelKey: 'nav.bridge', microKey: 'domain.bridge.micro', tone: 'crimson', links: [] },
  {
    id: 'crew',
    href: '/characters',
    icon: 'users',
    labelKey: 'nav.crew',
    microKey: 'domain.crew.micro',
    tone: 'crimson',
    links: [
      { href: '/characters', labelKey: 'nav.characters', icon: 'users' },
      { href: '/tidemarks', labelKey: 'nav.tidemarks', icon: 'layers' },
      { href: '/equipment', labelKey: 'nav.equipment', icon: 'sword' }
    ]
  },
  {
    id: 'voyage',
    href: '/stages',
    icon: 'map',
    labelKey: 'nav.voyage',
    microKey: 'domain.voyage.micro',
    tone: 'tide',
    links: [
      { href: '/stages', labelKey: 'nav.stages', icon: 'map' },
      { href: '/enemies', labelKey: 'nav.enemies', icon: 'skull' },
      { href: '/drops', labelKey: 'nav.drops', icon: 'gift' },
      { href: '/buffs', labelKey: 'nav.buffs', icon: 'shield' }
    ]
  },
  {
    // Game modes. A new mode page (e.g. a future tower-defense or resource dungeon page)
    // only needs a link here plus a card on /features.
    id: 'modes',
    href: '/features',
    icon: 'layers',
    labelKey: 'nav.modes',
    microKey: 'domain.modes.micro',
    tone: 'tide',
    links: [
      { href: '/features', labelKey: 'nav.modesOverview', icon: 'layers' },
      { href: '/abyss', labelKey: 'nav.abyss', icon: 'skull' },
      { href: '/deck-battle', labelKey: 'nav.deckBattle', icon: 'shield' },
      { href: '/expedition', labelKey: 'nav.expedition', icon: 'ship' },
      { href: '/resource-dungeons', labelKey: 'nav.resDungeons', icon: 'gauge' },
      { href: '/life', labelKey: 'nav.life', icon: 'home' }
    ]
  },
  {
    id: 'comms',
    href: '/story',
    icon: 'scroll',
    labelKey: 'nav.comms',
    microKey: 'domain.comms.micro',
    tone: 'brass',
    links: [{ href: '/story', labelKey: 'nav.story', icon: 'scroll' }]
  },
  {
    id: 'cargo',
    href: '/items',
    icon: 'package',
    labelKey: 'nav.cargo',
    microKey: 'domain.cargo.micro',
    tone: 'brass',
    links: [
      { href: '/items', labelKey: 'nav.items', icon: 'package' },
      { href: '/recipes', labelKey: 'nav.recipes', icon: 'flask' }
    ]
  },
  {
    id: 'systems',
    href: '/achievements',
    icon: 'trophy',
    labelKey: 'nav.systems',
    microKey: 'domain.systems.micro',
    tone: 'brass',
    links: [
      { href: '/achievements', labelKey: 'nav.achievements', icon: 'trophy' },
      { href: '/tasks', labelKey: 'nav.tasks', icon: 'list-check' },
      { href: '/gacha', labelKey: 'nav.gacha', icon: 'star' }
    ]
  },
  {
    id: 'codex',
    href: '/database',
    icon: 'database',
    labelKey: 'nav.codex',
    microKey: 'domain.codex.micro',
    tone: 'sonar',
    links: [
      { href: '/database', labelKey: 'nav.database', icon: 'database' },
      { href: '/search', labelKey: 'nav.search', icon: 'search' }
    ]
  },
  {
    id: 'dock',
    href: '/admin',
    icon: 'settings',
    labelKey: 'nav.dock',
    microKey: 'domain.dock.micro',
    tone: 'neutral',
    links: [{ href: '/admin', labelKey: 'nav.admin', icon: 'activity' }]
  }
];

function matches(pathname: string, href: string): boolean {
  if (href === '/') return pathname === '/';
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Longest matching href wins; '/' only matches exactly. */
export function activeDomain(pathname: string): DomainId {
  let best: { id: DomainId; length: number } | null = null;
  for (const domain of domains) {
    for (const href of [domain.href, ...domain.links.map((link) => link.href)]) {
      if (!matches(pathname, href)) continue;
      if (!best || href.length > best.length) best = { id: domain.id, length: href.length };
    }
  }
  return best?.id ?? 'bridge';
}

/** Longest matching child link of the active domain, if any. */
export function activeDomainLink(pathname: string): DomainLink | null {
  let best: { link: DomainLink; length: number } | null = null;
  for (const domain of domains) {
    for (const link of domain.links) {
      if (!matches(pathname, link.href)) continue;
      if (!best || link.href.length > best.length) best = { link, length: link.href.length };
    }
  }
  return best?.link ?? null;
}

export function domainById(id: DomainId): Domain {
  return domains.find((domain) => domain.id === id) ?? domains[0];
}

export type TableFamilyId = 'crew' | 'voyage' | 'ship' | 'comms' | 'cargo' | 'modes' | 'systems' | 'union' | 'other';

export type TableFamily = {
  id: TableFamilyId;
  labelKey: TranslationKey;
  tables: string[];
};

/**
 * Codex table families (spec Appendix B). Assignment is by exact source-table
 * name; any table not listed resolves to `other`, so nothing is hidden.
 */
export const TABLE_FAMILIES: TableFamily[] = [
  {
    id: 'crew',
    labelKey: 'database.family.crew',
    tables: [
      'Hero', 'HeroBreak', 'HeroLevel', 'HeroStar', 'HeroState', 'HeroTalentLayout', 'HeroTalentLevel',
      'HeroTalentNode', 'HeroVoiceTier', 'Skill', 'Voice', 'VoiceRule', 'VoiceFestival', 'Skin', 'SkinVoice',
      'HeadIcon', 'SubCard', 'SubCardBreak', 'SubCardExp', 'SubCardLevel', 'SubCardMaterial', 'SubCardTalent',
      'SubCardTalentLevel', 'SubCardTalentPool', 'Equip', 'EquipAttr', 'EquipExp', 'EquipLevelUP',
      'EquipMaterial', 'EquipQuality', 'EquipRecommend', 'EquipSubAttr', 'EquipSuit', 'RelationTier'
    ]
  },
  {
    id: 'voyage',
    labelKey: 'database.family.voyage',
    tables: [
      'Stage', 'StageChapter', 'ChapterSheet', 'AvgConfig', 'Monster', 'MonsterGrowth', 'MonsterLevel',
      'MonsterSkill', 'Unit', 'GrowthCurve', 'FormationBonus', 'Buff', 'Drop', 'DropPool', 'BattleAreaLevel',
      'BossLevel', 'HangupMap'
    ]
  },
  {
    id: 'ship',
    labelKey: 'database.family.ship',
    tables: [
      'Dormitory', 'DormitoryBlocked', 'DormitoryInitLayout', 'Furniture', 'FurnitureCategory', 'FurnitureTheme',
      'FurnitureThemeLayout', 'ShipCabin', 'ShipCabinCrew', 'ShipCabinSpot', 'Building', 'BuildingAmount',
      'BuildingLevel', 'HallLevel', 'FarmlandLevel', 'SawmillLevel', 'ArmorStoreLevel', 'OrnamentStoreLevel',
      'BourseLevel', 'FortificationLevel', 'Gather', 'GatherArea', 'GatherAreaLevel', 'GatherObjectType',
      'GatherObjects', 'LifeSkill', 'LifeSkillLevel', 'HobbyLevel', 'HobbyLevelBase', 'HobbyPush'
    ]
  },
  {
    id: 'comms',
    labelKey: 'database.family.comms',
    tables: [
      'CrewTopic', 'CrewLine', 'CrewReply', 'LetterTemplate', 'MomentPost', 'BirthdayReply', 'NPCVoice',
      'HobbyDialogue', 'TouchLine', 'CabinLine'
    ]
  },
  {
    id: 'cargo',
    labelKey: 'database.family.cargo',
    tables: [
      'Goods', 'Shop', 'ShopRefreshPool', 'ShopSlot', 'Gacha', 'GachaOddsHero', 'GachaOddsSubCard',
      'GachaPool', 'GachaShow', 'GachaType', 'Recharge', 'RechargeDiamond', 'RechargeLimit', 'Box',
      'ProgressBox', 'Res', 'ResDungeon', 'Recipe', 'ItemCompose', 'Exp', 'ExpLevel', 'PlayerLevel', 'Blueprint'
    ]
  },
  {
    id: 'modes',
    labelKey: 'database.family.modes',
    tables: [
      'SdCommander', 'SdEvent', 'SdModeRule', 'SdModeUnit', 'SdPreset', 'SdReward', 'SdRule', 'SdUnit',
      'Tower', 'TowerStage', 'PlayEvent', 'PlayEventLine'
    ]
  },
  {
    id: 'systems',
    labelKey: 'database.family.systems',
    tables: [
      'Function', 'PlayerDetailEntry', 'PlayerInit', 'Map', 'BoardBg', 'TheaterScene', 'TachieAdjust',
      'TachieCalib', 'TachieStage', 'TachieStageBind', 'TaskAchievement', 'TaskDaily', 'TaskMain', 'TaskNovice',
      'TaskWeekly', 'AchievementType', 'Activity', 'Additional', 'AttrPower', 'BattlePoint', 'GuideMain',
      'Robot', 'LoginReward'
    ]
  },
  {
    id: 'union',
    labelKey: 'database.family.union',
    tables: [
      'UnionBuildingHome', 'UnionBuildingLv', 'UnionBuildingType', 'UnionDonate', 'UnionGoods', 'UnionIcon',
      'UnionJob'
    ]
  },
  { id: 'other', labelKey: 'database.family.other', tables: [] }
];

const familyByTable = new Map<string, TableFamilyId>();
for (const family of TABLE_FAMILIES) {
  for (const table of family.tables) {
    if (!familyByTable.has(table)) familyByTable.set(table, family.id);
  }
}

export function tableFamily(name: string): TableFamilyId {
  return familyByTable.get(name) ?? 'other';
}
