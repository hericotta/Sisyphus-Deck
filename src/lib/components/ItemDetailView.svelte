<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import { display, displayName, rarityLabel } from '#lib/format';
  import { itemTypeLabel } from '#lib/enum-display';
  import EntityDetailLayout from '#lib/components/EntityDetailLayout.svelte';
  import Provenance from '#lib/components/Provenance.svelte';
  import JsonBlock from '#lib/components/JsonBlock.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import DetailHeader from '#lib/components/DetailHeader.svelte';
  import Icon from '#lib/components/Icon.svelte';

  let {
    item,
    locale,
    kind,
    linkedItems = []
  }: { item: any; locale: Locale; kind: 'itemdb' | 'source'; linkedItems?: any[] } = $props();

  let isSource = $derived(kind === 'source');
  let name = $derived(isSource ? display(item.names, locale) : displayName(item, locale));
  let description = $derived(display(item.description, locale));
  let backHref = $derived(isSource ? '/items?tab=source' : '/items');
  let backLabel = $derived(isSource ? t(locale, 'items.tab.source') : t(locale, 'items.tab.itemdb'));
</script>

<EntityDetailLayout
  archetype="collectible"
  domain="cargo"
  eyebrow={isSource ? t(locale, 'items.tab.source') : t(locale, 'items.tab.itemdb')}
  title={name.text ?? `#${item.id}`}
  subtitle={isSource ? `${item.sourceTable} #${item.sourceId}` : `ID ${item.id}`}
  {locale}
  {backHref}
  {backLabel}
