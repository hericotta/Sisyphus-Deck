import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import { getCharacter, getUpcomingEntry } from '#lib/server/data';
import { localizedLoad } from '#lib/server/locale-projection';

const LEVEL_FIELDS = ['Level', 'AttrTypeHp', 'AttrTypeAtt', 'AttrTypeDef', 'RequireExp', 'RequireGold'] as const;

export const load: PageServerLoad = localizedLoad(({ params }) => {
  const full = getCharacter(params.id);
  if (!full) {
    // Named in the textmap, not playable in this beta: placeholder page.
    const upcoming = getUpcomingEntry('characters', params.id);
    if (upcoming) return { upcoming };
    throw error(404, 'Character not found');
  }
  // Send only what the page renders. Skills come from skillGroups; the level
  // table shows six columns; story chapters after the first are fetched from
  // ./story when the reader opens one (see story/+server.ts).
  const { skillUnlocks: _unlocks, skills, story, raw, levels, storyChapters, ...rest } = full;
  const hasText = (chapter: any) => Boolean(chapter.text?.zh || chapter.text?.vi || chapter.text?.en);
  const chapters = (storyChapters ?? []).filter(hasText).map((chapter: any, index: number) => ({
    level: chapter.level,
    title: chapter.title,
    text: index === 0 ? chapter.text : null
  }));
  const character = {
    ...rest,
    skillCount: skills?.length ?? 0,
    story: chapters.length ? null : story,
    storyChapters: chapters,
    levels: (levels ?? []).map((row: any) => Object.fromEntries(LEVEL_FIELDS.map((field) => [field, row[field] ?? null]))),
    raw: raw?.Birthday !== undefined ? { Birthday: raw.Birthday } : null
  };
  return { character };
});
