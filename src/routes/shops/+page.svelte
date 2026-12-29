<script lang="ts">
  import { t, tf, type Locale, type TranslationKey } from '#lib/i18n';
  import { display, formatNumber } from '#lib/format';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import SectionNav from '#lib/components/SectionNav.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import ListFilter from '#lib/components/ListFilter.svelte';
  import NoMatch from '#lib/components/NoMatch.svelte';
  import Portrait from '#lib/components/Portrait.svelte';
  import RewardList from '#lib/components/RewardList.svelte';
  import RubyText from '#lib/components/RubyText.svelte';
  import { matchesQuery } from '#lib/search-text';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  const text = (value: any) => display(value, locale).text;
  let title = $derived(t(locale, 'nav.shops'));
  const cycleKey: Record<string, TranslationKey> = { day: 'shop.cycle.day', week: 'shop.cycle.week', month: 'shop.cycle.month', total: 'shop.cycle.total' };
  const limitKey: Record<string, TranslationKey> = { day: 'shop.limit.day', week: 'shop.limit.week', month: 'shop.limit.month', total: 'shop.limit.total' };
  const allKey: Record<string, TranslationKey> = { day: 'shop.all.day', week: 'shop.all.week', month: 'shop.all.month', total: 'shop.all.total' };
  const nameOf = (item: any) => text(item.reward?.name) ?? (item.reward?.skin ? t(locale, 'shop.skinUnnamed') : `#${item.reward?.id ?? '?'}`);

  let query = $state('');
  const total: number = $derived(data.shops.reduce((sum: number, shop: any) => sum + shop.items.length, 0));
  let shops: any[] = $derived(
    data.shops
      .map((shop: any) => ({ ...shop, shown: shop.items.filter((item: any) => matchesQuery([nameOf(item), text(item.reward?.owner), text(item.cost?.name), item.reward?.name?.zh].filter(Boolean).join(' '), query)) }))
      .filter((shop: any) => !query || shop.shown.length)
  );
  let shown = $derived(shops.reduce((sum, shop) => sum + shop.shown.length, 0));

  /** What buying everything with a limit costs, one amount per currency. Goods for testing don't count. */
  function buyOut(items: any[]) {
    const sums = new Map<number, any>();
    for (const { cost, prices, limit, test } of items) {
      if (!limit || test || !cost) continue;
      const price = prices ? prices.slice(0, limit).reduce((sum: number, one: number) => sum + one, 0) : cost.num * limit;
      sums.set(cost.id, { ...cost, num: (sums.get(cost.id)?.num ?? 0) + price });
    }
    return [...sums.values()];
  }
</script>

<svelte:head><title>{title} · {t(locale, 'site.title')}</title></svelte:head>

<PageHeader domain="recruit" microLabel={t(locale, 'domain.recruit.micro')} {title} description={t(locale, 'shop.subtitle')} />

<SectionNav items={shops.map((shop: any) => ({ id: `shop-${shop.id}`, label: text(shop.name) ?? `#${shop.id}` }))} label={t(locale, 'common.onThisPage')} paged={!query} />

<div class="mb-4"><ListFilter bind:value={query} placeholder={t(locale, 'shop.filter')} {shown} {total} /></div>
{#if !shops.length}<NoMatch {locale} {query} onreset={() => (query = '')} />{/if}

<div class="{query ? '' : 'parts'} space-y-5">
  {#each shops as shop (shop.id)}
    {@const all = buyOut(shop.items)}
    <section id={`shop-${shop.id}`} class="anchor-target">
      <div class="mb-2 flex flex-wrap items-center gap-2">
        <h2 class="section-title sm:grow"><RubyText text={text(shop.name)} /></h2>
        <span class="chip text-2xs"><RubyText text={t(locale, cycleKey[shop.cycle])} /></span>
        {#if shop.items.length}<span class="text-xs text-foam-500">{tf(locale, 'shop.count', { n: shop.items.length })}</span>{/if}
      </div>
      {#if all.length && !query}
        <div class="mb-2 flex flex-wrap items-center gap-2 text-xs text-foam-400"><RubyText text={t(locale, allKey[shop.cycle])} /> <span class="chevrons max-sm:hidden" aria-hidden="true"></span> <RewardList rewards={all} {locale} /></div>
      {/if}
      {#if !shop.items.length}
        <p class="panel p-4 text-sm text-foam-400"><RubyText text={text(shop.note) ?? t(locale, 'shop.empty')} /></p>
      {:else}
        <div class="panel overflow-x-auto p-0">
          <table class="table-stack table-pairs w-full text-sm">
            <thead class="tear-head text-2xs uppercase tracking-wide text-foam-500">
              <tr class="border-b border-hull-600/60">
                <th class="p-3 text-left">{t(locale, 'shop.item')}</th>
                <th class="p-3 text-right">{t(locale, 'shop.price')}</th>
                <th class="p-3 text-right">{t(locale, 'shop.limit')}</th>
              </tr>
            </thead>
            <tbody class="tabular-nums">
              {#each shop.shown as item (item.id)}
                {@const name = nameOf(item)}
                <tr class="grid-cols-[minmax(0,1fr)_auto] items-center border-b max-sm:gap-y-0.5 border-hull-700/40 last:border-0">
                  <td class="px-3 py-1.5 max-sm:row-span-2">
                    <span class="flex items-center gap-2.5">
                    <Portrait src={item.reward?.iconSrc} size={36} rarity={item.reward?.rareLevel} icon={item.reward?.skin ? 'image' : 'package'} />
                    <span class="flex flex-wrap items-center gap-x-2 gap-y-1">
                      {#if item.reward?.path}<a href={item.reward.path} class="tap-room text-foam-100 hover:text-crimson-300"><RubyText text={name} /></a>{:else}<span class="text-foam-100"><RubyText text={name} /></span>{/if}
                      {#if item.reward?.num > 1}<span class="text-foam-400">×{formatNumber(item.reward.num, locale)}</span>{/if}
                      {#if item.reward?.skin && text(item.reward.owner)}<span class="text-xs text-foam-500">· <RubyText text={text(item.reward.owner)} /></span>{/if}
                      {#if item.test}<span class="chip chip-ember text-2xs">{t(locale, 'shop.test')}</span>{/if}
                    </span>
                    </span>
                  </td>
                  <td class="p-3 text-right max-sm:max-w-[11.5rem] max-sm:self-end sm:whitespace-nowrap">
                    <span class="text-foam-100">{item.prices ? item.prices.map((price: number) => formatNumber(price, locale)).join(' → ') : formatNumber(item.cost?.num ?? 0, locale)}</span>
                    {#if item.cost?.path}<a href={item.cost.path} class="ml-1 text-xs link"><RubyText text={text(item.cost.name)} /></a>{:else}<span class="ml-1 text-xs text-foam-400"><RubyText text={text(item.cost?.name)} /></span>{/if}
                  </td>
                  <td class="p-3 text-right text-foam-300 max-sm:self-start max-sm:text-xs"><RubyText text={item.limit ? tf(locale, limitKey[shop.cycle], { n: item.limit }) : '∞'} /></td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
        {#if shop.shown.some((item: any) => item.prices)}<p class="mt-1 text-xs text-foam-500"><Icon name="info" size={11} className="inline" /> <RubyText text={t(locale, 'shop.escalating')} /></p>{/if}
      {/if}
    </section>
  {/each}
  <p class="text-xs text-foam-500">{t(locale, 'shop.source')}</p>
</div>
