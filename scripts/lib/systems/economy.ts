/** Currencies: what the whole game gives, paid top-ups and shops. */
import type { GameTables, Reward } from '../game-tables.ts';
import { literal } from '../textmap.ts';
import type { GameText, Needs, PageRef, Text } from '../types.ts';

/** How much of each currency something gives, by the ID of the currency. */
type Amounts = Record<string, number>;
/** One line of a category: what gives the amounts. */
interface TotalItem {
  id: string;
  name?: Text | null;
  sub?: Text | null;
  path?: string | null;
  level?: number | null;
  threshold?: number | null;
  unit?: string;
  levels?: number;
  day?: number;
  amounts: Amounts;
}

export function buildResourceTotals({
  tableData, characterById, packContents, storyChapterById, stages, textOrNull,
  resDungeons, achievementTypes
}: Needs<
  'tableData' | 'characterById' | 'packContents' | 'storyChapterById' | 'stages' | 'textOrNull' | 'resDungeons' | 'achievementTypes'
>) {
  // ---- Whole-game totals of the gacha currencies (Scarlet Crystal, two key items) ----
  // Only fixed rewards count: every source below gives a set amount, never a random roll.
  // LoginReward.DeductList is the make-up check-in cost, not a reward, so it is skipped.
  const totalTargets = [
    { id: 'crystal', type: 1, itemId: 7, name: textOrNull('Resource.1007') },
    { id: 'keyStandard', type: 2, itemId: 250001, name: textOrNull('Material.250001') },
    { id: 'keyLimited', type: 2, itemId: 250002, name: textOrNull('Material.250002') }
  ];
  const amountsOf = (list: Reward[] | Reward | null | undefined) => {
    const out: Amounts = {};
    for (const reward of Array.isArray(list) ? list : list ? [list] : []) {
      const target = totalTargets.find((entry) => entry.type === reward.Type && entry.itemId === reward.ID);
      if (target) out[target.id] = (out[target.id] || 0) + (reward.Num || 0);
    }
    return out;
  };
  const hasAmount = (amounts: Amounts) => Object.values(amounts).some((value) => value > 0);
  const stageDropAmounts = (row: GameTables['Stage'][number]) => amountsOf(packContents(row.DropID).filter(({ chance }) => chance === 1).map(({ reward, num }) => ({ ...reward, Num: num })));
  const normalizedStageById = new Map(stages.map((stage) => [stage.id, stage]));
  const stageItems = (type: number): TotalItem[] =>
    (tableData.Stage || [])
      .filter((row) => row.StageType === type)
      .map((row) => {
        const stage = normalizedStageById.get(row.ID);
        return { id: `stage-${row.ID}`, name: stage?.name ?? null, sub: stage?.chapter?.name ?? null, path: stage?.path ?? null, amounts: stageDropAmounts(row) };
      })
      .filter((item) => hasAmount(item.amounts));
  const progressRows = (predicate: (row: GameTables['ProgressBox'][number]) => boolean) => (tableData.ProgressBox || []).filter(predicate).sort((a, b) => a.Type - b.Type || (a.Activity ?? 0) - (b.Activity ?? 0));
  const resDungeonByStage = new Map(resDungeons.flatMap((dungeon) => dungeon.stages.map((stage) => [stage.id, dungeon] as const)));
  // Some titles are only on the achievement screen, not in the text map.
  const achievementTitle = new Map(achievementTypes.flatMap((type) => type.entries).map((entry) => [entry.id, entry.title]));
  const totalCategories = ([
    { id: 'mainStages', items: stageItems(1) },
    { id: 'storyStages', items: stageItems(6) },
    {
      id: 'resDungeons',
      items: stageItems(7).map((item) => {
        const stageId = Number(item.id.slice(6));
        const sub = resDungeonByStage.get(stageId)?.subtitle ?? item.sub;
        // Dungeon and chapter share one name, with five to seven levels each: show the recommended level instead.
        return sub?.zh === item.name?.zh ? { ...item, sub: null, level: normalizedStageById.get(stageId)?.commentLevel ?? null } : { ...item, sub };
      })
    },
    {
      id: 'chapterProgress',
      items: progressRows((row) => row.Type >= 301 && row.Type < 400).map((row) => ({ id: `pb-${row.ID}`, name: storyChapterById.get(row.Type - 300)?.name ?? null, threshold: row.Activity ?? null, unit: 'star', amounts: amountsOf(row.RewardList) }))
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
      items: (tableData.TaskAchievement || []).filter((row) => row.Open !== 0).map((row) => ({ id: `ta-${row.ID}`, name: achievementTitle.get(row.ID) ?? null, amounts: amountsOf(row.RewardList) }))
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
  ] as { id: string; items: TotalItem[] }[])
    .map((category) => ({ ...category, items: category.items.filter((item) => hasAmount(item.amounts)) }))
    .filter((category) => category.items.length);
  const monthlyLogin = (tableData.LoginReward || []).filter((row) => row.Type === 1);
  const recurringTotals = [
    { id: 'dailyActivity', period: 'day', amounts: amountsOf(progressRows((row) => row.Type === 1).flatMap((row) => row.RewardList || [])) },
    { id: 'weeklyActivity', period: 'week', amounts: amountsOf(progressRows((row) => row.Type === 3).flatMap((row) => row.RewardList || [])) },
    { id: 'monthlyLogin', period: 'month', days: monthlyLogin.length, amounts: amountsOf(monthlyLogin.flatMap((row) => [...(row.RegularRewardList || []), ...(row.ExtraRewardList || [])])) },
    { id: 'deckDaily', period: 'day', amounts: amountsOf(tableData.SdReward.filter((row) => row.Type <= 3).flatMap((row) => row.Rewards)) }
  ].filter((entry) => hasAmount(entry.amounts));
  // Shop rate: the item shop sells one standard key for 150 Scarlet Crystal.
  const keyShopRow = (tableData.ShopRefreshPool || []).find((row) => row.Reward?.ID === 250001 && row.Deduct?.Type === 1 && row.Deduct?.ID === 7);
  const resourceTotals = {
    targets: totalTargets.map(({ id, name }) => ({ id, name })),
    categories: totalCategories,
    recurring: recurringTotals,
    crystalPerKey: keyShopRow?.Deduct?.Num ?? null
  };

  return { keyShopRow, resourceTotals };
}

/** "<color=#474747>【出航里程】</color>": the game's colours and sizes are not the site's. */
const plain = (text: string) => text.replace(/<\/?(?:color|size)(?:=[^<>]*)?>/g, '').replace(/^ +$/gm, '');
const withoutTags = (text: GameText | null): GameText | null => text && {
  ...text,
  zh: text.zh && plain(text.zh),
  vi: text.vi && plain(text.vi),
  en: text.en && plain(text.en),
  ...(text.translations && { translations: Object.fromEntries(Object.entries(text.translations).map(([lang, words]) => [lang, plain(words)])) })
};

export function buildTopUp({ tableData, zhMap, mediaSrc, items, characters, textOrNull, keyShopRow, gachaBanners }: Needs<
  'tableData' | 'zhMap' | 'mediaSrc' | 'items' | 'characters' | 'textOrNull' | 'keyShopRow' | 'gachaBanners'
>) {
  // ---- Paid top-ups (Recharge / RechargeDiamond / RechargeLimit) ----
  const rechargeById = new Map((tableData.Recharge || []).map((row) => [row.ID, row]));
  const coreToCrystal = (tableData.ShopRefreshPool || []).find((row) => row.Deduct?.Type === 1 && row.Deduct?.ID === 6 && row.Reward?.Type === 1 && row.Reward?.ID === 7);
  // ---- Month card, pass, gift packs and events: no table has them, only the text ----
  // A pack says what is in it at the end of a greeting: "准备多点有备无患！即刻领取溯光密钥×1+精神力恢复试剂×3。"
  // (until 2026-12-30 "打开获得溯光密钥×1、精神力恢复试剂×3。"). One pack holds a character.
  const byName = new Map<string | null, PageRef>([
    ...items.map(({ name, path, iconSrc, rareLevel }) => [name?.zh ?? null, { name, path, iconSrc, rareLevel }] as const),
    ...characters.map(({ name, path, assets, rareLevel }) => [name.zh, { name, path, iconSrc: assets?.avatarSrc ?? null, rareLevel }] as const)
  ]);
  const itemPath = (id: number) => items.find((item) => item.id === id)?.path ?? null;
  // Shop posters that bear the name of a pack: 新手礼包 (three of them) and 失序者特供培训.
  const PACK_ART: Record<number, string> = { 267: 'shop_rec_art_xinshoulibao', 268: 'shop_rec_art_xinshoulibao', 269: 'shop_rec_art_xinshoulibao', 276: 'shop_rec_art_tegongpeixun' };
  const packs = (first: number, last: number) => Array.from({ length: last - first + 1 }, (_, index) => first + index).flatMap((id) => {
    const contents = /(?:即可获得|后可获得|即刻领取|为你准备的|奖励是)([^。！]*×\d+)/.exec(zhMap.get(`BoxDes.${id}`) ?? '')?.[1];
    if (!contents) return [];
    return {
      id,
      name: textOrNull(`Box.${id}`),
      path: itemPath(id),
      artSrc: mediaSrc('activity', PACK_ART[id]),
      contents: contents.split('+').flatMap((part) => {
        const [, name, num] = /^(.+?)(?:×(\d+))?$/.exec(part)!;
        const found = byName.get(name);
        return found ? { ...found, num: num ? Number(num) : null } : [];
      })
    };
  });
  const topUp = {
    currency: textOrNull('Resource.1006'),
    currencyDescription: textOrNull('ResourceDes.1006'),
    crystal: textOrNull('Resource.1007'),
    // Shop rate for turning the paid currency into Scarlet Crystal (1 : 1 in the current data).
    coreToCrystal: coreToCrystal ? { cost: coreToCrystal.Deduct.Num, gain: coreToCrystal.Reward.Num } : null,
    crystalPerKey: keyShopRow?.Deduct?.Num ?? null,
    key: keyShopRow ? textOrNull('Material.250001') : null,
    packs: (tableData.RechargeDiamond || [])
      .filter((row) => row.Online !== 0)
      .sort((a, b) => (a.Order ?? a.ID) - (b.Order ?? b.ID))
      .map((row) => ({
        id: row.ID,
        name: textOrNull(`UI.Pay.Product.${row.ID}`),
        priceCny: rechargeById.get(row.PayID)?.China ?? row.PayID,
        priceOther: rechargeById.get(row.PayID)?.Other ?? null,
        base: row.Num ?? 0,
        firstBonus: row.FirstExtraNum ?? 0,
        bonus: row.OtherExtraNum ?? 0
      })),
    limits: (tableData.RechargeLimit || []).filter((row) => row.AgeMax !== undefined).map((row) => ({ id: row.ID, ageMin: row.AgeMin, ageMax: row.AgeMax, single: row.SingleMax ?? 0, monthly: row.MonthMax ?? 0 })),
    // What one pull costs when it is paid in Scarlet Crystal instead of a key.
    crystalPerPull: Object.fromEntries(['character', 'tidemark'].map((kind) => [kind, gachaBanners.find((banner) => banner.kind === kind)?.costCrystal?.num ?? null])),
    monthCard: { artSrc: mediaSrc('activity', 'shop_rec_art_yueka'), name: textOrNull('UI.MonthCard.Name'), rules: textOrNull('UI.MonthCard.RuleBody'), note: textOrNull('UI.MonthCard.AdultNotice') },
    pass: {
      // The Crowdin translation of UI.Main.Pass says "Contract", which is not this name.
      name: textOrNull('UI.Recharge.Rebate.Pass'),
      rules: withoutTags(textOrNull('UI.BattlePass.RuleBody')),
      tiers: [
        { name: textOrNull('UI.Recharge.Rebate.PassNormal'), path: itemPath(390203), iconSrc: mediaSrc('activity', 'pass_icon_yuanyang') },
        { name: textOrNull('UI.Recharge.Rebate.PassHigh'), path: itemPath(390204), iconSrc: null }
      ]
    },
    firstGift: { artSrc: mediaSrc('activity', 'shouchong_bg'), name: textOrNull('UI.FirstCharge.Title'), text: textOrNull('UI.FirstCharge.BarLocked'), rules: textOrNull('UI.FirstCharge.RuleBody'), days: packs(279, 281) },
    giftPacks: packs(261, 278),
    cumulative: { artSrc: mediaSrc('activity', 're_kv_cumulative'), name: textOrNull('UI.Recharge.Cumulative.Tab'), text: textOrNull('UI.Recharge.Cumulative.Intro'), rules: textOrNull('UI.Recharge.Cumulative.RuleBody') },
    rebate: { artSrc: mediaSrc('activity', 'chongzhifanli_img_bg'), name: textOrNull('UI.Recharge.Rebate.Tab'), text: textOrNull('UI.Recharge.Rebate.Intro'), rules: textOrNull('UI.Recharge.Rebate.RuleBody') },
    refund: { name: textOrNull('UI.Pay.Clawback.Title'), text: textOrNull('UI.Pay.Clawback.DebtNote') }
  };

  return topUp;
}

export function buildShops({ tableData, mediaSrc, tidemarks, characterById, rewardRef, textOrNull }: Needs<
  'tableData' | 'mediaSrc' | 'tidemarks' | 'characterById' | 'rewardRef' | 'textOrNull'
>) {
  // ---- Shops (Shop / ShopSlot / ShopRefreshPool) ----
  // Only pools reachable from a ShopSlot are on sale. RefreshCycle: 1 daily,
  // 2 weekly, 3 monthly, none = lifetime limit (matches the 每周限购 label of the
  // special shop and the "refreshes on the 1st" comment of the exchange shop).
  // The guild shop (no guild in the Function table) and the two hidden mini-game
  // shops (not shown as shop tabs) are left out.
  const skinById = new Map((tableData.Skin || []).map((row) => [row.ID, row]));
  // The player avatar that comes with an outfit (HeadIcon.EventType 1016) is its small picture.
  const skinIcon = new Map((tableData.HeadIcon || []).filter((row) => row.EventType === 1016).map((row) => [row.Cond1, mediaSrc('roles', row.Icon)]));
  function shopRewardRef(reward: Reward) {
    if (reward?.Type === 10) {
      const skin = skinById.get(reward.ID);
      const hero = skin ? characterById.get(skin.HeroID) : null;
      const card = skin && !hero ? tidemarks.find((tidemark) => tidemark.id === skin.HeroID) : null;
      return { num: reward.Num ?? 1, name: skin ? textOrNull(skin.SkinName) : null, path: hero ? `${hero.path}#outfits` : card?.path ?? null, owner: hero?.name ?? card?.name ?? null, iconSrc: skinIcon.get(reward.ID) ?? null, skin: true, id: reward.ID };
    }
    return rewardRef(reward);
  }
  const shopNames: Record<number, GameText | null> = {
    1: literal('赤晶商店', 'Cửa hàng Tinh Thể Đỏ', 'Scarlet Crystal Shop'),
    3: textOrNull('UI.Shop.Tab.Goods'),
    // The beta shop tabs read 每日补给 / 深海藏秘 / 源晶兑换.
    4: textOrNull('UI.Shop.Type.2'),
    7: textOrNull('UI.Shop.Tab.Skin'),
    11: textOrNull('UI.Shop.Tab.Furniture'),
    14: literal('源晶兑换', 'Đổi Nguyên Tinh', 'Source Crystal Exchange')
  };
  const shopNotes: Record<number, GameText | null> = {
    11: textOrNull('UI.Shop.FurnitureNotOpen')
  };
  // Daily limits the beta 每日补给 tab shows where they differ from this table:
  // advanced badges 4 (table 6), advanced materials 6 (table 9), basic badges 9 (table 3).
  const BETA_SHOP_LIMITS: Record<number, number> = {
    302: 4, 303: 4, 304: 4,
    321: 6, 322: 6, 323: 6, 324: 6, 325: 6, 326: 6,
    327: 9, 328: 9, 329: 9
  };
  const shopPoolById = new Map((tableData.ShopRefreshPool || []).map((row) => [row.ID, row]));
  const shops = (tableData.Shop || [])
    .filter((shop) => shopNames[shop.ID])
    .map((shop) => {
      const slots = (tableData.ShopSlot || []).filter((slot) => slot.ShopID === shop.ID);
      const seen = new Set<number>();
      // A shop without slots (the skin shop) sells every pool row that names it.
      // A slot can name a pool row that is not there; the filter leaves it out.
      const entries: { slot: Partial<GameTables['ShopSlot'][number]>; row: GameTables['ShopRefreshPool'][number] }[] = slots.length
        ? slots.flatMap((slot) => (slot.Pool || []).map((poolId) => ({ slot, row: shopPoolById.get(poolId)! })))
        : (tableData.ShopRefreshPool || []).filter((row) => row.ShopID === shop.ID).map((row) => ({ slot: {}, row }));
      const items = entries
        .filter(({ row }) => row && !seen.has(row.ID) && seen.add(row.ID))
        .map(({ slot, row }) => ({
          id: row.ID,
          reward: shopRewardRef(row.Reward),
          cost: rewardRef(row.Deduct),
          // Escalating prices per purchase (only the stamina row has them).
          prices: Array.isArray(row.Param) && row.Param.length > 1 && row.Param[0] === row.Deduct?.Num ? row.Param : null,
          limit: BETA_SHOP_LIMITS[row.ID] ?? (row.PurchaseLimit! > 0 ? row.PurchaseLimit! : null),
          unlockLevel: slot.UnlockLevel ?? null,
          test: /测试/.test(row.Comment || '')
        }));
      return {
        id: shop.ID,
        name: shopNames[shop.ID],
        note: shopNotes[shop.ID] ?? null,
        cycle: ({ 1: 'day', 2: 'week', 3: 'month' } as Record<number, string>)[shop.RefreshCycle] ?? 'total',
        items
      };
    });

  return shops;
}
