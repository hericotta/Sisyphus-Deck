import type { PageServerLoad } from './$types';
import { error, redirect } from '@sveltejs/kit';
import { getRedirect } from '#lib/server/data';

// The second item list of older versions: its entries moved to the page of the item,
// Tidemark, piece of equipment or recipe they describe.
export const load: PageServerLoad = ({ params, url }) => {
  const moved = params.slug ? getRedirect(url.pathname) : '/items';
  if (!moved) throw error(404, 'Not found');
  throw redirect(301, moved);
};
