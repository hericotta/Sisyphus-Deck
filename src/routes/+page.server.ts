import type { PageServerLoad } from './$types';
import { getCharacters } from '#lib/server/data';
import { localizedLoad } from '#lib/server/locale-projection';

export const load: PageServerLoad = localizedLoad(() => {
  // Only what the featured strip renders: a full character record is ~200 KB.
  const characters = getCharacters()
    .slice()
    .sort((a, b) => (b.rareLevel ?? 0) - (a.rareLevel ?? 0) || a.id - b.id)
    .slice(0, 6)
    .map((character) => ({
      id: character.id,
      path: character.path,
      name: character.name,
      rareLevel: character.rareLevel,
      assets: { staticSrc: character.assets?.staticSrc ?? null, animatedSrc: character.assets?.animatedSrc ?? null }
    }));
  return { characters };
});
