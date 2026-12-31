/** The story archive: scripts, conversations, letters, posts and voice lines. */
import fs from 'node:fs';
import path from 'node:path';
import { readCrewTalks, readTextMessages } from '../conversations.ts';
import { fillCharacter } from '../placeholders.ts';
import type { GameTables, Row, TableName } from '../game-tables.ts';
import { ROOT, readJson } from '../sources.ts';
import type { Line } from '../conversations.ts';
import { readStoryFiles } from '../story-files.ts';
import { storyScriptReader } from '../story-scripts.ts';
import { collapse, genericTranslations, pickTextTranslation, safeText } from '../textmap.ts';
import { extraTitle } from '../atlas-arc.ts';
import type { GameText, Needs, PageRef, Src, Text } from '../types.ts';
import { readVoiceRows } from '../voices.ts';
import { WITHHELD } from '../withheld.ts';

/** A character as an entry links them. */
type HeroRef = { id: number } & Pick<PageRef, 'name' | 'path' | 'iconSrc'>;

/** A person of the cast: `hidden` for a name the script does not give. */
interface CastMember extends Pick<PageRef, 'name' | 'path' | 'iconSrc'> { player?: boolean; hidden?: boolean }

/** A line as the page gets it: the Chinese text, and all languages in `textValue`. */
type StoryLine = Line & { text: string | null };

/** What a kind of entry has besides its row. */
interface EntryData {
  table?: TableName;
  /** A text, or the literal of the table that is one. */
  title: Text | string | null;
  text: Text | string | null;
  subtitle?: string | null;
  lines?: Line[];
  bgSrc?: Src;
  heroes?: HeroRef[];
  section?: string;
  audioSrc?: Src;
  script?: ReturnType<ReturnType<typeof storyScriptReader>>['script'];
  cast?: CastMember[];
  /** Messages: whose, at which Affinity level and hours, and the story they lead to. */
  chat?: { heroId: number; level: number; storyPath: string | undefined; action: Text | null; hours: { from: number; to: number } | null };
  /** A post of the crew: why it is written, its picture and its comments. */
  post?: {
    reason: string | null;
    level: number | null;
    chapter: Text | null;
    private: boolean;
    sceneSrc: Src;
    item: Pick<PageRef, 'name' | 'path' | 'iconSrc'> | null;
    comments: { hero: HeroRef | null; text: Text | null; replyTo: number | null }[];
  };
  provenance?: { sourceFile: string; sourceTable: string | null; originalId: string };
}

export interface StoryEntry extends Omit<EntryData, 'table' | 'title' | 'text' | 'lines' | 'section' | 'provenance'> {
  kind: string;
  id: number;
  slug: string;
  path: string;
  title: string;
  titleValue: Text | null;
  text: string | null;
  textValue: Text | null;
  lines: StoryLine[];
  section: string | null;
  heroes: HeroRef[];
  comment: string | null;
  provenance: { sourceFile: string; sourceTable?: string | null; row?: number | null; originalId: number | string };
  raw: Row;
}

