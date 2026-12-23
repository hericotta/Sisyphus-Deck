import type { PageServerLoad } from './$types';
import { error, redirect } from '@sveltejs/kit';
import { display } from '#lib/format';
import { getRedirect, getStoryEntry } from '#lib/server/data';
import { localizedLoad } from '#lib/server/locale-projection';
import { getCharacterPosts, getScriptGroup, getStoryContents, postCard, scriptBlocks } from '#lib/server/story';

export const load: PageServerLoad = localizedLoad(({ params, locals, url }) => {
  const entry = getStoryEntry(params.slug);
  if (!entry) {
    const moved = getRedirect(url.pathname);
    if (moved) redirect(301, moved);
    error(404, 'Story entry not found');
  }
  const { kind, titleValue, textValue, bgSrc, audioSrc, heroes, script, chat } = entry;
  const cast = script?.cast ?? entry.cast ?? [];
  const inGroup = Boolean(script || chat);
  return {
    entry: {
      kind,
      titleValue,
      textValue,
      bgSrc,
      audioSrc,
      heroes: inGroup ? [] : heroes,
      cast: cast.map((person: any) => ({
        name: display(person.name, locals.locale).text,
        iconSrc: person.iconSrc,
        path: person.path,
        player: person.player ?? false,
        hidden: person.hidden ?? false
      })),
      blocks: scriptBlocks(entry, locals.locale),
      aside: scriptBlocks(entry, locals.locale, true),
      lineCount: entry.lines.length,
      script: script
        ? { stage: script.stage, arc: script.arc ?? null, part: script.part, level: script.affinity?.level ?? null, bgmSrc: script.bgmSrc }
        : chat
          ? { stage: null, part: 'chat', level: chat.level, bgmSrc: null, action: chat.action, hours: chat.hours }
          : null
    },
    group: inGroup ? getScriptGroup(entry) : null,
    post: entry.post ? postCard(entry) : null,
    otherPosts: entry.post ? getCharacterPosts(heroes[0]?.id).filter((post) => post.path !== entry.path) : [],
    // A chapter page lists its scripts.
    chapter: getStoryContents().chapters.find((chapter) => chapter.path === entry.path) ?? null
  };
});
