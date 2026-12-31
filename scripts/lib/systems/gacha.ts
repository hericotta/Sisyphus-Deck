/** Recruitment banners and their odds. */
import type { GameTables } from '../game-tables.ts';
import { literal } from '../textmap.ts';
import type { Needs } from '../types.ts';

/**
 * Pictures of the banners in the menu's list. The two limited ones carry the banner's number and show
 * its two characters; of the others one shows the crew, one a Tidemark.
 */
const BANNER_ART: Record<number, string> = { 2: 'img_ckbannerzx02', 4: 'img_ckbannerzx01', 11: 'img_cktab_11', 12: 'img_cktab_12' };
/**
 * The same of the banners that stand in the text alone: the beginners' and the standard one by name
 * (新手卡池, 常规卡池), 24 by its number; 22 has the figure of its character.
 */
const TEXT_BANNER_ART: Record<number, string> = { 20: 'gacha_banner_xinshoukachi', 21: 'gacha_banner_changuikachi', 22: 'gacha_img_luowuyuan1', 24: 'gacha_banner_up24' };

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
      // Beginners' extras: a 5★ of one's choice after so many pulls, and the ten-pulls sold at a
      // lower price. How much lower is not told: DiscountRate stands in rows without any, too.
      /** The character the first pull is fixed to. */
      firstFixed: row.FirstTimeFixedHero ? poolMember(row.FirstTimeFixedHero) : null,
      freePick: row.Free5StarTime && row.Free5StarList?.length ? { after: row.Free5StarTime, members: row.Free5StarList.map(poolMember).filter(Boolean) } : null,
      discountedTens: row.DiscountNum || null,
      costItem: row.GachaCostItem ? rewardRef({ ID: row.GachaCostItem, Type: 2, Num: row.GachaUniCost ?? 1 }) : null,
      pools
    };
  });

  return gachaBanners;
}

/**
 * Banners the game's text describes and no row of the Gacha table names yet. Their rules stand in
 * the text alone (GachaDescription and the lists of Gacha{5,4,3}StarHeroDes), so every number is
 * read from there: "5★基础概率2.4%，第61抽起每抽+3.0%，第70抽必出5★（综合3.00%）".
 */