export function buildStory({
  tableData, earlierRows, zhMap, crowdinViText, enMap, gameText, mediaSrc, avatarSrc, castSrc, voiceSrc, items,
  characters, characterById, heroBrief, storyChapterById, stages
}: Needs<
  'tableData' | 'earlierRows' | 'zhMap' | 'crowdinViText' | 'enMap' | 'gameText' | 'mediaSrc' | 'avatarSrc' | 'castSrc' | 'voiceSrc' |
  'items' | 'characters' | 'characterById' | 'heroBrief' | 'storyChapterById' | 'stages'
>) {
  const {
    HobbyLevel: hobbyLevelRows, CrewTopic: crewTopicRows, CrewLine: crewLineRows,
    CrewReply: crewReplyRows, HobbyDialogue: hobbyRows, LetterTemplate: letterRows,
    MomentPost: momentRows, TouchLine: touchRows, NPCVoice: npcVoiceRows
  } = tableData;
  const voiceRows = readVoiceRows({ tableData, earlierRows });
  // The newest export dropped the level rows of some affinity stories and the AvgConfig
  // entries behind them. Closed stories stay readable on this site (see below), so they are
  // read from data/archive-overlay/kept-affinity.json, which holds them unchanged.
  const keptAffinity: { levels: GameTables['HobbyLevel']; avgConfig: GameTables['AvgConfig'] } = readJson(
    path.join(ROOT, 'data', 'archive-overlay', 'kept-affinity.json')
  );
  const avgRows = [...tableData.AvgConfig, ...keptAffinity.avgConfig];
  console.log('Building story archive...');
  // The later build closed the second and third story of some characters and moved the first
  // to a higher level. Theirs stay as they were, so all of them are here and in order.
  const openStories = new Set(hobbyLevelRows.map((row) => row.Story));
  const closed = new Set(earlierRows.HobbyLevel!.filter((row) => row.Story && !openStories.has(row.Story)).map((row) => row.HeroID));
  const affinityRows = [
    ...hobbyLevelRows.filter((row) => !closed.has(row.HeroID)),
    ...earlierRows.HobbyLevel!.filter((row) => closed.has(row.HeroID)),
    ...keptAffinity.levels
  ];
  const storyEntries: StoryEntry[] = [];
  function heroRefs(ids: number[]) {
    return [...new Set(ids)].map((id) => heroBrief(characterById.get(id))).filter(Boolean);
  }
  const zhTextToKey = new Map<string, Set<string>>();
  for (const [key, value] of zhMap) {
    const normalized = collapse(value);
    if (!normalized) continue;
    if (!zhTextToKey.has(normalized)) zhTextToKey.set(normalized, new Set());
    zhTextToKey.get(normalized)!.add(key);
  }
  // Story text the game ships only as literal Chinese, translated in-repo.
  const storyLiteralFile = path.join(ROOT, 'data', 'localization', 'story-literal-translations.json');
  type Translation = { vi: string; en: string };
  const storyTranslations: { entries: Record<string, Translation>; lines?: Record<string, Partial<Translation>> } = fs.existsSync(storyLiteralFile) ? readJson(storyLiteralFile) : { entries: {} };
  const storyLiteral = new Map(Object.entries(storyTranslations.entries));
  function storyLocalized(keyOrText: unknown): GameText | null {
    if (keyOrText === null || keyOrText === undefined || keyOrText === '') return null;
    if (typeof keyOrText === 'string' && !zhMap.has(keyOrText) && storyLiteral.has(keyOrText)) {
      const { vi, en } = storyLiteral.get(keyOrText)!;
      return { key: null, zh: keyOrText, vi, en, viSource: 'story-literal', enSource: 'story-literal', translations: {}, translationSources: {} };
    }
    if (typeof keyOrText !== 'string') {
      const zh = safeText(keyOrText);
      const { translations, translationSources } = genericTranslations(zh, zhMap, null);
      return {
        key: null,
        zh,
        vi: null,
        en: null,
        viSource: null,
        enSource: null,
        translations,
        translationSources
      };
    }
    if (zhMap.has(keyOrText)) return gameText(keyOrText);
    const matchingKeys = zhTextToKey.get(collapse(keyOrText));
    if (matchingKeys?.size === 1) {
      return gameText([...matchingKeys][0]);
    }
    // Dangling source key (2026-12-19 review of PRs #214-#264, D-3): the game
    // tables reference TextMap keys (VoiceName.*, VoiceDes.*, HobbyStoryDes.*,
    // AvgSummary.4001ps+) that the shipped StringCn_zh-Hans.textmap.json does
    // not contain. Keep the key for provenance but expose no text, so pages
    // fall back to "voice #id" style labels instead of rendering raw key names.
    if (/^[A-Za-z][A-Za-z0-9_.-]*\.[0-9][0-9A-Za-z]*$/.test(keyOrText) && !/\p{Script=Han}/u.test(keyOrText)) {
      return {
        key: keyOrText,
        zh: null,
        vi: null,
        en: null,
        viSource: null,
        enSource: null,
        dangling: true,
        translations: {},
        translationSources: {}
      };
    }
    const vi = pickTextTranslation(keyOrText, crowdinViText.byText);
    // Same zh text under several keys: use their English when it agrees.
    const sameTextEn = [...new Set([...(matchingKeys || [])].map((key) => enMap.get(key)).filter(Boolean))];
    const en = sameTextEn.length === 1 ? sameTextEn[0] : null;
    const { translations, translationSources } = genericTranslations(keyOrText, zhMap, null);
    if (vi) translations.vi = vi;
    if (en) translations.en = en;
    return {
      key: null,
      zh: keyOrText,
      vi,
      en,
      viSource: vi ? 'reuse-crowdin' : null,
      enSource: en ? 'reuse-crowdin' : null,
      translations,
      translationSources
    };
  }
  function localizeLine(line: Line): StoryLine {
    if (!line || typeof line !== 'object') return line;
    const textValue: Text & { dangling?: boolean } | null = line.textValue
      ?? (line.text && typeof line.text === 'object' ? line.text : storyLocalized(line.text));
    // Dangling keys expose no text (see storyLocalized); drop the raw key so it
    // neither renders nor leaks into the search index.
    if (textValue?.dangling) return { ...line, text: null, textValue };
    return { ...line, text: textValue?.zh ?? (line.text as string | null) ?? null, textValue };
  }
  function addStory(kind: string, row: Row, index: number | null, data: EntryData) {
    const storySlug = `${kind}-${row.ID}`;
    const titleValue = data.title && typeof data.title === 'object' ? data.title : storyLocalized(data.title) || null;
    const textValue = data.text && typeof data.text === 'object' ? data.text : storyLocalized(data.text) || null;
    storyEntries.push({
      kind,
      id: row.ID,
      slug: storySlug,
      path: `/story/${storySlug}`,
      title: titleValue?.zh || `${kind} #${row.ID}`,
      titleValue,
      subtitle: data.subtitle || null,
      text: textValue?.zh || null,
      textValue,
      lines: (data.lines || []).map(localizeLine),
      bgSrc: data.bgSrc ?? null,
      heroes: data.heroes || [],
      section: data.section || null,
      audioSrc: data.audioSrc ?? null,
      ...(data.script ? { script: data.script } : {}),
      ...(data.cast ? { cast: data.cast } : {}),
      ...(data.chat ? { chat: data.chat } : {}),
      ...(data.post ? { post: data.post } : {}),
      comment: row.Comment || null,
      provenance: data.provenance ?? { sourceFile: 'ScarletTide-ZeroEra-GameTables.zip', sourceTable: data.table, row: index, originalId: row.ID },
      raw: row
    });
  }

  // Script lines: TextMap/Crowdin first, then the in-repo literal translations
  // (data/localization/story-literal-translations.json).
  const overlay = readStoryFiles(ROOT);
  const readScript = storyScriptReader({
    overlay,
    characters,
    stages,
    affinityRows,
    localize: storyLocalized,
    lineTranslations: storyTranslations.lines,
    heroBrief,
    art: { mediaSrc, avatarSrc, castSrc }
  });
  avgRows.forEach((row, index) => {
    addStory('avg', row, index, {
      table: 'AvgConfig',
      title: storyLocalized(row.TitleKey),
      subtitle: row.FileName || null,
      text: storyLocalized(row.SummaryKey),
      section: 'Average / summary',
      ...readScript(row.FileName)
    });
  });
  // Scripts that AvgConfig does not list: the other version of the opening, two scenes of a tutorial,
  // and the ones that are new in the game's files; those have a title and a summary in the text map.
  for (const { id, fileName, arc, titleKey, summaryKey, file } of overlay.extraChapters) {
    addStory('avg', { ID: id }, null, {
      provenance: { sourceFile: file, sourceTable: null, originalId: fileName },
      title: titleKey ? storyLocalized(titleKey) : extraTitle({ fileName, arc }),
      subtitle: fileName,
      text: summaryKey ? storyLocalized(summaryKey) : null,
      section: 'Average / summary',
      ...readScript(fileName)
    });
  }
  (tableData.StageChapter || []).forEach((row, index) => {
    const chapter = storyChapterById.get(row.ID)!;
    addStory('chapter', row, index, {
      table: 'StageChapter',
      title: chapter.name,
      subtitle: chapter.number!.zh,
      text: chapter.description,
      section: 'Chapters',
      bgSrc: chapter.artSrc
    });
  });
  // Every line of a conversation used to be a page of its own.
  const storyRedirects: Record<string, string> = {};
  const conversationParts = { hero: (id: number) => heroBrief(characterById.get(id)), localize: storyLocalized, playerIcon: mediaSrc('head', 'Player') };
  readCrewTalks({ topics: crewTopicRows, lines: crewLineRows, replies: crewReplyRows, ...conversationParts }).forEach((talk, index) => {
    const row = crewTopicRows[index];
    addStory('crew-topic', row, index, {
      table: 'CrewTopic',
      title: storyLocalized(row.Title),
      subtitle: `Crew topic · ${row.Kind ?? ''}`,
      text: null,
      lines: talk.lines,
      cast: talk.cast,
      heroes: heroRefs(talk.heroIds),
      section: 'Crew conversations'
    });
    for (const line of talk.said) storyRedirects[`/story/crew-line-${line.ID}`] = storyEntries.at(-1)!.path;
    for (const reply of talk.replies) storyRedirects[`/story/crew-reply-${reply.ID}`] = storyEntries.at(-1)!.path;
  });
  const affinityStoryPath = new Map(storyEntries.filter((entry) => entry.kind === 'avg').map((entry) => [entry.subtitle, entry.path]));
  // These stories had the character and the level as their number before AvgConfig listed them.
  for (const [id, fileName] of Object.entries({
    300701: 'OdayHobbyLevel0', 300702: 'OdayHobbyLevel1', 500601: 'AXEHobbyLevel0', 500602: 'AXEHobbyLevel1',
    500603: 'AXEHobbyLevel2', 501101: 'MikololoHobbyLevel0', 501102: 'MikololoHobbyLevel1'
  })) storyRedirects[`/story/avg-${id}`] = affinityStoryPath.get(fileName)!;
  const chats = readTextMessages({ rows: hobbyRows, levels: affinityRows, pushes: tableData.HobbyPush || [], ...conversationParts });
  // Two talks of one character can land on the same affinity level when a closed
  // story keeps its old level beside the one the newer build gave the same slot.
  // They are then named after their own stories instead of the shared level.
  const levelCount = new Map<string, number>();
  for (const chat of chats) levelCount.set(`${chat.heroId}:${chat.level}`, (levelCount.get(`${chat.heroId}:${chat.level}`) ?? 0) + 1);
  const storyTitleOf = new Map(avgRows.map((row) => [row.FileName, row.TitleKey]));
  for (const chat of chats) {
    const [{ name }] = chat.cast;
    const ownTitle = levelCount.get(`${chat.heroId}:${chat.level}`)! > 1 && chat.story ? storyLocalized(storyTitleOf.get(chat.story)) : null;
    addStory('hobby', { ID: chat.id }, hobbyRows.indexOf(chat.rows[0]), {
      table: 'HobbyDialogue',
      // Named like the story it leads to: "瑞冬好感度一级".
      title: ownTitle
        ? { key: null, zh: `${name!.zh}短信：${ownTitle.zh}`, vi: `Tin nhắn với ${name!.vi}: ${ownTitle.vi ?? ownTitle.zh}`, en: `${name!.en} Messages: ${ownTitle.en ?? ownTitle.zh}` }
        : { key: null, zh: `${name!.zh}短信${'零一二三四五'[chat.level]}级`, vi: `Tin nhắn với ${name!.vi} - Cấp ${chat.level}`, en: `${name!.en} Messages Lv. ${chat.level}` },
      text: null,
      lines: chat.lines,
      cast: chat.cast,
      chat: { heroId: chat.heroId, level: chat.level, storyPath: affinityStoryPath.get(chat.story), action: chat.action, hours: chat.hours },
      heroes: heroRefs([chat.heroId]),
      section: 'Text messages'
    });
    for (const row of chat.rows) storyRedirects[`/story/hobby-${row.ID}`] = storyEntries.at(-1)!.path;
  }
  // Letters have no title in the game: named after the day they come on, and marked as shared if
  // the table names no character.
  const letterTitle = (row: GameTables['LetterTemplate'][number]) => {
    const title = row.Day ? { zh: `第 ${row.Day} 天的信`, vi: `Thư ngày thứ ${row.Day}`, en: `Day ${row.Day} letter` } : { zh: '生日信', vi: 'Thư sinh nhật', en: 'Birthday letter' };
    return row.HeroId ? { key: null, ...title } : { key: null, zh: `${title.zh}（通用）`, vi: `${title.vi} (chung)`, en: `${title.en} (shared)` };
  };
  for (let i = 0; i < letterRows.length; i += 1) {
    const row = letterRows[i];
    addStory('letter', row, i, {
      table: 'LetterTemplate',
      title: letterTitle(row),
      text: storyLocalized(row.TextKey) || storyLocalized(row.Text) || null,
      heroes: heroRefs([row.HeroId]),
      section: 'Letters'
    });
  }
  // What makes a crew member write a post, with the comments the others leave under it.
  const POST_REASON: Record<number, string> = { 1: 'level', 2: 'join', 3: 'birthday', 4: 'chapter' };
  const chapterOf = new Map(stages.filter((stage) => stage.chapter).map((stage) => [stage.chapter.id, stage.chapter]));
  /** The comments of a post are numbered fields. */
  type CommentFields = { [K in 1 | 2 as `CrewText${K}`]?: string } & { [K in 1 | 2 as `CrewHero${K}` | `CrewReply${K}`]?: number };
  function postOf(row: GameTables['MomentPost'][number] & CommentFields) {
    const [kind, picture] = String(row.Image ?? '').split(':');
    const item = kind === 'item' ? items.find((entry) => entry.id === Number(picture)) : null;
    return {
      reason: POST_REASON[row.Kind!] ?? null,
      level: row.Kind === 1 ? row.UnlockLevel : null,
      chapter: row.ChapterId ? chapterOf.get(row.ChapterId)?.number ?? null : null,
      private: row.Private === 1,
      sceneSrc: kind === 'scene' ? mediaSrc('scenes', picture) : null,
      item: item ? { name: item.name, path: item.path, iconSrc: item.iconSrc ?? null } : null,
      comments: ([1, 2] as const)
        .filter((n) => row[`CrewText${n}`])
        .map((n) => ({
          hero: heroRefs([row[`CrewHero${n}`]!])[0] ?? null,
          text: storyLocalized(row[`CrewText${n}`]),
          // The number of the comment this one answers.
          replyTo: row[`CrewReply${n}`] ?? null
        }))
    };
  }
  for (let i = 0; i < momentRows.length; i += 1) {
    const row = momentRows[i];
    addStory('moment', row, i, {
      table: 'MomentPost',
      title: storyLocalized(row.Text),
      subtitle: `Moment · +${row.OffsetMinutes ?? 0} min`,
      text: storyLocalized(row.Text),
      heroes: heroRefs([row.HeroId]),
      post: postOf(row),
      section: 'Moments'
    });
  }
  for (let i = 0; i < touchRows.length; i += 1) {
    const row = touchRows[i];
    addStory('touch', row, i, {
      table: 'TouchLine',
      title: storyLocalized(row.Text),
      subtitle: row.ProfileKey || `Zone ${row.Zone ?? '—'}`,
      text: storyLocalized(row.Text),
      audioSrc: voiceSrc(row.Voice),
      section: 'Touch lines'
    });
  }
  for (let i = 0; i < voiceRows.length; i += 1) {
    const row = voiceRows[i];
    if (WITHHELD.has(row.VoiceDes)) continue;
    addStory('voice', row, i, {
      table: 'Voice',
      title: storyLocalized(row.VoiceName),
      subtitle: row.FileName || null,
      text: storyLocalized(row.VoiceDes),
      heroes: heroRefs([row.HeroID]),
      audioSrc: voiceSrc(row.FileName),
      section: 'Voices'
    });
  }
  // The game has no names for these lines yet; the file name says who speaks and when:
  // "(NPCVoices)Mikololo_Shop_Welcome_01".
  const NPC_VOICE_TITLES: Record<string, { zh: string; vi: string; en: string }> = {
    Shop_Welcome: { zh: '进店问候', vi: 'Chào khi vào cửa hàng', en: 'Shop Greeting' },
    Shop_Thanks: { zh: '购买道谢', vi: 'Cảm ơn khi mua hàng', en: 'Thanks for Buying' },
    Shop_Interaction: { zh: '商店互动', vi: 'Tương tác ở cửa hàng', en: 'Shop Interaction' }
  };
  function npcVoice(fileName: string | undefined) {
    const [, speaker, moment, number] = /^\(NPCVoices\)([^_]+)_(.+)_(\d+)$/.exec(fileName ?? '') ?? [];
    const title = NPC_VOICE_TITLES[moment];
    const numbered = (text: string) => `${text} ${Number(number)}`;
    return {
      title: title ? { key: null, zh: numbered(title.zh), vi: numbered(title.vi), en: numbered(title.en) } : null,
      heroIds: characters.filter((character) => character.name.en === speaker).map((character) => character.id)
    };
  }
  for (let i = 0; i < npcVoiceRows.length; i += 1) {
    const row = npcVoiceRows[i];
    const { title, heroIds } = npcVoice(row.FileName);
    const name = storyLocalized(row.VoiceName);
    addStory('npc-voice', row, i, {
      table: 'NPCVoice',
      title: name?.zh ? name : title,
      subtitle: row.FileName || null,
      text: storyLocalized(row.VoiceDes),
      heroes: heroRefs(heroIds),
      audioSrc: voiceSrc(row.FileName),
      section: 'Voices'
    });
  }

  for (const item of items) if (item.category === 'usable') item.description = fillCharacter(item.description);

  return { storyEntries, storyRedirects };
}
