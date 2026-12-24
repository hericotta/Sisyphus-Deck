<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import { display, rarityLabel, rarityStyle } from '#lib/format';
  import { itemCategoryLabel, itemWorth, type ItemSide } from '#lib/item-text';
  import EntityDetailLayout from '#lib/components/EntityDetailLayout.svelte';
  import ItemLinks from '#lib/components/ItemLinks.svelte';
  import ItemTiles from '#lib/components/ItemTiles.svelte';
  import RubyText from '#lib/components/RubyText.svelte';
  import OwnStock from './OwnStock.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let item = $derived(data.item);
  let name = $derived(display(item.name, locale).text ?? t(locale, 'items.title'));
  let description = $derived(display(item.description, locale).text);
  let worth = $derived(itemWorth(locale, item));

  const count = (groups: any[]) => groups.reduce((sum, group) => sum + group.entries.length, 0);
  let sides = $derived((['sources', 'uses'] as ItemSide[]).filter((side) => item[side].length));
  let tabs = $derived([
    ...(item.choices ? [{ id: 'choices', label: t(locale, 'items.choices'), count: item.choices.length }] : []),
    ...sides.map((side) => ({ id: side, label: t(locale, side === 'sources' ? 'items.sources' : 'items.uses'), count: count(item[side]) }))
  ]);
</script>

<svelte:head><title>{name} · {t(locale, 'items.title')}</title></svelte:head>

<EntityDetailLayout
  archetype="collectible"
  domain="cargo"
  eyebrow={t(locale, 'items.title')}
  title={name}
  {locale}
  backHref={item.inGame ? '/items' : '/items?tab=names'}
  backLabel={t(locale, 'items.title')}
  thumb={item.iconSrc}
  thumbIcon="package"
  rarity={item.rareLevel}
  place={data.place}
  tabs={tabs.length > 1 ? tabs : []}
>
  {#snippet chips()}
    <a class="chip chip-gold" href={`/items?${item.inGame ? '' : 'tab=names&'}category=${item.category}`}><RubyText text={itemCategoryLabel(locale, item.category)} /></a>
    {#if item.rareLevel}<span class="chip chip-rarity" style={rarityStyle(item.rareLevel)}><RubyText text={rarityLabel(item.rareLevel, locale)} /></span>{/if}
    {#if worth}<span class="chip chip-jade"><RubyText text={worth} /></span>{/if}
  {/snippet}

  {#if description || !item.inGame || !item.sources.length}
    <section class="panel space-y-2 p-4 text-sm leading-6 sm:p-5">
      {#if description}<p class="max-w-3xl whitespace-pre-wrap text-foam-300"><RubyText text={description.trim()} /></p>{/if}
      {#if !item.inGame}<p class="text-foam-500">{t(locale, 'items.unused')}</p>
      {:else if !item.sources.length}<p class="text-foam-500">{t(locale, 'items.noSource')}</p>{/if}
    </section>
  {/if}

  {#if data.stockKey}
    {#key data.stockKey}<OwnStock stockKey={data.stockKey} {name} {locale} />{/key}
  {/if}

  {#if item.choices}
    <section id="choices" class="detail-section">
      <h2 class="section-title mb-2">{t(locale, 'items.choices')}</h2>
      <ItemTiles items={item.choices} {locale} />
    </section>
  {/if}

  {#each sides as side (side)}
    <section id={side} class="detail-section">
      <h2 class="section-title mb-2"><RubyText text={t(locale, side === 'sources' ? 'items.sources' : 'items.uses')} /></h2>
      <div class="space-y-4">
        {#each item[side] as group (group.kind)}
          <ItemLinks {side} {group} {locale} />
        {/each}
      </div>
    </section>
  {/each}
</EntityDetailLayout>
