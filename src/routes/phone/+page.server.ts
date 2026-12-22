import type { PageServerLoad } from './$types';
import { formatBirthday } from '#lib/format';
import { getSystems } from '#lib/server/data';
import { localizedLoad } from '#lib/server/locale-projection';

export const load: PageServerLoad = localizedLoad(({ locals }) => {
  const phone = getSystems().phone;
  if (!phone) return { phone: null };
  return { phone: { ...phone, heroes: phone.heroes.map((hero: any) => ({ ...hero, birthday: formatBirthday(hero.birthday, locals.locale) })) } };
});
