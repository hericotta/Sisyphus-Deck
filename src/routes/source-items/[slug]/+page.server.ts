import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import { getItems, getSourceItem } from '#lib/server/data';
import { localizedLoad } from '#lib/server/locale-projection';

export const load: PageServerLoad = localizedLoad(({ params }) => {
  const item = getSourceItem(params.slug);
  if (!item) throw error(404, 'Source item not found');
  const linkedItems = getItems().filter((candidate) => String(candidate.id) === String(item.sourceId));
  return { item, linkedItems };
});
