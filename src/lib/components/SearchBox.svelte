<script module lang="ts">
  import type { NameIndex } from '#lib/suggest';

  /** The names, fetched once per language when a search box is first used. */
  const indexes = new Map<string, Promise<NameIndex>>();
</script>

<script lang="ts">
  import RubyText from '#lib/components/RubyText.svelte';
  /**
   * A search field that suggests records and pages while typing, and before that the records
   * opened last. Arrow keys choose, Enter opens;
   * without a choice (or without JavaScript) it sends the words to the search page.
   */
  import { afterNavigate, goto } from '$app/navigation';
  import { page } from '$app/state';
  import { R2_PUBLIC_BASE } from '#lib/assets';
  import { domainPageLinks, domains } from '#lib/domain';
  import { typeLabel } from '#lib/format';
  import { t, tf, type Locale } from '#lib/i18n';
  import { forgetVisits, loadRecent } from '#lib/recent';
  import { nameIndex, suggest, type Suggestion } from '#lib/suggest';
  import { foldText } from '#lib/search-text';
  import { SEARCH_TYPE_ICON } from '#lib/search-types';
  import Icon from './Icon.svelte';
  import Portrait from './Portrait.svelte';

  let {
    id,
    locale,
    query = $bindable(''),
    input = $bindable(),
    inline = false,
    onopen = () => {}
  }: {
    id: string;
    locale: Locale;
    query?: string;
    input?: HTMLInputElement;
    /** Part of a dialog: the list stands below the field instead of floating over the page. */
    inline?: boolean;
    /** A result has been opened. */
    onopen?: () => void;
  } = $props();

  const LIMIT = 8;
  const RECENT_LIMIT = 6;
  // The language is switched without leaving the page, so the names remember theirs.
  let loaded = $state.raw<{ locale?: Locale; names: NameIndex }>({ names: [] });
  let index = $derived(loaded.locale === locale ? loaded.names : []);
  let open = $state(false);
  let active = $state(-1);
  let form = $state<HTMLFormElement>();

  // The pages of the site by their name in the menu; `icon` is an icon name here, not a picture.
  let pages = $derived<NameIndex>(
    domains
      .filter((domain) => domain.id !== 'codex')
      .flatMap(domainPageLinks)
      .map((link) => ({ entry: { type: 'page', path: link.href, name: t(locale, link.labelKey), icon: link.icon }, names: [foldText(t(locale, link.labelKey))] }))
  );
  let everything = $derived([...pages, ...index]);
  let words = $derived(query.trim());
  let visited = $state.raw<string[]>([]);
  let entryAt = $derived(new Map(index.map(({ entry }) => [entry.path, entry])));
  let recent = $derived(
    visited
      .filter((path) => path !== page.url.pathname)
      .map((path) => entryAt.get(path))
      .filter((entry): entry is Suggestion => Boolean(entry))
      .slice(0, RECENT_LIMIT)
  );
  let results = $derived(words ? suggest(everything, words, LIMIT) : recent);
  let allHref = $derived(`/search?q=${encodeURIComponent(words)}`);
  let shown = $derived(open && (results.length > 0 || (Boolean(words) && index.length > 0)));
  // The results, then the link to the search page.
  let options = $derived(shown ? [...results.map((result) => result.path), ...(words ? [allHref] : [])] : []);

  async function load() {
    const wanted = locale;
    if (loaded.locale === wanted) return;
    let names = indexes.get(wanted);
    if (!names) {
      names = fetch(`/api/names/${wanted}`).then(async (answer) => {
        if (!answer.ok) throw new Error(String(answer.status));
        return nameIndex(await answer.json(), R2_PUBLIC_BASE);
      });
      indexes.set(wanted, names);
    }
    try {
      const answer = await names;
      if (wanted === locale) loaded = { locale: wanted, names: answer };
    } catch {
      indexes.delete(wanted); // no suggestions this time; Enter still searches
    }
  }

  function onfocus() {
    void load();
    visited = loadRecent();
    if (!words) open = true;
  }

  function forget() {
    forgetVisits();
    visited = [];
    input?.focus();
  }

  function close() {
    open = false;
    active = -1;
  }

  /** A record or page has been chosen: the typed words have done their work. */
  function opened() {
    close();
    query = '';
    onopen();
  }

  function onkeydown(event: KeyboardEvent) {
    if (event.isComposing) return;
    if (event.key === 'Escape' && shown && !inline) {
      event.preventDefault();
      close();
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      open = true;
      const count = options.length;
      if (!count) return;
      const step = event.key === 'ArrowDown' ? 1 : -1;
      // -1 is the field itself: the arrows go round through it.
      active = ((active + 1 + step + count + 1) % (count + 1)) - 1;
      if (active >= 0) document.getElementById(`${id}-${active}`)?.scrollIntoView({ block: 'nearest' });
    } else if (event.key === 'Enter' && active >= 0 && options[active]) {
      event.preventDefault();
      const target = options[active];
      if (target === allHref) {
        close();
        onopen();
      } else opened();
      void goto(target);
    }
  }

  afterNavigate(({ type }) => {
    if (type !== 'enter') close();
  });
