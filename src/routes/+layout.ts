import type { LayoutLoad } from './$types';
import { browser } from '$app/env';
import { loadMessages } from '#lib/i18n';
import { loadReadings } from '#lib/ruby';

// Load the visitor's UI catalogue before the first render, with the readings of rare words on
// Japanese pages (the server has them all from the start: hooks.server.ts).
export const load: LayoutLoad = async ({ data }) => {
  await Promise.all([loadMessages(data.locale), browser && data.locale === 'ja' ? loadReadings() : null]);
  return data;
};
