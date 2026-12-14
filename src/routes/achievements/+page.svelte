<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import { display } from '#lib/format';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import RewardList from '#lib/components/RewardList.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import SectionNav from '#lib/components/SectionNav.svelte';
  import ListFilter from '#lib/components/ListFilter.svelte';
  import { matchesQuery } from '#lib/text-fold';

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
  let navItems = $derived(groups.map((g: any) => ({ id: `ach-${g.id}`, label: display(g.name, locale).text ?? `#${g.id}`, count: g.shown.length })));
</script>

<svelte:head><title>{t(locale, 'achievements.title')} · {t(locale, 'site.subtitle')}</title></svelte:head>

<PageHeader domain="systems" microLabel={t(locale, 'domain.systems.micro')} title={t(locale, 'achievements.title')} description={t(locale, 'achievements.subtitle')} />

{#if data.groups.length}
  <SectionNav items={navItems} label={t(locale, 'common.onThisPage')} />
  <div class="mb-4"><ListFilter bind:value={query} placeholder={t(locale, 'achievements.filterPlaceholder')} shown={shownCount} total={total} /></div>
  {#if !groups.length}<EmptyState icon="search" title={t(locale, 'common.noMatch')} />{/if}
  <div class="space-y-6">
    {#each groups as group (group.id)}
      <section id={`ach-${group.id}`} class="detail-section">
        <h2 class="section-title mb-2">{display(group.name, locale).text ?? `#${group.id}`}</h2>
        <ul class="grid gap-2 md:grid-cols-2">
          {#each group.shown as entry (entry.id)}
            {@const title = display(entry.title, locale).text}
            {@const desc = display(entry.description, locale).text}
            <li class="panel-flat flex min-w-0 gap-3 p-3">
              <span class="grid h-9 w-9 shrink-0 place-items-center rounded-md border border-brass-500/40 bg-brass-500/10 text-brass-300"><Icon name="trophy" size={16} /></span>
              <div class="min-w-0 flex-1">
                <p class="text-sm font-medium text-foam-100">{title}</p>
                {#if desc}<p class="mt-0.5 text-xs leading-5 text-foam-400">{desc}</p>{/if}
                {#if entry.rewards.length}<div class="mt-2"><RewardList rewards={entry.rewards} {locale} /></div>{/if}
              </div>
            </li>
          {/each}
        </ul>
      </section>
    {/each}
  </div>
{:else}
  <EmptyState icon="trophy" title={t(locale, 'common.noData')} />
{/if}