</script>

<form
  bind:this={form}
  action="/search"
  method="GET"
  class={inline ? '' : 'search-box'}
  role={inline ? undefined : 'search'}
  aria-label={inline ? undefined : t(locale, 'search.title')}
  onfocusout={(event) => {
    if (!inline && !form?.contains(event.relatedTarget as Node | null)) close();
  }}
  onsubmit={() => {
    close();
    onopen();
  }}
>
  <div class="relative">
    <span class="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-foam-500"><Icon name="search" size={16} /></span>
    <input
      {id}
      bind:this={input}
      class="input h-9 pl-9 pr-3 {inline ? '' : 'sm:pr-10'}"
      type="search"
      name="q"
      bind:value={query}
      placeholder={t(locale, 'search.placeholder')}
      aria-label={t(locale, 'search.title')}
      autocomplete="off"
      autocapitalize="off"
      spellcheck="false"
      role="combobox"
      aria-expanded={shown}
      aria-controls="{id}-list"
      aria-autocomplete="list"
      aria-activedescendant={shown && active >= 0 ? `${id}-${active}` : undefined}
      {onfocus}
      oninput={() => {
        open = true;
        active = -1;
        void load();
      }}
      {onkeydown}
    />
    {#if !inline}
      <kbd class="pointer-events-none absolute right-2.5 top-1/2 hidden -translate-y-1/2 rounded border border-hull-600 bg-hull-800 px-1.5 py-0.5 text-2xs text-foam-400 sm:block">/</kbd>
    {/if}
  </div>

  <div hidden={!shown} class="search-list {inline ? 'mt-2' : 'search-float'}">
    {#if shown && !words}
      <p class="flex items-center justify-between gap-2 px-2 pb-1 text-xs font-medium text-foam-400">
        {t(locale, 'search.recent')}
        <button type="button" class="link-muted -my-1 px-1 py-1.5 text-2xs" onclick={forget}>{t(locale, 'search.recentClear')}</button>
      </p>
    {/if}
    <div id="{id}-list" role="listbox" aria-label={t(locale, words ? 'search.suggestions' : 'search.recent')}>
    {#if shown}
      {#each results as result, at (result.path)}
        <a id="{id}-{at}" role="option" aria-selected={at === active} tabindex="-1" href={result.path} class="search-option" onclick={opened}>
          {#if result.type === 'page'}
            <span class="grid h-8 w-8 shrink-0 place-items-center text-foam-400"><Icon name={result.icon ?? 'search'} size={16} /></span>
          {:else}
            <Portrait src={result.icon} size={32} icon={SEARCH_TYPE_ICON[result.type]} />
          {/if}
          <span class="min-w-0 flex-1 truncate" translate="no"><RubyText text={result.name} /></span>
          <span class="shrink-0 text-2xs text-foam-400">{result.type === 'page' ? t(locale, 'search.page') : typeLabel(locale, result.type)}</span>
        </a>
      {/each}
      {#if words}
        <a id="{id}-{results.length}" role="option" aria-selected={active === results.length} tabindex="-1" href={allHref} class="search-option search-all" onclick={onopen}>
          <Icon name="search" size={14} />
          <span class="min-w-0 truncate">{tf(locale, 'search.all', { q: words })}</span>
        </a>
      {/if}
    {/if}
    </div>
  </div>
</form>

<style>
  .search-list[hidden] {
    display: none;
  }
  .search-float {
    position: absolute;
    inset: calc(100% + 0.375rem) 0.5rem auto;
    z-index: 1;
    max-height: min(70dvh, 32rem);
    overflow-y: auto;
    overscroll-behavior: contain;
    border: 1px solid var(--color-hull-600);
    border-radius: 0.5rem;
    background: var(--color-hull-900);
    padding: 0.375rem;
    box-shadow: var(--shadow-panel);
  }
  @media (min-width: 640px) {
    .search-box {
      position: relative;
    }
    .search-float {
      inset-inline: 0;
    }
  }
  .search-option {
    display: flex;
    align-items: center;
    gap: 0.625rem;
    border-radius: 0.375rem;
    padding: 0.3rem 0.5rem;
    font-size: 0.875rem;
    color: var(--color-foam-100);
  }
  .search-option:hover,
  .search-option[aria-selected='true'] {
    background: var(--color-hull-700);
  }
  .search-option[aria-selected='true'] {
    box-shadow: inset 3px 0 0 var(--color-crimson-500);
  }
  .search-all {
    margin-top: 0.25rem;
    border-top: 1px solid color-mix(in oklab, var(--color-hull-600) 60%, transparent);
    border-radius: 0 0 0.375rem 0.375rem;
    padding: 0.55rem 0.5rem 0.45rem;
    font-size: 0.8125rem;
    color: var(--color-foam-300);
  }
</style>
