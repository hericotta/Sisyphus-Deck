import type { PageServerLoad } from './$types';
import { devlog } from '#lib/server/updates';
import { localizedLoad } from '#lib/server/locale-projection';

export const load: PageServerLoad = localizedLoad(() => ({ entries: devlog }), { names: false });
