/** Deck Defense, the 1v1 card battle mode (tables Sd*). */
import { splashBase } from '../art.ts';
import { entityPath, fillLocalized } from '../textmap.ts';
import path from 'node:path';
import type { GameTables } from '../game-tables.ts';
import { ROOT, readJson } from '../sources.ts';
import type { GameText, Needs, Text } from '../types.ts';

type Unit = GameTables['SdUnit'][number];
/** The numbers a text can name: {P1}, {Cost}, {SkillCdMs}… */
type Fields = Record<string, unknown>;

/** "{SkillCdMs/1000}" or "{Trashcan.P2}": a field of the card's row or of another card's, then *, / and + from left to right. */
const FIELD = /\{(?:([A-Z]\w*)\.)?(\w+)((?:[*/+](?:\d+|[A-Z]\w*))*)\}/g;
/** Vietnamese and Russian write 1,5 where the others write 1.5. */
const decimal = (value: string, language: string) => (language === 'vi' || language === 'ru' ? value.replace('.', ',') : value);
/**
 * The game keeps the older versions of a card's texts beside the current one, under a suffix that
 * counts up with the balance changes. These cards have a newer text than the plain key.
 */
const BRIEF: Record<string, string | null> = {
  Ricochet: 'Brief9.RicochetAoe', Opray: 'Brief11.Opray', Serval: 'Brief11.Serval', Reagent: 'Brief11.Reagent', Scarecrow: 'Brief11.Scarecrow',
  Laimont: 'Brief9.Laimont', Charm: 'Brief9.Charm', Gunner: 'Brief9.Gunner', Fireman: 'Brief9.Fireman', BDark: 'Brief.BDark8',
  Sacador: 'Brief.Sacador8', Gangster: 'Brief.Gangster9', Warded: 'Brief.Warded9', Miner: 'Brief.Miner2',
  Radish: null // both texts describe the wall it had before
};
const ROLE: Record<string, string> = { Opray: 'Role.Opray11', Serval: 'Role.Serval11', Scorpion: 'Role.Scorpion9', Radish: 'Role.RadishWall' };
/** The number a brief names. */
const BRIEF_NUMBER: Record<string, 'P3' | 'P8'> = { Reagent: 'P3', Scarecrow: 'P8' };
/** What Scarlet Tide Storm changes about a card (SdModeUnit), as the page names it. */
const STORM_FIELDS: Record<string, [name: string, per: number]> = { Cost: ['cost', 1], Hp: ['hp', 1], Atk: ['atk', 1], CdMs: ['cdSec', 1000], InitCdMs: ['initCdSec', 1000], MoveMs: ['moveSec', 1000], P4: ['chargeSec', 1000] };
const APPLY: Record<string, (a: number, b: number) => number> = { '*': (a, b) => a * b, '/': (a, b) => a / b, '+': (a, b) => a + b };

/** Texts of deck-card-rules.json, by the kind of the card. */
type CardTexts = Record<string, Record<string, string>>;

function fillFields(text: Record<string, string>, row: Unit, rowByKind: Map<string, Unit>) {
  const number = (_: string, kind: string | undefined, field: string, steps: string) => {
    const source = (kind ? rowByKind.get(kind) : row) as Fields | undefined;
    const value = [...steps.matchAll(/([*/+])(\w+)/g)].reduce((sum, [, sign, term]) => APPLY[sign](sum, /^\d/.test(term) ? Number(term) : source?.[term] as number), source?.[field] as number);
    if (!Number.isFinite(value) || value === 0) throw new Error(`data/localization/deck-card-rules.json: ${row.Kind} has no ${kind ?? row.Kind}.${field}`);
    return String(Math.round(value * 100) / 100);
  };
  return Object.fromEntries(Object.entries(text).map(([language, line]) => [language, line.replace(FIELD, (...match: Parameters<typeof number>) => decimal(number(...match), language))]));
}

/** Cards whose MonsterId is only the row their numbers come from: the enemy there is another creature. */
const OTHER_CREATURE = new Set(['Fluff', 'Rollball']);

