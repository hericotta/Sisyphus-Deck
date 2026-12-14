import type { PageServerLoad } from './$types';
import { getSystems } from '#lib/server/data';

export const load: PageServerLoad = () => {
  const systems = getSystems();
  return { abyss: systems.abyss };
};
