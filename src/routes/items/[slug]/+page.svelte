<script lang="ts">
  import { page } from '$app/state';
  import { display, displayName } from '#lib/format';
  import { t, type Locale } from '#lib/i18n';
  import ItemDetailView from '#lib/components/ItemDetailView.svelte';
  import JsonLd from '#lib/components/JsonLd.svelte';
  import { r2Src } from '#lib/assets';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let name = $derived(displayName(data.item, locale));
  let description = $derived(display(data.item.description, locale));
</script>

<svelte:head><title>{name.text ?? data.item.id} · {t(locale, 'items.title')}</title></svelte:head>
<JsonLd
  data={{
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: name.text ?? String(data.item.id),
    description: description.text ?? undefined,
    image: r2Src(data.item.iconSrc) ?? undefined,
    url: page.url.origin + page.url.pathname
  }}
/>
<ItemDetailView item={data.item} {locale} kind="itemdb" />
