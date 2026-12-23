import type { PageServerLoad } from './$types';
import { formatBirthday } from '#lib/format';
import { getSystems } from '#lib/server/data';
import { localDay } from '#lib/birthdays';
import { localizedLoad } from '#lib/server/locale-projection';

export const load: PageServerLoad = localizedLoad(({ locals }) => {
  const phone = getSystems().phone;
  if (!phone) return { phone: null };
  return {
    phone: { ...phone, heroes: phone.heroes.map((hero: any) => ({ ...hero, date: formatBirthday(hero.birthday, locals.locale) })) },
    today: localDay(new Date())
  };
});
