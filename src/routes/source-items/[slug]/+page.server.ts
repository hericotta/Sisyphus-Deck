import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import { getItems, getSourceItem } from '#lib/server/data';
import { localizedLoad } from '#lib/server/locale-projection';

export const load: PageServerLoad = localizedLoad(({ params }) => {
  const full = getSourceItem(params.slug);
  if (!full) throw error(404, 'Source item not found');
  const { raw, provenance, comment, ...item } = full as any;
  const linkedItems = getItems()
    .filter((candidate) => String(candidate.id) === String(item.sourceId))
    .map(({ path, name, iconSrc }) => ({ path, name, iconSrc }));
  return { item, linkedItems };
});
