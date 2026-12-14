<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import { display, displayName } from '#lib/format';
  import EntityDetailLayout from '#lib/components/EntityDetailLayout.svelte';
  import Icon from '#lib/components/Icon.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let buff = $derived(data.buff);
  let name = $derived(displayName(buff, locale));
  let description = $derived(display(buff.description, locale));
  let effect = $derived(display(buff.effect, locale));
  let cond = $derived(display(buff.cond, locale));
</script>

<svelte:head><title>{name.text ?? t(locale, 'buffs.title')} · {t(locale, 'buffs.title')}</title></svelte:head>

<EntityDetailLayout
  archetype="ledger"
  domain="voyage"
  eyebrow={t(locale, 'buffs.title')}
  title={name.text ?? t(locale, 'buffs.title')}
  {locale}
>
  <section id="overview" class="detail-section panel p-4 sm:p-5">
    <h2 class="section-title mb-2">{t(locale, 'detail.tab.overview')}</h2>
    <p class="text-sm leading-6 text-foam-300">{description.text ?? t(locale, 'common.noData')}</p>
    <div class="mt-4 grid gap-3 sm:grid-cols-2">
      <div class="readout">
        <p class="readout-label">{t(locale, 'buffs.effect')}</p>
        <p class="mt-1 text-sm text-foam-100">{effect.text ?? '—'}</p>
      </div>
      <div class="readout">
        <p class="readout-label">{t(locale, 'buffs.condition')}</p>
        <p class="mt-1 text-sm text-foam-100">{cond.text ?? '—'}</p>
      </div>
    </div>
  </section>


</EntityDetailLayout>
