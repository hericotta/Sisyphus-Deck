<script lang="ts">
  import { t, tf, type Locale, type TranslationKey } from '#lib/i18n';
  import { display, formatNumber } from '#lib/format';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import SectionNav from '#lib/components/SectionNav.svelte';
  import Icon from '#lib/components/Icon.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  const text = (value: any) => display(value, locale).text;
  let title = $derived(t(locale, 'nav.shops'));
  const cycleKey: Record<string, TranslationKey> = { day: 'shop.cycle.day', week: 'shop.cycle.week', month: 'shop.cycle.month', total: 'shop.cycle.total' };
  const limitKey: Record<string, TranslationKey> = { day: 'shop.limit.day', week: 'shop.limit.week', month: 'shop.limit.month', total: 'shop.limit.total' };
</script>

<svelte:head><title>{title} · {t(locale, 'site.subtitle')}</title></svelte:head>

<PageHeader domain="recruit" microLabel={t(locale, 'domain.recruit.micro')} {title} description={t(locale, 'shop.subtitle')} />

<SectionNav items={data.shops.map((shop: any) => ({ id: `shop-${shop.id}`, label: text(shop.name) ?? `#${shop.id}` }))} label={t(locale, 'common.onThisPage')} />

<div class="space-y-5">
  {#each data.shops as shop (shop.id)}
    <section id={`shop-${shop.id}`} class="anchor-target">
      <div class="mb-2 flex flex-wrap items-center gap-2">
        <h2 class="section-title">{text(shop.name)}</h2>
        <span class="chip text-2xs">{t(locale, cycleKey[shop.cycle])}</span>
        {#if shop.items.length}<span class="text-xs text-foam-500">{tf(locale, 'shop.count', { n: shop.items.length })}</span>{/if}
      </div>
      {#if !shop.items.length}
        <p class="panel p-4 text-sm text-foam-400">{text(shop.note) ?? t(locale, 'shop.empty')}</p>
      {:else}
        <div class="panel overflow-x-auto p-0">
          <table class="w-full min-w-[34rem] text-sm">
            <thead class="text-2xs uppercase tracking-wide text-foam-500">
              <tr class="border-b border-hull-600/60">
                <th class="p-3 text-left">{t(locale, 'shop.item')}</th>
                <th class="p-3 text-right">{t(locale, 'shop.price')}</th>
                <th class="p-3 text-right">{t(locale, 'shop.limit')}</th>
              </tr>
            </thead>
            <tbody class="tabular-nums">
              {#each shop.items as item (item.id)}
                {@const name = text(item.reward?.name) ?? (item.reward?.skin ? t(locale, 'shop.skinUnnamed') : `#${item.reward?.id ?? '?'}`)}
                <tr class="border-b border-hull-700/40 last:border-0">
                  <td class="p-3">
                    <span class="flex flex-wrap items-center gap-x-2 gap-y-1">
                      {#if item.reward?.path}<a href={item.reward.path} class="text-foam-100 hover:text-brass-300">{name}</a>{:else}<span class="text-foam-100">{name}</span>{/if}
                      {#if item.reward?.num > 1}<span class="text-foam-400">×{formatNumber(item.reward.num, locale)}</span>{/if}
                      {#if item.reward?.skin && text(item.reward.owner)}<span class="text-xs text-foam-500">· {text(item.reward.owner)}</span>{/if}
                      {#if item.test}<span class="chip chip-ember text-2xs">{t(locale, 'shop.test')}</span>{/if}
                    </span>
                  </td>
                  <td class="p-3 text-right whitespace-nowrap">
                    <span class="text-foam-100">{item.prices ? item.prices.map((price: number) => formatNumber(price, locale)).join(' → ') : formatNumber(item.cost?.num ?? 0, locale)}</span>
                    {#if item.cost?.path}<a href={item.cost.path} class="ml-1 text-xs text-brass-300 hover:text-brass-200">{text(item.cost.name)}</a>{:else}<span class="ml-1 text-xs text-foam-400">{text(item.cost?.name)}</span>{/if}
                  </td>
                  <td class="p-3 text-right text-foam-300">{item.limit ? tf(locale, limitKey[shop.cycle], { n: item.limit }) : '∞'}</td>
                </tr>
              {/each}
            </tbody>
          </table>
        </div>
        {#if shop.items.some((item: any) => item.prices)}<p class="mt-1 text-xs text-foam-500"><Icon name="info" size={11} className="inline" /> {t(locale, 'shop.escalating')}</p>{/if}
      {/if}
    </section>
  {/each}
  <p class="text-xs text-foam-500">{t(locale, 'shop.source')}</p>
</div>
