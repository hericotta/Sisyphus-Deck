<script lang="ts">
  import { page } from '$app/state';
  import { t, type Locale } from '#lib/i18n';
  import { display, displayName, rarityLabel, rarityStyle } from '#lib/format';
  import { buildQuery } from '#lib/pagination';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import Pagination from '#lib/components/Pagination.svelte';
  import NoMatch from '#lib/components/NoMatch.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import RoleIcon from '#lib/components/RoleIcon.svelte';
  import RosterCard from '#lib/components/RosterCard.svelte';
  import EntityGrid from '#lib/components/EntityGrid.svelte';
  import LinkTile from '#lib/components/LinkTile.svelte';
  import FilterBar from '#lib/components/FilterBar.svelte';
  import ActiveFilterChips from '#lib/components/ActiveFilterChips.svelte';
  import RubyText from '#lib/components/RubyText.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let sortLabels = $derived<Record<string, string>>({
    id: t(locale, 'characters.sort.id'),
    name: t(locale, 'characters.sort.name'),
    rarity: t(locale, 'characters.sort.rarity')
  });

  let activeFilters = $derived(
    [
      data.filters.q
        ? { label: t(locale, 'common.search'), value: data.filters.q, href: `${page.url.pathname}${buildQuery(page.url, { q: null, page: null })}` }
        : null,
      data.filters.rarity
        ? { label: t(locale, 'characters.rarity'), value: rarityLabel(data.filters.rarity, locale), href: `${page.url.pathname}${buildQuery(page.url, { rarity: null, page: null })}` }
        : null,
      data.filters.role
        ? { label: t(locale, 'characters.role'), value: display(data.facets.roles.find((o: any) => o.key === data.filters.role)?.name, locale).text ?? data.filters.role, href: `${page.url.pathname}${buildQuery(page.url, { role: null, page: null })}` }
        : null,
      data.filters.formation
        ? { label: t(locale, 'characters.position'), value: display(data.facets.formations.find((o: any) => o.key === data.filters.formation)?.name, locale).text ?? data.filters.formation, href: `${page.url.pathname}${buildQuery(page.url, { formation: null, page: null })}` }
        : null,
      data.filters.damage
        ? { label: t(locale, 'characters.damageType'), value: display(data.facets.damages.find((o: any) => o.key === data.filters.damage)?.name, locale).text ?? data.filters.damage, href: `${page.url.pathname}${buildQuery(page.url, { damage: null, page: null })}` }
        : null,
      data.filters.sort !== 'rarity'
        ? { label: t(locale, 'common.sort'), value: sortLabels[data.filters.sort] ?? data.filters.sort, href: `${page.url.pathname}${buildQuery(page.url, { sort: null, page: null })}` }
        : null
    ].filter((item): item is { label: string; value: string; href: string } => Boolean(item))
  );
</script>

<svelte:head><title>{t(locale, 'characters.title')} · {t(locale, 'site.title')}</title></svelte:head>

<PageHeader
  domain="crew"
  microLabel={t(locale, 'domain.crew.micro')}
  title={t(locale, 'characters.title')}
  description={t(locale, 'characters.desc')}
>
</PageHeader>

<FilterBar
  {locale}
  submitLabel={t(locale, 'common.apply')}
  resetLabel={t(locale, 'common.reset')}
  resetHref="/characters"
