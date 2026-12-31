/**
 * Story scripts (AvgConfig): who speaks and with which portrait, where the scene
 * and the music come from, and which stage or character a script belongs to.
 *
 * The lines come from data/archive-overlay (scripts/lib/story-files.ts). Their sprite names
 * are the game's own ("Opray", "NPCTeacher"), so a portrait is only shown when
 * the bucket holds a file under that name.
 */
import { fillPlayer, navigatorName } from './placeholders.ts';
import { splashBase } from './art.ts';
import type { Line } from './conversations.ts';
import type { GameTables } from './game-tables.ts';
import type { Character, GameText, Needs, Src, Stage, Text } from './types.ts';
import { hiddenSpeaker, namedSpeaker, NOBODY, PLAYER } from './story-speakers.ts';

/** The scripts put this sailor boy on screen for Lorenzo and for young Severin. */
const STAND_IN = 'Npcsailor';
/** The game darkens the screen with this picture, which is plain black: on a page it looks like a broken one. */
const BLACK_SCREEN = 'AVG_SCENE_021';
/** "？？？": the script hides who is talking. */
const UNNAMED = /^[？?]+/;

/**
 * A line as the files of the overlay have it: `art` is the sprite lit while it is said,
 * `branch` the option it belongs to, where the options of a choice lead to different lines.
 */
interface ScriptLine { type?: string; label?: string; text: string; art?: string; bg?: string; branch?: number }
export interface Chapter {
  fileName: string;
  id: number;
  arc?: string;
  /** The event it is told in. */
  event?: string;
  /** Whose affinity story it is, where no table says so yet. */
  affinity?: { heroId: number; level: number };
  titleKey?: string;
  summaryKey?: string;
  /** The file of the overlay it stands in. */
  file: string;
  bg?: string | null;
  bgm?: string | null;
  lines: ScriptLine[];
}
export interface StoryOverlay { chapters: Chapter[]; extraChapters: Chapter[] }

/** Somebody of the cast: `key` tells them apart, `hidden` stands for a name the script does not give. */
interface Speaker { key: string; name: Text; iconSrc: Src; path: string | null; player?: boolean; hidden?: boolean; hero?: Character }

/** Scripts are named after their place: 1002bb / 1002ab around a battle, 1001ps story only. */
function partOf(fileName: string) {
  if (/(bb|before)$/.test(fileName)) return 'before';
  if (/(ab|after)$/.test(fileName)) return 'after';
  return 'story';
}

function mostCommon(counts: Iterable<[string, number]>) {
  return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}

/**
 * localize(zh): localized value of a literal; lineTranslations: { "3001ps:73": { zh, vi, en } } for a
 * line whose Chinese somebody else says too, in another tone; heroBrief(hero): the short record
 * other pages use; art: loadArt() of scripts/lib/art.ts.
 */
