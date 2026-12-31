/** Event modes: the expedition, the kitchen, the block puzzle (told by the text map) and the scratch cards. */
import { literal } from '../textmap.ts';
import type { GameText, Needs } from '../types.ts';

/** What the mini-games hand out in the main game (MiniGameReward), by the game's own key. */
const MILESTONE: Record<number, string> = { 20: 'wave', 21: 'daily', 22: 'challenge', 30: 'clear' };
const LIMIT_CYCLE: Record<number, string> = { 1: 'week', 2: 'month' };

function milestones({ tableData, rewardsOf }: Needs<'tableData' | 'rewardsOf'>, game: string) {
  return tableData.MiniGameReward
    .filter((row) => row.ActKey === game && MILESTONE[row.CondType])
    .sort((a, b) => a.Group - b.Group || a.Sort - b.Sort)
    .map((row) => ({ kind: MILESTONE[row.CondType], need: row.Need ?? null, rewards: rewardsOf(row.Rewards) }));
}

/** Lucky scratch cards: price, prizes and what a card gives back on average. */
export function buildScratchCards({ tableData, zhMap, mediaSrc, rewardRef, textOrNull }: Needs<'tableData' | 'zhMap' | 'mediaSrc' | 'rewardRef' | 'textOrNull'>) {
  // How a card is won. A later text replaces the first one under a numbered key ("Rules2").
  const howTo = (id: number) => {
    const key = `UI.Scratch.Ticket${id}.Rules`;
    return textOrNull(zhMap.has(`${key}2`) ? `${key}2` : key);
  };
  const tickets = tableData.ScratchTicket.map((row) => {
    const prizes = tableData.ScratchPrize.filter((prize) => prize.Tier === row.ID);
    const weight = prizes.reduce((sum, prize) => sum + prize.Weight, 0);
    return {
      id: row.ID,
      name: textOrNull(row.NameKey),
      howTo: howTo(row.ID),
      imageSrc: mediaSrc('activity', `card_${row.ID}`),
      price: row.Price,
      dailyLimit: row.DailyLimit,
      bonus: rewardRef({ Type: row.BonusType, ID: row.BonusID, Num: row.BonusNum }),
      prizes: prizes
        .map((prize) => ({ rank: prize.Level, amount: (row.Price * prize.MultPct) / 100, chance: prize.Weight / weight }))
        .sort((a, b) => b.amount - a.amount)
    };
  });
  return {
    name: textOrNull('UI.Function.Scratch'),
    screenSrc: mediaSrc('activity', 'qh_help_pic_scratch'),
    currency: rewardRef({ Type: 1, ID: 5, Num: 1 }),
    tickets
  };
}

