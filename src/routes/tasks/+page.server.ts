import type { PageServerLoad } from './$types';
import { getSystems } from '#lib/server/data';
import { localizedLoad } from '#lib/server/locale-projection';

export const load: PageServerLoad = localizedLoad(() => {
  const systems = getSystems();
  return { tasks: systems.tasks, checkIn: systems.checkIn };
});