export function storyScriptReader({ overlay, characters, stages, affinityRows, localize, lineTranslations = {}, heroBrief, art }: Needs<'characters' | 'stages' | 'heroBrief'> & {
  overlay: StoryOverlay;
  affinityRows: GameTables['HobbyLevel'];
  localize: (zh: string) => GameText | null;
  lineTranslations?: Record<string, { vi?: string; en?: string }>;
  art: Needs<'mediaSrc' | 'avatarSrc' | 'castSrc'>;
}) {
  const heroByName = new Map(characters.filter((hero) => hero.name?.zh).map((hero) => [hero.name.zh!, hero]));
  const heroByArt = new Map(characters.filter((hero) => hero.dataName).map((hero) => [splashBase(hero.dataName), hero]));
  const chapters = new Map([...overlay.chapters, ...overlay.extraChapters].map((chapter) => [chapter.fileName, chapter]));

  // A speaker keeps one portrait: the sprite lit most often for that name, in this script if it is
  // lit there at all (a "crew member" is not the same person in every script).
  function spritesOf(scripts: Iterable<Chapter>) {
    const byLabel = new Map<string, Map<string, number>>();
    for (const { lines } of scripts) {
      for (const { label, art: sprite } of lines) {
        if (!label || !sprite || sprite === STAND_IN) continue;
        const counts = byLabel.get(label) ?? byLabel.set(label, new Map()).get(label)!;
        counts.set(sprite, (counts.get(sprite) ?? 0) + 1);
      }
    }
    return byLabel;
  }
  const spritesAnywhere = spritesOf(chapters.values());
  const portraitOf = (sprite: string | null | undefined) => (sprite ? heroByArt.get(sprite)?.assets?.avatarSrc ?? art.mediaSrc('head', sprite) ?? art.avatarSrc(sprite) ?? art.castSrc(sprite) : null);
  const sceneOf = (name: string) => (name === BLACK_SCREEN ? null : art.mediaSrc('scenes', name) ?? art.mediaSrc('cg', name));

  const stageOf = new Map<string | undefined, Stage>();
  for (const stage of stages) for (const file of stage.avgIds) stageOf.set(file, stage);
  const affinityOf = new Map(affinityRows.filter((row) => row.Story).map((row) => [row.Story, row]));

  /** Localized text, or the Chinese alone when it is not translated yet. */
  function textOf(zh: string) {
    const value = localize(zh);
    return fillPlayer<Text & Partial<GameText>>(value?.vi || value?.en ? value : { key: null, zh });
  }

  function speakerOf(line: ScriptLine, { fileName, index, sprites }: { fileName: string; index: number; sprites: ReturnType<typeof spritesOf> }): Speaker | null {
    const player = { iconSrc: art.mediaSrc('head', 'Player'), path: null, player: true };
    if (line.type === 'OP' || line.label === '{Player}') return { key: 'player', name: navigatorName(), ...player };
    if (!line.label) return null;
    if (UNNAMED.test(line.label)) {
      const known = hiddenSpeaker(fileName, index);
      const name = { ...textOf(line.label), zh: line.label.replace(',', ' · ') };
      if (known === PLAYER) return { key: `${line.label}|${PLAYER}`, name, hidden: true, ...player };
      const sprite = known ?? line.art;
      const shown = sprite === STAND_IN || sprite === NOBODY ? null : sprite;
      return { key: `${line.label}|${shown ?? ''}`, name, iconSrc: portraitOf(shown), path: null, hidden: true };
    }
    const hero = heroByName.get(line.label.split(',')[0]);
    if (hero) return { key: hero.path, name: hero.name, iconSrc: hero.assets?.avatarSrc ?? null, path: hero.path, hero };
    // "研究员,齐零科技" is a name with its title.
    const name = textOf(line.label);
    return { key: line.label, name: { ...name, zh: name.zh!.replace(',', ' · ') }, iconSrc: portraitOf(mostCommon(sprites.get(line.label) ?? spritesAnywhere.get(line.label) ?? [])), path: null };
  }

  return function read(fileName: string) {
    const chapter = chapters.get(fileName);
    const cast = new Map<string, Speaker & { index: number }>();
    let scene: Src = null;
    const sprites = spritesOf(chapter ? [chapter] : []);
    const lines = (chapter?.lines ?? []).map((source, index): Line => {
      const line = { ...source, label: namedSpeaker(fileName, index) ?? source.label };
      const speaker = speakerOf(line, { fileName, index, sprites });
      if (speaker && !cast.has(speaker.key)) cast.set(speaker.key, { index: cast.size, ...speaker });
      const next = line.bg ? sceneOf(line.bg) : null;
      const sceneSrc = next && next !== scene ? next : null;
      scene = next ?? scene;
      const { vi, en } = lineTranslations[`${fileName}:${index}`] ?? {};
      const textValue = { ...textOf(line.text), ...(vi ? { vi } : {}), ...(en ? { en } : {}) };
      return {
        type: line.type === 'OP' ? 'choice' : speaker ? 'speech' : 'narration',
        who: speaker ? cast.get(speaker.key)!.index : null,
        label: speaker?.name.zh ?? null,
        labelValue: speaker?.name ?? null,
        text: textValue.zh,
        textValue,
        ...(sceneSrc ? { sceneSrc } : {}),
        ...(line.branch ? { branch: line.branch } : {})
      };
    });
    const stage = stageOf.get(fileName);
    const affinity = affinityOf.get(fileName);
    const people = [...cast.values()];
    return {
      lines,
      bgSrc: (chapter?.bg ? sceneOf(chapter.bg) : null) ?? lines.find((line) => line.sceneSrc)?.sceneSrc ?? null,
      heroes: people.filter((speaker) => speaker.hero).map((speaker) => heroBrief(speaker.hero!)!),
      script: {
        cast: people.map(({ name, iconSrc, path, player, hidden }) => ({ name, iconSrc, path, ...(player ? { player } : {}), ...(hidden ? { hidden } : {}) })),
        // "(AVG_bgm)Bgm_Avg_Intrigue"
        bgmSrc: art.mediaSrc('bgm', String(chapter?.bgm ?? '').replace(/^\([^)]*\)/, '')),
        part: partOf(fileName),
        stage: stage ? { id: stage.id, path: stage.path, index: stage.stageIndex, name: stage.name, chapterId: stage.chapter?.id ?? null } : null,
        affinity: affinity ? { heroId: affinity.HeroID, level: affinity.Level } : chapter?.affinity ?? null,
        ...(chapter?.arc ? { arc: chapter.arc } : {}),
        ...(chapter?.event ? { event: chapter.event } : {})
      }
    };
  };
}
