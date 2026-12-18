import type { PageServerLoad } from './$types';
import { localizedLoad } from '#lib/server/locale-projection';
import { IMAGE_LIBRARY } from '#lib/generated/image-library';

export const load: PageServerLoad = localizedLoad(() => ({ gallery: IMAGE_LIBRARY }));
