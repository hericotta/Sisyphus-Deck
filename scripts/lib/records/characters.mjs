/** Playable characters (table Hero and the tables around it). */
import fs from 'node:fs';
import path from 'node:path';
import { splashBase } from '../art.mjs';
import { ROOT, readJson } from '../sources.mjs';
import { cvPinyin, entityPath } from '../textmap.mjs';

export function buildCharacters({
  tableData, zhMap, gameText, profileOf, skillByDataName, skillIconSrc, voiceSrc,
  splashForBase, tidemarks, itemOf
}) {
  const {
    HeroTalentLevel: heroTalentLevelRows, Unit: unitRows, Hero: heroRows, HeroStar: heroStarRows,
    HeroLevel: heroLevelRows, HeroBreak: heroBreakRows, CrewTopic: crewTopicRows,
    HeroTalentNode: heroTalentRows, HobbyLevel: hobbyLevelRows, Voice: voiceRows
  } = tableData;
  console.log('Building characters...');
  const talentLevelsByGroup = new Map();
  for (const row of heroTalentLevelRows) {
    if (!talentLevelsByGroup.has(row.LevelGroup)) talentLevelsByGroup.set(row.LevelGroup, []);
    talentLevelsByGroup.get(row.LevelGroup).push(row);
  }
  for (const rows of talentLevelsByGroup.values()) rows.sort((a, b) => a.Level - b.Level);

  // Archive chapters for heroes whose HobbyLevel rows are absent from the
  // official tables (Chinese source only, provenance kept per chapter).
  const archiveStoryPath = path.join(ROOT, 'data', 'archive-overlay', 'character-story.json');
  const archiveStory = fs.existsSync(archiveStoryPath) ? readJson(archiveStoryPath) : {};
  // In-repo VI/EN for those chapters, keyed by "heroId:level" (never invented at build time).
  const archiveStoryTranslationsPath = path.join(ROOT, 'data', 'archive-overlay', 'character-story-translations.json');
  const archiveStoryTranslations = fs.existsSync(archiveStoryTranslationsPath) ? readJson(archiveStoryTranslationsPath) : {};
  // "档案三", in the words the text map uses for the other heroes.
  const archiveStoryTitle = (zh) => {
    const number = '一二三四五六'.indexOf(zh.replace('档案', '')) + 1;
    return { key: null, zh, vi: number ? `Hồ sơ ${number}` : null, en: number ? `Archive ${['I', 'II', 'III', 'IV', 'V', 'VI'][number - 1]}` : null };
  };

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
      name: gameText(def.name),
      description: gameText(def.desc)
    };
  };
  // Name / link / rarity / R2 icon of an upgrade material.
  const materialRef = (id) => {
    const item = itemOf('Goods', id);
    return { name: item?.name ?? null, path: item?.path ?? null, rare: item?.rareLevel ?? null, iconSrc: item?.iconSrc ?? null };
  };
  // Currency 5 (Res table) is 贝里 / Cree: the coin every upgrade spends.
  const cree = itemOf('Res', 5);
  const creeRef = { name: cree.name, path: cree.path, rare: cree.rareLevel, iconSrc: cree.iconSrc };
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
    // Only the Ultimates: for the other skills the table's cooldown is an older value than the one in the description.
    const ultimateCost = (skill) => ({ cooldown: Number(skill?.CD) || null, energy: Number(skill?.Cost) || null });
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
          iconSrc: skillIconSrc(skill),
          dataName,
          name: gameText(skill.Name),
          description: gameText(skill.Description),
          ...(ultimateMatch ? ultimateCost(skill) : {})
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
    const subcards = tidemarks
      .filter((card) => card.heroId === hero.ID)
      .map((card) => ({
        id: card.id,
        path: card.path,
        iconSrc: card.assets?.subAvatarSrc ?? null,
        name: card.name,
        rareLevel: card.rareLevel,
        levelRange: card.levelRange,
        counts: card.counts
      }));
    const topics = crewTopicRows
      .filter((row) => Array.isArray(row.Heroes) && row.Heroes.includes(hero.ID))
      .map((row) => ({ id: row.ID, title: gameText(row.Title) }));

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
          iconSrc: skill ? skillIconSrc(skill) : null,
          name: skill ? gameText(skill.Name) : null,
          description: skill ? gameText(skill.Description) : null,
          ...ultimateCost(skill),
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
        name: gameText(row.Name),
        description: gameText(row.Des),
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
      major: heroNodes.filter((row) => row.NodeType === 3).sort(byUnlock).map((row) => ({ name: gameText(row.Name), at: row.UnlockList?.[0]?.Num ?? null, cost: nodeCost(row, 1) })),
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
          title: gameText(row.ArchiveTitle),
          text: gameText(row.Archive)
        }))
      : (archiveStory.chapters?.[String(hero.ID)] ?? []).map((chapter) => {
          const translated = archiveStoryTranslations.chapters?.[`${hero.ID}:${chapter.level}`];
          return {
            level: chapter.level,
            title: archiveStoryTitle(chapter.title),
            text: { key: null, zh: chapter.text, vi: translated?.vi ?? null, en: translated?.en ?? null }
          };
        });
    // Phone reaction messages (PlayEventLine, Review 2 = retired). Hero lines
    // carry the hero in their ID (300111 -> 3001); {0} is the stage or level.
    const reactions = (tableData.PlayEventLine || [])
      .filter((row) => row.Review !== 2 && (row.HeroId ?? Math.floor(row.ID / 100)) === hero.ID && zhMap.has(row.TextKey))
      .map((row) => ({ event: row.Event, text: gameText(row.TextKey) }));
    const voices = voiceRows
      .filter((row) => row.HeroID === hero.ID)
      .map((row) => ({
        ...row,
        name: gameText(row.VoiceName),
        description: gameText(row.VoiceDes),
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
      profile: profile.rows,
      cv,
      cvPinyin: cvLatin,
      birthday: profile.birthday,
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

  const characterById = new Map(characters.map((hero) => [hero.id, hero]));
  /** What a page needs to link a character: name, page and the game's portrait. */
  const heroBrief = (hero) => (hero ? { id: hero.id, name: hero.name, path: hero.path, iconSrc: hero.assets?.avatarSrc ?? null } : null);

  return { unitById, HERO_ROLE, classEntry, characters, characterById, heroBrief };
}
