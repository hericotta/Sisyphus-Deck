<script lang="ts">
  import RubyText from '#lib/components/RubyText.svelte';
  import { page } from '$app/state';
  import { t, type Locale } from '#lib/i18n';
  import Icon from './Icon.svelte';

  let {
    items
  }: {
    items: Array<{ label: string; href?: string }>;
  } = $props();

  let locale: Locale = $derived(page.data.locale ?? 'en');
</script>

<nav aria-label={t(locale, 'nav.breadcrumb')} class="mb-3 flex items-center gap-1.5 text-[0.6875rem] text-foam-500">
  {#each items as item, index (index)}
    {#if index > 0}<Icon name="chevron-right" size={11} />{/if}
    {#if item.href}
      <a href={item.href} class="hover:text-foam-200"><RubyText text={item.label} /></a>
    {:else}
      <span
        class={index === items.length - 1 ? 'text-foam-300' : 'text-foam-500'}
        aria-current={index === items.length - 1 ? 'page' : undefined}><RubyText text={item.label} /></span
      >
    {/if}
  {/each}
</nav>
