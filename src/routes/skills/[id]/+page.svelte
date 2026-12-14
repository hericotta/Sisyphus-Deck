<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import { display, displayName } from '#lib/format';
  import EntityDetailLayout from '#lib/components/EntityDetailLayout.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import { skillTypeLabel } from '#lib/enum-display';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let skill = $derived(data.skill);
  let name = $derived(displayName(skill, locale));
  let description = $derived(display(skill.description, locale));

  let tabs = $derived([
    { id: 'overview', label: t(locale, 'detail.tab.overview') },
    { id: 'owners', label: t(locale, 'skills.owners'), count: skill.heroes.length }
  ]);
</script>

<svelte:head><title>{name.text ?? t(locale, 'skills.title')} · {t(locale, 'skills.title')}</title></svelte:head>

<EntityDetailLayout
  archetype="collectible"
  domain="crew"
  eyebrow={t(locale, 'skills.title')}
  title={name.text ?? t(locale, 'skills.title')}
  {locale}
  {tabs}
>
  {#snippet chips()}
    {#if skill.isUltimate}<span class="chip chip-ember">{t(locale, 'skills.ultimate')}</span>{/if}
    {#if skill.type !== null && skill.type !== undefined}<span class="chip">{skillTypeLabel(locale, skill.type)}</span>{/if}
    {#if skill.cd}<span class="chip">{t(locale, 'enemies.cooldown')} {skill.cd}</span>{/if}
  {/snippet}

  <section id="overview" class="detail-section panel p-4 sm:p-5">
    <h2 class="section-title mb-2">{t(locale, 'detail.tab.overview')}</h2>
    <p class="whitespace-pre-wrap text-sm leading-6 text-foam-300">
      {#if description.text}
        {description.text}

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
            {heroName.text ?? t(locale, 'characters.title')}
          </a>
        {/each}
      </div>
    {:else}
      <EmptyState icon="users" title={t(locale, 'skills.noOwners')} />
    {/if}
  </section>

</EntityDetailLayout>
