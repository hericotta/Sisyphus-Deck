<script lang="ts">
  import { page } from '$app/state';
  import { t, type Locale } from '#lib/i18n';
  import { display, displayName } from '#lib/format';
  import { skillTypeLabel } from '#lib/enum-display';
  import { r2Src } from '#lib/assets';
  import Icon from '#lib/components/Icon.svelte';
  import DetailBreadcrumb from '#lib/components/DetailBreadcrumb.svelte';
  import DetailHeader from '#lib/components/DetailHeader.svelte';
  import EntityPlaceholder from '#lib/components/EntityPlaceholder.svelte';
  import StatTable from '#lib/components/StatTable.svelte';
  import JsonLd from '#lib/components/JsonLd.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let skill = $derived(data.skill);
  let name = $derived(displayName(skill, locale));
  let description = $derived(display(skill.description, locale));
  let typeLabel = $derived(skillTypeLabel(locale, skill.type));
  let rawRows = $derived(
    Object.entries(skill.raw ?? {})
      // Type is shown as a localized chip above; leaking the raw enum token
      // (SkillTypeAttack) would break the presentation contract.
      .filter(([key, value]) => key !== 'Type' && value !== null && value !== undefined && value !== '')
      .map(([key, value]) => ({ key, value: String(value) }))
  );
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

<DetailBreadcrumb
  items={[
    { label: t(locale, 'skills.title'), href: '/skills' },
    { label: name.text ?? t(locale, 'skills.title') }
  ]}
/>

<div class="panel p-4 sm:p-5">
  <div class="flex items-start gap-3 border-b border-hull-600/60 pb-4">
    <span class="grid h-14 w-14 shrink-0 place-items-center overflow-hidden rounded-md border border-ink-700/80 bg-ink-950/60">
      {#if r2Src(skill.iconSrc)}
        <img src={r2Src(skill.iconSrc)} alt="" loading="lazy" decoding="async" class="h-full w-full object-contain" />
      {:else}
        <EntityPlaceholder category="skill" compact className="h-full w-full rounded-none border-0" />
      {/if}
    </span>
    <DetailHeader
      className="min-w-0 flex-1"
      title={name.text ?? t(locale, 'skills.title')}
      chips={[
        { label: typeLabel, tone: skill.isUltimate ? 'gold' as const : undefined },
        { label: skill.isUltimate ? t(locale, 'skills.ultimate') : t(locale, 'skills.normal') },
        ...(skill.cd ? [{ label: `${t(locale, 'skills.cooldown')} ${skill.cd}s` }] : [])
      ]}
    />
  </div>

  <section class="mt-4">
    <h2 class="section-title mb-2">{t(locale, 'common.description')}</h2>
    {#if description.text}
      <p class="whitespace-pre-wrap text-sm leading-6 text-foam-300">{description.text}</p>
    {:else}
      <p class="text-xs text-foam-500">{t(locale, 'common.noData')}</p>
    {/if}
  </section>

  {#if skill.heroes.length}
    <section class="mt-5">
      <h2 class="section-title mb-2">{t(locale, 'skills.heroes')}</h2>
      <ul class="flex flex-wrap gap-2">
        {#each skill.heroes as hero (hero.id)}
          <li>
            <a
              href={hero.path}
              class="inline-flex items-center gap-1.5 rounded-md border border-hull-600 bg-hull-900/60 px-2 py-1 text-xs font-medium text-foam-200 transition hover:border-crimson-400 hover:text-white"
            >
              <Icon name="users" size={12} />
              {displayName(hero, locale).text ?? hero.name?.zh ?? hero.id}
            </a>
          </li>
        {/each}
      </ul>
    </section>
  {/if}

  {#if rawRows.length}
    <section class="mt-5">
      <h2 class="section-title mb-2">{t(locale, 'common.rawData')}</h2>
      <StatTable
        rows={rawRows}
        columns={[
          { field: 'key', label: t(locale, 'common.name') },
          { field: 'value', label: t(locale, 'common.value') }
        ]}
        caption={t(locale, 'common.rawData')}
        {locale}
      />
    </section>
  {/if}
</div>