>
  {#snippet chips()}
    {#if name.fallback}<span class="chip chip-missing">{t(locale, 'common.original')}</span>{/if}
    {#if isSource}
      <span class="chip chip-gold">{item.sourceTable}</span>
      <span class="chip font-mono">ID {item.sourceId}</span>
    {:else}
      <span class="chip">{item.type}</span>
      <span class="chip font-mono">ID {item.id}</span>
    {/if}
    {#if item.name?.vi || item.names?.vi}<span class="chip chip-jade">VI</span>{/if}
  {/snippet}

  <section class="panel p-4 sm:p-5">
    <p class="whitespace-pre-wrap text-sm leading-6 text-foam-300">
      {#if description.text}
        {description.text}
        {#if description.fallback}<span class="ml-1 text-[9px] text-foam-500">ZH</span>{/if}
      {:else}
        <span class="text-foam-500">{t(locale, 'common.noData')}</span>
      {/if}
    </p>

    <div class="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
      <div class="readout"><p class="readout-label">{t(locale, 'items.itemType')}</p><p class="readout-value text-base">{isSource ? itemTypeLabel(locale, item.itemType ? String(item.itemType) : null) : itemTypeLabel(locale, item.type)}</p></div>
      <div class="readout"><p class="readout-label">{t(locale, 'common.rarity')}</p><p class="readout-value text-base">{isSource ? rarityLabel(item.rareLevel) : '—'}</p></div>
      <div class="readout"><p class="readout-label">Icon</p><p class="readout-value truncate text-xs">{isSource ? (item.icon ?? '—') : '—'}</p></div>
      <div class="readout"><p class="readout-label">{t(locale, 'common.sourceKey')}</p><p class="readout-value truncate text-[10px]">{isSource ? (item.names?.key ?? '—') : '—'}</p></div>
    </div>
  </section>

  {#if isSource}
    <section class="panel-flat p-4">
      <h2 class="section-title mb-2">{t(locale, 'items.sourceMatches')} · item DB</h2>
      {#if linkedItems.length}
        <div class="table-wrap">
          <table class="data-table">
            <caption class="sr-only">{t(locale, 'items.sourceMatches')}</caption>
            <thead><tr><th>ID</th><th>{t(locale, 'common.name')}</th><th>{t(locale, 'common.type')}</th><th></th></tr></thead>
            <tbody>
              {#each linkedItems as linked}
                <tr>
                  <td class="font-mono text-2xs text-foam-500">{linked.id}</td>
                  <td><a href={linked.path} class="link">{displayName(linked, locale).text ?? '—'}</a></td>
                  <td><span class="chip">{linked.type}</span></td>
                  <td><a href={linked.path} class="text-2xs text-brass-400 hover:text-brass-300">{t(locale, 'common.details')} →</a></td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      {:else}
        <p class="text-xs text-foam-500">{t(locale, 'items.noItemdbMatch')}</p>
      {/if}
    </section>
  {:else}
    <section class="panel-flat p-4">
      <h2 class="section-title mb-2">{t(locale, 'items.sourceMatches')}</h2>
      {#if item.sourceMatches.length}
        <div class="table-wrap">
          <table class="data-table">
            <caption class="sr-only">{t(locale, 'items.sourceMatches')}</caption>
            <thead><tr><th>{t(locale, 'common.table')}</th><th>ID</th><th>{t(locale, 'common.name')}</th><th>{t(locale, 'common.status')}</th><th></th></tr></thead>
            <tbody>
              {#each item.sourceMatches as match}
                <tr>
                  <td><span class="chip">{match.table}</span></td>
                  <td class="font-mono text-2xs text-foam-500">{match.id}</td>
                  <td>{locale === 'vi' && match.nameVi ? match.nameVi : match.name}</td>
                  <td><span class="chip chip-jade">{t(locale, 'items.idName')}</span></td>
                  <td><a href={match.path} class="text-2xs text-brass-400 hover:text-brass-300">{t(locale, 'common.details')} →</a></td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      {:else}
        <EmptyState icon="package" title={t(locale, 'items.itemdbOnly')} message={t(locale, 'items.noSourceMatch')} />
      {/if}

      {#if item.candidateMatches.length}
        <h3 class="mb-2 mt-4 font-mono text-2xs font-medium uppercase tracking-wider text-foam-500">{t(locale, 'items.candidateMatches')}</h3>
        <div class="table-wrap">
          <table class="data-table">
            <caption class="sr-only">{t(locale, 'items.candidateMatches')}</caption>
            <thead><tr><th>{t(locale, 'common.table')}</th><th>ID</th><th>{t(locale, 'common.name')}</th><th>{t(locale, 'common.status')}</th><th></th></tr></thead>
            <tbody>
              {#each item.candidateMatches as match}
                <tr>
                  <td><span class="chip">{match.table}</span></td>
                  <td class="font-mono text-2xs text-foam-500">{match.id}</td>
                  <td>{locale === 'vi' && match.nameVi ? match.nameVi : match.name}</td>
                  <td><span class="chip chip-missing">{t(locale, 'items.idOnly')}</span></td>
                  <td><a href={match.path} class="text-2xs text-brass-400 hover:text-brass-300">{t(locale, 'common.details')} →</a></td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
      {/if}
    </section>
  {/if}

  <section class="panel-flat p-4">
    <JsonBlock
      value={item.raw}
      {locale}
      label={isSource ? `${item.sourceTable} #${item.sourceId} · raw JSON` : `Item #${item.id} · raw JSON`}
    />
  </section>

  {#snippet aside()}
    <Provenance entity={item} {locale} />
    <section class="panel-flat p-3 text-xs text-foam-400">
      <h3 class="mb-2 font-mono text-2xs font-semibold uppercase tracking-wider text-foam-500">Identity</h3>
      {#if isSource}
        <p>{t(locale, 'common.table')}: <span class="font-mono text-foam-300">{item.sourceTable}</span></p>
        <p class="mt-1">ID: <span class="font-mono text-foam-300">{item.sourceId}</span></p>
      {:else}
        <p>Composite key: <span class="font-mono text-foam-300">{item.key}</span></p>
        <p class="mt-1">Type: <span class="text-foam-300">{item.type}</span></p>
      {/if}
    </section>
  {/snippet}
</EntityDetailLayout>
