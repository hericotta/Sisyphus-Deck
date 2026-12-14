<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import { display, displayName } from '#lib/format';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import FilterBar from '#lib/components/FilterBar.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
</script>

<svelte:head><title>{t(locale, 'buffs.title')} · {t(locale, 'site.subtitle')}</title></svelte:head>

<PageHeader
  domain="voyage"
  microLabel={t(locale, 'domain.voyage.micro')}
  title={t(locale, 'buffs.title')}
  description={t(locale, 'buffs.desc')}
  count={data.totalAll}
  countLabel={t(locale, 'common.records')}
>
  <a href="/database/Buff" class="btn btn-ghost text-xs"><Icon name="table" size={13} /> Buff</a>
</PageHeader>

<FilterBar
  {locale}
  submitLabel={t(locale, 'common.apply')}
  resetLabel={t(locale, 'common.reset')}
  resetHref="/buffs"
>
  <label class="min-w-[220px] flex-1">
    <span class="mb-1 block font-mono text-2xs uppercase tracking-wider text-foam-500">{t(locale, 'common.search')}</span>
    <input class="input" name="q" value={data.filters.q} placeholder={t(locale, 'buffs.search')} />
  </label>
</FilterBar>

{#if data.items.length}
  <div class="grid grid-cols-1 gap-2.5 md:grid-cols-2 xl:grid-cols-3">
    {#each data.items as buff (buff.id)}
      {@const name = displayName(buff, locale)}
      {@const desc = display(buff.description, locale)}
      {@const effect = display(buff.effect, locale)}
      {@const cond = display(buff.cond, locale)}
      <a href={buff.path} class="transmission group block">
        <div class="flex items-start gap-3">
          <span class="grid h-10 w-10 shrink-0 place-items-center rounded-md border border-brass-500/30 bg-brass-500/5 text-brass-300">
            <Icon name="shield" size={17} />
          </span>
          <div class="min-w-0 flex-1">
            <div class="flex items-center gap-2">
              <p class="truncate text-sm font-medium text-foam-100 transition-colors group-hover:text-brass-300" translate="no">
                {name.text ?? t(locale, 'buffs.title')}
              </p>
              {#if name.fallback}
                <span class="chip chip-missing shrink-0 px-1 py-0 text-[9px]">{t(locale, 'common.original')}</span>
              {/if}
            </div>
            <p class="mt-0.5 font-mono text-2xs text-foam-500" translate="no">{buff.dataName ?? `#${buff.id}`}</p>
            <p class="mt-1.5 line-clamp-2 text-xs leading-4 text-foam-400">{desc.text ?? t(locale, 'common.noData')}</p>
            <div class="mt-2 flex flex-wrap gap-1">
              {#if effect.text}<span class="chip">{effect.text}</span>{/if}
              {#if cond.text}<span class="chip chip-gold">{cond.text}</span>{/if}
            </div>
          </div>
        </div>
      </a>
    {/each}
  </div>
{:else}
  <EmptyState icon="shield" title={t(locale, 'common.noMatch')} />
{/if}
