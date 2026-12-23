import type { PageServerLoad } from './$types';
import { getCharacters, getItem, getSystems, getTidemarks } from '#lib/server/data';
import { localizedLoad } from '#lib/server/locale-projection';

const CREE_ITEM = '5';

/** The resource dungeon a material drops in, with the stages ("02–05"); else whether spare copies give it. */
function origin(key: string) {
  const sources: any[] = getItem(key === 'cree' ? CREE_ITEM : key)?.sources ?? [];
  const dungeon = sources.find((group) => group.kind === 'dungeon')?.entries[0];
  const id = /#res-(\d+)$/.exec(dungeon?.path ?? '')?.[1];
  if (id) return { dungeon: Number(id), stages: dungeon.tag as string };
  return { dungeon: null, stages: null, duplicate: sources.some((group) => group.kind === 'duplicate') };
}

// Every character's and Tidemark's upgrade costs; the materials are merged into one map
// so each item is sent once.
export const load: PageServerLoad = localizedLoad(() => {
  const materials: Record<string, any> = {};
  const entries = (list: any[], image: (entry: any) => string | null) =>
    list
      .filter((entry) => entry.upgrade?.levels?.length)
      .sort((a, b) => (b.rareLevel ?? 0) - (a.rareLevel ?? 0) || b.id - a.id)
      .map((entry) => {
        const { materials: own, ...upgrade } = entry.upgrade;
        for (const [key, item] of Object.entries<any>(own)) materials[key] ??= { ...item, ...origin(key) };
        return { id: entry.id, name: entry.name, path: entry.path, rare: entry.rareLevel ?? null, image: image(entry) ?? null, upgrade };
      });
  /** What one run of a floor gives on average, by the keys of `materials`. */
  const floorsOf = (stages: any[]) => {
    const keyOf = new Map(Object.entries(materials).map(([key, item]) => [item.path, key]));
    return stages.map(({ index, cost, recommendedLevel, averages }) => ({
      index,
      cost: cost?.num ?? 0,
      level: recommendedLevel,
      yields: Object.fromEntries(Object.entries<number>(averages).flatMap(([path, amount]) => (keyOf.has(path) ? [[keyOf.get(path), amount]] : [])))
    }));
  };
  const dungeons = getSystems().resDungeons as any[];
  return {
    heroes: entries(getCharacters(), (hero) => hero.assets?.avatarSrc),
    tidemarks: entries(getTidemarks(), (card) => card.assets?.subAvatarSrc),
    materials,
    // A dungeon that is not open yet has no floors to run.
    dungeons: dungeons.map(({ id, name, subtitle, locked, stages }) => ({ id, name, subtitle, path: `/resource-dungeons#res-${id}`, floors: locked ? [] : floorsOf(stages) })),
    vigor: dungeons.flatMap(({ stages }) => stages).find(({ cost }) => cost)?.cost.name ?? null
  };
});
