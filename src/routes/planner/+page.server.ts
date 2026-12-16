import type { PageServerLoad } from './$types';
import { getCharacters, getTidemarks } from '#lib/server/data';
import { localizedLoad } from '#lib/server/locale-projection';

// Every character's upgrade costs; the material refs are merged into one map
// so each item name is sent once.
export const load: PageServerLoad = localizedLoad(() => {
  const materials: Record<string, any> = {};
  const heroes = (getCharacters() as any[])
    .filter((hero) => hero.upgrade?.levels?.length)
    .sort((a, b) => (b.rareLevel ?? 0) - (a.rareLevel ?? 0) || b.id - a.id)
    .map((hero) => {
      const { materials: own, ...upgrade } = hero.upgrade;
      Object.assign(materials, own);
      return {
        id: hero.id,
        name: hero.name,
        path: hero.path,
        rare: hero.rareLevel ?? null,
        card: hero.assets?.cardSrc ?? null,
        upgrade
      };
    });
  const tidemarks = (getTidemarks() as any[])
    .filter((card) => card.upgrade?.levels?.length)
    .sort((a, b) => (b.rareLevel ?? 0) - (a.rareLevel ?? 0) || b.id - a.id)
    .map((card) => {
      const { materials: own, ...upgrade } = card.upgrade;
      Object.assign(materials, own);
      return {
        id: card.id,
        name: card.name,
        path: card.path,
        rare: card.rareLevel ?? null,
        card: card.assets?.subCardSrc ?? card.assets?.cardSrc ?? null,
        upgrade
      };
    });
  return { heroes, tidemarks, materials };
});
