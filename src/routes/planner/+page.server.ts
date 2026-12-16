import type { PageServerLoad } from './$types';
import { getCharacters } from '#lib/server/data';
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
  return { heroes, materials };
});
