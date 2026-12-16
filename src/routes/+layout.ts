import type { LayoutLoad } from './$types';
import { loadMessages } from '#lib/i18n';

// Load the visitor's UI catalogue before the first render (a no-op on the server,
// which registers every catalogue in hooks.server.ts).
export const load: LayoutLoad = async ({ data }) => {
  await loadMessages(data.locale);
  return data;
};
