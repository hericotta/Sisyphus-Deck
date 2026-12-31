/** Tutorial lines and the explanations the game gives of its own terms. */
import { literal } from '../textmap.ts';
import { deckRules } from './deck-battle.ts';
import { teamBonusGuide } from './team-bonus.ts';
import type { GameText, Needs } from '../types.ts';

/** One explanation; the tutorial lines have no title, and the effects of a character name them. */
interface GuideLine { title: GameText | null; owner?: GameText | null; text: GameText | null; more?: GameText | null }

export function buildGuides({ zhMap, tableData, characterById, textOrNull }: Needs<'zhMap' | 'tableData' | 'characterById' | 'textOrNull'>) {
  const deck = deckRules({ tableData, textOrNull });
  // ---- Guides: every tutorial line and in-game explanation of terms/mechanics, grouped ----
  // Sources are TextMap keys only (Guide.Tip.*, Tips_*, Buff*, AbyssBuff*, UI.* hints and
  // mode rules). Group titles are site-written (literal) because the game has none.
  const guideTipKeys = [...zhMap.keys()].filter((key) => /^Guide\.Tip\.\d+\.\d+$/.test(key));
  const guideTipOrder = (key: string) => key.split('.').slice(2).map(Number);
  const tipsFor = (ids: number[]) =>
    guideTipKeys
      .filter((key) => ids.includes(Number(key.split('.')[2])))
      .sort((a, b) => {
        const [ga, la] = guideTipOrder(a);
        const [gb, lb] = guideTipOrder(b);
        return ga - gb || la - lb;
      });
  const lines = (keys: string[]): GuideLine[] => keys.map((key) => ({ title: null, text: textOrNull(key) })).filter((line) => line.text);
  const named = (pairs: (string | GameText)[][]): GuideLine[] => pairs.map(([titleKey, textKey]) => ({ title: typeof titleKey === 'string' ? textOrNull(titleKey) : titleKey, text: textOrNull(textKey as string) })).filter((line) => line.text);
  const group = (id: string, title: GameText, items: GuideLine[]) => ({ id, title, items });
  // BuffName / BuffDes.{character}{01…}; the other numbers are of enemies, the Abyss and shared effects.
  // One effect has a row for each of its strengths: the first is shown, and the last under it.
  const buffIds = [...zhMap.keys()].flatMap((key) => Number(/^BuffName\.(\d+)$/.exec(key)?.[1]) || []).sort((a, b) => a - b);
  const ownerOf = (id: number) => characterById.get(Math.floor(id / 100)) ?? null;
  const effects = (ids: number[]): GuideLine[] =>
    [...Map.groupBy(ids, (id) => `${ownerOf(id)?.id} ${zhMap.get(`BuffName.${id}`)}`).values()].map((same) => {
      const texts = [...new Map(same.map((id) => [zhMap.get(`BuffDes.${id}`), textOrNull(`BuffDes.${id}`)])).values()];
      return { title: textOrNull(`BuffName.${same[0]}`), owner: ownerOf(same[0])?.name ?? null, text: texts[0], more: texts.length > 1 ? texts.at(-1)! : null };
    });
  const tdKey = (key: string) => `UI.TDGame.${key}`;
  const guides = [
    {
      id: 'tutorial',
      title: literal('新手引导', 'Hướng dẫn tân thủ', 'Beginner Tutorial'),
      groups: [
        group('battle', literal('战斗基础', 'Chiến đấu cơ bản', 'Battle Basics'), lines([...tipsFor([2001, 2005]), 'Guide.Tip.Prologue.P02_Energy', 'Guide.Tip.Prologue.P02_Ult', 'UltimateHitAllTip', ...tipsFor([5002])])),
        group('build', literal('建造与派遣', 'Xây dựng & phân công', 'Building & Assignments'), lines([...tipsFor([3011, 3015, 3020, 3025]), 'Tips_Mechant', 'Tips_MechantFood', 'Tips_MechanMedic'])),
        group('craft', literal('制造与收取资源', 'Chế tạo & thu tài nguyên', 'Crafting & Collecting'), lines([...tipsFor([3050, 3055, 3065]), 'Tips_Food', 'Tips_Medic'])),
        group('comms', literal('通讯器', 'Máy Liên Lạc', 'Communicator'), lines(tipsFor([3070]))),
        group('recruit', literal('招募与编队', 'Liên Lạc & đội hình', 'Recruitment & Team'), lines(tipsFor([4001, 4010]))),
        group('shop', literal('商店与商人', 'Cửa hàng & thương nhân', 'Shop & Merchant'), lines([...tipsFor([4004]), ...['Recommend', 'Coral', 'Crystal', 'Skin1', 'Skin2', 'Furniture', 'Gift'].map((key) => `UI.Shop.FirstGuide.${key}`)])),
        group('tidemark', literal('汐痕', 'Vết Triều', 'Tidemarks'), lines(tipsFor([4005]))),
        group('farm', literal('农场', 'Nông trại', 'Farm'), lines(tipsFor([4020, 4021, 4022]))),
        group('growth', literal('升级与深海 BOSS', 'Nâng cấp & BOSS biển sâu', 'Leveling & Deep-Sea BOSS'), lines(tipsFor([5001, 5005])))
      ]
    },
    {
      id: 'mechanics',
      title: literal('术语与机制', 'Thuật ngữ & cơ chế', 'Terms & Mechanics'),
      groups: [
        group('team', literal('编队加成', 'Thưởng đội hình', 'Formation Bonus'), teamBonusGuide({ tableData, textOrNull })),
        group('assist', textOrNull('UI.Friend.Assist.Title')!, [
          ...lines(['UI.Friend.Assist.EmptyBrief', '14114', '20003']),
          // From the messages the game answers with: 14115, 14117 and 20000.
          { title: null, text: literal('每日可用协战次数有限；部分关卡不可使用协战，冷却中的协战失序者暂时无法选择', 'Mỗi ngày chỉ dùng trợ chiến được một số lượt; một số ải không cho dùng, và Kẻ Dị Biệt trợ chiến đang hồi thì tạm thời chưa chọn được', 'Battle Assist has a limited number of uses each day; some stages do not allow it, and an assisting Outlier on cooldown cannot be picked for the moment') }
        ]),
        group('status', literal('角色的状态效果', 'Hiệu ứng trạng thái của nhân vật', 'Status Effects of Characters'), effects(buffIds.filter(ownerOf))),
        group('statusOther', literal('其他状态效果', 'Hiệu ứng trạng thái khác', 'Other Status Effects'), effects(buffIds.filter((id) => !ownerOf(id)))),
        group('abyss', literal('深渊支援效果', 'Hỗ trợ Vực Thẳm', 'Abyss Support Effects'), named([90001, 90002, 90003, 90004, 90005, 90006, 90007].map((id) => [`AbyssBuffName.${id}`, `AbyssBuffDes.${id}`]))),
        group('growth', literal('角色成长', 'Phát triển nhân vật', 'Character Growth'), lines(['UI.HeroWarehouse.Growth.CapHint', 'UI.HeroWarehouse.Likability.Hint', 'UI.DoubleFavorabilityTip', 'UI.HeroWarehouse.SubCard.EmptyHint', 'UI.HeroWarehouse.SubCard.StoryHint'])),
        group('equip', literal('装备强化', 'Cường hóa trang bị', 'Equipment Enhancement'), lines(['UI.Equip.EnhanceRule2', 'UI.Equip.HintOverflow', 'UI.Equip.RecRule']))
      ]
    },
    {
      id: 'modes',
      title: literal('玩法规则', 'Luật chế độ chơi', 'Mode Rules'),
      groups: [
        group('deck', literal('甲板卡牌塔防', 'Thẻ Bài Boong Tàu', 'Deck Defense'), [...lines(['UI.SDeck.ActIntro']), ...[...deck.normal, ...deck.storm, ...deck.conveyor].map((text) => ({ title: null, text }))]),
        group('expedition', literal('环球远征', 'Viễn Chinh Vòng Quanh Thế Giới', 'Round-the-World Expedition'), lines(['ActRules', 'LevelRules', 'Tip', 'EndTip', 'Tut9', 'Tut10'].map(tdKey))),
        group('expeditionGuide', literal('远征新手引导（皮皮）', 'Hướng dẫn Viễn Chinh (Piece)', 'Expedition Tutorial (Piece)'), lines(['Guide01', 'Guide02', 'Guide03', 'Guide04', 'Guide05', 'Guide06', 'Guide07', 'Guide08', 'Guide10', 'Guide11', 'Guide12', 'Guide13'].map(tdKey))),
        group(
          'expeditionEnemies',
          literal('远征敌人机制', 'Cơ chế kẻ địch Viễn Chinh', 'Expedition Enemy Mechanics'),
          named([
            ['MonNormal', 'MechNormal'],
            ['MonFast', 'MechFast'],
            ['MonBig', 'MechBig'],
            ['MonBoss', 'MechBoss'],
            ['MonStealth', 'MechStealth'],
            ['MonFrost', 'MechFrost'],
            ['MonHeavy', 'MechHeavy'],
            [literal('幽灵骑士', 'Kỵ Sĩ U Linh', 'Ghost Knight'), 'MechKnight'],
            [literal('医疗兵', 'Lính Quân Y', 'Field Medic'), 'MechMedic2'],
            [literal('红兔子玩偶', 'Búp Bê Thỏ Đỏ', 'Red Rabbit Doll'), 'MechRedRabbit'],
            [literal('蓝兔子玩偶', 'Búp Bê Thỏ Xanh', 'Blue Rabbit Doll'), 'MechBlueRabbit'],
            ['MonCoffin', 'MechCoffin'],
            ['MonGarbage', 'MechGarbage'],
            ['MonLavaBoss', 'MechLavaBoss'],
            ['MonJungleBoss', 'MechJungleBoss'],
            ['MonFinalBoss', 'MechFinalBoss'],
            ['MonFrostBoss', 'MechFrostBoss'],
            ['MonFactoryBoss', 'MechFactoryBoss']
          ].map(([title, text]) => [typeof title === 'string' ? tdKey(title) : title, tdKey(text as string)]))
        ),
        group('loan', literal('以贷养贷 · 金币银行', 'Vay Nợ Đảo Nợ · Ngân Hàng Vàng', 'Borrow to Repay · Gold Bank'), lines(['LoanRule', 'LoanRule2', 'LoanOverdueLine', 'LoanOverdueLine2', 'LoanSevereLine', 'LoanSevereLine2'].map(tdKey))),
        group('goose', literal('皮皮的积木计划', 'Kế Hoạch Ghép Khối Của Piece', "Piece's Block Project"), lines(['UI.GooseGame.ActIntro', 'UI.GooseGame.ActRules', 'UI.GooseGame.StartTip'])),
        group('kitchen', literal('莱蒙的美食店', 'Tiệm Ăn Của Laimont', "Laimont's Kitchen"), lines(['UI.LemonKitchen.ActIntro', 'UI.LemonKitchen.ActRules', 'UI.LemonKitchen.CounterTip2', 'UI.LemonKitchen.BakeHint', 'UI.LemonKitchen.FryHint4', 'UI.LemonKitchen.BuildTip3', 'UI.LemonKitchen.DrinkTip2']))
      ]
    },
    {
      id: 'loading',
      title: literal('加载提示', 'Mẹo màn hình chờ', 'Loading Tips'),
      groups: [group('loading', literal('世界小知识', 'Chuyện lặt vặt về thế giới', 'World Trivia'), lines([...zhMap.keys()].filter((key) => key.startsWith('UI.Loading.Tip.')).sort()))]
    }
  ].map((category) => ({ ...category, groups: category.groups.filter((entry) => entry.items.length) }));

  return guides;
}
