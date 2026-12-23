import type { PageServerLoad } from './$types';
import { getEquipment } from '#lib/server/data';
import { equipmentSets } from '#lib/server/equipment-sets';
import { paginate } from '#lib/pagination';
import { localizedLoad } from '#lib/server/locale-projection';

// The sets list has no filters: every set, highest rarity first, then newest.
// Piece filters (position / rarity) live on the set page.
export const load: PageServerLoad = localizedLoad(({ url }) => {
  const sets = equipmentSets();

  return {
    ...paginate(sets, url.searchParams.get('page'), 12),
    baseUrl: url.pathname,
    totalAll: getEquipment().length,
    totalSets: sets.length
  };
});
