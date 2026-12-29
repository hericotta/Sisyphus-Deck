/** Tidemarks (table SubCard), and those the text map alone describes (upcoming.ts). */
import { splashBase } from '../art.ts';
import type { GameTables } from '../game-tables.ts';
import { entityPath } from '../textmap.ts';
import type { Needs } from '../types.ts';

export function buildTidemarks({ tableData, gameText, heroById, heroName, iconSrc, splashForBase, written }: Needs<'tableData' | 'gameText' | 'heroById' | 'heroName' | 'iconSrc' | 'splashForBase' | 'written'>) {
  const {
    SubCardLevel: subCardLevelRows, SubCardBreak: subCardBreakRows,
    SubCardTalentPool: subCardTalentPoolRows, SubCardTalent: subCardTalentRows,
    SubCardTalentLevel: subCardTalentLevelRows, SubCard: subCardRows
  } = tableData;
  const NO_TEXT = gameText(null);
  console.log('Building Tidemarks (SubCard)...');
  const subCardLevelsByCard = new Map<number, GameTables['SubCardLevel']>();
  for (const row of subCardLevelRows) {
    if (!subCardLevelsByCard.has(row.SubCardID)) subCardLevelsByCard.set(row.SubCardID, []);
    subCardLevelsByCard.get(row.SubCardID)!.push(row);
  }
  for (const rows of subCardLevelsByCard.values()) rows.sort((a, b) => a.Level - b.Level);

  const subCardBreaksByCard = new Map<number, GameTables['SubCardBreak']>();
  for (const row of subCardBreakRows) {
    if (!subCardBreaksByCard.has(row.SubCardID)) subCardBreaksByCard.set(row.SubCardID, []);
    subCardBreaksByCard.get(row.SubCardID)!.push(row);
  }
  for (const rows of subCardBreaksByCard.values()) rows.sort((a, b) => a.BreakLevel - b.BreakLevel);

  const subCardTalentPoolById = new Map(subCardTalentPoolRows.map((row) => [row.ID, row]));
  const subCardTalentById = new Map(subCardTalentRows.map((row) => [row.ID, row]));
  const subCardTalentLevelsByTalent = new Map<number, GameTables['SubCardTalentLevel']>();
  for (const row of subCardTalentLevelRows) {
    if (!subCardTalentLevelsByTalent.has(row.SubCardTalentID)) subCardTalentLevelsByTalent.set(row.SubCardTalentID, []);
    subCardTalentLevelsByTalent.get(row.SubCardTalentID)!.push(row);
  }
  for (const rows of subCardTalentLevelsByTalent.values()) rows.sort((a, b) => a.Level - b.Level);

  const fromTable = subCardRows.map((card) => {
    const levels = subCardLevelsByCard.get(card.ID) || [];
    const breaks = (subCardBreaksByCard.get(card.ID) || []).map((row) => ({
      ...row,
      starDesValue: gameText(row.StarDes)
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
          name: gameText(talent.Name),
          description: gameText(talent.Des),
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
      value: gameText(key)
    }));
    return {
      kind: 'tidemark',
      id: card.ID,
      path: entityPath('tidemarks', card.ID),
      slug: `tidemark-${card.ID}`,
      name: gameText(card.Name),
      description: gameText(card.Description),
      story: gameText(card.Cexprience),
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
        sourceTable: 'SubCard' as string | null,
        originalId: card.ID as number | string
      },
      raw: card as GameTables['SubCard'][number] | null
    };
  });
  // No table row: no levels, no breakthroughs, no talents of their own.
  const fromTexts = written.tidemarks.map((card): (typeof fromTable)[number] => ({
    kind: 'tidemark',
    id: card.id,
    path: card.path,
    slug: `tidemark-${card.id}`,
    name: card.name,
    description: card.description ?? NO_TEXT,
    story: card.story ?? NO_TEXT,
    dataName: null,
    rareLevel: card.rareLevel,
    heroId: card.heroId,
    hero: card.heroId ? { id: card.heroId, path: entityPath('characters', card.heroId), name: heroName.get(card.heroId) ?? gameText(`Heroname.${card.heroId}`) } : null,
    assets: card.assets,
    equipDesc: card.equipDesc,
    equipBuff: [],
    unlockTalentPools: [],
    talents: [],
    levels: [],
    levelRange: null,
    breaks: [],
    breakRange: null,
    counts: { levels: 0, breaks: 0, talents: 0, equipDescTiers: card.equipDesc.length },
    provenance: { sourceFile: 'StringCn_zh-Hans.textmap.json', sourceTable: null, originalId: `SubCardName.${card.id}` },
    raw: null
  }));
  const tidemarks = [...fromTable, ...fromTexts];
  const tidemarkById = new Map(tidemarks.map((card) => [card.id, card]));

  return { tidemarks, tidemarkById };
}
