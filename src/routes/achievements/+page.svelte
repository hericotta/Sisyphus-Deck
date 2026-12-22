<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import { display } from '#lib/format';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import RewardList from '#lib/components/RewardList.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import { r2Src } from '#lib/assets';
  import SectionNav from '#lib/components/SectionNav.svelte';
  import ListFilter from '#lib/components/ListFilter.svelte';
  import ShowMore from '#lib/components/ShowMore.svelte';
  import { matchesQuery } from '#lib/search-text';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let query = $state('');
  const entryText = (e: any) => [display(e.title, locale).text, display(e.description, locale).text, e.title?.zh].join(' ');
  let total = $derived(data.groups.reduce((n: number, g: any) => n + g.entries.length, 0));
  let groups: any[] = $derived(
    data.groups
      .map((g: any) => ({ ...g, shown: g.entries.filter((e: any) => matchesQuery(entryText(e), query)) }))
      .filter((g: any) => g.shown.length)
  );
  let shownCount = $derived(groups.reduce((n: number, g: any) => n + g.shown.length, 0));
  // Each group shows its first entries until expanded; a search shows every match.
  const LIMIT = 8;
  let expanded = $state<Record<string, boolean>>({});
  let navItems = $derived(groups.map((g: any) => ({ id: `ach-${g.id}`, label: display(g.name, locale).text ?? `#${g.id}`, count: g.shown.length })));
</script>

<svelte:head><title>{t(locale, 'achievements.title')} · {t(locale, 'site.title')}</title></svelte:head>

<PageHeader domain="systems" microLabel={t(locale, 'domain.systems.micro')} title={t(locale, 'achievements.title')} description={t(locale, 'achievements.subtitle')} />

{#if data.groups.length}
  <SectionNav items={navItems} label={t(locale, 'common.onThisPage')} />
  <div class="mb-4"><ListFilter bind:value={query} placeholder={t(locale, 'achievements.filterPlaceholder')} shown={shownCount} total={total} /></div>
  {#if !groups.length}<EmptyState icon="search" title={t(locale, 'common.noMatch')} />{/if}
  <div class="space-y-6">
    {#each groups as group (group.id)}
      <section id={`ach-${group.id}`} class="detail-section">
        <h2 class="section-title mb-2 flex items-center gap-2.5">
          {#if r2Src(group.iconSrc)}<span class="glyph-plate h-9 w-9"><img src={r2Src(group.iconSrc)} alt="" width="26" height="26" loading="lazy" decoding="async" /></span>{/if}
          {display(group.name, locale).text ?? `#${group.id}`}
        </h2>
        <ul class="grid gap-2 md:grid-cols-2">
          {#each expanded[group.id] || query ? group.shown : group.shown.slice(0, LIMIT) as entry (entry.id)}
            {@const title = display(entry.title, locale).text}
            {@const desc = display(entry.description, locale).text}
            <li class="panel-flat ticket flex min-w-0 p-3 pl-4">
              <div class="min-w-0 flex-1">
                <p class="text-sm font-medium text-foam-100">{title}</p>
                {#if desc}<p class="mt-0.5 text-xs leading-5 text-foam-400">{desc}</p>{/if}
                {#if entry.rewards.length}<div class="mt-2"><RewardList rewards={entry.rewards} {locale} /></div>{/if}
              </div>
            </li>
          {/each}
        </ul>
        {#if !query}<ShowMore bind:expanded={() => expanded[group.id] ?? false, (v) => (expanded[group.id] = v)} total={group.shown.length} limit={LIMIT} {locale} />{/if}
      </section>
    {/each}
  </div>
{:else}
  <EmptyState icon="trophy" title={t(locale, 'common.noData')} />
{/if}
