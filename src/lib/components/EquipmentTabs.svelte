<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  let { locale, current }: { locale: Locale; current: 'sets' | 'system' } = $props();
</script>

<a href="/equipment" class="tab-link" aria-current={current === 'sets' ? 'page' : undefined}>{t(locale, 'equipment.tabSets')}</a>
<a href="/equipment/system" class="tab-link" aria-current={current === 'system' ? 'page' : undefined}>{t(locale, 'equipment.tabSystem')}</a>
