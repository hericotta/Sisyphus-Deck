/** Playable characters (table Hero and the tables around it), and those the text map alone describes (upcoming.ts). */
import { energyCharge, energyGain, FULL_ENERGY, objectCooldown, type EnergyCharge } from '../skill-energy.ts';
import { splashBase, type Splash } from '../art.ts';
import type { GameTables, Reward } from '../game-tables.ts';
import type { SkillLevel, SkillValue } from '../../../src/lib/skill-scaling.ts';
import { SKILL_VALUES } from '../skill-values.ts';
import { cvPinyin, entityPath } from '../textmap.ts';
import type { Cost, GameText, Needs, Src, UpgradePlan } from '../types.ts';
import { OTHER_TAKES, readVoiceRows } from '../voices.ts';

type TalentLevels = GameTables['HeroTalentLevel'];
type TalentNode = GameTables['HeroTalentNode'][number];
/** A class, a position or a kind of damage: its key on the site and the keys of its texts. */
type ClassTable = Record<number, { key: string; name: string; desc: string }>;
/** A skill as one step of the Reconstruction gives it. */
interface SkillEntry {
  star: number;
  category: 'normal' | 'skill' | 'ultimate' | 'resonance' | 'other';
  resonanceLevel: number | null;
  skillId: number;
  iconSrc: Src;
  dataName: string;
  name: GameText;
  description: GameText;
  cooldown: number | null;
  /** An Ultimate: the Energy it needs, and how the bar fills by itself. */
  energy: number | null;
  charge: EnergyCharge | null;
  /** A basic attack or a skill: the Energy that using it gives. */
  energyGain: number | null;
  scaling?: Scaling;
}
interface Scaling {
  node: { id: number; levelGroup: number; maxLevel: number } | null;
  levels: SkillLevel[];
  /** The numbers of the description that grow with the level. */
  values?: SkillValue[];
}

