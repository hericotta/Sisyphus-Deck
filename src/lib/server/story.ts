/** Story scripts in reading order, and the scenes of one script ready to render. */
import { display } from '#lib/format';
import type { Locale } from '#lib/i18n';
import { getCharacter, getStages, getStory } from './data';

export type ScriptBlock =
  | { type: 'scene'; src: string }
  | { type: 'narration' | 'speech' | 'choice'; who: number | null; texts: string[] };

const PART_ORDER: Record<string, number> = { before: 0, story: 1, after: 2 };

/** What a list of scripts shows of each one. */
function reference(entry: any) {
  const { stage, affinity, part } = entry.script;
  return {
    path: entry.path,
    title: entry.titleValue,
    part,
    stageIndex: stage?.index ?? null,
    level: affinity?.level ?? null,
    lines: entry.lines.length
  };
}

function buildIndex() {
  const scripts = getStory().filter((entry) => entry.script && entry.lines.length);
  const main = scripts
    .filter((entry) => entry.script.stage)
    .sort((a, b) => a.script.stage.id - b.script.stage.id || PART_ORDER[a.script.part] - PART_ORDER[b.script.part]);
  const numbers = new Map(getStages().map((stage) => [stage.chapter?.id, stage.chapter?.number]));
  const chapters = getStory()
    .filter((entry) => entry.kind === 'chapter')
    .map((entry) => ({
      id: entry.id,
      path: entry.path,
      number: numbers.get(entry.id) ?? null,
      title: entry.titleValue,
      summary: entry.textValue,
      artSrc: entry.bgSrc,
      scripts: main.filter((script) => script.script.stage.chapterId === entry.id).map(reference)
    }));
  const affinity = scripts.filter((entry) => entry.script.affinity);
  const characters = [...Map.groupBy(affinity, (entry) => entry.script.affinity.heroId)]
    .map(([heroId, entries]) => {
      const { id, name, path, rareLevel, assets } = getCharacter(heroId);
      return {
        hero: { id, name, path, rareLevel, iconSrc: assets?.avatarSrc ?? null },
        scripts: entries.sort((a, b) => a.script.affinity.level - b.script.affinity.level).map(reference)
      };
    })
    .sort((a, b) => b.hero.rareLevel - a.hero.rareLevel || b.hero.id - a.hero.id);
  // In the game's list of scripts, but no stage and no character opens them.
  const unused = scripts.filter((entry) => !entry.script.stage && !entry.script.affinity).map(reference);
  return { main, contents: { chapters, characters, unused } };
}

let index: ReturnType<typeof buildIndex> | null = null;

/** Table of contents: the main story by chapter, the stories of each character, the scripts nothing opens. */
export function getStoryContents() {
  return (index ??= buildIndex()).contents;
}

export function getStageScripts(stageId: number) {
  return (index ??= buildIndex()).main.filter((entry) => entry.script.stage.id === stageId).map(reference);
}

/** The character's own stories, and the scripts of the main story they speak in. */
export function getCharacterScripts(heroId: number) {
  const { main, contents } = (index ??= buildIndex());
  return {
    own: contents.characters.find((group) => group.hero.id === heroId)?.scripts ?? [],
    main: main.filter((entry) => entry.heroes.some((hero: any) => hero.id === heroId)).map(reference)
  };
}

/** The list a script is read in: its chapter, its character's stories, or the unused scripts. */
export function getScriptGroup(entry: any) {
  const { chapters, characters, unused } = getStoryContents();
  const has = (group: { scripts: { path: string }[] }) => group.scripts.some((script) => script.path === entry.path);
  const chapter = chapters.find(has);
  const character = characters.find(has);
  // The main story reads on across chapters; the other lists stop at their end.
  const order = chapter ? chapters.flatMap((group) => group.scripts) : (character?.scripts ?? unused);
  const at = order.findIndex((script) => script.path === entry.path);
  return {
    kind: chapter ? 'main' : character ? 'character' : 'unused',
    chapter: chapter ? { path: chapter.path, number: chapter.number, title: chapter.title, artSrc: chapter.artSrc } : null,
    hero: character?.hero ?? null,
    scripts: chapter?.scripts ?? character?.scripts ?? unused,
    previous: order[at - 1] ?? null,
    next: order[at + 1] ?? null
  };
}

/** Lines of an entry as blocks: one per run of the same speaker, scenes in between. */
export function scriptBlocks(entry: any, locale: Locale): ScriptBlock[] {
  const blocks: ScriptBlock[] = [];
  for (const line of entry.lines) {
    const text = display(line.textValue, locale).text;
    if (line.sceneSrc) blocks.push({ type: 'scene', src: line.sceneSrc });
    if (!text) continue;
    const heroIndex = entry.heroes.findIndex((hero: any) => hero.id === line.heroId);
    const who = line.who ?? (heroIndex >= 0 ? heroIndex : null);
    const type = line.type ?? (who === null ? 'narration' : 'speech');
    const last = blocks.at(-1);
    if (last && last.type !== 'scene' && last.type === type && last.who === who) last.texts.push(text);
    else blocks.push({ type, who, texts: [text] });
  }
  return blocks;
}
