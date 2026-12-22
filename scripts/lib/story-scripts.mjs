/**
 * Story scripts (AvgConfig): who speaks and with which portrait, where the scene
 * and the music come from, and which stage or character a script belongs to.
 *
 * The lines come from data/archive-overlay/story-lines.json. Their sprite names
 * are the game's own ("Opray", "NPCTeacher"), so a portrait is only shown when
 * the bucket holds a file under that name.
 */
import { fillPlayer, navigatorName } from './placeholders.mjs';
import { splashBase } from './art.mjs';

/** The scripts put this sailor boy on screen for Lorenzo and for young Severin. */
const STAND_IN = 'Npcsailor';
/** "？？？": the script hides who is talking. */
const UNNAMED = /^[？?]+/;

/** Scripts are named after their place: 1002bb / 1002ab around a battle, 1001ps story only. */
function partOf(fileName) {
  if (/(bb|before)$/.test(fileName)) return 'before';
  if (/(ab|after)$/.test(fileName)) return 'after';
  return 'story';
}

function mostCommon(counts) {
  return [...counts].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
}

/**
 * localize(zh): localized value of a literal; heroBrief(hero): the short record
 * other pages use; art: loadArt() of scripts/lib/art.mjs.
 */
export function storyScriptReader({ overlay, characters, stages, affinityRows, localize, heroBrief, art }) {
  const heroByName = new Map(characters.filter((hero) => hero.name?.zh).map((hero) => [hero.name.zh, hero]));
  const heroByArt = new Map(characters.filter((hero) => hero.dataName).map((hero) => [splashBase(hero.dataName), hero]));
  const chapters = new Map([...(overlay?.chapters ?? []), ...(overlay?.extraChapters ?? [])].map((chapter) => [chapter.fileName, chapter]));

  // A speaker keeps one portrait: the sprite lit most often for that name.
  const spriteCounts = new Map();
  for (const { lines } of chapters.values()) {
    for (const { label, art: sprite } of lines) {
      if (!label || !sprite || sprite === STAND_IN) continue;
      const counts = spriteCounts.get(label) ?? spriteCounts.set(label, new Map()).get(label);
      counts.set(sprite, (counts.get(sprite) ?? 0) + 1);
    }
  }
  const portraitOf = (sprite) => (sprite ? heroByArt.get(sprite)?.assets?.avatarSrc ?? art.mediaSrc('head', sprite) ?? art.avatarSrc(sprite) : null);
  const sceneOf = (name) => art.mediaSrc('scenes', name) ?? art.mediaSrc('cg', name);

  const stageOf = new Map();
  for (const stage of stages) for (const file of stage.avgIds) stageOf.set(file, stage);
  const affinityOf = new Map(affinityRows.filter((row) => row.Story).map((row) => [row.Story, row]));

  /** Localized text, or the Chinese alone when it is not translated yet. */
  function textOf(zh) {
    const value = localize(zh);
    return fillPlayer(value?.vi || value?.en ? value : { key: null, zh });
  }

  function speakerOf(line) {
    if (line.type === 'OP' || line.label === '{Player}') {
      return { key: 'player', name: navigatorName(), iconSrc: art.mediaSrc('head', 'Player'), path: null, player: true };
    }
    if (!line.label) return null;
    if (UNNAMED.test(line.label)) {
      const sprite = line.art === STAND_IN ? null : line.art;
      return { key: `${line.label}|${sprite ?? ''}`, name: textOf(line.label), iconSrc: portraitOf(sprite), path: null };
    }
    const hero = heroByName.get(line.label.split(',')[0]);
    if (hero) return { key: hero.path, name: hero.name, iconSrc: hero.assets?.avatarSrc ?? null, path: hero.path, hero };
    // "研究员,齐零科技" is a name with its title.
    const name = textOf(line.label);
    return { key: line.label, name: { ...name, zh: line.label.replace(',', ' · ') }, iconSrc: portraitOf(mostCommon(spriteCounts.get(line.label) ?? [])), path: null };
  }

  return function read(fileName) {
    const chapter = chapters.get(fileName);
    const cast = new Map();
    let scene = null;
    const lines = (chapter?.lines ?? []).map((line) => {
      const speaker = speakerOf(line);
      if (speaker && !cast.has(speaker.key)) cast.set(speaker.key, { index: cast.size, ...speaker });
      const next = line.bg ? sceneOf(line.bg) : null;
      const sceneSrc = next && next !== scene ? next : null;
      scene = next ?? scene;
      const textValue = textOf(line.text);
      return {
        type: line.type === 'OP' ? 'choice' : speaker ? 'speech' : 'narration',
        who: speaker ? cast.get(speaker.key).index : null,
        label: speaker?.name.zh ?? null,
        labelValue: speaker?.name ?? null,
        text: textValue.zh,
        textValue,
        ...(sceneSrc ? { sceneSrc } : {})
      };
    });
    const stage = stageOf.get(fileName);
    // A script that only the archive has names its place itself.
    const affinity = chapter?.heroId ? { HeroID: chapter.heroId, Level: chapter.level } : affinityOf.get(fileName);
    const people = [...cast.values()];
    return {
      lines,
      bgSrc: chapter?.bg ? sceneOf(chapter.bg) : lines.find((line) => line.sceneSrc)?.sceneSrc ?? null,
      heroes: people.filter((speaker) => speaker.hero).map((speaker) => heroBrief(speaker.hero)),
      script: {
        cast: people.map(({ name, iconSrc, path, player }) => ({ name, iconSrc, path, ...(player ? { player } : {}) })),
        // "(AVG_bgm)Bgm_Avg_Intrigue"
        bgmSrc: art.mediaSrc('bgm', String(chapter?.bgm ?? '').replace(/^\([^)]*\)/, '')),
        part: partOf(fileName),
        stage: stage ? { id: stage.id, path: stage.path, index: stage.stageIndex, name: stage.name, chapterId: stage.chapter?.id ?? null } : null,
        affinity: affinity ? { heroId: affinity.HeroID, level: affinity.Level } : null,
        ...(chapter?.arc ? { arc: chapter.arc } : {}),
        ...(chapter?.heroId || chapter?.arc ? { unopened: true } : {})
      }
    };
  };
}
