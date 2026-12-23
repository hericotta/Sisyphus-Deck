import type { PageServerLoad } from './$types';
import { getSystems } from '#lib/server/data';
import { localizedLoad } from '#lib/server/locale-projection';

// The averages are for the upgrade planner; this page shows each floor's least and most.
export const load: PageServerLoad = localizedLoad(() => ({
  dungeons: (getSystems().resDungeons as any[]).map((dungeon) => ({ ...dungeon, stages: dungeon.stages.map(({ averages, ...stage }: any) => stage) }))
}));
