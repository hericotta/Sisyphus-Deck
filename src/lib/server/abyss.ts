import { getSystems } from '#lib/server/data';

/** Abyss routes from systems.json; pages pick what they need so the hub never ships every season. */
export function abyssRoutes(): any[] {
  return (getSystems() as any).abyss?.routes ?? [];
}

export function abyssRoute(slug: string): any | null {
  return abyssRoutes().find((route) => route.slug === slug) ?? null;
}

/** A season's own name, or null when it only repeats its route's name. */
export function seasonName(season: any, route: any) {
  return season.name?.zh && season.name.zh !== route?.name?.zh ? season.name : null;
}

/** The season to feature on the hub: the live one, else the newest. */
export function featuredSeason(route: any, now = Date.now()) {
  const live = route.seasons.find(
    (season: any) => (!season.startTime || season.startTime * 1000 <= now) && (!season.endTime || now <= season.endTime * 1000) && (season.startTime || season.endTime)
  );
  return live ?? route.seasons[0] ?? null;
}

/** Season card data: window and counts, without stages/supports/rewards. */
export function seasonSummary(season: any, route?: any) {
  return {
    id: season.id,
    no: season.no,
    path: season.path,
    name: seasonName(season, route),
    startTime: season.startTime,
    endTime: season.endTime,
    stageCount: season.stages?.length ?? 0,
    enemyCount: new Set((season.stages ?? []).flatMap((stage: any) => stage.enemies.map((enemy: any) => enemy.id))).size
  };
}
