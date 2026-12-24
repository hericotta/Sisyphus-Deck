<script lang="ts">
  import { onMount } from 'svelte';
  import RubyText from '#lib/components/RubyText.svelte';
  import { t, type Locale } from '#lib/i18n';
  import { formatDay, textOf } from '#lib/format';
  import type { Update } from '#lib/server/updates';
  import PageHeader from './PageHeader.svelte';
  import Icon from './Icon.svelte';

  // The announcements or the devlog in full, newest first, each entry with its own address (#id).
  let { kind, entries, locale }: { kind: 'announcements' | 'devlog'; entries: Update[]; locale: Locale } = $props();
  const lists = [
    { kind: 'announcements', href: '/announcements', label: 'nav.announcements', icon: 'megaphone' },
    { kind: 'devlog', href: '/devlog', label: 'nav.devlog', icon: 'wrench' }
  ] as const;
  let title = $derived(t(locale, `nav.${kind}`));

  // The newest entries stand open; an older one opens at a press, or when the address names it.
  const NEWEST = 3;
  let named = $state('');
  onMount(() => (named = location.hash.slice(1)));
</script>

<svelte:window onhashchange={() => (named = location.hash.slice(1))} />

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

{#snippet body(entry: Update)}
  {#each entry.text ?? [] as paragraph, index (index)}
    <p class="mt-2 max-w-3xl text-sm leading-6 text-foam-200"><RubyText text={textOf(paragraph, locale)} /></p>
  {/each}
  {#if entry.points?.length}
    <ul class="mt-2 max-w-3xl space-y-1.5 text-sm leading-6 text-foam-200">
      {#each entry.points as point, index (index)}<li class="update-point"><RubyText text={textOf(point, locale)} /></li>{/each}
    </ul>
  {/if}
  {#if entry.link}
    <p class="mt-3">
      <a href={entry.link.href} class="inline-flex items-center gap-1 text-sm font-medium text-brass-400 transition-colors hover:text-crimson-300">
        <RubyText text={textOf(entry.link.label, locale)} />
        <Icon name="arrow-right" size={13} />
      </a>
    </p>
  {/if}
{/snippet}

<ol class="updates">
  {#each entries as entry, index (entry.id)}
    <li>
      <article id={entry.id} class="anchor-target panel-flat {index < NEWEST ? 'news-card p-4 sm:p-5' : 'update-old px-3 py-2 sm:px-4'}" aria-labelledby={`${entry.id}-title`}>
        {#if index < NEWEST}
          <p class="flex flex-wrap items-center gap-x-2.5 gap-y-1">
            <span class="news-tag">{title}</span>
            <time datetime={entry.date} class="font-num text-sm text-crimson-300">{formatDay(entry.date, locale)}</time>
          </p>
          <h2 id={`${entry.id}-title`} class="mt-1 font-display text-lg leading-snug text-foam-100"><RubyText text={textOf(entry.title, locale)} /></h2>
          {@render body(entry)}
        {:else}
          <details class="fold update-fold" open={entry.id === named}>
            <summary class="cursor-pointer">
              <time datetime={entry.date} class="shrink-0 font-num text-xs text-crimson-300">{formatDay(entry.date, locale)}</time>
              <h2 id={`${entry.id}-title`} class="min-w-0 flex-1 text-sm font-semibold leading-5 text-foam-100"><RubyText text={textOf(entry.title, locale)} /></h2>
            </summary>
            {@render body(entry)}
          </details>
        {/if}
      </article>
    </li>
  {/each}
</ol>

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
  .update-point {
    position: relative;
    padding-left: 1rem;
  }
  .update-point::before {
    content: '';
    position: absolute;
    left: 0;
    top: 0.6rem;
    width: 6px;
    height: 6px;
    background: var(--color-crimson-500);
    clip-path: polygon(0 0, 100% 50%, 0 100%);
  }
</style>
