<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import { display } from '#lib/format';
  import { itemCategoryLabel, itemWorth } from '#lib/item-text';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import NoMatch from '#lib/components/NoMatch.svelte';
  import EntityGrid from '#lib/components/EntityGrid.svelte';
  import LinkTile from '#lib/components/LinkTile.svelte';
  import FilterBar from '#lib/components/FilterBar.svelte';
  import SectionNav from '#lib/components/SectionNav.svelte';
  import RubyText from '#lib/components/RubyText.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let names = $derived(data.tab === 'names');
  // A search shows every match at once.
  let paged = $derived(!data.filters.q);
</script>

<svelte:head><title>{t(locale, 'items.title')} · {t(locale, 'site.title')}</title></svelte:head>

{#snippet tabs()}
  <a href="/items" class="tab-link" aria-current={!names ? 'page' : undefined}>{t(locale, 'items.tab.game')} <span class="tabular-nums">{data.counts.game}</span></a>
  <a href="/items?tab=names" class="tab-link" aria-current={names ? 'page' : undefined}>{t(locale, 'items.tab.names')} <span class="tabular-nums">{data.counts.names}</span></a>
{/snippet}

<PageHeader
  domain="cargo"
  microLabel={t(locale, 'domain.cargo.micro')}
  title={t(locale, 'items.title')}
  description={t(locale, names ? 'items.unused' : 'items.desc')}
  {tabs}
/>

<FilterBar
  {locale}
  submitLabel={t(locale, 'common.apply')}
  resetLabel={t(locale, 'common.reset')}
  resetHref={names ? '/items?tab=names' : '/items'}
>
  {#if names}<input type="hidden" name="tab" value="names" />{/if}
  <label class="min-w-[min(12.5rem,100%)] flex-1">
    <span class="mb-1 block text-xs font-medium text-foam-400">{t(locale, 'common.search')}</span>
    <input class="input" name="q" value={data.filters.q} placeholder={t(locale, 'items.search')} />
  </label>
  <fieldset class="chip-group">
    <legend>{t(locale, 'items.category')}</legend>
    <div class="chip-row">
      <label class="chip-option"><input type="radio" name="category" value="" checked={!data.filters.category} /><span>{t(locale, 'common.all')}</span></label>
      {#each data.facets as facet (facet.id)}
        <label class="chip-option"><input type="radio" name="category" value={facet.id} checked={facet.id === data.filters.category} /><span><RubyText text={itemCategoryLabel(locale, facet.id)} /></span></label>
      {/each}
    </div>
  </fieldset>
  <fieldset class="chip-group">
    <legend>{t(locale, 'common.sort')}</legend>
    <div class="chip-row">
      <label class="chip-option"><input type="radio" name="sort" value="" checked={!data.filters.sort} /><span>{t(locale, 'common.defaultOrder')}</span></label>
      <label class="chip-option"><input type="radio" name="sort" value="name" checked={data.filters.sort === 'name'} /><span>{t(locale, 'common.name')}</span></label>
      {#if !names}<label class="chip-option"><input type="radio" name="sort" value="rare" checked={data.filters.sort === 'rare'} /><span>{t(locale, 'common.rarity')}</span></label>{/if}
    </div>
  </fieldset>
</FilterBar>

{#if data.groups.length}
  <SectionNav
    {paged}
    phoneOnly
    label={t(locale, 'common.onThisPage')}
    items={data.groups.map((group: any) => ({ id: `items-${group.id}`, label: itemCategoryLabel(locale, group.id), count: group.items.length }))}
  />
  <div class="{paged ? 'parts' : ''} space-y-5">
    {#each data.groups as group (group.id)}
      <section id={`items-${group.id}`} class="anchor-target" aria-labelledby={`items-${group.id}-title`}>
        <h2 id={`items-${group.id}-title`} class="section-title mb-2"><RubyText text={itemCategoryLabel(locale, group.id)} /> <span class="count">{group.items.length}</span></h2>
        <EntityGrid columns="bag">
          {#each group.items as item (item.path)}
            <LinkTile
              href={item.path}
              title={display(item.name, locale).text ?? ''}
              subtitle={itemWorth(locale, item)}
              summary={display(item.description, locale).text ?? ''}
              src={item.iconSrc}
              rarity={item.rareLevel}
              icon="package"
            />
          {/each}
        </EntityGrid>
      </section>
    {/each}
  </div>
{:else}
  <NoMatch {locale} icon="package" query={data.filters.q} resetHref={names ? '/items?tab=names' : '/items'} />
{/if}
