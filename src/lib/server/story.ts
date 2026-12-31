/** Story scripts in reading order, and the scenes of one script ready to render. */
import { display } from '#lib/format';
import type { Locale } from '#lib/i18n';
import { getCharacterRow, getStages, getStory } from './data';

export type ScriptBlock =
  | { type: 'scene'; src: string }
  | {
      type: 'narration' | 'speech' | 'choice';
      who: number | null;
      texts: string[];
      /** Where the options of a choice lead to different lines: the option (1, 2…) this block is or answers. */
      branch?: number;
      /** On such an option: how many there are. */
      of?: number;
    }
  /** The options lead to the same line again. */
  | { type: 'join' };

const PART_ORDER: Record<string, number> = { before: 0, story: 1, after: 2 };

/** What a list of scripts shows of each one. The messages before a story are listed with it. */
function reference(entry: any) {
  const { stage, affinity, part, arc } = entry.script ?? { part: 'chat', affinity: entry.chat };
  return {
    path: entry.path,
    title: entry.titleValue,
    part,
    stageIndex: stage?.index ?? arc ?? null,
    level: affinity?.level ?? null,
    lines: entry.lineCount
  };
}

function buildIndex() {
  const scripts = getStory().filter((entry) => entry.script && entry.lineCount);
  const main = scripts
    .filter((entry) => entry.script.stage)
    .sort((a, b) => a.script.stage.id - b.script.stage.id || PART_ORDER[a.script.part] - PART_ORDER[b.script.part]);
  const stageChapters = new Map(getStages().map((stage) => [stage.chapter?.id, stage.chapter]));
  const chapters = getStory()
    .filter((entry) => entry.kind === 'chapter')
    .map((entry) => ({
      id: entry.id,
      path: entry.path,
      number: stageChapters.get(entry.id)?.number ?? null,
      iconSrc: stageChapters.get(entry.id)?.iconSrc ?? null,
      title: entry.titleValue,
      summary: entry.textValue,
      artSrc: entry.bgSrc,
      scripts: main.filter((script) => script.script.stage.chapterId === entry.id).map(reference)
    }));
  const affinity = scripts.filter((entry) => entry.script.affinity);
  const chatBefore = new Map(getStory().filter((entry) => entry.chat).map((entry) => [entry.chat.storyPath, entry]));
  const characters = [...Map.groupBy(affinity, (entry) => entry.script.affinity.heroId)]
    .map(([heroId, entries]) => {
      const { id, name, path, rareLevel, assets } = getCharacterRow(heroId);
      const stories = entries.sort((a, b) => a.script.affinity.level - b.script.affinity.level);
      return {
        hero: { id, name, path, rareLevel, iconSrc: assets?.avatarSrc ?? null },
        scripts: stories.map(reference),
        /** The same stories, each after the messages that lead to it. */
        order: stories.flatMap((entry) => [chatBefore.get(entry.path), entry]).filter(Boolean).map(reference)
      };
    })
    .sort((a, b) => b.hero.rareLevel - a.hero.rareLevel || b.hero.id - a.hero.id);
  // In the game's list of scripts, but no stage and no character opens them.
  const unused = scripts.filter(({ script }) => !script.stage && !script.affinity && !script.arc && !script.event).map(reference);
  // The chapters of an event, numbered as they are read.
  const events = [...Map.groupBy(scripts.filter((entry) => entry.script.event), (entry) => entry.script.event)].map(([id, entries]) => ({
    id: id as 'spring',
    scripts: entries.sort((a, b) => a.id - b.id).map((entry, index) => ({ ...reference(entry), stageIndex: String(index + 1) }))
  }));
  // Another version of the opening, by part ("1-10" is in part 1); the ids rise in reading order.
  const arc = scripts.filter((entry) => entry.script.arc).sort((a, b) => a.id - b.id);
  const arcs = [...Map.groupBy(arc, (entry) => entry.script.arc.split('-')[0])].map(([part, entries]) => ({
    part,
    scripts: entries.map(reference)
  }));
  return { main, contents: { chapters, characters, events, arcs, unused } };
}

let index: ReturnType<typeof buildIndex> | null = null;

/** Table of contents: the main story by chapter, the stories of each character, the events, the other version, the scripts nothing opens. */
export function getStoryContents() {
  return (index ??= buildIndex()).contents;
}

