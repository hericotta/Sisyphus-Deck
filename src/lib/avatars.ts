import { display } from './format';
import { t, tf, type Locale } from './i18n';

/** Name of one of the game's avatars: the character, "Character · Outfit", or "<Character>'s Memory". */
export function avatarName(avatar: any, locale: Locale): string {
  const hero = display(avatar.hero?.name, locale).text ?? '—';
  if (avatar.kind === 'outfit') return `${hero} · ${display(avatar.skin, locale).text ?? ''}`;
  if (avatar.kind === 'affinity') return tf(locale, 'cust.memoryName', { hero });
  return hero;
}

/** The avatars in the groups of the customization page; the one every player starts with comes first. */
export function avatarGroups<T extends { kind: string }>(avatars: T[], locale: Locale) {
  const first = (kind: string) => avatars.filter((avatar) => avatar.kind === kind);
  return [
    { id: 'character', label: t(locale, 'cust.group.character'), avatars: [...first('default'), ...first('character')] },
    { id: 'outfit', label: t(locale, 'cust.group.outfit'), avatars: first('outfit') },
    { id: 'affinity', label: t(locale, 'cust.group.affinity'), avatars: first('affinity') }
  ].filter((group) => group.avatars.length);
}
