import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import { formatBirthday } from '#lib/format';
import { roundHead } from '#lib/hero-screen';
import { getCharacter, getCharacters, getUpcomingEntry } from '#lib/server/data';
import { localizedLoad } from '#lib/server/locale-projection';
import { byRarity, neighbours, placeOf } from '#lib/server/neighbours';
import { getCharacterPosts, getCharacterScripts } from '#lib/server/story';

const LEVEL_FIELDS = ['Level', 'AttrTypeHp', 'AttrTypeAtt', 'AttrTypeDef'] as const;

export const load: PageServerLoad = localizedLoad(({ params, locals }) => {
  const full = getCharacter(params.id);
  if (!full) {
    // Named in the textmap, not playable in this beta: placeholder page.
    const upcoming = getUpcomingEntry('characters', params.id);
    if (upcoming) return { upcoming };
    throw error(404, 'Character not found');
  }
  // Send only what the page renders. Skills come from skillGroups; the level
  // table shows four columns; story chapters after the first are fetched from
  // ./story when the reader opens one (see story/+server.ts).
  const { skillUnlocks: _unlocks, skills, story, raw, provenance, counts, dataName, unitId, levels, storyChapters, ...rest } = full;
  const hasText = (chapter: any) => Boolean(chapter.text?.zh || chapter.text?.vi || chapter.text?.en);
  const chapters = (storyChapters ?? []).filter(hasText).map((chapter: any, index: number) => ({
    level: chapter.level,
    title: chapter.title,
    text: index === 0 ? chapter.text : null
  }));
  const character = {
    ...rest,
    birthday: formatBirthday(rest.birthday, locals.locale),
    skillCount: skills?.length ?? 0,
    story: chapters.length ? null : story,
    storyChapters: chapters,
    levels: (levels ?? []).map((row: any) => Object.fromEntries(LEVEL_FIELDS.map((field) => [field, row[field] ?? null])))
  };
  // Everyone, for the strip that switches between them.
  const roster = getCharacters()
    .slice()
    .sort(byRarity)
    .map((entry: any) => ({ id: entry.id, path: entry.path, name: entry.name, headSrc: roundHead(entry.assets), rarity: entry.rareLevel }));
  return { character, roster, near: neighbours(getCharacters(), full.id, byRarity), place: placeOf(getCharacters(), full.id, byRarity), scripts: getCharacterScripts(full.id), posts: getCharacterPosts(full.id) };
});
