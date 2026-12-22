/** Currencies: what the whole game gives, paid top-ups and shops. */
import { literal } from '../textmap.mjs';

export function buildResourceTotals({
  tableData, characterById, packContents, storyChapterById, stages, textOrNull,
  resDungeons, achievementTypes
}) {
  // ---- Whole-game totals of the gacha currencies (Scarlet Crystal, two key items) ----
  // Only fixed rewards count: every source below gives a set amount, never a random roll.
  // LoginReward.DeductList is the make-up check-in cost, not a reward, so it is skipped.
  const totalTargets = [
    { id: 'crystal', type: 1, itemId: 7, name: textOrNull('Resource.1007') },
    { id: 'keyStandard', type: 2, itemId: 250001, name: textOrNull('Material.250001') },
    { id: 'keyLimited', type: 2, itemId: 250002, name: textOrNull('Material.250002') }
  ];
  const amountsOf = (list) => {
    const out = {};
    for (const reward of Array.isArray(list) ? list : list ? [list] : []) {
      const target = totalTargets.find((entry) => entry.type === reward.Type && entry.itemId === reward.ID);
      if (target) out[target.id] = (out[target.id] || 0) + (reward.Num || 0);
    }
    return out;
  };
  const hasAmount = (amounts) => Object.values(amounts).some((value) => value > 0);
  const stageDropAmounts = (row) => amountsOf(packContents(row.DropID).filter(({ chance }) => chance === 1).map(({ reward }) => reward));
  const normalizedStageById = new Map(stages.map((stage) => [stage.id, stage]));
  const stageItems = (type) =>
    (tableData.Stage || [])
      .filter((row) => row.StageType === type)
      .map((row) => {
        const stage = normalizedStageById.get(row.ID);
        return { id: `stage-${row.ID}`, name: stage?.name ?? null, sub: stage?.chapter?.name ?? null, path: stage?.path ?? null, amounts: stageDropAmounts(row) };
      })
      .filter((item) => hasAmount(item.amounts));
  const progressRows = (predicate) => (tableData.ProgressBox || []).filter(predicate).sort((a, b) => a.Type - b.Type || (a.Activity ?? 0) - (b.Activity ?? 0));
  const resDungeonByStage = new Map(resDungeons.flatMap((dungeon) => dungeon.stages.map((stage) => [stage.id, dungeon])));
  // Some titles are only on the achievement screen, not in the text map.
  const achievementTitle = new Map(achievementTypes.flatMap((type) => type.entries).map((entry) => [entry.id, entry.title]));
  const totalCategories = [
    { id: 'mainStages', items: stageItems(1) },
    { id: 'storyStages', items: stageItems(6) },
    {
      id: 'resDungeons',
      placeholder: true,
      items: stageItems(7).map((item) => {
        const stageId = Number(item.id.slice(6));
        const sub = resDungeonByStage.get(stageId)?.workingName ?? item.sub;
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
  ]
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

export function buildTopUp({ tableData, textOrNull, keyShopRow }) {
  // ---- Paid top-ups (Recharge / RechargeDiamond / RechargeLimit) and the unbuilt month card / pass ----
  const rechargeById = new Map((tableData.Recharge || []).map((row) => [row.ID, row]));
  const coreToCrystal = (tableData.ShopRefreshPool || []).find((row) => row.Deduct?.Type === 1 && row.Deduct?.ID === 6 && row.Reward?.Type === 1 && row.Reward?.ID === 7);
  const monthCardFunction = (tableData.Function || []).find((row) => row.ConstName === 'FunctionIdMonthCard');
  const topUp = {
    currency: textOrNull('Resource.1006'),
    currencyDescription: textOrNull('ResourceDes.1006'),
    crystal: textOrNull('Resource.1007'),
    // Shop rate for turning the paid currency into Scarlet Crystal (1 : 1 in the current data).
    coreToCrystal: coreToCrystal ? { cost: coreToCrystal.Deduct.Num, gain: coreToCrystal.Reward.Num } : null,
    crystalPerKey: keyShopRow?.Deduct?.Num ?? null,
    packs: (tableData.RechargeDiamond || [])
      .filter((row) => row.Online !== 0)
      .sort((a, b) => (a.Order ?? a.ID) - (b.Order ?? b.ID))
      .map((row) => ({
        id: row.ID,
        priceCny: rechargeById.get(row.PayID)?.China ?? row.PayID,
        priceOther: rechargeById.get(row.PayID)?.Other ?? null,
        base: row.Num ?? 0,
        firstBonus: row.FirstExtraNum ?? 0,
        bonus: row.OtherExtraNum ?? 0
      })),
    limits: (tableData.RechargeLimit || []).filter((row) => row.AgeMax !== undefined).map((row) => ({ id: row.ID, ageMin: row.AgeMin, ageMax: row.AgeMax, single: row.SingleMax ?? 0, monthly: row.MonthMax ?? 0 })),
    monthCard: {
      names: [textOrNull('UI.Function.MonthCard'), textOrNull('UI.PlayerDetail.Entry.MonthCard')].filter(Boolean),
      developed: monthCardFunction ? !/未开发/.test(monthCardFunction.Comment || '') : false
    },
    pass: { name: textOrNull('UI.Main.Passport') }
  };

  return topUp;
}

export function buildShops({ tableData, tidemarks, characterById, rewardRef, textOrNull }) {
  // ---- Shops (Shop / ShopSlot / ShopRefreshPool) ----
  // Only pools reachable from a ShopSlot are on sale. RefreshCycle: 1 daily,
  // 2 weekly, 3 monthly, none = lifetime limit (matches the 每周限购 label of the
  // special shop and the "refreshes on the 1st" comment of the exchange shop).
  // The guild shop (no guild in the Function table) and the two hidden mini-game
  // shops (not shown as shop tabs) are left out.
  const skinById = new Map((tableData.Skin || []).map((row) => [row.ID, row]));
  function shopRewardRef(reward) {
    if (reward?.Type === 10) {
      const skin = skinById.get(reward.ID);
      const hero = skin ? characterById.get(skin.HeroID) : null;
      const card = skin && !hero ? tidemarks.find((tidemark) => tidemark.id === skin.HeroID) : null;
      return { num: reward.Num ?? 1, name: skin ? textOrNull(skin.SkinName) : null, path: hero?.path ?? card?.path ?? null, owner: hero?.name ?? card?.name ?? null, skin: true, id: reward.ID };
    }
    return rewardRef(reward);
  }
  const shopNames = {
    1: literal('赤晶商店', 'Cửa hàng Tinh Thể Đỏ', 'Scarlet Crystal Shop'),
    3: textOrNull('UI.Shop.Tab.Goods'),
    // The beta shop tabs read 每日补给 / 深海藏秘 / 源晶兑换.
    4: textOrNull('UI.Shop.Type.2'),
    7: textOrNull('UI.Shop.Tab.Skin'),
    11: textOrNull('UI.Shop.Tab.Furniture'),
    14: literal('源晶兑换', 'Đổi Nguyên Tinh', 'Source Crystal Exchange')
  };
  const shopNotes = {
    11: textOrNull('UI.Shop.FurnitureNotOpen')
  };
  // Daily limits the beta 每日补给 tab shows where they differ from this table:
  // advanced badges 4 (table 6), advanced materials 6 (table 9), basic badges 9 (table 3).
  const BETA_SHOP_LIMITS = {
    302: 4, 303: 4, 304: 4,
    321: 6, 322: 6, 323: 6, 324: 6, 325: 6, 326: 6,
    327: 9, 328: 9, 329: 9
  };
  const shopPoolById = new Map((tableData.ShopRefreshPool || []).map((row) => [row.ID, row]));
  const shops = (tableData.Shop || [])
    .filter((shop) => shopNames[shop.ID])
    .map((shop) => {
      const slots = (tableData.ShopSlot || []).filter((slot) => slot.ShopID === shop.ID);
      const seen = new Set();
      // A shop without slots (the skin shop) sells every pool row that names it.
      const entries = slots.length
        ? slots.flatMap((slot) => (slot.Pool || []).map((poolId) => ({ slot, row: shopPoolById.get(poolId) })))
        : (tableData.ShopRefreshPool || []).filter((row) => row.ShopID === shop.ID).map((row) => ({ slot: {}, row }));
      const items = entries
        .filter(({ row }) => row && !seen.has(row.ID) && seen.add(row.ID))
        .map(({ slot, row }) => ({
          id: row.ID,
          reward: shopRewardRef(row.Reward),
          cost: rewardRef(row.Deduct),
          // Escalating prices per purchase (only the stamina row has them).
          prices: Array.isArray(row.Param) && row.Param.length > 1 && row.Param[0] === row.Deduct?.Num ? row.Param : null,
          limit: BETA_SHOP_LIMITS[row.ID] ?? (row.PurchaseLimit > 0 ? row.PurchaseLimit : null),
          unlockLevel: slot.UnlockLevel ?? null,
          test: /测试/.test(row.Comment || '')
        }));
      return {
        id: shop.ID,
        name: shopNames[shop.ID],
        note: shopNotes[shop.ID] ?? null,
        cycle: { 1: 'day', 2: 'week', 3: 'month' }[shop.RefreshCycle] ?? 'total',
        items
      };
    });

  return shops;
}
