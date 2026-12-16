import type { PageServerLoad } from './$types';
import { getEquipment } from '#lib/server/data';
import { paginate } from '#lib/pagination';
import { localizedLoad } from '#lib/server/locale-projection';

// The sets list has no filters: every set, highest rarity first, then newest.
// Piece filters (position / rarity) live on the set page.
export const load: PageServerLoad = localizedLoad(({ url }) => {
  const all = getEquipment();
  const groups = new Map<number, { id: number; suit: any; pieces: any[] }>();
  for (const item of all) {
    const suitId = Number(item.suit?.id ?? 0);
    if (!groups.has(suitId)) groups.set(suitId, { id: suitId, suit: item.suit ?? null, pieces: [] });
    groups.get(suitId)!.pieces.push(item);
  }

  const pieceOrder = (a: any, b: any) => (a.position ?? 0) - (b.position ?? 0) || (b.star ?? 0) - (a.star ?? 0);
  const sets = [...groups.values()]
    .map((group) => {
      const pieces = [...group.pieces].sort(pieceOrder);
      return {
        id: group.id,
        suit: group.suit,
        name: group.suit?.name ?? null,
        path: pieces[0]?.path ?? '/equipment',
        allPieceCount: pieces.length,
        // Deterministic representative: the smallest child equipment id.
        minPieceId: Math.min(...pieces.map((item: any) => item.id)),
        rarityLevels: [
          ...new Set(pieces.map((item: any) => item.star).filter((value: any) => value !== null && value !== undefined))
        ].sort((a: any, b: any) => Number(a) - Number(b))
      };
    })
    .sort((a, b) => {
      const max = (set: any) => Math.max(0, ...set.rarityLevels.map(Number));
      return max(b) - max(a) || b.minPieceId - a.minPieceId;
    });

  return {
    ...paginate(sets, url.searchParams.get('page'), 12),
    baseUrl: url.pathname,
    totalAll: all.length,
    totalSets: sets.length
  };
});
