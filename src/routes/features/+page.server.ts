import type { PageServerLoad } from './$types';
import { getSystems } from '#lib/server/data';
import { localizedLoad } from '#lib/server/locale-projection';

export const load: PageServerLoad = localizedLoad(() => {
  const systems = getSystems();
  const abyssStages = (systems.abyss?.towers ?? []).reduce((sum: number, tower: any) => sum + tower.stages.length, 0);
  return {
    counts: {
      abyss: abyssStages,
      life: (systems.life?.plants?.length ?? 0) + (systems.life?.insects?.length ?? 0) + (systems.life?.crops?.length ?? 0),
      tasks: Object.values(systems.tasks ?? {}).reduce((sum: number, list: any) => sum + (list?.length ?? 0), 0),
      achievements: (systems.achievements ?? []).reduce((sum: number, type: any) => sum + type.entries.length, 0),
      deck: (systems.sdeck?.units ?? []).length,
      gacha: (systems.gacha ?? []).length,
      expedition: (systems.expedition?.stages?.length ?? 0) + (systems.expedition?.challenges?.length ?? 0),
      resDungeons: (systems.resDungeons ?? []).length
    }
  };
});
