/**
 * The visitor's profile: a name and one of the game's avatars. There is no account on the
 * server; the profile is a cookie of this browser that the server reads to write the name into
 * the pages it sends.
 */
export const PLAYER_COOKIE = 'player';
export const NAME_LIMIT = 20;

export type Player = { name: string; avatar: number | null };

/** A name fit to show: one line, no invisible or text-direction characters, not too long. */
export function cleanName(value: unknown): string {
  if (typeof value !== 'string') return '';
  const visible = value.normalize('NFC').replace(/[\s\u2800\u3164\uffa0]+/gu, ' ').replace(/\p{C}/gu, '').trim();
  return [...visible].slice(0, NAME_LIMIT).join('').trim();
}

/** "14.Minh" → the profile; null when there is nothing in it. */
export function parsePlayer(text: string | null | undefined): Player | null {
  const found = /^(\d{0,9})\.(.*)$/su.exec(text ?? '');
  if (!found) return null;
  const player = { name: cleanName(found[2]), avatar: found[1] ? Number(found[1]) : null };
  return player.name || player.avatar ? player : null;
}

export function formatPlayer({ name, avatar }: Player): string {
  return `${avatar ?? ''}.${name}`;
}
