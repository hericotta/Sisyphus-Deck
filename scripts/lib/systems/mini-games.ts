/** The mini-games that only the text map tells of: hide-and-seek, the claw machine, the Spring Festival event. */
import { literal } from '../textmap.ts';
import { readWaves } from '../waves.ts';
import type { Needs } from '../types.ts';

export function buildMiniGames({ tableData, zhMap, mediaSrc, characterById, enemyById, heroBrief, textOrNull }: Needs<'tableData' | 'zhMap' | 'mediaSrc' | 'characterById' | 'enemyById' | 'heroBrief' | 'textOrNull'>) {
  const { wavesOf } = readWaves(tableData);
  const textsOf = (prefix: string, keys: string[]) => keys.map((key) => textOrNull(`${prefix}.${key}`)).filter(Boolean);
  const numbersOf = (prefix: string) =>
    [...zhMap.keys()].filter((key) => key.startsWith(prefix)).map((key) => Number(key.slice(prefix.length))).filter(Number.isInteger).sort((a, b) => a - b);

  const hunt = (key: string) => textOrNull(`UI.PipiHunt.${key}`);
  const hunter = (heroId: number, key: string) => ({ ...heroBrief(characterById.get(heroId)), skill: hunt(`Char.${key}Skill`), effect: hunt(`Char.${key}SkillDesc`) });
  // The same piece of furniture stands in the map under several keys.
  const furniture = new Map([...zhMap].filter(([key]) => key.startsWith('UI.PipiHunt.Prop.')).map(([key, zh]) => [zh, key]));

  const claw = (key: string) => textOrNull(`UI.Claw.${key}`);
  // UI.Dorm.Furniture.6001–6008 name in their description who likes them; 61xx are for everyone.
  const OWNER: Record<number, number> = { 6001: 5001, 6002: 3001, 6003: 3002, 6004: 3003, 6005: 3004, 6006: 4001, 6007: 4002, 6008: 4005 };
  const prizeIds = [...new Set([...zhMap.keys()].map((key) => /^UI\.Dorm\.Furniture\.(6\d{3})\.Name$/.exec(key)?.[1]).filter(Boolean))].map(Number).sort((a, b) => a - b);

  const spring = (key: string) => textOrNull(`UI.SpringActivity.${key}`);
  const page = (key: string) => textOrNull(`UI.ActivityPage.${key}`);
  // Fifteen stages, each with a hard version of the same name (StageName.100001xx and 100002xx).
  const enemiesOf = (stage: number) =>
    [...new Set(wavesOf(stage).flatMap((wave) => [...wave.keys()]))].map((id) => {
      const { path, name, iconSrc } = enemyById.get(String(id))!;
      return { id, path, name, iconSrc };
    });
  const eventStages = Array.from({ length: 15 }, (_, at) => ({ no: at + 1, name: textOrNull(`StageName.${10000101 + at}`), normal: enemiesOf(10000101 + at), hard: enemiesOf(10000201 + at) }));
  const tasks = (first: number, last: number) =>
    [...zhMap.keys()]
      .flatMap((key) => Number(/^TaskTitle_Spring_(\d+)$/.exec(key)?.[1]) || [])
      .filter((id) => id >= first && id <= last)
      .sort((a, b) => a - b)
      .map((id) => ({ id, name: textOrNull(`TaskTitle_Spring_${id}`), text: textOrNull(`TaskDes_Spring_${id}`) }));

  return {
    hunt: {
      name: hunt('Title'),
      screenSrc: mediaSrc('activity', 'qh_help_pic_pipi'),
      time: hunt('Tag'),
      tags: [page('pipi.Tag1'), hunt('TagMode')].filter(Boolean),
      slogan: textOrNull('UI.ActivityQihang.Slogan.pipi'),
      intro: hunt('Intro'),
      sides: ['P1', 'P2'].map((key) => ({ name: hunt(`Rules.${key}Title`), text: hunt(`Rules.${key}Body`) })),
      skills: { name: hunt('Rules.P3Title'), text: hunt('Rules.P3Body'), note: hunt('Rules.P3TrapNote') },
      hunters: [hunter(5007, 'Danhen'), hunter(5002, 'Lichi')],
      maps: ['Hall', 'Manor', 'Town'].map((key) => ({ name: hunt(`Map.${key}`), text: hunt(`Map.${key}Desc`) })),
      ways: [
        { name: hunt('Main.QuickMatch'), text: hunt('Main.QuickMatchSub') },
        { name: hunt('Main.Solo'), text: hunt('Main.SoloSub') },
        { name: hunt('Main.Room'), text: hunt('Main.RoomSub'), more: hunt('Room.CreateDesc') },
        { name: hunt('Record.Duel'), text: hunt('Room.DuelRules') }
      ],
      furniture: [...furniture.values()].map((key) => textOrNull(key)).filter(Boolean)
    },
    claw: {
      name: claw('Title'),
      rules: ['Rules', 'RulesRound', 'RulesGift'].map(claw).filter(Boolean),
      prizes: prizeIds.map((id) => ({
        id,
        name: textOrNull(`UI.Dorm.Furniture.${id}.Name`),
        description: textOrNull(`UI.Dorm.Furniture.${id}.Desc`),
        owner: OWNER[id] ? heroBrief(characterById.get(OWNER[id])) : null,
        line: claw(`OwnerLine.${id}`),
        label: OWNER[id] ? null : claw('CommonPrize')
      }))
    },
    spring: {
      name: page('spring.TabName'),
      artSrc: mediaSrc('activity', 'Kv_Still'),
      time: page('spring.SoonRule1'),
      intro: [page('spring.SloganFair'), textOrNull('UI.SpringGallery.Excerpt0')].filter(Boolean),
      rules: [page('spring.SoonRule2'), page('spring.SoonRule3'), page('spring.SoonRule4'), textOrNull('UI.SpringMinigames.FreeDaily')].filter(Boolean),
      main: {
        name: spring('Hub.Stages'),
        note: spring('StageMap.DropNote'),
        modes: { normal: spring('StageMap.Normal'), hard: spring('StageMap.Hard') },
        places: ['Place0', 'Place1', 'Place2'].map((key) => spring(`StageMap.${key}`)),
        stages: eventStages
      },
      tasks: { artSrc: mediaSrc('activity', 'spring_activity_background'), name: textOrNull('UI.SpringTask.Title'), daily: tasks(101, 110), challenge: tasks(111, 199) },
      world: { name: spring('WorldExplore'), region: spring('World.Region'), views: numbersOf('UI.SpringActivity.WorldView').map((no) => spring(`WorldView${String(no).padStart(2, '0')}`)) },
      guard: {
        name: spring('Guard.Title'),
        slogan: page('spring.Slogan'),
        // The third rule describes a picture.
        rules: [...['Rule1', 'Rule2', 'Rule4'].map((key) => page(`spring.${key}`)), spring('GuardShop.PurchaseTip')].filter(Boolean),
        items: ['Fence', 'Mine', 'Slow', 'Banger', 'Fortune', 'Shield'].map((key) => ({ name: spring(`GuardShop.Item.${key}`), text: spring(`GuardShop.Effect.${key}`) })),
        stages: numbersOf('UI.SpringActivity.Guard.Stage').map((no) => ({ no, name: spring(`Guard.Stage${no}`) }))
      },
      night: {
        name: spring('Night.Title'),
        rules: textsOf('UI.SpringActivity', ['Trial.Description', 'Night.BattleTag', 'Night.Teach', 'Night.LinkTeach', 'Night.BossTeach']),
        wards: textsOf('UI.SpringActivity', ['Ward.Intro', 'Ward.Twin', 'Ward.Omen', 'Ward.Dark', 'Ward.Broken'])
      },
      riddles: {
        name: literal('猜灯谜', 'Đoán Đố Đèn', 'Lantern Riddles'),
        artSrc: mediaSrc('activity', 'spring_minigame_riddle'),
        rules: [textOrNull('UI.SpringGallery.Excerpt1'), textOrNull('UI.LanternRiddle.RulesText'), textOrNull('UI.SpringMinigames.RiddleInfo')].filter(Boolean)
      },
      rings: {
        name: literal('套圈', 'Ném Vòng', 'Ring Toss'),
        artSrc: mediaSrc('activity', 'spring_minigame_ringtoss'),
        rules: textsOf('UI.RingToss', ['VarietyDesc', 'HoldHint', 'Guide.Caught', 'Guide.Outside', 'Guide.Speed', 'Guide.Round']),
        // Which prize belongs to which tier stands only in the client code.
        tiers: textsOf('UI.RingToss', ['Tier5', 'Tier4', 'Tier3', 'Tier2', 'Tier1']),
        grand: textsOf('UI.RingToss', ['GrandLantern', 'GrandKoi', 'GrandRabbit', 'GrandLion', 'GrandDragon']),
        prizes: textsOf('UI.RingToss', ['Peach', 'Apple', 'Crackers', 'Pouch', ...numbersOf('UI.RingToss.Prize.Porcelain').map((no) => `Prize.Porcelain${no}`)])
      },
      lion: {
        name: textOrNull('UI.LionRhythm.Name'),
        // Kept beside the four lanes of the rhythm game (track).
        artSrc: mediaSrc('activity', 'stage'),
        tag: textOrNull('UI.LionRhythm.Tag'),
        slogan: textOrNull('UI.LionRhythm.Desc'),
        rules: textsOf('UI.LionRhythm', ['ZoneHow', 'ZoneSwipe', 'Lesson2', 'Lesson6']),
        songs: [...zhMap.keys()].filter((key) => key.startsWith('UI.LionRhythm.Song.')).map((key) => textOrNull(key)).filter(Boolean)
      }
    }
  };
}
