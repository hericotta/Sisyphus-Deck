<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import { display, displayName } from '#lib/format';
  import { skillTypeLabel } from '#lib/enum-display';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import Pagination from '#lib/components/Pagination.svelte';
  import EmptyState from '#lib/components/EmptyState.svelte';
  import EntityCard from '#lib/components/EntityCard.svelte';
  import EntityGrid from '#lib/components/EntityGrid.svelte';
  import FilterBar from '#lib/components/FilterBar.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);

  function cardMeta(skill: any): { label: string; tone?: 'default' | 'gold' }[] {
    const meta: { label: string; tone?: 'default' | 'gold' }[] = [
      { label: skillTypeLabel(locale, skill.type), tone: skill.isUltimate ? 'gold' : 'default' },
      { label: skill.cd ? `${t(locale, 'skills.cooldown')} ${skill.cd}s` : '' }
    ];
    return meta.filter((entry) => entry.label);
  }
</script>

<svelte:head><title>{t(locale, 'skills.title')} · {t(locale, 'site.title')}</title></svelte:head>

<PageHeader
  domain="crew"
  microLabel={t(locale, 'domain.crew.micro')}
  title={t(locale, 'skills.title')}
  description={t(locale, 'skills.desc')}
/>

<FilterBar
  {locale}
  collapsible
  submitLabel={t(locale, 'common.apply')}
  resetLabel={t(locale, 'common.reset')}
  resetHref="/skills"
>
  <label class="min-w-[200px] flex-1">
    <span class="mb-1 block text-xs font-medium text-foam-400">{t(locale, 'common.search')}</span>
    <input class="input" name="q" value={data.filters.q} placeholder={t(locale, 'skills.search')} />
  </label>
  <fieldset class="chip-group">
    <legend>{t(locale, 'common.type')}</legend>
    <div class="chip-row">
      <label class="chip-option"><input type="radio" name="type" value="" checked={!data.filters.type} /><span>{t(locale, 'common.all')}</span></label>
      {#each data.facets.types as type}<label class="chip-option"><input type="radio" name="type" value={type} checked={type === data.filters.type} /><span>{skillTypeLabel(locale, type)}</span></label>{/each}
    </div>
  </fieldset>
  <fieldset class="chip-group">
    <legend>{t(locale, 'common.kind')}</legend>
    <div class="chip-row">
      <label class="chip-option"><input type="radio" name="ultimate" value="" checked={!data.filters.ultimate} /><span>{t(locale, 'common.all')}</span></label>
      <label class="chip-option"><input type="radio" name="ultimate" value="false" checked={data.filters.ultimate === 'false'} /><span>{t(locale, 'skills.normal')}</span></label>
      <label class="chip-option"><input type="radio" name="ultimate" value="true" checked={data.filters.ultimate === 'true'} /><span>{t(locale, 'skills.ultimate')}</span></label>
    </div>
  </fieldset>
  <fieldset class="chip-group">
    <legend>{t(locale, 'common.sort')}</legend>
    <div class="chip-row">
      <label class="chip-option"><input type="radio" name="sort" value="id" checked={data.filters.sort === 'id'} /><span>{t(locale, 'skills.sort.id')}</span></label>
      <label class="chip-option"><input type="radio" name="sort" value="name" checked={data.filters.sort === 'name'} /><span>{t(locale, 'skills.sort.name')}</span></label>
    </div>
  </fieldset>
</FilterBar>

{#if data.items.length}
  <EntityGrid>
    {#each data.items as skill (skill.id)}
      {@const name = displayName(skill, locale)}
      {@const summary = display(skill.description, locale)}
      {@const fallbackName = `${t(locale, 'skills.title')} #${skill.id}`}
      <EntityCard
        href={skill.path}
        title={name.text ?? fallbackName}
        summary={summary.text ?? ''}
        imageAlt={name.text ?? fallbackName}
        category="skill"
        iconSrc={skill.iconSrc}
        meta={cardMeta(skill)}
      />
    {/each}
  </EntityGrid>
  <Pagination page={data.page} totalPages={data.totalPages} baseUrl={data.baseUrl} {locale} />
{:else}
  <EmptyState icon="sparkles" title={t(locale, 'common.noMatch')} />
{/if}
