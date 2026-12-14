import type { PageServerLoad } from './$types';
import { getCharacters } from '#lib/server/data';

export const load: PageServerLoad = () => {
  const characters = getCharacters()
    .slice()
    .sort((a, b) => (b.rareLevel ?? 0) - (a.rareLevel ?? 0) || a.id - b.id)
    .slice(0, 6);
  return { characters };
};
