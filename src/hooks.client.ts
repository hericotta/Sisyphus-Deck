/**
 * A page's JavaScript can fail to load: a weak connection, or a deployment that
 * replaced the files while the site was open. SvelteKit then shows its error
 * page, even in place of server-rendered text that was already readable. Fetch
 * the page from the server again instead, at most once in ten seconds.
 */
import { navigating } from '$app/state';

const KEY = 'chunk-reload';
const PAUSE_MS = 10_000;

window.addEventListener('vite:preloadError', (event) => {
  // The page being opened: a link that was followed, or the first load. Once the
  // app runs (data-ready, set by the root layout), any other failure is only a
  // preload on hover, and the click will try again.
  const target = navigating.to?.url.href ?? ('ready' in document.documentElement.dataset ? null : location.href);
  if (!target) return;
  try {
    const last = Number(sessionStorage.getItem(KEY) ?? 0);
    if (Date.now() - last < PAUSE_MS) return;
    sessionStorage.setItem(KEY, String(Date.now()));
  } catch {
    // Without storage this could repeat forever: leave the error alone.
    return;
  }
  event.preventDefault();
  if (target === location.href) location.reload();
  else location.assign(target);
});
