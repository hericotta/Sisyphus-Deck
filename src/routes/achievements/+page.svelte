<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import { display } from '#lib/format';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import RewardList from '#lib/components/RewardList.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import Icon from '#lib/components/Icon.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
</script>

<svelte:head><title>{t(locale, 'achievements.title')} · {t(locale, 'site.subtitle')}</title></svelte:head>

<PageHeader domain="systems" microLabel={t(locale, 'domain.systems.micro')} title={t(locale, 'achievements.title')} description={t(locale, 'achievements.subtitle')} />

{#if data.groups.length}
  <nav class="mb-4 flex flex-wrap gap-2" aria-label={t(locale, 'achievements.title')}>
    {#each data.groups as group (group.id)}
      <a href={`#ach-${group.id}`} class="chip hover:border-brass-500/50">{display(group.name, locale).text ?? `#${group.id}`} · {group.entries.length}</a>
    {/each}
  </nav>
  <div class="space-y-6">
    {#each data.groups as group (group.id)}
      <section id={`ach-${group.id}`} class="detail-section">
        <h2 class="section-title mb-2">{display(group.name, locale).text ?? `#${group.id}`}</h2>
        <ul class="grid gap-2 md:grid-cols-2">
          {#each group.entries as entry (entry.id)}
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
