<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import { display, displayName } from '#lib/format';
  import EntityDetailLayout from '#lib/components/EntityDetailLayout.svelte';
  import Provenance from '#lib/components/Provenance.svelte';
  import JsonBlock from '#lib/components/JsonBlock.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import { skillTypeLabel } from '#lib/enum-display';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let skill = $derived(data.skill);
  let name = $derived(displayName(skill, locale));
  let description = $derived(display(skill.description, locale));

  let tabs = $derived([
    { id: 'overview', label: t(locale, 'detail.tab.overview') },
    { id: 'owners', label: t(locale, 'skills.owners'), count: skill.heroes.length },
    { id: 'source', label: t(locale, 'detail.tab.source') }
  ]);
</script>

<svelte:head><title>{name.text ?? `Skill #${skill.id}`} · {t(locale, 'skills.title')}</title></svelte:head>

<EntityDetailLayout
  archetype="collectible"
  domain="crew"
  eyebrow={t(locale, 'skills.title')}
  title={name.text ?? `Skill #${skill.id}`}
  subtitle={`ID ${skill.id}`}
  {locale}
  {tabs}
>
  {#snippet chips()}
    {#if name.fallback}<span class="chip chip-missing">{t(locale, 'common.original')}</span>{/if}
    {#if skill.isUltimate}<span class="chip chip-ember">{t(locale, 'skills.ultimate')}</span>{/if}
    <span class="chip">{skill.type !== null && skill.type !== undefined ? skillTypeLabel(locale, skill.type) : '—'}</span>
    <span class="chip">CD {skill.cd ?? '—'}</span>
    {#if skill.dataName}<span class="chip font-mono">{skill.dataName}</span>{/if}
  {/snippet}

  <section id="overview" class="detail-section panel p-4 sm:p-5">
    <h2 class="section-title mb-2">{t(locale, 'detail.tab.overview')}</h2>
    <p class="whitespace-pre-wrap text-sm leading-6 text-foam-300">
      {#if description.text}
        {description.text}
        {#if description.fallback}<span class="ml-1 text-[9px] text-foam-500">ZH</span>{/if}
      {:else}
        <span class="text-foam-500">{t(locale, 'common.noData')}</span>
      {/if}
    </p>
  </section>

  <section id="owners" class="detail-section panel-flat p-4">
    <h2 class="section-title mb-2">{t(locale, 'skills.owners')}</h2>
    {#if skill.heroes.length}
      <div class="flex flex-wrap gap-2">
        {#each skill.heroes as hero}
          {@const heroName = displayName(hero, locale)}
          <a href={hero.path} class="panel-flat flex items-center gap-2 px-3 py-2 text-xs text-foam-200 transition-colors hover:border-brass-500/40 hover:text-foam-100">
            <span class="grid h-6 w-6 place-items-center rounded bg-crimson-500/10 text-[10px] text-crimson-300">{(heroName.text ?? '?').slice(0, 1)}</span>
            {heroName.text ?? `Hero #${hero.id}`}
          </a>
        {/each}
      </div>
    {:else}
      <EmptyState icon="users" title={t(locale, 'skills.noOwners')} />
    {/if}
  </section>

  <section id="source" class="detail-section">
    <JsonBlock value={skill.raw} {locale} label={`Skill #${skill.id} · raw JSON`} />
  </section>

  {#snippet aside()}
    <Provenance entity={skill} {locale} />
    <section class="panel-flat p-3 text-xs text-foam-400">
      <h3 class="mb-2 font-mono text-2xs font-semibold uppercase tracking-wider text-foam-500">{t(locale, 'skills.icon')}</h3>
      <p class="font-mono text-xs text-foam-300">{skill.icon ?? '—'}</p>
      <p class="mt-1 font-mono text-2xs text-foam-500">{skill.icon2 ?? ''}</p>
    </section>
  {/snippet}
</EntityDetailLayout>
