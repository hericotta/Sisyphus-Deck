import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import { getEquipment, getEquipmentItem } from '#lib/server/data';
import { equipmentSets } from '#lib/server/equipment-sets';
import { localizedLoad } from '#lib/server/locale-projection';
import { placeOf } from '#lib/server/neighbours';

// Fields the set page renders for each piece; the shared suit is sent once.
const PIECE_FIELDS = ['id', 'path', 'name', 'iconSrc', 'position', 'rare', 'star', 'maxLevel', 'mainStats', 'baseExp', 'description'] as const;
const pick = (piece: any) => Object.fromEntries(PIECE_FIELDS.map((field) => [field, piece[field] ?? null]));

export const load: PageServerLoad = localizedLoad(({ params }) => {
  const equipment = getEquipmentItem(params.id);
  if (!equipment) throw error(404, 'Equipment not found');
  const suit = equipment.suit ?? null;
  // All pieces of the same set, grouped for the Parts selector. Data is
  // read-only; no relationship is invented when a piece has no suit.
  const setPieces = suit?.id == null
    ? [equipment]
    : getEquipment()
        .filter((item: any) => item.suit?.id === suit.id)
        .sort((a: any, b: any) => (a.position ?? 0) - (b.position ?? 0) || (b.star ?? 0) - (a.star ?? 0));
  return { equipment: pick(equipment), setPieces: setPieces.map(pick), suit, place: placeOf(equipmentSets(), Number(suit?.id ?? 0)) };
});
