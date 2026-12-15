import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

// Removed page: its content lives on /abyss (Abyss support buffs, game modes).
// Old links keep working through a permanent redirect.
export const load: PageServerLoad = () => {
  throw redirect(301, '/abyss');
};
