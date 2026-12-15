import type { PageServerLoad } from './$types';
import { getCharacters, getTidemarks } from '#lib/server/data';
import { localizedLoad } from '#lib/server/locale-projection';

const STRIP = 6;
const byRarity = (a: any, b: any) => (b.rareLevel ?? 0) - (a.rareLevel ?? 0) || a.id - b.id;

export const load: PageServerLoad = localizedLoad(() => {
  // Only what the featured strips render (a full character record is ~200 KB),
  // and only entries that have card art: placeholders make a weak showcase.
  const characters = getCharacters()
    .filter((character) => character.assets?.cardSrc)
    .sort(byRarity)
    .slice(0, STRIP)
    .map((character) => ({
      id: character.id,
      path: character.path,
      name: character.name,
      rareLevel: character.rareLevel,
      image: character.assets.cardSrc
    }));
  const tidemarks = getTidemarks()
    .filter((card) => card.assets?.subCardSrc)
    .sort(byRarity)
    .slice(0, STRIP)
    .map((card) => ({ id: card.id, path: card.path, name: card.name, rareLevel: card.rareLevel, image: card.assets.subCardSrc }));
  return { characters, tidemarks };
});