export function buildCharacters({
  tableData, earlierRows, zhMap, gameText, profileOf, skillByDataName, iconSrc, skillIconSrc, voiceSrc,
  mediaSrc, splashForBase, tidemarks, itemOf, written
}: Needs<
  'tableData' | 'earlierRows' | 'zhMap' | 'gameText' | 'profileOf' | 'skillByDataName' | 'iconSrc' | 'skillIconSrc' | 'voiceSrc' |
  'mediaSrc' | 'splashForBase' | 'tidemarks' | 'itemOf' | 'written'
>) {
  const {
    HeroTalentLevel: heroTalentLevelRows, Unit: unitRows, Hero: heroRows, HeroStar: heroStarRows,
    HeroLevel: heroLevelRows, HeroBreak: heroBreakRows, CrewTopic: crewTopicRows,
    HeroTalentNode: heroTalentRows, HobbyLevel: hobbyLevelRows
  } = tableData;
  const voiceRows = readVoiceRows({ tableData, earlierRows, voiceSrc });
  console.log('Building characters...');
  const talentLevelsByGroup = new Map<number, TalentLevels>();
  for (const row of heroTalentLevelRows) {
    if (!talentLevelsByGroup.has(row.LevelGroup)) talentLevelsByGroup.set(row.LevelGroup, []);
    talentLevelsByGroup.get(row.LevelGroup)!.push(row);
  }
  for (const rows of talentLevelsByGroup.values()) rows.sort((a, b) => a.Level - b.Level);

  const unitById = new Map(unitRows.map((row) => [row.ID, row]));
  // Hero class = Unit.Occupation. FormationBonus.json names its values (守护 1,
  // 输出 2, 辅助 3, 治疗 4), the formation screen shows three classes
  // (UI.Formation.Career.Guard/Damage/Support), and Occupation matches every
  // class the beta character screen showed (2026-12: 零, 利齿, 萨卡多, 西维林, 蝎).
  // Unit.BattleRole is a finer combat-AI tag (6 covers both Severin, a damage
  // dealer, and Opray, a buffer), so it is not the class.
  const HERO_ROLE: ClassTable = {
    1: { key: 'defense', name: 'Enum.CareerWarrior', desc: 'HeroWarehouse.ClassDesc.Career1' },
    2: { key: 'attack', name: 'Enum.CareerDamage', desc: 'HeroWarehouse.ClassDesc.Career2' },
    3: { key: 'support', name: 'Enum.CareerSupport', desc: 'HeroWarehouse.ClassDesc.Career3' },
    4: { key: 'support', name: 'Enum.CareerSupport', desc: 'HeroWarehouse.ClassDesc.Career4' }
  };
  // Supports whose kit heals (a SkillTypeHeal skill in Skill.json; BattleRole 5
  // when the skills are not found) get the healing description.
  const skillPrefix = (row: GameTables['Skill'][number]) => String(row.DataName).split('_')[0].toLowerCase();
  const skillPrefixes = new Set((tableData.Skill || []).filter((row) => row.Type).map(skillPrefix));
  const healSkillPrefixes = new Set(
    (tableData.Skill || []).filter((row) => row.Type === 'SkillTypeHeal').map(skillPrefix)
  );
  const heroRole = (hero: GameTables['Hero'][number], unit: GameTables['Unit'][number] | undefined) => {
    if (!unit) return null;
    const prefix = String(hero.DataName || '').split('_')[0].toLowerCase();
    const heals = skillPrefixes.has(prefix) ? healSkillPrefixes.has(prefix) : unit.BattleRole === 5;
    const entry = classEntry(HERO_ROLE, unit.Occupation === 3 && heals ? 4 : unit.Occupation);
    return entry ? { ...entry, id: unit.Occupation } : null;
  };
  // Unit.DamageType: 1 physical, 2 magic (HeroWarehouse.Damage*; descriptions from
  // UI.HeroWarehouse.ClassDesc.Damage1/2). Matches the beta character screen.
  const HERO_DAMAGE: ClassTable = {
    1: { key: 'physical', name: 'HeroWarehouse.DamagePhysical', desc: 'UI.HeroWarehouse.ClassDesc.Damage1' },
    2: { key: 'magic', name: 'HeroWarehouse.DamageMagic', desc: 'UI.HeroWarehouse.ClassDesc.Damage2' }
  };
  // Unit.DamageType still says magic for two heroes whose only damage, the
  // normal attack rewritten on 11-19 (Skill.json comments), is physical in the
  // skill text: 皮皮 (猫猫拳) and RTW-5 (扫描针). Follow the skill text.
  const HERO_DAMAGE_FIX: Record<number, number> = { 3003: 1, 3004: 1 };
  const HERO_POSITION: ClassTable = {
    1: { key: 'front', name: 'Enum.PositionFront', desc: 'HeroWarehouse.ClassDesc.Position1' },
    2: { key: 'middle', name: 'Enum.PositionMiddle', desc: 'HeroWarehouse.ClassDesc.Position2' },
    3: { key: 'back', name: 'Enum.PositionBack', desc: 'HeroWarehouse.ClassDesc.Position3' }
  };
  const classEntry = (table: ClassTable, value: number | undefined) => {
    const def = table[value!];
    if (!def) return null;
    return {
      id: value,
      key: def.key,
      name: gameText(def.name),
      description: gameText(def.desc)
    };
  };
  // Name / link / rarity / R2 icon of an upgrade material.
  const materialRef = (id: string) => {
    const item = itemOf('Goods', id);
    return { name: item?.name ?? null, path: item?.path ?? null, rare: item?.rareLevel ?? null, iconSrc: item?.iconSrc ?? null };
  };
  // Currency 5 (Res table) is 贝里 / Cree: the coin every upgrade spends.
  const cree = itemOf('Res', 5)!;
  const creeRef = { name: cree.name, path: cree.path, rare: cree.rareLevel, iconSrc: cree.iconSrc };
  // Character EXP items (Goods ItemType 3), largest first: [itemKey, exp].
  const heroExpItems = (tableData.Goods || [])
    .filter((row) => row.ItemType === 3 && row.RestoreNum! > 0)
    .sort((a, b) => b.RestoreNum! - a.RestoreNum!)
    .map((row): Cost => [String(row.ID), row.RestoreNum!]);
  // Tidemark upgrade planner: per-level EXP (SubCardExp) paid with Tidemark EXP
  // items (SubCardMaterial), plus the SubCardLevel DeductList of level N for
  // N→N+1; breakthroughs spend duplicate items. SubCardTalentLevel costs are
  // test placeholders (0000_Test_Buff, hero EXP archives), so talents are left out.
  const subCardExpByLevel = new Map((tableData.SubCardExp || []).map((row) => [row.ID, row.RequireExp ?? 0]));
  const tidemarkExpItems = (tableData.SubCardMaterial || [])
    .filter((row) => row.Exp > 0)
    .sort((a, b) => b.Exp - a.Exp)
    .map((row): Cost => [String(row.ID), row.Exp]);
  for (const card of tidemarks) {
    const materials: UpgradePlan['materials'] = { cree: creeRef };
    const costOf = (deduct: Reward[] | undefined) =>
      (Array.isArray(deduct) ? deduct : []).flatMap((entry): Cost[] => {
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
      .map((row): UpgradePlan['levels'][number] => {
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
  const subcardsOf = (heroId: number) =>
    tidemarks
      .filter((card) => card.heroId === heroId)
      .map((card) => ({
        id: card.id,
        path: card.path,
        iconSrc: card.assets?.subAvatarSrc ?? null,
        name: card.name,
        rareLevel: card.rareLevel,
        levelRange: card.levelRange,
        counts: card.counts
      }));
  const fromTable = heroRows.map((hero) => {
    const name = gameText(hero.Name);
    const description = gameText(hero.Description);
    const story = gameText(hero.Cstory);
    const profile = profileOf(hero.ID, gameText(hero.Baseinfo), hero.Birthday);
    const cv = gameText(hero.CV);
    // The Vietnamese page shows the original Chinese cast name (owner decision).
    // display() prefers translations[locale], so both fields must carry it.
    if (cv.zh) {
      cv.vi = cv.zh;
      if (cv.translations?.vi) cv.translations.vi = cv.vi;
    }
    const cvLatin = cvPinyin(hero.CV, zhMap);
    const stars = heroStarRows
      .filter((row) => row.HeroID === hero.ID)
      .sort((a, b) => a.StarLevel - b.StarLevel);
    const skillCost = (skill: GameTables['Skill'][number] | null | undefined) => {
      const ultimate = Boolean(skill && /_Ultimate/.test(String(skill.DataName)));
      return {
        cooldown: (skill && objectCooldown(String(skill.DataName).trim())) ?? (Number(skill?.CD) || null),
        energy: ultimate ? FULL_ENERGY : null,
        charge: ultimate ? energyCharge(unitById.get(hero.UnitID)?.BattleRole) : null,
        energyGain: skill ? energyGain(String(skill.DataName).trim()) : null
      };
    };
    const skillEntries: SkillEntry[] = [];
    for (const star of stars) {
      for (const field of ['SkillID1', 'SkillID2', 'SkillID3'] as const) {
        const dataName = star[field];
        const skill = dataName ? skillByDataName.get(dataName) : null;
        if (!skill) continue;
        // The third skill is the Ultimate; each Reconstruction replaces it. The names do not
        // tell which: Coviello's go from _Ultimate_1, everyone else's from _Ultimate.
        const isUltimate = field === 'SkillID3';
        const category = /_Attack_1$/.test(dataName)
          ? 'normal'
          : /_Attack_2$/.test(dataName)
            ? 'skill'
            : isUltimate
              ? star.StarLevel === 0
                ? 'ultimate'
                : 'resonance'
              : 'other';
        skillEntries.push({
          star: star.StarLevel,
          category,
          resonanceLevel: isUltimate ? star.StarLevel : null,
          skillId: skill.ID,
          iconSrc: skillIconSrc(skill),
          dataName,
          name: gameText(skill.Name),
          description: gameText(skill.Description),
          ...skillCost(skill)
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
        dialog: gameText(row.Dialog)
      }));
    const subcards = subcardsOf(hero.ID);
    const topics = crewTopicRows
      .filter((row) => Array.isArray(row.Heroes) && row.Heroes.includes(hero.ID))
      .map((row) => ({ id: row.ID, title: gameText(row.Title) }));

    function scalingForSlot(slot: number): Scaling {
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
      const values = SKILL_VALUES[entry.dataName];
      if (entry.scaling.levels.length && values) entry.scaling.values = values;
    }

    const byCategory = (category: SkillEntry['category']) => [...uniqueSkills.values()].filter((entry) => entry.category === category);
    const resonance = stars
      .filter((star) => star.StarLevel >= 1 && star.StarLevel <= 5)
      .map((star) => {
        const dataName = star.SkillID3;
        const skill = dataName ? skillByDataName.get(dataName) : null;
        return {
          level: star.StarLevel,
          node: gameText(`UI.HeroWarehouse.Synergy.Node.${hero.ID}.${star.StarLevel}`),
          starId: star.ID,
          dataName: dataName || null,
          skillId: skill?.ID ?? null,
          iconSrc: skill ? skillIconSrc(skill) : null,
          name: skill ? gameText(skill.Name) : null,
          description: skill ? gameText(skill.Description) : null,
          ...skillCost(skill),
          deductList: star.DeductList || [],
          scaling: skill ? scalingForSlot(3) : { node: null, levels: [] }
        };
      });
    const baseUltimate = byCategory('ultimate')[0] ?? null;
    const skillGroups: Record<'normal' | 'skill' | 'ultimate', SkillEntry | null> & { resonance: typeof resonance } = {
      normal: byCategory('normal')[0] ?? null,
      skill: byCategory('skill')[0] ?? null,
      ultimate: baseUltimate,
      resonance
    };
    const talentNodes = heroTalentRows
      .filter((row) => row.HeroID === hero.ID)
      .map((row) => ({
        ...row,
        name: gameText(row.Name),
        description: gameText(row.Des),
        ...(row.Icon ? { iconSrc: iconSrc(row.Icon) } : {}),
        levels: (talentLevelsByGroup.get(row.LevelGroup) || []).map((level) => ({
          level: level.Level,
          skillRateMil: level.SkillRateMil ?? null,
          skillRate2Mil: level.SkillRate2Mil ?? null
        }))
      }));
    // Upgrade planner (level, ascension, skills, talents). Costs are compact
    // [materialKey, num] pairs; materialKey is 'cree' (currency 5) or an item id.
    const upgradeMaterials: UpgradePlan['materials'] = { cree: creeRef };
    const costOf = (deduct: Reward[] | undefined) =>
      (Array.isArray(deduct) ? deduct : []).flatMap((entry): Cost[] => {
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
      .map((row): [number, number] => [row.RequireExp ?? 0, row.RequireGold ?? 0]);
    if (levelCosts.length) for (const [key] of heroExpItems) upgradeMaterials[key] = materialRef(key);
    const nodeCost = (node: TalentNode, level: number) => costOf((talentLevelsByGroup.get(node.LevelGroup) || []).find((row) => row.Level === level)?.DeductList);
    const heroNodes = heroTalentRows.filter((row) => row.HeroID === hero.ID);
    const byUnlock = (a: TalentNode, b: TalentNode) => (a.UnlockList?.[0]?.Num ?? 0) - (b.UnlockList?.[0]?.Num ?? 0) || a.Slot - b.Slot;
    const upgrade: UpgradePlan = {
      maxLevel: upgradeMax,
      levels: levelCosts,
      expItems: heroExpItems,
      breaks: breaks.filter((row) => row.DeductList?.length).map((row) => ({ at: row.HeroLevelUpLimit, cost: costOf(row.DeductList) })),
      skills: heroNodes
        .filter((row) => row.NodeType === 1)
        .sort((a, b) => a.SkillSlot! - b.SkillSlot!)
        .map((row) => ({
          slot: row.SkillSlot,
          max: row.MaxLevel,
          costs: Array.from({ length: Math.max(0, row.MaxLevel - 1) }, (_, index) => nodeCost(row, index + 2))
        })),
      major: heroNodes.filter((row) => row.NodeType === 3).sort(byUnlock).map((row) => ({ name: gameText(row.Name), at: row.UnlockList?.[0]?.Num ?? null, cost: nodeCost(row, 1) })),
      minor: heroNodes.filter((row) => row.NodeType === 2).sort(byUnlock).map((row) => ({ at: row.UnlockList?.[0]?.Num ?? null, cost: nodeCost(row, 1) })),
      materials: upgradeMaterials
    };
    // Story chapters unlock with affinity levels (HobbyLevel.Archive); Cstory is the full text,
    // for a character without chapters.
    const chapterRows = hobbyLevelRows
      .filter((row) => row.HeroID === hero.ID && row.Archive && zhMap.has(row.Archive))
      .sort((a, b) => a.Level - b.Level);
    const storyChapters = chapterRows.map((row) => ({
      level: row.Level,
      title: gameText(row.ArchiveTitle),
      text: gameText(row.Archive)
    }));
    // What an affinity level adds to the stats: the sum at that level, like the rows of the breakthroughs.
    const affinityStats = hobbyLevelRows
      .filter((row) => row.HeroID === hero.ID && row.AttrTypeHp)
      .sort((a, b) => a.Level - b.Level)
      .map((row) => ({ Level: row.Level, AttrTypeAtt: row.AttrTypeAtt, AttrTypeHp: row.AttrTypeHp, AttrTypeDef: row.AttrTypeDef }));
    // Phone reaction messages (PlayEventLine, Review 2 = retired). Hero lines
    // carry the hero in their ID (300111 -> 3001); {0} is the stage or level.
    const reactions = (tableData.PlayEventLine || [])
      .filter((row) => row.Review !== 2 && (row.HeroId ?? Math.floor(row.ID / 100)) === hero.ID && zhMap.has(row.TextKey))
      .map((row) => ({ event: row.Event, text: gameText(row.TextKey) }));
    const voices = voiceRows
      .filter((row) => row.HeroID === hero.ID)
      .flatMap((row) => {
        // Chinese voice clip on R2 (voice/{File}.mp3; FileName is "(HeroVoices_X)File").
        const line = { ...row, name: gameText(row.VoiceName), description: gameText(row.VoiceDes), audioSrc: voiceSrc(row.FileName) };
        const take = voiceSrc(OTHER_TAKES[row.ID]);
        return take ? [line, { ID: `${row.ID}-2`, name: line.name, description: null, audioSrc: take }] : [line];
      });

    const card = {
      kind: 'character',
      id: hero.ID,
      path: entityPath('characters', hero.ID),
      name,
      description,
      story: storyChapters.some((chapter) => chapter.text.zh) ? null : story,
      storyChapters,
      reactions,
      profile: profile.rows,
      cv,
      cvPinyin: cvLatin,
      birthday: profile.birthday,
      dataName: hero.DataName || null,
      rareLevel: hero.RareLevel ?? null,
      power: (hero.Power ?? null) as number | null,
      unitId: (hero.UnitID ?? null) as number | null,
      role: heroRole(hero, unitById.get(hero.UnitID)),
      formation: classEntry(HERO_POSITION, unitById.get(hero.UnitID)?.Position),
      damage: classEntry(HERO_DAMAGE, HERO_DAMAGE_FIX[hero.ID] ?? unitById.get(hero.UnitID)?.DamageType),
      // Art registered under the ID fills what the data name does not name (3008.webp, the still of 4009).
      // Yuri, F., Luo Wuyuan and Farrar keep their splash under the id; the data name only finds a GIF or a farewell photo.
      assets: (() => {
        const named = splashForBase(splashBase(hero.DataName));
        const byId = splashForBase(String(hero.ID));
        const assets = { ...named };
        const fill = (key: 'animatedSrc' | 'staticSrc' | 'cardSrc' | 'avatarSrc' | 'subAnimatedSrc' | 'subStaticSrc' | 'subCardSrc' | 'subAvatarSrc') => {
          if (assets[key] == null && byId[key] != null) assets[key] = byId[key];
        };
        fill('animatedSrc');
        fill('staticSrc');
        fill('cardSrc');
        fill('avatarSrc');
        fill('subAnimatedSrc');
        fill('subStaticSrc');
        fill('subCardSrc');
        fill('subAvatarSrc');
        if (assets.subStaticSize == null && byId.subStaticSize != null) assets.subStaticSize = byId.subStaticSize;
        if (assets.favorCg == null && byId.favorCg != null) assets.favorCg = byId.favorCg;
        if (byId.staticSrc && /\/\d+_FullArt/.test(byId.staticSrc)) {
          assets.staticSrc = byId.staticSrc;
          if (byId.animatedSrc) assets.animatedSrc = byId.animatedSrc;
        }
        return assets;
      })(),
      /** The game's six cuts of the character for the Reconstruction, where the bucket has them. */
      shardArt: Boolean(mediaSrc('ui', `synergy_${hero.ID}_1`)),
      talentArtSrc: mediaSrc('ui', (tableData.HeroTalentLayout || []).find((row) => row.ID === unitById.get(hero.UnitID)?.Occupation)?.Bg),
      skillUnlocks: skillEntries,
      skills: [...uniqueSkills.values()],
      skillGroups,
      subcards,
      topics,
      levels,
      levelRange: levels.length ? { min: levels[0].Level, max: levels[levels.length - 1].Level } : null,
      breaks,
      affinityStats,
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
      provenance: { sourceFile: 'ScarletTide-ZeroEra-GameTables.zip', sourceTable: 'Hero' as string | null, originalId: hero.ID as number | string },
      raw: hero as GameTables['Hero'][number] | null
    };
    return card;
  });

  // Written in the text map, without a table row: the skills, talents and texts are real, and
  // there are no numbers of levels, no materials, no class and no row. The kind of damage is
  // the one the skill texts name.
  const TEXT_FILE = 'StringCn_zh-Hans.textmap.json';
  const fromTexts = written.characters.map((hero): (typeof fromTable)[number] => {
    const skills = hero.skills.map((skill, index): SkillEntry => ({
      star: skill.tier ?? 0,
      category: skill.slot === 'ultimate' ? (skill.tier ? 'resonance' : 'ultimate') : skill.slot,
      resonanceLevel: skill.tier,
      // A number to tell them apart: the game has none for them yet.
      skillId: hero.id * 100 + index + 1,
      iconSrc: skill.iconSrc,
      dataName: skill.dataName,
      name: skill.name,
      description: skill.description,
      cooldown: objectCooldown(skill.dataName),
      energy: null,
      charge: null,
      energyGain: energyGain(skill.dataName),
      scaling: { node: null, levels: [] }
    }));
    const groupOf = (category: SkillEntry['category']) => skills.find((skill) => skill.category === category) ?? null;
    const resonance = skills
      .filter((skill) => skill.category === 'resonance')
      .map(({ star, resonanceLevel, category, skillId, ...skill }) => ({ level: star, node: gameText(null), starId: hero.id * 100 + star, skillId, deductList: [], ...skill, scaling: { node: null, levels: [] } }));
    // The tree has the same fourteen places for everyone; known are the two skills and the two large nodes.
    const node = (slot: number, type: number) => ({ ID: hero.id * 1000 + 100 + slot, HeroID: hero.id, Slot: slot, NodeType: type, LevelGroup: 0, MaxLevel: 1, name: gameText(null), description: gameText(null), levels: [] });
    const talents = [node(1, 1), node(2, 1), ...hero.talents.map((talent) => ({ ...node(talent.slot, 3), name: talent.name, description: talent.description }))];
    const subcards = subcardsOf(hero.id);
    const texts = skills.map((skill) => skill.description.zh ?? '').join();
    return {
      kind: 'character',
      id: hero.id,
      path: hero.path,
      name: hero.name,
      description: hero.description ?? gameText(null),
      story: hero.storyChapters.length ? null : hero.story,
      storyChapters: hero.storyChapters,
      reactions: [],
      profile: hero.profile,
      cv: hero.cv,
      cvPinyin: cvPinyin(hero.cv.key, zhMap),
      birthday: hero.birthday,
      dataName: null,
      rareLevel: hero.rareLevel,
      power: null,
      unitId: null,
      role: null,
      formation: null,
      damage: classEntry(HERO_DAMAGE, texts.includes('法术伤害') ? 2 : texts.includes('物理伤害') ? 1 : undefined),
      assets: hero.assets,
      shardArt: Boolean(mediaSrc('ui', `synergy_${hero.id}_1`)),
      talentArtSrc: null,
      skillUnlocks: skills,
      skills,
      skillGroups: { normal: groupOf('normal'), skill: groupOf('skill'), ultimate: groupOf('ultimate'), resonance },
      subcards,
      topics: [],
      levels: [],
      levelRange: null,
      breaks: [],
      affinityStats: [],
      breakRange: null,
      talents,
      upgrade: { maxLevel: 1, levels: [], expItems: [], breaks: [], skills: [], major: [], minor: [], materials: {} },
      voices: hero.voices,
      counts: { skills: skills.length, subcards: subcards.length, levels: 0, voices: hero.voices.length, talents: talents.length, resonance: resonance.length },
      provenance: { sourceFile: TEXT_FILE, sourceTable: null, originalId: `Heroname.${hero.id}` },
      raw: null
    };
  });
  const characters = [...fromTable, ...fromTexts];

  const characterById = new Map(characters.map((hero) => [hero.id, hero]));
  /** What a page needs to link a character: name, page and the game's portrait. */
  const heroBrief = (hero: { id: number; name: GameText; path: string; assets?: Splash } | null | undefined) => (hero ? { id: hero.id, name: hero.name, path: hero.path, iconSrc: hero.assets?.avatarSrc ?? null } : null);

  return { unitById, HERO_ROLE, classEntry, characters, characterById, heroBrief };
}
