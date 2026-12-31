import type { Cookies } from '@sveltejs/kit';
import { withPlayerName } from '#lib/player-name';
import { formatPlayer, parsePlayer, PLAYER_COOKIE, type Player } from '#lib/player';
import type { Locale } from '#lib/i18n';
import { getSystems } from './data';

/** The longest a browser keeps a cookie. */
const MAX_AGE = 60 * 60 * 24 * 400;

/** The avatars that have a picture. */
export function playerAvatars(): any[] {
  return (getSystems().customization?.avatars ?? []).filter((avatar: any) => avatar.iconSrc);
}

export type PlayerProfile = Player & { avatarSrc: string | null };

export function readPlayer(cookie: string | undefined): PlayerProfile | null {
  const player = parsePlayer(cookie);
  if (!player) return null;
  const avatar = playerAvatars().find((entry) => entry.id === player.avatar);
  if (!player.name && !avatar) return null;
  return { name: player.name, avatar: avatar?.id ?? null, avatarSrc: avatar?.iconSrc ?? null };
}

export function keepPlayer(cookies: Cookies, url: URL, player: Player): PlayerProfile | null {
  const text = formatPlayer(player);
  cookies.set(PLAYER_COOKIE, text, {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure: url.protocol === 'https:',
    maxAge: MAX_AGE
  });
  return readPlayer(text);
}

/**
 * Texts by their key that keep the game's word throughout: stage 0-1 was called "Navigator" until
 * 2026-12-31, and in the rules and tips the Navigator is a piece on the board. Piece the cat
 * (TDGame.Guide01) and tips 5005 do speak to the player.
 */
const FIXED_TEXTS = /^(?:StageName\.|UI\.SDeck\.|UI\.TDGame\.(?!Guide01$)|Guide\.Tip\.(?!5005\.))/;

/**
 * Page data as this visitor gets it: their name in the texts, and their name and avatar on the
 * player's own lines. What nothing changes in is passed on as it is, not copied.
 */
export function personalize<T>(value: T, locale: Locale, player: PlayerProfile): T {
  const walk = (node: unknown): unknown => {
    if (typeof node === 'string') return player.name && !/^(?:https?:|\/)/.test(node) ? withPlayerName(node, locale, player.name) : node;
    if (!node || typeof node !== 'object') return node;
    if (Array.isArray(node)) {
      const copy = node.map(walk);
      return copy.some((item, index) => item !== node[index]) ? copy : node;
    }
    const textKey = (node as { key?: unknown }).key;
    if (typeof textKey === 'string' && FIXED_TEXTS.test(textKey)) return node;
    let copy: Record<string, unknown> | null = null;
    for (const [key, child] of Object.entries(node)) {
      const next = walk(child);
      if (next !== child) (copy ??= { ...node })[key] = next;
    }
    if ((node as { player?: unknown }).player === true && player.avatarSrc) (copy ??= { ...node }).iconSrc = player.avatarSrc;
    return copy ?? node;
  };
  return walk(value) as T;
}