export function buildTextBanners({ tableData, zhMap, mediaSrc, tidemarks, characters, rewardRef, textOrNull }: Needs<
  'tableData' | 'zhMap' | 'mediaSrc' | 'tidemarks' | 'characters' | 'rewardRef' | 'textOrNull'
>) {
  const listed = new Set((tableData.Gacha || []).map((row) => row.ID));
  const byName = new Map([
    ...characters.map((hero) => [hero.name.zh, { id: hero.id, name: hero.name, path: hero.path, rare: hero.rareLevel ?? null, image: hero.assets?.avatarSrc ?? null }] as const),
    ...tidemarks.map((card) => [card.name.zh, { id: card.id, name: card.name, path: card.path, rare: card.rareLevel ?? null, image: card.assets?.subAvatarSrc ?? null }] as const)
  ]);
  /** "【当期UP·50%】洛无愿；【其他5★失序者】零/利齿（5★只出失序者，不出汐痕）": the members, and which of them are UP. */
  const members = (key: string) => (zhMap.get(key) ?? '').replace(/（[^）]*）/g, '').split('；').flatMap((part) => {
    const up = /^【当期UP/.test(part);
    return part.replace(/^(?:【[^】]*】|[^：]*：)/, '').split('/').flatMap((name) => (byName.has(name) ? [{ ...byName.get(name)!, up }] : []));
  });
  const ids = [...zhMap.keys()].flatMap((key) => /^Gacha\.GachaDescription(\d+)$/.exec(key)?.[1] ?? []).map(Number).filter((id) => !listed.has(id)).sort((a, b) => a - b);
  const nameOf = (id: number) => textOrNull(`Gacha.GachaTabDes${id}`);
  /** Reads a number, or a percentage as a share, from a text. */
  const numberIn = (text: string, pattern: RegExp) => {
    const found = pattern.exec(text);
    return found ? Number(found[1]) : null;
  };
  const shareIn = (text: string, pattern: RegExp) => {
    const found = numberIn(text, pattern);
    return found === null ? null : Math.round(found * 100) / 10_000;
  };
  /** The way to a 5★: its chance, where the soft pity starts and the last pull. */
  const wayTo5 = (text: string) => ({
    pity5: numberIn(text, /第(\d+)抽必出/),
    base5: shareIn(text, /5★基础(?:概率)?([\d.]+)%/),
    softStart: numberIn(text, /第(\d+)抽起/),
    step: shareIn(text, /抽起(?:每抽)?\+([\d.]+)%/),
    total5: shareIn(text, /综合(?:概率)?([\d.]+)%/)
  });
  // The game has one set of odds texts for its new banners and names no banner in it. It is
  // taken for a banner whose own rules give the same way to a 5★, number for number.
  const oddsKey = (rare: number) => `Gacha.Gacha${rare}StarV3OddDes`;
  const oddsText = (rare: number) => zhMap.get(oddsKey(rare)) ?? '';
  const commonWay = JSON.stringify(wayTo5(oddsText(5)));
  return ids.map((id) => {
    const rules = zhMap.get(`Gacha.GachaDescription${id}`)!;
    const number = (pattern: RegExp) => numberIn(rules, pattern);
    const share = (pattern: RegExp) => shareIn(rules, pattern);
    const way = wayTo5(rules);
    const common = JSON.stringify(way) === commonWay;
    const kind = rules.startsWith('【UP失序者池') ? 'character' : rules.startsWith('【UP汐痕池') ? 'tidemark' : rules.startsWith('【新手池') ? 'beginner' : 'standard';
    // "可联络一次或联络十次（第一次联络十次七折，消耗7把），共可联络50次": it closes before a guaranteed 5★ could come.
    const firstTen = number(/第一次联络十次[^）]*消耗(\d+)把/);
    const crystals = number(/（(\d+)赤晶\/抽）/);
    const key = (num: number) => rewardRef({ ID: rules.includes('溯光密钥') ? 250002 : 250001, Type: 2, Num: num });
    const lasts = number(/共可联络(\d+)次/);
    // "累计联络300次后，可从萨卡多、利齿、…中任选1名5★失序者（限1次）"
    const [, after, choice] = /累计联络(\d+)次后，可从(.+?)中任选1名5★失序者/.exec(rules) ?? [];
    const sharedWith = /本池与「(.+?)」共用保底/.exec(rules)?.[1];
    const partner = sharedWith ? ids.find((other) => zhMap.get(`Gacha.GachaTabDes${other}`) === sharedWith)! : null;
    const pools = { 5: members(`Gacha.Gacha5StarHeroDes${id}`), 4: members(`Gacha.Gacha4StarHeroDes${id}`), 3: members(`Gacha.Gacha3StarHeroDes${id}`) };
    return {
      id,
      kind,
      group: kind === 'beginner' ? literal('新手池', 'Kênh tân thủ', 'Beginner banner') : textOrNull(`UI.Gacha.Category.${{ standard: 1, character: 2, tidemark: 3 }[kind]}`),
      name: nameOf(id),
      artSrc: mediaSrc('activity', TEXT_BANNER_ART[id]),
      description: textOrNull(`Gacha.GachaDescription${id}`),
      ...way,
      rates: common ? { 5: textOrNull(oddsKey(5)), 4: textOrNull(oddsKey(4)), 3: textOrNull(oddsKey(3)) } : null,
      // Only the standard one names its 4★ chance itself; the UP Tidemark ones no guarantee of a 4★ either.
      rate4: share(/4★基础概率([\d.]+)%/) ?? (common ? shareIn(oddsText(4), /4★基础概率([\d.]+)%/) : null),
      pity4: number(/每(\d+)抽必出4★/) ?? numberIn(zhMap.get(`Gacha.GachaTitleGuarantee${id}`) ?? '', /每(\d+)次联络必出4星/) ?? (common ? numberIn(oddsText(4), /每(\d+)抽必出1个4★/) : null),
      // Only if a 5★ starts the count to the guaranteed 4★ anew do the stated 18.5% become the
      // stated 20.58% (tests/gacha-sim.test.mjs).
      fiveRestarts4: true,
      // Chance that a 5★ is the UP one, and the share of the UP ones among the 4★.
      upRate: share(/出5★时(?:有)?(\d+)%/),
      upRate4: share(/4★中有(\d+)%/),
      freePick: after ? { after: Number(after), members: choice.split('、').flatMap((name) => byName.get(name) ?? []) } : null,
      /** What the first ten-pull costs, which is sold at a lower price, and the pulls after which the banner is gone. */
      firstTen: firstTen ? key(firstTen) : null,
      lasts,
      // Nothing to choose from: each has its UP members set.
      featured: [],
      sharedWith: partner ? nameOf(partner) : null,
      // Banners of one group count their pulls to the 5★ together.
      pityGroup: partner ? Math.min(id, partner) : null,
      costItem: key(1),
      // The one for beginners names no price in crystals.
      costCrystal: crystals ? rewardRef({ ID: 7, Type: 1, Num: crystals }) : null,
      pools
    };
  });
}

