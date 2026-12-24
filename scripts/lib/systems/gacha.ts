/** Recruitment banners and their odds. */
import type { GameTables } from '../game-tables.ts';
import type { Needs } from '../types.ts';

/**
 * Pictures of the banners in the menu's list. The two limited ones carry the banner's number and show
 * its two characters; of the others one shows the crew, one a Tidemark.
 */
const BANNER_ART: Record<number, string> = { 2: 'img_ckbannerzx02', 4: 'img_ckbannerzx01', 11: 'img_cktab_11', 12: 'img_cktab_12' };

export function buildGacha({ tableData, zhMap, mediaSrc, tidemarks, characterById, rewardRef, textOrNull }: Needs<
  'tableData' | 'zhMap' | 'mediaSrc' | 'tidemarks' | 'characterById' | 'rewardRef' | 'textOrNull'
>) {
  const gachaPoolById = new Map((tableData.GachaPool || []).map((pool) => [pool.ID, pool]));
  const gachaTypeByType = new Map((tableData.GachaType || []).map((row) => [row.GachaType, row]));
  function poolMember(id: number) {
    const hero = characterById.get(id);
    if (hero) return { id, name: hero.name, path: hero.path, rare: hero.rareLevel ?? null, image: hero.assets?.avatarSrc ?? null };
    const card = tidemarks.find((tidemark) => tidemark.id === id);
    return card ? { id, name: card.name, path: card.path, rare: card.rareLevel ?? null, image: card.assets?.subAvatarSrc ?? null } : null;
  }
  // A mixed pool has a group of characters and a group of Tidemarks, each with its weight.
  // The table has no weight inside a group, so its members share it evenly.
  function poolMembers(poolId: number) {
    const groups = (gachaPoolById.get(poolId)?.CardPoolList || []).filter((group) => group.CardIDList?.length);
    const total = groups.reduce((sum, group) => sum + group.CardWeight, 0);
    return groups.flatMap((group) => {
      const members = group.CardIDList!.map(poolMember).filter(Boolean);
      return members.map((member) => ({ ...member, share: group.CardWeight / total / members.length }));
    });
  }
  const percent = (key: string) => {
    const found = /(\d+(?:\.\d+)?)%/.exec(zhMap.get(key) ?? '');
    return found ? Number(found[1]) / 100 : null;
  };
  // Internal test pools (e.g. 测试混池) are not player-facing.
  const gachaBanners = (tableData.Gacha || []).filter((row) => !/测试/.test(zhMap.get(row.GachaTabDes) || '')).map((row) => {
    const type = gachaTypeByType.get(row.GachaType) || {} as Partial<GameTables['GachaType'][number]>;
    const pools = { 5: poolMembers(row.Rare5Pool), 4: poolMembers(row.Rare4Pool), 3: poolMembers(row.Rare3Pool) };
    // One not chosen can still come as an ordinary 5★ (banner rules); taken to be as likely
    // as each of the other characters.
    const share = pools[5].find((member) => characterById.has(member.id))?.share;
    return {
      id: row.ID,
      kind: row.GachaType === 2 ? 'tidemark' : 'character',
      name: textOrNull(row.GachaTabDes) || textOrNull(row.GachaBgDes),
      artSrc: mediaSrc('activity', BANNER_ART[row.ID]),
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
      // Scarlet Crystal, the free kind of the game's "diamonds", pays when a key is missing.
      costCrystal: row.GachaCostDiamond ? rewardRef({ ID: 7, Type: 1, Num: row.GachaCostDiamond }) : null,
      // Chance that a 5★ is the chosen featured one (‰), limited banners only.
      upRate: row.Rare5UpOdds ? row.Rare5UpOdds / 1000 : null,
      // The characters a player can choose to feature, the default first.
      featured: (row.Rare5UpPoolList || []).flatMap(poolMembers).map((member) => ({ ...member, share })),
      // The 4★ chance the game states: with the 10-pull guarantee it gives exactly the
      // consolidated rate the game states next to it (tests/gacha-sim.test.mjs).
      rate4: percent(row.Gacha4StarHeroOddDes),
      // Whether a 5★ also starts the count to the guaranteed 4★ anew. Only so do the stated
      // 15% become the stated 18.09% (characters), and only without it 10% become 15.35% (Tidemarks).
      fiveRestarts4: row.GachaType !== 2,
      costItem: row.GachaCostItem ? rewardRef({ ID: row.GachaCostItem, Type: 2, Num: row.GachaUniCost ?? 1 }) : null,
      pools
    };
  });

  return gachaBanners;
}

export function buildGachaOdds({ tableData, gachaBanners }: Needs<'tableData' | 'gachaBanners'>) {
  // ---- Gacha odds curves (GachaOddsHero / GachaOddsSubCard) ----
  // Each row is one pull since the last 5★: the 5★ weight (‰) for that pull.
  // A banner uses the table whose length equals its 5★ hard pity (70 / 50);
  // the consolidated rates this gives (2.14% / 3.15%) match the in-game text.
  const oddsCurve = (rows: GameTables['GachaOddsHero']) => {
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
    .map((entry) => ({ ...entry.curve!, id: entry.id, banners: gachaBanners.filter((banner) => banner.pity5 === entry.curve!.hard).map((banner) => ({ id: banner.id, name: banner.name })) }));

  return gachaOdds;
}