export function buildExpedition({ tableData, zhMap, mediaSrc, characterById, heroBrief, rewardsOf, textOrNull }: Needs<
  'tableData' | 'zhMap' | 'mediaSrc' | 'characterById' | 'heroBrief' | 'rewardsOf' | 'textOrNull'
>) {
  // ---- Tower-defense mini-game (UI.TDGame.*): defined only by TextMap strings ----
  const td = (key: string) => textOrNull(`UI.TDGame.${key}`);
  const tdHero = (heroId: number, descKey: string, titleKey: string | null = null) => {
    const hero = heroBrief(characterById.get(heroId));
    return hero ? { heroId, ...hero, title: titleKey ? td(titleKey) : null, description: td(descKey) } : null;
  };
  const tdPhases = (prefix: string, count = 4) =>
    Array.from({ length: count }, (_, i) => ({ name: td(`${prefix}Phase${i + 1}`), text: td(`${prefix}P${i + 1}`) })).filter((phase) => phase.text);
  // The first line of a map event. Its price stands only in the client code, except the 100 Gold
  // of the storm (TipLevel8); the second line counts the uses left in a run.
  const mapEvent = (key: string, cost?: string) => {
    const node = td(key);
    if (!node) return null;
    const shown = <T>(value: T) => {
      if (typeof value !== 'string') return value;
      const line = value.split('\n')[0];
      return cost ? line.replace('{0}', cost) : line.replace(/([\u4e00-\u9fff]) \{0\} |\{0\} /, '$1');
    };
    return {
      ...node,
      zh: shown(node.zh),
      vi: shown(node.vi),
      en: shown(node.en),
      translations: Object.fromEntries(Object.entries(node.translations || {}).map(([language, part]) => [language, shown(part)]))
    };
  };
  // The mode's monsters are the regular ones under other names; each quip tells which
  // ("拿钱办事的雇佣兵", "骇影喵", "防爆盾", "两罐燃气", "幽灵骑士", "横着走": the crab).
  const tdHead = (name: string) => mediaSrc('head', `Monster_Square_Head_${name}`);
  const crewHexHero: Record<string, number> = { AndoniJackpot: 3006, LaimontTea: 4005, MikoFreeze: 5011, OprayQuake: 4002, OprayStun: 4002, RicoRage: 5007, ScorpionFever: 5005, SeverinStorm: 5004, ZeroFive: 5001, ZeroJudgement: 5001 };
  const hexIds = [...new Set([...zhMap.keys()].filter((key) => /^UI\.TDGame\.Hex\.[A-Za-z]+$/.test(key)).map((key) => key.slice('UI.TDGame.Hex.'.length)))].sort();
  const expedition = {
    name: td('ActName'),
    kicker: td('ActKicker'),
    slogan: td('ActSlogan'),
    rules: td('ActRules'),
    levelRules: td('LevelRules'),
    stars: [3, 2].map((stars) => ({ stars, condition: td(`StarCond${stars}`) })),
    artSrc: mediaSrc('ui', 'td_keyart'),
    screenSrc: mediaSrc('activity', 'qh_help_pic_td'),
    // Level8 is a challenge; the eighth stage of the main route has keys of its own (and no picture yet).
    stages: Array.from({ length: 8 }, (_, i) => {
      const main = i === 7 ? 'Main' : '';
      return { no: i + 1, name: td(`Level${main}${i + 1}`), intro: td(`Intro${main}${i + 1}`), tip: i === 7 ? td('TipLevel8') : null, mapSrc: mediaSrc('ui', `td_kr_bg_l${i + 1}`) };
    }),
    challengeNote: td('ChallengeMapNote'),
    challenges: [
      { no: 1, name: td('Level8V2'), intro: td('Intro8'), mapSrc: mediaSrc('activity', 'thumb_c1'), mechanic: td('ChallengeMech1V2'), difficulty: td('ChallengeDiff1'), boss: { name: td('MonFinalBoss'), quip: td('QuipFinalBoss'), mechanic: td('MechFinalBoss'), phases: tdPhases('Boss') }, hints: [td('HexGuide05'), td('HexGuide06')].filter(Boolean) },
      { no: 2, name: td('Level9'), intro: td('Intro9'), mapSrc: mediaSrc('activity', 'thumb_c2'), mechanic: td('ChallengeMech2'), difficulty: td('ChallengeDiff2'), boss: { name: td('MonFrostBoss'), quip: td('QuipFrostBoss'), mechanic: td('MechFrostBoss'), phases: tdPhases('Frost') }, hints: [] },
      { no: 3, name: td('Level10'), intro: td('Intro10'), mapSrc: mediaSrc('activity', 'thumb_c3'), mechanic: td('ChallengeMech3'), difficulty: td('ChallengeDiff3'), boss: { name: td('MonFactoryBoss'), quip: td('QuipFactoryBoss'), mechanic: td('MechFactoryBoss'), phases: tdPhases('Factory') }, hints: [] }
    ],
    endless: { name: td('LevelEndless'), mapSrc: mediaSrc('activity', 'thumb_endless'), rules: td('EndRules'), unlock: td('EndLocked'), attempts: td('EndStarRule2'), reset: td('EndResetAt') },
    milestones: milestones({ tableData, rewardsOf }, 'td'),
    crew: [
      tdHero(5001, 'DescZero2'),
      tdHero(5005, 'CrewDescScorpion2', 'CrewTitleScorpion2'),
      tdHero(4002, 'DescOpray'),
      tdHero(5007, 'DescRicochet2'),
      tdHero(5004, 'DescSeverin2'),
      tdHero(5011, 'DescMikololo2'),
      tdHero(3006, 'DescAndoni4', 'CrewTitleAndoni'),
      tdHero(4005, 'DescLaimont2', 'CrewTitleLaimont2'),
      tdHero(5010, 'DescCoviello', 'CrewTitleCoviello'),
      tdHero(4006, 'DescJoshua2', 'CrewTitleJoshua')
    ].filter(Boolean),
    crewUnlock: td('ScorpionLocked'),
    enemies: [
      { id: 'normal', iconSrc: tdHead('Mercenary'), name: td('MonNormal'), quip: td('QuipNormal') },
      { id: 'fast', iconSrc: tdHead('WraithKit'), name: td('MonFast'), quip: td('QuipFast') },
      { id: 'big', iconSrc: tdHead('Armorman'), name: td('MonBig'), quip: td('QuipBig') },
      { id: 'frost', name: td('MonFrost'), quip: td('QuipFrost') },
      { id: 'heavy', iconSrc: tdHead('Flamethrower'), name: td('MonHeavy'), quip: td('QuipHeavy') },
      { id: 'stealth', name: td('MonStealth'), quip: td('QuipStealth') },
      // These four have no name string in the TextMap; the names come from the hint texts.
      { id: 'knight', iconSrc: tdHead('DK'), name: literal('幽灵骑士', 'Kỵ Sĩ U Linh', 'Ghost Knight'), quip: td('QuipKnight'), tip: td('TipKnight') },
      { id: 'medic', iconSrc: tdHead('Scientist'), name: literal('医疗兵', 'Lính Quân Y', 'Field Medic'), quip: td('QuipMedic'), tip: td('TipMedic2') },
      { id: 'redRabbit', iconSrc: tdHead('Redrabbit'), name: literal('红兔子玩偶', 'Búp Bê Thỏ Đỏ', 'Red Rabbit Doll'), quip: td('QuipRedRabbit'), tip: td('TipRabbit') },
      { id: 'blueRabbit', iconSrc: tdHead('Bluerabbit'), name: literal('蓝兔子', 'Thỏ Xanh', 'Blue Rabbit'), quip: td('QuipBlueRabbit') },
      { id: 'coffin', iconSrc: tdHead('Coffin_AI'), name: td('MonCoffin'), quip: td('QuipCoffin'), tip: td('MechCoffin') },
      { id: 'garbage', iconSrc: tdHead('Garbage'), name: td('MonGarbage'), quip: td('QuipGarbage'), tip: td('MechGarbage') },
      { id: 'boss', iconSrc: tdHead('MimirockHermit'), name: td('MonBoss'), quip: td('QuipBoss') },
      { id: 'jungle', name: td('MonJungleBoss'), quip: td('QuipJungleBoss'), tip: td('MechJungleBoss'), phases: [1, 2, 3].map((i) => td(`JungleBossP${i}`)).filter(Boolean) },
      { id: 'lava', name: td('MonLavaBoss'), quip: td('QuipLavaBoss'), tip: td('MechLavaBoss'), phases: [1, 2, 3].map((i) => td(`LavaP${i}`)).filter(Boolean) }
    ].filter((enemy) => enemy.name),
    // Things on the maps the player can use for Gold.
    mapEvents: [
      { id: 'rain', name: td('EggRainTitle'), description: mapEvent('EggRainBody', '100') },
      { id: 'vane', name: td('EggVaneTitle'), description: mapEvent('EggVaneBody') },
      { id: 'crane', name: td('EggCraneTitle'), description: mapEvent('EggCraneBody') },
      { id: 'cart', name: td('CartTitle'), description: mapEvent('CartBody') },
      { id: 'mushroom', name: td('EggMushTitle'), description: mapEvent('EggMushBody') }
    ].filter((event) => event.name && event.description),
    breakthroughs: {
      guide: ['HexGuide02V2', 'HexGuide03V2', 'HexGuide04V2'].map(td).filter(Boolean),
      tiers: ['SilverV2', 'GoldV2', 'PrismV2'].map((key) => td(`HexRare.${key}`)).filter(Boolean),
      categories: ['StatV2', 'Econ', 'Tactic', 'Crew'].map((key) => td(`HexCat.${key}`)).filter(Boolean),
      items: hexIds
        .map((id) => ({
          id,
          iconSrc: mediaSrc('activity', `hex_${id}`),
          name: td(`Hex.${id}`),
          // Every rebalance adds a text under the next number and leaves the old ones in the map.
          description: td(`Hex.${id}.Desc4`) ?? td(`Hex.${id}.Desc3`) ?? td(`Hex.${id}.Desc2`) ?? td(`Hex.${id}.Desc`),
          hero: heroBrief(characterById.get(crewHexHero[id]))
        }))
        .filter((item) => item.name && item.description)
    }
  };

  return expedition;
}

