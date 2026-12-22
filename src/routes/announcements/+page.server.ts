import type { PageServerLoad } from './$types';
import { announcements } from '#lib/server/updates';
import { localizedLoad } from '#lib/server/locale-projection';

export const load: PageServerLoad = localizedLoad(() => ({ entries: announcements }), { names: false });