/**
 * The two limited kinds of banner. The game has their rules, but no banner of either kind: the
 * points gathered on them (screen texts), and what becomes of points left over (the mail sent then).
 */
export function buildLimitedBanners({ zhMap, rewardRef, textOrNull }: Needs<'zhMap' | 'rewardRef' | 'textOrNull'>) {
  const mail = zhMap.get('GachaSparkMail.ExpireContent') ?? '';
  // "已按 1 点 = 5 深海化石（250003）自动转化发放"
  const [, points, num, item] = /(\d+) 点 = (\d+) [^（]+（(\d+)）/.exec(mail) ?? [];
  return {
    kinds: [textOrNull('UI.Gacha.Category.4'), textOrNull('UI.Gacha.Category.5')],
    name: textOrNull('UI.Gacha.Spark.Title'),
    text: textOrNull('UI.Gacha.Spark.Subtitle'),
    leftover: item ? { points: Number(points), reward: rewardRef({ ID: Number(item), Type: 2, Num: Number(num) }) } : null,
    // "70 抽保底计数已完整继承至下一期同类限定卡池"
    keptPity: Number(/(\d+) 抽保底计数已完整继承/.exec(mail)?.[1]) || null
  };
}

export function buildGachaOdds({ tableData, gachaBanners, textBanners }: Needs<'tableData' | 'gachaBanners' | 'textBanners'>) {
  // ---- Gacha odds curves (GachaOddsHero / GachaOddsSubCard) ----
  // Each row is one pull since the last 5★: the 5★ weight (‰) for that pull.
  // A banner uses the table whose length equals its 5★ hard pity (70 / 50);
  // the consolidated rates this gives (2.14% / 3.15%) match the in-game text.
  const fromTable = (rows: GameTables['GachaOddsHero']) => rows.slice().sort((a, b) => a.ID - b.ID).map((row) => ((row.WeightList || []).find((w) => w.Rare === 5)?.Weight ?? 0) / 1000);
  const oddsCurve = (chances: number[]) => {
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
    { id: 'character', curve: oddsCurve(fromTable(tableData.GachaOddsHero || [])) },
    { id: 'tidemark', curve: oddsCurve(fromTable(tableData.GachaOddsSubCard || [])) }
  ]
    .filter((entry) => entry.curve)
    .map((entry) => ({ ...entry.curve!, id: entry.id, banners: gachaBanners.filter((banner) => banner.pity5 === entry.curve!.hard).map((banner) => ({ id: banner.id, name: banner.name })) }));

  // The banners of the text alone tell their curve in words; all that can reach a 5★ for sure have the same one.
  // Its consolidated rate comes out as the 3.00% they state (tests/modes.test.mjs).
  const first = textBanners.find((banner) => banner.pity5);
  if (first?.pity5 && first.base5 && first.softStart && first.step) {
    const { pity5, base5, softStart, step } = first;
    const chances = Array.from({ length: pity5 }, (_, index) => (index + 1 === pity5 ? 1 : Math.min(1, base5 + Math.max(0, index + 2 - softStart) * step)));
    const same = textBanners.filter((banner) => banner.pity5 === pity5 && banner.base5 === base5 && banner.softStart === softStart && banner.step === step);
    gachaOdds.unshift({ ...oddsCurve(chances)!, id: 'new', banners: same.map((banner) => ({ id: banner.id, name: banner.name })) });
  }

  return gachaOdds;
}
