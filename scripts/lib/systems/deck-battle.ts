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
const APPLY: Record<string, (a: number, b: number) => number> = { '*': (a, b) => a * b, '/': (a, b) => a / b, '+': (a, b) => a + b };

function fillFields(text: Record<string, string>, row: Unit, rowByKind: Map<string, Unit>) {
  const number = (_: string, kind: string | undefined, field: string, steps: string) => {
    const source = (kind ? rowByKind.get(kind) : row) as Fields | undefined;
    const value = [...steps.matchAll(/([*/+])(\w+)/g)].reduce((sum, [, sign, term]) => APPLY[sign](sum, /^\d/.test(term) ? Number(term) : source?.[term] as number), source?.[field] as number);
    if (!Number.isFinite(value) || value === 0) throw new Error(`data/localization/deck-card-rules.json: ${row.Kind} has no ${kind ?? row.Kind}.${field}`);
    return String(Math.round(value * 100) / 100);
  };
  return Object.fromEntries(Object.entries(text).map(([language, line]) => [language, line.replace(FIELD, (...match: Parameters<typeof number>) => decimal(number(...match), language))]));
}

export function buildDeckBattle({
  tableData, heroById, heroName, mediaSrc, avatarSrc, monsterHeadSrc, monsterById, rewardsOf, textOrNull
}: Needs<
  'tableData' | 'heroById' | 'heroName' | 'mediaSrc' | 'avatarSrc' | 'monsterHeadSrc' | 'monsterById' | 'rewardsOf' | 'textOrNull'
>) {
  const { Monster: monsterRows } = tableData;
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
  const cardTexts = readJson<{ names: Record<string, Text>; rules: Record<string, Record<string, string>> }>(path.join(ROOT, 'data', 'localization', 'deck-card-rules.json'));
  const rowByKind = new Map((tableData.SdUnit || []).map((row) => [row.Kind, row]));
  const sdUnitName = (row: Unit) => {
    if (row.HeroId) return heroName.get(row.HeroId) || textOrNull(`Heroname.${row.HeroId}`);
    if (row.MonsterId && !cardTexts.names[row.Kind]) return textOrNull(`Monstername.${row.MonsterId}`);
    return textOrNull(`UI.SDeck.Name.${row.Kind}`) ?? cardTexts.names[row.Kind] ?? null;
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
      const storm = stormOverrides.get(row.ID) || {};
      return {
        id: row.ID,
        kind: row.Kind,
        side: row.Side === 1 ? 'def' : 'atk',
        order: row.Order ?? row.ID,
        name: sdUnitName(row),
        iconSrc: sdUnitIcon(row),
        path: row.HeroId
          ? entityPath('characters', row.HeroId)
          : row.MonsterId && sdEnemyIds.has(row.MonsterId)
            ? entityPath('enemies', row.MonsterId)
            : null,
        role: textOrNull(`UI.SDeck.Role.${row.Kind}`),
        brief: textOrNull(`UI.SDeck.Brief.${row.Kind}`),
        rules: cardTexts.rules[row.Kind] ? fillFields(cardTexts.rules[row.Kind], row, rowByKind) : null,
        cost: row.Cost,
        cdSec: row.CdMs ? row.CdMs / 1000 : 0,
        hp: row.Hp,
        stormCost: storm.Cost !== undefined && storm.Cost !== row.Cost ? storm.Cost : null
      };
    })
    .filter((unit) => unit.name)
    .sort((a, b) => a.cost - b.cost || a.id - b.id);
  const sdUnitById = new Map(sdUnits.map((unit) => [unit.id, unit]));
  const sdCommanders = (tableData.SdCommander || [])
    .map((row) => ({
      id: row.ID,
      side: row.Side === 1 ? 'def' : 'atk',
      tier: row.Tier,
      // Commander's Order art, or the unit the order is named after (Zero, Charm, Crab...).
      iconSrc: mediaSrc('activity', `cmd_${row.Icon}`) ?? sdIconByKind.get(row.Icon) ?? null,
      name: textOrNull(row.NameKey),
      description: fillParams(textOrNull(row.DescKey), row)
    }))
    .filter((cmd) => cmd.name && cmd.description)
    .sort((a, b) => a.tier - b.tier || a.id - b.id);
  const sdEvents = (tableData.SdEvent || [])
    .map((row) => ({
      id: row.ID,
      type: row.Type,
      iconSrc: mediaSrc('activity', `evt_${row.Kind}`),
      name: textOrNull(row.NameKey),
      description: fillParams(textOrNull(row.DescKey), row)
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
  const sdRule = (key: string) => tableData.SdRule.find((row) => row.Key === key)?.Value ?? 0;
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
    modes: [
      { id: 'normal', name: textOrNull('UI.SDeck.ModeNormal'), sub: textOrNull('UI.SDeck.ModeNormalSub'), rules: textOrNull('UI.SDeck.Rules') },
      { id: 'storm', name: textOrNull('UI.SDeck.ModeStorm'), sub: textOrNull('UI.SDeck.ModeStormSub'), rules: textOrNull('UI.SDeck.StormRules') }
    ],
    sides: {
      def: { name: textOrNull('UI.SDeck.SideDef'), role: textOrNull('UI.SDeck.SideDefRole'), goal: textOrNull('UI.SDeck.GoalDef'), commandTitle: textOrNull('UI.SDeck.CmdSideDef') },
      atk: { name: textOrNull('UI.SDeck.SideAtk'), role: textOrNull('UI.SDeck.SideAtkRole'), goal: textOrNull('UI.SDeck.GoalAtk'), commandTitle: textOrNull('UI.SDeck.CmdSideAtk') }
    },
    tiers: [1, 2, 3].map((tier) => ({ tier, name: textOrNull(`UI.SDeck.CmdTier${tier}`), sub: textOrNull(`UI.SDeck.CmdTier${tier}Sub`) })),
    units: sdUnits,
    commanders: sdCommanders,
    events: sdEvents,
    emotes: sdEmotes,
    rewards: sdRewards,
    presets: sdPresets
  };

  return sdeck;
}