export function buildKitchen({ tableData, zhMap, mediaSrc, characterById, enemyById, rewardsOf, textOrNull }: Needs<
  'tableData' | 'zhMap' | 'mediaSrc' | 'characterById' | 'enemyById' | 'rewardsOf' | 'textOrNull'
>) {
  const { Hero: heroRows } = tableData;
  // ---- Laimont's Kitchen event (UI.LemonKitchen.*): defined only by TextMap strings ----
  const lk = (key: string) => textOrNull(`UI.LemonKitchen.${key}`);
  const lkKeys = (prefix: string) => [...zhMap.keys()].filter((key) => key.startsWith(`UI.LemonKitchen.${prefix}.`) && key.split('.').length === 4).map((key) => key.split('.')[3]);
  // Pictures of what goes into the dishes (ai_{name}). The sauces and the drinks have none: the game
  // pours them in a colour of its code.
  const LK_ART: Record<string, (id: string) => string | undefined> = {
    Batter: (id) => `a_base${id}_2`,
    Layer: (id) => (id === 'BlueberryLayer' ? 'a_layerBlueberry_b' : `a_layer${id}_b`),
    Decor: (id) => ({ Blueberry: 'ui_blueberry', BlueberryBits: 'ui_blueberry', Cranberry: 'ui_cranberry', HoneyBall: 'ui_honeyBalls', Strawberry: 'ui_strawberry', Swirl: 'a_swirl' } as Record<string, string>)[id],
    Sand: (id) => ({ Beef: 'v7_sandBeef_2', PepperBeef: 'v7_sandPepperBeef_2', Egg: 'a_sandEgg_2', Toast: 'a_sandToast_2' } as Record<string, string>)[id] ?? `a_sand${id}_b`,
    Side: (id) => `v9_plateIcon_${id.toLowerCase()}`,
    Season: (id) => ({ Cinnamon: 'v6_season_cinnamon_0', Fire: 'v6_season_chili_0', Salt: 'v6_season_nori_0', Sugar: 'v6_season_sugar_0' } as Record<string, string>)[id],
    Topping: (id) => `sc_${id.toLowerCase()}`
  };
  const lkArt = (name: string | undefined) => (name ? mediaSrc('activity', `ai_${name}`) : null);
  const lkList = (prefix: string) =>
    lkKeys(prefix).map((id) => ({ id, name: lk(`${prefix}.${id}`), iconSrc: lkArt(LK_ART[prefix]?.(id)) })).filter((entry) => entry.name);
  const heroByEngName = new Map(heroRows.filter((row) => row.NameEng).map((row) => [String(row.NameEng).toLowerCase(), row.ID]));
  heroByEngName.set('andoni', 3006);
  // The goods for the main game are sold as the table says; the numbers in their names are older.
  const sales = new Map(tableData.MiniGameReward.filter((row) => row.ActKey === 'lemon').map((row) => [row.DescKey, row]));
  const lkGoods = lkKeys('Goods').map((id) => {
    const key = `UI.LemonKitchen.Goods.${id}`;
    const sale = sales.get(key);
    return {
      id,
      name: lk(`Goods.${id}`),
      description: lk(`Goods.${id}.Desc`),
      mainGame: /×\d+$/.test(zhMap.get(key) || ''),
      sale: sale ? { cost: sale.CostCoin, limit: sale.Limit, cycle: LIMIT_CYCLE[sale.LimitCycle!], rewards: rewardsOf(sale.Rewards) } : null
    };
  }).filter((good) => good.name);
  // The kitchen names its monster guests by model or pinyin; these are the bestiary
  // rows of the same monster (pumpkin, gang thug and candle monster have none).
  const KITCHEN_ENEMY = Object.fromEntries(
    Object.entries({
      Octopus: 1002, Cutterfish: 1003, Scientist: 1004, WraithKit: 1006, Mercenary: 1008, heidao: 1009, xiaoguaituzi: 1011,
      Flamethrower: 2002, Armorman: 2006, heibanglaoda: 2007, annanjue: 2008, heiqishi: 2009, jingyingtuzi: 2010, Guiyi: 2014
    }).map(([id, enemy]) => [id, String(enemy)])
  );
  const lemonKitchen = {
    name: lk('Title'),
    slogan: lk('Slogan'),
    screenSrc: mediaSrc('activity', 'qh_help_pic_lemon'),
    intro: lk('ActIntro'),
    time: lk('ActTime'),
    rules: lk('ActRules'),
    stations: [
      ['Counter', 'CounterTip2'],
      ['Bake', 'BakeHint'],
      ['Fry', 'FryHint4'],
      ['Build', 'BuildTip3'],
      ['Drink', 'DrinkTip2']
    ].map(([id, tip]) => ({ id, name: lk(`Station.${id}`), tip: lk(tip), sceneSrc: lkArt(`v8_bg${id}`) })).filter((station) => station.name),
    scoring: ['ScoreBake', 'ScoreGrill', 'ScoreSide', 'ScoreCake', 'ScoreDrink', 'ScoreWait'].map(lk).filter(Boolean),
    grades: [0, 1, 2, 3].map((grade) => ({ grade, name: lk(`Grade${grade}`) })).filter((grade) => grade.name),
    menu: [
      { id: 'cake', name: lk('Cake'), groups: [['Batter'], ['Layer'], ['Decor'], ['Sauce']] },
      { id: 'sandwich', name: lk('Sandwich'), groups: [['Sand'], ['SandSauce']] },
      { id: 'side', name: lk('ScoreSide'), groups: [['Side'], ['Season']] },
      { id: 'drink', name: lk('DrinkLabel'), groups: [['Flavor'], ['Topping']] }
    ].map((course) => ({ ...course, groups: course.groups.map(([prefix]) => ({ id: prefix, items: lkList(prefix) })).filter((group) => group.items.length) })),
    shopTabs: ['TabRecipe', 'TabKitchen', 'TabDecor', 'TabMain'].map((key) => lk(`Shop.${key}`)).filter(Boolean),
    shopNote: lk('Shop.ComingSoonTip'),
    goods: lkGoods,
    tiers: [0, 1, 2, 3, 4].map((tier) => lk(`Tier${tier}`)).filter(Boolean),
    heroGuests: [...zhMap.keys()].filter((key) => /^UI\.LemonKitchen\.Npc\.[^.]+\.Great$/.test(key)).map((key) => key.split('.')[3])
      .map((id) => {
        const heroId = heroByEngName.get(id.toLowerCase());
        const hero = heroId ? characterById.get(heroId) : null;
        return { id, heroId: hero?.id ?? null, name: hero?.name ?? literal(id, id, id), path: hero?.path ?? null, iconSrc: hero?.assets?.avatarSrc ?? null, line: lk(`Npc.${id}.Great`) };
      })
      .filter((guest) => guest.line),
    enemyGuests: lkKeys('Enemy')
      .map((id) => {
        const enemy = enemyById.get(KITCHEN_ENEMY[id]);
        return { id, name: lk(`Enemy.${id}`), line: lk(`Enemy.${id}.Great`), path: enemy?.path ?? null, iconSrc: enemy?.iconSrc ?? null };
      })
      .filter((guest) => guest.name),
    enemyGreet: lk('EnemyGreet'),
    story: {
      intro: [1, 2, 3, 4, 5, 6, 7].map((i) => lk(`Story.Intro${i}`)).filter(Boolean),
      ending: [1, 2, 3, 4, 5].map((i) => lk(`Story.End${i}`)).filter(Boolean),
      choices: [1, 2].map((i) => ({ option: lk(`Story.End6.Opt${i}`), reply: lk(`Story.End6.Reply${i}`) })).filter((choice) => choice.option),
      finale: lk('Story.End7'),
      endTitle: lk('EndTitle')
    }
  };

  return lemonKitchen;
}