const ruleOf = (tableData: GameTables) => (key: string) => tableData.SdRule.find((row) => row.Key === key)?.Value ?? 0;
const clock = (sec: number) => `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;

/** The rules of the modes, with the numbers of the tables. */
export function deckRules({ tableData, textOrNull }: Needs<'tableData' | 'textOrNull'>) {
  const rule = ruleOf(tableData);
  const storm = (key: string) => tableData.SdModeRule.find((row) => row.Mode === 2 && row.Key === key)?.Value ?? 0;
  const piece = tableData.SdUnit.find((row) => row.Kind === 'Piece')!;
  const fog = tableData.SdEvent.find((row) => row.Kind === 'RedFog')!;
  const fill = (key: string, numbers: (number | string)[]) => {
    if (numbers.some((number) => !number || Number.isNaN(number))) throw new Error(`${key}: a number is missing in the tables of Deck Defense`);
    return numbers.reduce<GameText | null>((text, number, slot) => fillLocalized(text, number, slot), textOrNull(key));
  };
  const double = rule('FinalMulPct') / 100;
  return {
    normal: [
      fill('UI.SDeck.Rules8', [
        rule('DefIncomeMs') / 1000, rule('DefIncome'), piece.SkillCdMs / 1000, piece.P1, piece.P1 * double,
        rule('AtkIncomeMs') / 1000, rule('AtkIncome'), rule('AtkIncome2'), rule('AtkIncome3'), 100 - rule('FinalCdPct'),
        rule('AtkRushIncomeMs') / 1000, rule('AtkRushCdCutMs') / 1000, rule('KillRefund')
      ]),
      fill('UI.SDeck.RulesBufferFog11', [rule('ScoutCost'), rule('ScoutDurMs') / 1000, rule('ScoutCdMs') / 1000])
    ].filter((text) => text !== null),
    storm: [
      fill('UI.SDeck.StormRules4', [
        storm('CommanderPickMs') / 1000, storm('Cmd2Show'), storm('CommanderRevealMs') / 1000, storm('Cmd2RemindSec'),
        storm('FogFromCol'), rule('Cols'), fog.P1, storm('ScoutCost'), storm('ScoutCdMs') / 1000, storm('ScoutHalfRows') * 2 + 1, storm('ScoutDurMs') / 1000,
        ...[1, 2, 3].map((n) => clock(storm(`EventAt${n}Sec`))), fog.WarnMs / 1000
      ]),
      textOrNull('UI.SDeck.RulesFogRanged2')
    ].filter((text) => text !== null),
    conveyor: [textOrNull('UI.SDeck.ConveyorRules')].filter((text) => text !== null)
  };
}

export function buildDeckBattle({
  tableData, heroById, heroName, mediaSrc, avatarSrc, monsterHeadSrc, monsterById, rewardsOf, textOrNull
}: Needs<
  'tableData' | 'heroById' | 'heroName' | 'mediaSrc' | 'avatarSrc' | 'monsterHeadSrc' | 'monsterById' | 'rewardsOf' | 'textOrNull'
>) {
  const { Monster: monsterRows } = tableData;
  const rules = deckRules({ tableData, textOrNull });
  const sdRule = ruleOf(tableData);
  // ---- SDeck: "Sisyphus Deck Defense" 1v1 card battle mode
  function fillParams(loc: GameText | null, row: { DurMs: number }) {
    if (!loc) return null;
    // {P1} is the number of the table, {P1s} milliseconds in seconds, {P1x} a percentage as a factor.
    const PER: Record<string, number> = { '': 1, s: 1000, x: 100 };
    const sub = <T>(text: T, lang: string) =>
      typeof text === 'string'
        ? text.replace(/\{(?:Dur|P([1-8])([sx]?))\}/g, (_, slot, unit) => {
            const value = String(slot ? ((row as Fields)[`P${slot}`] as number ?? 0) / PER[unit] : (row.DurMs ?? 0) / 1000);
            return decimal(value, lang);
          })
        : text;
    return {
      ...loc,
      zh: sub(loc.zh, 'zh'),
      vi: sub(loc.vi, 'vi'),
      en: sub(loc.en, 'en'),
      translations: Object.fromEntries(Object.entries(loc.translations || {}).map(([lang, text]) => [lang, sub(text, lang)]))
    };
  }
  const sdEnemyIds = new Set(monsterRows.map((row) => row.ID));
  const stormOverrides = new Map<number, Record<string, number>>();
  for (const row of tableData.SdModeUnit || []) {
    if (row.Mode !== 2) continue;
    if (!stormOverrides.has(row.UnitId)) stormOverrides.set(row.UnitId, {});
    stormOverrides.get(row.UnitId)![row.Field] = row.Value;
  }
  const cardTexts = readJson<{ names: Record<string, Text>; rules: CardTexts; beats: CardTexts; fears: CardTexts }>(path.join(ROOT, 'data', 'localization', 'deck-card-rules.json'));
  const rowByKind = new Map((tableData.SdUnit || []).map((row) => [row.Kind, row]));
  const cardText = (texts: CardTexts, row: Unit) => (texts[row.Kind] ? fillFields(texts[row.Kind], row, rowByKind) : null);
  const sdUnitName = (row: Unit) => {
    if (row.HeroId) return heroName.get(row.HeroId) || textOrNull(`Heroname.${row.HeroId}`);
    return cardTexts.names[row.Kind] ?? textOrNull(`Monstername.${row.MonsterId}`) ?? textOrNull(`UI.SDeck.Name.${row.Kind}`);
  };
  // Unit portraits: the mode's own heads (SDeckHead_*) first, then the crew
  // member's avatar or the head of the monster the unit is based on.
  const SD_HEADS: Record<string, string> = { Elite: 'Elite', Fluff: 'Fluffybead', Rollball: 'GiantFluffyball', Reagent: 'Reagent', Scarecrow: 'Scarecrow' };
  const sdUnitIcon = (row: Unit) =>
    (SD_HEADS[row.Kind] && mediaSrc('head', `SDeckHead_${SD_HEADS[row.Kind]}`)) ||
    avatarSrc(splashBase(heroById.get(row.HeroId)?.DataName)) ||
    monsterHeadSrc(monsterById.get(row.MonsterId));
  const sdIconByKind = new Map((tableData.SdUnit || []).map((row) => [row.Kind, sdUnitIcon(row)]));
  const sdUnits = (tableData.SdUnit || [])
    .filter((row) => row.InPool === 1)
    .map((row) => {
      const storm = Object.entries(stormOverrides.get(row.ID) || {})
        .filter(([field, value]) => value !== (row as object as Fields)[field])
        .map(([field, value]) => {
          const [name, per] = STORM_FIELDS[field]; // a field without a name here has none on the page either: stop
          return { field: name, value: value / per };
        });
      const brief = row.Kind in BRIEF ? BRIEF[row.Kind] : `Brief.${row.Kind}`;
      return {
        id: row.ID,
        kind: row.Kind,
        side: row.Side === 1 ? 'def' : 'atk',
        order: row.Order ?? row.ID,
        name: sdUnitName(row),
        iconSrc: sdUnitIcon(row),
        path: row.HeroId
          ? entityPath('characters', row.HeroId)
          : row.MonsterId && sdEnemyIds.has(row.MonsterId) && !OTHER_CREATURE.has(row.Kind)
            ? entityPath('enemies', row.MonsterId)
            : null,
        role: textOrNull(`UI.SDeck.${ROLE[row.Kind] ?? `Role.${row.Kind}`}`),
        brief: brief && fillLocalized(textOrNull(`UI.SDeck.${brief}`), row[BRIEF_NUMBER[row.Kind] ?? 'P1']),
        rules: cardText(cardTexts.rules, row),
        beats: cardText(cardTexts.beats, row),
        fears: cardText(cardTexts.fears, row),
        tip: textOrNull(`UI.SDeck.Detail.VideoSub.${row.Kind}`),
        flavor: textOrNull(`UI.SDeck.Flavor.${row.Kind}`),
        cost: row.Cost,
        cdSec: row.CdMs ? row.CdMs / 1000 : 0,
        hp: row.Hp,
        storm
      };
    })
    .filter((unit) => unit.name)
    .sort((a, b) => a.cost - b.cost || a.id - b.id);
  const sdUnitById = new Map(sdUnits.map((unit) => [unit.id, unit]));
  // Pool 1: the skills of the current system, one active and one passive per side
  // (SdModeRule.CommanderMode 2). The others belong to the older one, with three tiers.
  const sdCommanders = (tableData.SdCommander || [])
    .filter((row) => row.Pool === 1)
    .map((row) => ({
      id: row.ID,
      side: row.Side === 1 ? 'def' : 'atk',
      type: row.Type === 1 ? 'active' : 'passive',
      tag: textOrNull(`UI.SDeck.CmdTag.${row.Kind}`),
      cdSec: row.CdSec || null,
      unlockSec: row.UnlockSec || null,
      // Commander's Order art, or the unit the order is named after (Zero, Charm, Crab...).
      iconSrc: mediaSrc('activity', `cmd_${row.Icon}`) ?? sdIconByKind.get(row.Icon) ?? null,
      name: textOrNull(row.NameKey),
      description: fillParams(textOrNull(row.DescKey), row)
    }))
    .filter((cmd) => cmd.name && cmd.description)
    .sort((a, b) => a.id - b.id);
  const sdEvents = (tableData.SdEvent || [])
    .map((row) => ({
      id: row.ID,
      type: row.Type,
      iconSrc: mediaSrc('activity', `evt_${row.Kind}`),
      name: textOrNull(row.NameKey),
      description: fillParams(textOrNull(`UI.SDeck.EvtDesc2.${row.Kind}`) ?? textOrNull(row.DescKey), row)
    }))
    .filter((event) => event.name);
  // Every goal has a common row (Level 1) and most a valuable one (Level 2). The game gives
  // both: its own line for a goal (DescKey) lists the items of the two together. Those lines
  // still use old item names, so the items come from the table.
  const REWARD_GOAL: Record<number, string> = { 1: 'UI.SDeck.RewardFirstWin', 2: 'UI.SDeck.RewardPlayN', 3: 'UI.SDeck.RewardWinN', 10: 'UI.SDeck.ModeNormal', 11: 'UI.SDeck.ModeStorm' };
  const sdRewards = [...Map.groupBy(tableData.SdReward, (row) => row.DescKey).values()].map((rows) => {
    const [{ ID: id, Type: type, Need: need }] = rows;
    return {
      id,
      once: type >= 10, // finishing the tutorial of a mode
      goal: fillLocalized(textOrNull(REWARD_GOAL[type]), need),
      rewards: rewardsOf(rows.toSorted((a, b) => b.Level - a.Level).flatMap((row) => row.Rewards))
    };
  });
  const sdPresets = (tableData.SdPreset || [])
    .map((row) => ({
      id: row.ID,
      side: row.Side === 1 ? 'def' : 'atk',
      name: textOrNull(row.NameKey),
      units: String(row.Units || '')
        .split(',')
        .map((id) => sdUnitById.get(Number(id)))
        .filter(Boolean)
        .map((unit) => ({ id: unit.id, name: unit.name, path: unit.path, iconSrc: unit.iconSrc }))
    }))
    .filter((preset) => preset.name && preset.units.length);
  // The faces both players can send. SdRule counts eight, the texts name four of them.
  const sdEmotes = {
    cooldownSec: sdRule('EmoteCdMs') / 1000,
    perMatch: sdRule('EmoteMax'),
    items: Array.from({ length: sdRule('EmoteCount') }, (_, i) => ({
      id: i + 1,
      name: textOrNull(`UI.SDeck.Emote.${i + 1}`),
      iconSrc: mediaSrc('icons', `emote_${i + 1}`)
    })).filter((emote) => emote.name)
  };
  const sdeck = {
    title: textOrNull('UI.SDeck.TitleTwoLine'),
    screenSrc: mediaSrc('activity', 'qh_help_pic_sdeck'),
    modes: [
      { id: 'normal', name: textOrNull('UI.SDeck.ModeNormal'), sub: textOrNull('UI.SDeck.ModeNormalSub'), rules: rules.normal },
      { id: 'storm', name: textOrNull('UI.SDeck.ModeStorm'), sub: textOrNull('UI.SDeck.ModeStormSub'), rules: rules.storm },
      { id: 'conveyor', name: textOrNull('UI.SDeck.ModeConveyor'), sub: textOrNull('UI.SDeck.ConveyorSub'), rules: rules.conveyor }
    ],
    sides: {
      def: { name: textOrNull('UI.SDeck.SideDef'), role: textOrNull('UI.SDeck.SideDefRole'), goal: textOrNull('UI.SDeck.GoalDef'), commandTitle: textOrNull('UI.SDeck.CmdSideDef') },
      atk: { name: textOrNull('UI.SDeck.SideAtk'), role: textOrNull('UI.SDeck.SideAtkRole'), goal: textOrNull('UI.SDeck.GoalAtk'), commandTitle: textOrNull('UI.SDeck.CmdSideAtk') }
    },
    commanderTypes: [
      { id: 'active', name: textOrNull('UI.SDeck.Cmd2HeadAct') },
      { id: 'passive', name: textOrNull('UI.SDeck.Cmd2HeadPas') }
    ],
    units: sdUnits,
    commanders: sdCommanders,
    events: sdEvents,
    emotes: sdEmotes,
    rewards: sdRewards,
    presets: sdPresets
  };

  return sdeck;
}
