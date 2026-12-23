import { getEquipment } from './data';

/** Every equipment set with its pieces counted: highest rarity first, then newest. */
export function equipmentSets() {
  const groups = new Map<number, { id: number; suit: any; pieces: any[] }>();
  for (const item of getEquipment()) {
    const suitId = Number(item.suit?.id ?? 0);
    if (!groups.has(suitId)) groups.set(suitId, { id: suitId, suit: item.suit ?? null, pieces: [] });
    groups.get(suitId)!.pieces.push(item);
  }

  const pieceOrder = (a: any, b: any) => (a.position ?? 0) - (b.position ?? 0) || (b.star ?? 0) - (a.star ?? 0);
  return [...groups.values()]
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
}
