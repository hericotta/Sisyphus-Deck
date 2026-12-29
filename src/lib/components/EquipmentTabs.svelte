<script lang="ts">
  import { page } from '$app/state';
  import { t, type Locale } from '#lib/i18n';
  import RubyText from './RubyText.svelte';

  let { locale }: { locale: Locale } = $props();
  const TABS = [
    { href: '/equipment', labelKey: 'equipment.tabSets' },
    { href: '/equipment/system', labelKey: 'equipment.tabSystem' }
  ] as const;
</script>

{#each TABS as tab (tab.href)}
  <a href={tab.href} class="tab-link" aria-current={page.url.pathname === tab.href ? 'page' : undefined}><RubyText text={t(locale, tab.labelKey)} /></a>
{/each}
