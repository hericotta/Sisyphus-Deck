import { onMount, tick } from 'svelte';
import { afterNavigate } from '$app/navigation';

/**
 * Opens the entry an address names (`/tasks#task-main-1001`, from a search result) on a page that
 * keeps some of its entries back: behind "show all", in a closed fold, or on another tab.
 *
 * `reveal` puts the entry on the page and says whether the page has it. On phones the bar of
 * sections (SectionNav) then turns to the section the entry is in. Call it while a page is set up.
 */
export function openNamedEntry(reveal: (id: string) => boolean, bar: () => { go(id: string): void } | undefined = () => undefined): void {
  async function open(scroll: boolean) {
    const id = location.hash.slice(1);
    document.querySelector('[data-named]')?.removeAttribute('data-named');
    if (!id || !reveal(id)) return;
    await tick();
    const entry = document.getElementById(id);
    if (!entry) return;
    entry.setAttribute('data-named', '');
    const section = entry.parentElement?.closest('.anchor-target[id]');
    if (section) bar()?.go(section.id);
    if (scroll) entry.scrollIntoView({ block: entry.offsetHeight < innerHeight / 2 ? 'center' : 'start', behavior: 'instant' });
  }
  // Back and forward return to where the reader was on the page.
  afterNavigate(({ type }) => void open(type !== 'popstate'));
  onMount(() => {
    const onhash = () => void open(true);
    addEventListener('hashchange', onhash);
    return () => removeEventListener('hashchange', onhash);
  });
}
