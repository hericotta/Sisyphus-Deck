<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import { display, displayName } from '#lib/format';
  import EntityDetailLayout from '#lib/components/EntityDetailLayout.svelte';
  import Provenance from '#lib/components/Provenance.svelte';
  import JsonBlock from '#lib/components/JsonBlock.svelte';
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
  subtitle={`ID ${buff.id}`}
  {locale}
>
  {#snippet chips()}
    {#if name.fallback}<span class="chip chip-missing">{t(locale, 'common.original')}</span>{/if}
    <span class="chip chip-gold">Buff</span>
    {#if buff.dataName}<span class="chip font-mono">{buff.dataName}</span>{/if}
  {/snippet}

  <section id="overview" class="detail-section panel p-4 sm:p-5">
    <h2 class="section-title mb-2">{t(locale, 'detail.tab.overview')}</h2>
    <p class="text-sm leading-6 text-foam-300">{description.text ?? t(locale, 'common.noData')}</p>
    <div class="mt-4 grid gap-3 sm:grid-cols-2">
      <div class="readout">
        <p class="readout-label">{t(locale, 'buffs.effect')}</p>
        <p class="mt-1 text-sm text-foam-100">{effect.text ?? '—'}</p>
        <p class="mt-1 font-mono text-2xs text-foam-500">{buff.effect?.key ?? '—'}</p>
      </div>
      <div class="readout">
        <p class="readout-label">{t(locale, 'buffs.condition')}</p>
        <p class="mt-1 text-sm text-foam-100">{cond.text ?? '—'}</p>
        <p class="mt-1 font-mono text-2xs text-foam-500">{buff.cond?.key ?? '—'}</p>
      </div>
    </div>
  </section>

  <section id="source" class="detail-section">
    <JsonBlock value={buff.raw} {locale} label={`Buff #${buff.id} · raw JSON`} />
  </section>

  {#snippet aside()}
    <Provenance entity={buff} {locale} />
    <section class="panel-flat p-3">
      <h3 class="mb-2 font-mono text-2xs font-semibold uppercase tracking-wider text-foam-500">Icon</h3>
      <p class="break-all font-mono text-2xs text-foam-300">{buff.icon ?? '—'}</p>
      <p class="mt-1 text-2xs text-foam-500">{t(locale, 'admin.mediaPlaceholder')}</p>
    </section>
  {/snippet}
</EntityDetailLayout>
