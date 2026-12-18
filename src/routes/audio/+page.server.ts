import type { PageServerLoad } from './$types';
import { localizedLoad } from '#lib/server/locale-projection';
import { AUDIO_LIBRARY } from '#lib/generated/audio-library';

export const load: PageServerLoad = localizedLoad(() => ({ audio: AUDIO_LIBRARY }));
