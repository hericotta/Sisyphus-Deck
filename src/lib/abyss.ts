import { localeTag } from './format';
import type { Locale, TranslationKey } from './i18n';

export type SeasonStatus = 'live' | 'ended' | 'soon';

/** Season window from Tower StartTime/EndTime (unix seconds), shown as dates. */
export function seasonWindow(season: { startTime?: number | null; endTime?: number | null }, locale: Locale): string | null {
  const fmt = new Intl.DateTimeFormat(localeTag(locale), { dateStyle: 'medium' });
  const start = season.startTime ? fmt.format(new Date(season.startTime * 1000)) : null;
  const end = season.endTime ? fmt.format(new Date(season.endTime * 1000)) : null;
  if (start && end) return `${start} – ${end}`;
  return start ?? end;
}

export function seasonStatus(season: { startTime?: number | null; endTime?: number | null }, now = Date.now()): SeasonStatus | null {
  const start = season.startTime ? season.startTime * 1000 : null;
  const end = season.endTime ? season.endTime * 1000 : null;
  if (start && now < start) return 'soon';
  if (end && now > end) return 'ended';
  if (start || end) return 'live';
  return null;
}

export const SEASON_STATUS_KEY: Record<SeasonStatus, TranslationKey> = {
  live: 'abyss.live',
  ended: 'abyss.ended',
  soon: 'abyss.soon'
};

export const SEASON_STATUS_TONE: Record<SeasonStatus, string> = {
  live: 'chip-ember',
  ended: '',
  soon: 'chip-gold'
};
