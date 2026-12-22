import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import { display } from '#lib/format';
import { getStoryEntry } from '#lib/server/data';
import { localizedLoad } from '#lib/server/locale-projection';
import { getScriptGroup, getStoryContents, scriptBlocks } from '#lib/server/story';

export const load: PageServerLoad = localizedLoad(({ params, locals }) => {
  const entry = getStoryEntry(params.slug);
  if (!entry) throw error(404, 'Story entry not found');
  const { kind, titleValue, textValue, bgSrc, audioSrc, heroes, script } = entry;
  // Conversations name their speakers by character; scripts bring their own cast.
  const cast = script?.cast ?? heroes;
  return {
    entry: {
      kind,
      titleValue,
      textValue,
      bgSrc,
      audioSrc,
      heroes: script ? [] : heroes,
      cast: cast.map((person: any) => ({
        name: display(person.name, locals.locale).text,
        iconSrc: person.iconSrc,
        path: person.path,
        player: person.player ?? false
      })),
      blocks: scriptBlocks(entry, locals.locale),
      lineCount: entry.lines.length,
      script: script ? { stage: script.stage, part: script.part, level: script.affinity?.level ?? null, bgmSrc: script.bgmSrc } : null
    },
    group: script ? getScriptGroup(entry) : null,
    // A chapter page lists its scripts.
    chapter: getStoryContents().chapters.find((chapter) => chapter.path === entry.path) ?? null
  };
});