export function getStageScripts(stageId: number) {
  return (index ??= buildIndex()).main.filter((entry) => entry.script.stage.id === stageId).map(reference);
}

/** The character's own stories with the messages before them, and the scripts of the main story they speak in. */
export function getCharacterScripts(heroId: number) {
  const { main, contents } = (index ??= buildIndex());
  return {
    own: contents.characters.find((group) => group.hero.id === heroId)?.order ?? [],
    main: main.filter((entry) => entry.heroes.some((hero: any) => hero.id === heroId)).map(reference)
  };
}

/** A post of the ship's feed as its card shows it. */
export function postCard(entry: any) {
  return { path: entry.path, hero: entry.heroes[0] ?? null, text: entry.textValue, ...entry.post };
}

/** Everything one crew member posted, in the order it appears: joining, by affinity, by chapter, birthday. */
export function getCharacterPosts(heroId: number) {
  const REASONS = ['join', 'level', 'chapter', 'birthday'];
  return getStory()
    .filter((entry) => entry.post && entry.heroes[0]?.id === heroId)
    .sort((a, b) => REASONS.indexOf(a.post.reason) - REASONS.indexOf(b.post.reason) || a.id - b.id)
    .map(postCard);
}

/** The list a script is read in: its chapter, its character's stories, its event, its part of the other version, or the unused scripts. */
export function getScriptGroup(entry: any) {
  const { chapters, characters, events, arcs, unused } = getStoryContents();
  const has = (scripts: { path: string }[]) => scripts.some((script) => script.path === entry.path);
  const chapter = chapters.find((group) => has(group.scripts));
  const character = characters.find((group) => has(group.order));
  const event = events.find((group) => has(group.scripts));
  const arc = arcs.find((group) => has(group.scripts));
  // Both versions of the main story read on across their parts; the other lists stop at their end.
  const parts = chapter ? chapters : arc ? arcs : null;
  const order = parts ? parts.flatMap((group: { scripts: ReturnType<typeof reference>[] }) => group.scripts) : (character?.order ?? event?.scripts ?? unused);
  const at = order.findIndex((script) => script.path === entry.path);
  return {
    kind: chapter ? 'main' : character ? 'character' : event ? 'event' : arc ? 'arc' : 'unused',
    chapter: chapter ? { path: chapter.path, number: chapter.number, title: chapter.title, artSrc: chapter.artSrc } : null,
    arc: arc?.part ?? null,
    event: event?.id ?? null,
    hero: character?.hero ?? null,
    scripts: chapter?.scripts ?? character?.order ?? event?.scripts ?? arc?.scripts ?? unused,
    place: at < 0 ? null : { at: at + 1, of: order.length },
    previous: order[at - 1] ?? null,
    next: order[at + 1] ?? null
  };
}

/**
 * Lines of an entry as blocks: one per run of the same speaker, scenes in between.
 * `aside` picks the lines that are not part of a conversation as it runs.
 */
export function scriptBlocks(entry: any, locale: Locale, aside = false): ScriptBlock[] {
  const blocks: ScriptBlock[] = [];
  let forked = false;
  for (const line of entry.lines ?? []) {
    if (Boolean(line.aside) !== aside) continue;
    const text = display(line.textValue, locale).text;
    const { who, type } = line;
    const branch: number | undefined = line.branch;
    if (text) {
      if (forked && (!branch || (type === 'choice' && branch === 1))) blocks.push({ type: 'join' });
      forked = Boolean(branch);
    }
    if (line.sceneSrc) blocks.push({ type: 'scene', src: line.sceneSrc });
    if (!text) continue;
    const last = blocks.at(-1);
    if (last && 'texts' in last && last.type === type && last.who === who && last.branch === branch) last.texts.push(text);
    else blocks.push({ type, who, texts: [text], ...(branch ? { branch } : {}) });
  }
  // Every option says how many there are; the last one of a choice is the one with the highest number.
  let of = 0;
  for (const block of [...blocks].reverse()) {
    if (block.type !== 'choice' || !block.branch) continue;
    of = Math.max(of, block.branch);
    block.of = of;
    if (block.branch === 1) of = 0;
  }
  return blocks;
}