>
  <label class="min-w-[min(12.5rem,100%)] flex-1">
    <span class="mb-1 block text-xs font-medium text-foam-400">{t(locale, 'common.search')}</span>
    <input class="input" name="q" value={data.filters.q} placeholder={t(locale, 'characters.search')} />
  </label>
  <fieldset class="chip-group">
    <legend>{t(locale, 'characters.rarity')}</legend>
    <div class="chip-row">
      <label class="chip-option"><input type="radio" name="rarity" value="" checked={!data.filters.rarity} /><span>{t(locale, 'common.all')}</span></label>
      {#each data.facets.rarities as rarity}
        <label class="chip-option"><input type="radio" name="rarity" value={rarity} checked={String(rarity) === data.filters.rarity} /><span class="chip-rarity-text" style={rarityStyle(rarity)}><RubyText text={rarityLabel(rarity, locale)} /></span></label>
      {/each}
    </div>
  </fieldset>
  {#each [{ name: 'role', label: t(locale, 'characters.role'), options: data.facets.roles, value: data.filters.role }, { name: 'formation', label: t(locale, 'characters.position'), options: data.facets.formations, value: data.filters.formation }, { name: 'damage', label: t(locale, 'characters.damageType'), options: data.facets.damages, value: data.filters.damage }] as group (group.name)}
    {#if group.options.length}
      <fieldset class="chip-group">
        <legend>{group.label}</legend>
        <div class="chip-row">
          <label class="chip-option"><input type="radio" name={group.name} value="" checked={!group.value} /><span>{t(locale, 'common.all')}</span></label>
          {#each group.options as option (option.key)}
            <label class="chip-option"><input type="radio" name={group.name} value={option.key} checked={option.key === group.value} /><span>{#if group.name === 'role'}<RoleIcon role={option.key} className="mr-1.5" />{/if}<RubyText text={display(option.name, locale).text} /></span></label>
          {/each}
        </div>
      </fieldset>
    {/if}
  {/each}
  <fieldset class="chip-group">
    <legend>{t(locale, 'common.sort')}</legend>
    <div class="chip-row">
      <label class="chip-option"><input type="radio" name="sort" value="rarity" checked={data.filters.sort === 'rarity'} /><span>{t(locale, 'characters.sort.rarity')}</span></label>
      <label class="chip-option"><input type="radio" name="sort" value="id" checked={data.filters.sort === 'id'} /><span>{t(locale, 'characters.sort.id')}</span></label>
      <label class="chip-option"><input type="radio" name="sort" value="name" checked={data.filters.sort === 'name'} /><span>{t(locale, 'characters.sort.name')}</span></label>
    </div>
  </fieldset>
</FilterBar>

<ActiveFilterChips filters={activeFilters} clearHref="/characters" clearLabel={t(locale, 'common.reset')} {locale} />

{#if data.items.length}
  <EntityGrid columns="roster">
    {#each data.items as character, index (character.id)}
      {@const name = displayName(character, locale)}
      <RosterCard
        href={character.path}
        title={name.text ?? t(locale, 'characters.title')}
        imageSrc={character.imageSrc}
        category="character"
        rarity={character.rareLevel}
        eager={index < 3}
        role={character.role ? { key: character.role.key, label: `${t(locale, 'characters.role')}: ${display(character.role.name, locale).text ?? character.role.key}` } : null}
        formation={character.formation ? { key: character.formation.key, label: `${t(locale, 'characters.position')}: ${display(character.formation.name, locale).text ?? character.formation.key}` } : null}
      />
    {/each}
  </EntityGrid>
  <Pagination page={data.page} totalPages={data.totalPages} baseUrl={data.baseUrl} {locale} />
{:else}
  <NoMatch {locale} icon="users" query={data.filters.q} resetHref="/characters" />
{/if}

{#if data.upcoming?.length}
  <section class="mt-8" aria-labelledby="upcoming-title" data-upcoming-list>
    <h2 id="upcoming-title" class="section-title mb-1">{t(locale, 'upcoming.title')}</h2>
    <p class="mb-3 text-xs text-foam-500">{t(locale, 'upcoming.desc')}</p>
    <EntityGrid>
      {#each data.upcoming as entry (entry.id)}
        <LinkTile
          href={entry.path}
          title={display(entry.name, locale).text ?? `#${entry.id}`}
          subtitle={t(locale, 'upcoming.badge')}
          src={entry.iconSrc}
          icon="users"
          size={60}
        />
      {/each}
    </EntityGrid>
  </section>
{/if}
