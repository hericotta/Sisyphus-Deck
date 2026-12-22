import type { Actions, PageServerLoad } from './$types';
import { fail } from '@sveltejs/kit';
import { cleanName, PLAYER_COOKIE } from '#lib/player';
import { getCharacter } from '#lib/server/data';
import { forLocale } from '#lib/server/locale-projection';
import { keepPlayer, playerAvatars } from '#lib/server/player';
import { getStoryContents } from '#lib/server/story';

/** A line that says the player's name, for the preview: Zero's thanks for a present. */
const SAMPLE = { hero: 5001, key: 'VoiceDes.500108' };

export const load: PageServerLoad = ({ locals }) => {
  const speaker = getCharacter(SAMPLE.hero);
  const line = speaker?.voices?.find((voice: any) => voice.description?.key === SAMPLE.key);
  return forLocale(
    {
      profile: locals.player && { name: locals.player.name, avatar: locals.player.avatar },
      avatars: playerAvatars().map(({ id, kind, hero, skin, iconSrc }) => ({ id, kind, hero: hero && { name: hero.name }, skin, iconSrc })),
      // With the game's own word: the page puts in the name that is being typed.
      sample: line ? { text: line.description, name: speaker.name, iconSrc: speaker.assets?.avatarSrc ?? null } : null,
      scripts: getStoryContents().chapters.flatMap((chapter) => chapter.scripts)
    },
    locals.locale
  );
};

export const actions: Actions = {
  save: async ({ request, cookies, url, locals }) => {
    const form = await request.formData();
    const name = cleanName(form.get('name'));
    const avatar = playerAvatars().find((entry) => String(entry.id) === form.get('avatar'))?.id ?? null;
    if (!name && !avatar) return fail(400, { result: 'empty' as const });
    // Without JavaScript the answer is this page itself: it already shows the new profile.
    locals.player = keepPlayer(cookies, url, { name, avatar });
    return { result: 'saved' as const };
  },
  remove: ({ cookies, locals }) => {
    locals.player = null;
    cookies.delete(PLAYER_COOKIE, { path: '/' });
    return { result: 'removed' as const };
  }
};
