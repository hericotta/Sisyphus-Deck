<script lang="ts">
  import { page } from '$app/state';
  import { t, type Locale } from '#lib/i18n';
  import { display, displayName } from '#lib/format';
  import { skillTypeLabel } from '#lib/enum-display';
  import { r2Src } from '#lib/assets';
  import EntityDetailLayout from '#lib/components/EntityDetailLayout.svelte';
  import LinkTile from '#lib/components/LinkTile.svelte';
  import JsonLd from '#lib/components/JsonLd.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let skill = $derived(data.skill);
  let name = $derived(displayName(skill, locale));
  let description = $derived(display(skill.description, locale));
  let typeLabel = $derived(skillTypeLabel(locale, skill.type));
</script>

<svelte:head><title>{name.text ?? t(locale, 'skills.title')} · {t(locale, 'skills.title')}</title></svelte:head>

<JsonLd
  data={{
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: name.text ?? t(locale, 'skills.title'),
    description: description.text ?? undefined,
    image: r2Src(skill.iconSrc) ?? undefined,
    url: page.url.origin + page.url.pathname
  }}
/>

<EntityDetailLayout
  archetype="ledger"
  domain="crew"
  eyebrow={t(locale, 'skills.title')}
  title={name.text ?? t(locale, 'skills.title')}
  backHref="/skills"
  backLabel={t(locale, 'skills.title')}
  thumb={skill.iconSrc}
  thumbIcon="sparkles"
  {locale}
>
  {#snippet chips()}
    <span class="chip {skill.isUltimate ? 'chip-gold' : ''}">{typeLabel}</span>
    {#if skill.cd}<span class="chip">{t(locale, 'skills.cooldown')} {skill.cd}s</span>{/if}
  {/snippet}

  <section class="panel detail-section p-4 sm:p-5">
    <h2 class="section-title mb-2">{t(locale, 'common.description')}</h2>
    {#if description.text}
      <p class="max-w-3xl whitespace-pre-wrap text-sm leading-6 text-foam-300">{description.text}</p>
    {:else}
      <p class="text-xs text-foam-500">{t(locale, 'common.noData')}</p>
    {/if}
  </section>

  {#if skill.heroes.length}
    <section class="detail-section">
      <h2 class="section-title mb-2">{t(locale, 'skills.heroes')}</h2>
      <div class="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
        {#each skill.heroes as hero (hero.id)}
          <LinkTile href={hero.path} title={displayName(hero, locale).text ?? t(locale, 'characters.title')} src={hero.iconSrc} icon="users" size={52} />
        {/each}
      </div>
    </section>
  {/if}
</EntityDetailLayout>
