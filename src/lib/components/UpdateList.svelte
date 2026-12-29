<script lang="ts">
  import RubyText from '#lib/components/RubyText.svelte';
  import { t, type Locale } from '#lib/i18n';
  import { formatDay, textOf } from '#lib/format';
  import { openNamedEntry } from '#lib/named-entry';
  import type { Update } from '#lib/server/updates';
  import ContactLinks from './ContactLinks.svelte';
  import PageHeader from './PageHeader.svelte';
  import Icon from './Icon.svelte';
  import UpdateText from './UpdateText.svelte';

  // The announcements or the devlog in full, newest first, each entry with its own address (#id).
  // The devlog has many entries a day: it goes by day, and the days before the newest are closed.
  let { kind, entries, locale }: { kind: 'announcements' | 'devlog'; entries: Update[]; locale: Locale } = $props();
  const lists = [
    { kind: 'announcements', href: '/announcements', label: 'nav.announcements', icon: 'notice' },
    { kind: 'devlog', href: '/devlog', label: 'nav.devlog', icon: 'tools' }
  ] as const;
  let title = $derived(t(locale, `nav.${kind}`));

  // The newest entries stand open; an older one opens at a press, or when the address names it.
  const NEWEST = 3;
  let named = $state('');
  openNamedEntry((id) => {
    named = id;
    return entries.some((entry) => entry.id === id);
  });
  let days = $derived([...new Set(entries.map((entry) => entry.date))].map((date) => ({ date, entries: entries.filter((entry) => entry.date === date) })));

  /** The announcement whose window is open again. */
  let again = $state.raw<Update | null>(null);
</script>

<svelte:head>
  <title>{title} · {t(locale, 'site.title')}</title>
</svelte:head>

<PageHeader domain="news" microLabel={t(locale, 'domain.news.micro')} {title} description={t(locale, `news.${kind}Desc`)}>
  {#snippet tabs()}
    {#each lists as list (list.kind)}
      <a href={list.href} class="tab-link" aria-current={list.kind === kind ? 'page' : undefined}>
        <Icon name={list.icon} size={14} />
        <RubyText text={t(locale, list.label)} />
      </a>
    {/each}
  {/snippet}
</PageHeader>

{#snippet popup(entry: Update)}
  {#if entry.contact}
    <div class="mt-3 flex flex-wrap gap-2"><ContactLinks {locale} linkClass="size-9 border-hull-500 text-foam-100 max-sm:size-11" /></div>
  {/if}
  {#if kind === 'announcements'}
    <button type="button" class="btn mt-4" aria-haspopup="dialog" aria-describedby={`${entry.id}-title`} onclick={() => (again = entry)}>
      <Icon name="notice" size={14} />
      <RubyText text={t(locale, 'news.popupAgain')} />
    </button>
  {/if}
{/snippet}

{#snippet heading(entry: Update, look: string)}
  <svelte:element this={kind === 'devlog' ? 'h3' : 'h2'} id={`${entry.id}-title`} class={look}><RubyText text={textOf(entry.title, locale)} /></svelte:element>
{/snippet}

{#snippet day(date: string, look: string)}<time datetime={date} class="font-num text-crimson-300 {look}">{formatDay(date, locale)}</time>{/snippet}

{#snippet list(entries: Update[], open: number)}
  <ol class="updates">
    {#each entries as entry, index (entry.id)}
      <li>
        <article id={entry.id} class="anchor-target panel-flat {index < open ? 'news-card p-4 sm:p-5' : 'update-old px-3 py-2 sm:px-4'}" aria-labelledby={`${entry.id}-title`}>
          {#if index < open}
            {#if kind === 'announcements'}
              <p class="mb-1 flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <span class="news-tag">{title}</span>
                {@render day(entry.date, 'text-sm')}
              </p>
            {/if}
            {@render heading(entry, 'font-display text-lg leading-snug text-foam-100')}
            <UpdateText {entry} {locale} />
            {@render popup(entry)}
          {:else}
            <details class="fold update-fold" open={entry.id === named}>
              <summary class="cursor-pointer">
                {#if kind === 'announcements'}{@render day(entry.date, 'shrink-0 text-xs')}{/if}
                {@render heading(entry, 'min-w-0 flex-1 text-sm font-semibold leading-5 text-foam-100')}
              </summary>
              <UpdateText {entry} {locale} />
              {@render popup(entry)}
            </details>
          {/if}
        </article>
      </li>
    {/each}
  </ol>
{/snippet}

{#if kind === 'devlog'}
  <div class="space-y-3">
    {#each days as { date, entries }, index (date)}
      <details class="fold" open={index === 0 || entries.some((entry) => entry.id === named)}>
        <summary class="cursor-pointer py-1.5">
          <h2>{@render day(date, 'text-lg')}</h2>
          <span class="count">{entries.length}</span>
        </summary>
        <div class="mt-2">{@render list(entries, index === 0 ? NEWEST : 0)}</div>
      </details>
    {/each}
  </div>
{:else}
  {@render list(entries, NEWEST)}
{/if}

{#if again}
  {#await import('./NewsPopup.svelte') then { default: NewsPopup }}
    <NewsPopup entry={again} {locale} again onclose={() => (again = null)} />
  {/await}
{/if}

<style>
  /* A line with a node per entry, like the stops of the reward track. */
  .updates {
    display: grid;
    gap: 0.75rem;
    padding-left: 1.25rem;
    border-left: 2px solid color-mix(in oklab, var(--color-hull-600) 80%, transparent);
    margin-left: 0.375rem;
  }
  .updates > li {
    position: relative;
  }
  .updates > li::before {
    content: '';
    position: absolute;
    left: calc(-1.25rem - 6px);
    top: 1.35rem;
    width: 10px;
    height: 10px;
    rotate: 45deg;
    background: var(--color-crimson-500);
    outline: 3px solid var(--color-hull-950);
  }
  /* level with the label, which starts lower in the wider card */
  @media (width >= 40rem) {
    .updates > li::before {
      top: 1.6rem;
    }
  }
  .updates > li:has(> .update-old)::before {
    top: 0.95rem;
  }
</style>
