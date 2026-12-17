<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import { display, displayName, rarityLabel } from '#lib/format';
  import { itemTypeLabel } from '#lib/enum-display';
  import EntityDetailLayout from '#lib/components/EntityDetailLayout.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import ItemIcon from '#lib/components/ItemIcon.svelte';
  import { r2Src } from '#lib/assets';

  let {
    item,
    locale,
    kind,
    linkedItems = []
  }: { item: any; locale: Locale; kind: 'itemdb' | 'source'; linkedItems?: any[] } = $props();

  let isSource = $derived(kind === 'source');
  let name = $derived(isSource ? display(item.names, locale) : displayName(item, locale));
  // Some game rows carry a stub description ("<name>的描述"); show none instead.
  let stubDescription = $derived.by(() => {
    const zh = item.description?.zh;
    const zhName = (isSource ? item.names : item.name)?.zh;
    return Boolean(zh && zhName && (zh === `${zhName}的描述` || zh === `${zhName}描述`));
  });
  let description = $derived(stubDescription ? { text: null } : display(item.description, locale));
  let backHref = $derived(isSource ? '/items?tab=source' : '/items');
  let related = $derived(
    isSource
      ? linkedItems.map((linked: any) => ({ path: linked.path, name: displayName(linked, locale).text }))
      : [...item.sourceMatches, ...item.candidateMatches].map((match: any) => ({
          path: match.path,
          name: (match.names ? display(match.names, locale).text : null) ?? (locale === 'vi' && match.nameVi ? match.nameVi : match.name)
        }))
  );
  let backLabel = $derived(isSource ? t(locale, 'items.tab.source') : t(locale, 'items.tab.itemdb'));
</script>

<EntityDetailLayout
  archetype="collectible"
  domain="cargo"
  eyebrow={isSource ? t(locale, 'items.tab.source') : t(locale, 'items.tab.itemdb')}
  title={name.text ?? t(locale, 'items.title')}
  {locale}
  {backHref}
  {backLabel}
>
  <section class="panel p-4 sm:p-5">
    <div class="flex items-start gap-4">
      {#if r2Src(item.iconSrc)}
        <ItemIcon src={item.iconSrc} className="h-20 w-20 shrink-0" />
      {/if}
      <p class="min-w-0 flex-1 whitespace-pre-wrap text-sm leading-6 text-foam-300">
        {#if description.text}
          {description.text}
        {:else}
          <span class="text-foam-500">{t(locale, 'common.noData')}</span>
        {/if}
      </p>
    </div>

    <div class="mt-4 grid grid-cols-2 gap-2 sm:max-w-md">
      <div class="readout"><p class="readout-label">{t(locale, 'items.itemType')}</p><p class="readout-value text-base">{isSource ? itemTypeLabel(locale, item.itemType ? String(item.itemType) : null) : itemTypeLabel(locale, item.type)}</p></div>
      <div class="readout"><p class="readout-label">{t(locale, 'common.rarity')}</p><p class="readout-value text-base">{isSource ? rarityLabel(item.rareLevel) : '—'}</p></div>
    </div>
  </section>

  {#if related.length}
    <section class="panel-flat p-4">
      <h2 class="section-title mb-2">{t(locale, 'common.related')}</h2>
      <ul class="grid gap-1.5 sm:grid-cols-2">
        {#each related as entry}
          <li><a href={entry.path} class="link text-sm">{entry.name ?? t(locale, 'common.details')}</a></li>
        {/each}
      </ul>
    </section>
  {/if}
</EntityDetailLayout>
