import type { PageServerLoad } from './$types';
import { getMeta } from '#lib/server/data';

export const load: PageServerLoad = () => {
  // The home view renders only the dashboard metadata (module summary).
  // Do not load or serialize full character/story records here: they are
  // large (~240 KB per character) and unused by src/routes/+page.svelte.
  return { meta: getMeta() };
};
