import type { PageServerLoad } from './$types';
import { getSystems } from '#lib/server/data';
import { localizedLoad } from '#lib/server/locale-projection';

export const load: PageServerLoad = localizedLoad(() => {
  const systems = getSystems();
  return { banners: systems.gacha, newBanners: systems.textBanners ?? [], limited: systems.limitedBanners ?? null, odds: systems.gachaOdds ?? [] };
});
