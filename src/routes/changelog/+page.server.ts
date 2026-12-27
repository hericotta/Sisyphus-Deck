import type { PageServerLoad } from './$types';
import { dataChangelog } from '#lib/server/data-changelog';
import { localizedLoad } from '#lib/server/locale-projection';

export const load: PageServerLoad = localizedLoad(() => ({ entries: dataChangelog }), { names: false });