export function buildBlockGame({ tableData, mediaSrc, characterById, enemyById, upcoming, rewardsOf, textOrNull }: Needs<
  'tableData' | 'mediaSrc' | 'characterById' | 'enemyById' | 'upcoming' | 'rewardsOf' | 'textOrNull'
>) {
  // ---- Piece's block puzzle event (UI.GooseGame.*): defined only by TextMap strings ----
  const gg = (key: string) => textOrNull(`UI.GooseGame.${key}`);
  // The figures of the collection ("QQ人") have no list in the tables: these are the ones with a
  // picture that are a crew member or a monster of the site. One file is misspelt.
  const FILE: Record<string, string> = { Severin: 'Serverin' };
  const figure = (entity: { id: number; name: GameText; path: string }, file: string | null | undefined) => ({ id: entity.id, name: entity.name, path: entity.path, iconSrc: mediaSrc('activity', file) });
  const figures = [
    ...[...characterById.values(), ...upcoming.characters].map((hero) => figure(hero, FILE[hero.assets.base!] ?? hero.assets.base)),
    figure(enemyById.get('2007')!, 'heibanglaoda'),
    figure(enemyById.get('2014')!, 'Guiyi')
  ].filter((entry) => entry.iconSrc);
  const blockGame = {
    name: gg('ActName'),
    screenSrc: mediaSrc('activity', 'qh_help_pic_goose'),
    intro: gg('ActIntro'),
    time: gg('ActTime'),
    rules: gg('ActRules'),
    startTip: gg('StartTip'),
    loseTip: gg('LoseTip'),
    reward: { title: gg('ActReward'), text: gg('ActRewardDesc') },
    milestones: milestones({ tableData, rewardsOf }, 'goose'),
    collection: { title: gg('Collection'), how: gg('CollectHow'), figures },
    modes: { title: gg('ModeTitle'), items: ['ModeQQ', 'ModeToy'].map(gg).filter(Boolean) },
    props: ['PropGather', 'PropMoveOut', 'PropShuffle'].map(gg).filter(Boolean),
    fail: ['FailFull', 'FailTime'].map(gg).filter(Boolean),
    rescue: { name: gg('RescueOk'), done: gg('RescueDone') },
    revive: { name: gg('ReviveOk'), done: gg('ReviveDone') },
    shake: { name: gg('SetShake'), tip: gg('SetShakeTip') },
    board: { title: gg('BoardTitle'), challenge: gg('BoardChallenge'), cleared: gg('BoardCleared') }
  };

  return blockGame;
}
