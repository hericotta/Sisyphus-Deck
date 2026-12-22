import type { PageServerLoad } from './$types';
import { error, redirect } from '@sveltejs/kit';
import { getRedirect } from '#lib/server/data';

// Drop packs had pages of their own in older versions: they lead to the stage or enemy that gives them.
export const load: PageServerLoad = ({ url }) => {
  const moved = getRedirect(url.pathname);
  if (!moved) throw error(404, 'Not found');
  throw redirect(301, moved);
};
