<script lang="ts">
  import { t, tf, type Locale } from '#lib/i18n';
  import { display, formatPermilleAsPercent, levelText } from '#lib/format';
  import { skillText } from '#lib/skill-scaling';
  import { ATTRIBUTE_FIELDS, formatAttributeField } from '#lib/attribute-registry';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import Portrait from '#lib/components/Portrait.svelte';
  import RoleIcon from '#lib/components/RoleIcon.svelte';
  import SectionNav from '#lib/components/SectionNav.svelte';
  import RubyText from '#lib/components/RubyText.svelte';
  import { r2Src } from '#lib/assets';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  const text = (value: any) => display(value, locale).text;
  let title = $derived(t(locale, 'nav.compare'));

  let chosen = $derived(new Set<number>(data.ids));
  const href = (ids: number[], level: number) => (ids.length ? `?ids=${ids.join(',')}&level=${level}` : '?');
  function toggleHref(id: number) {
    const next = chosen.has(id) ? data.ids.filter((other: number) => other !== id) : [...data.ids, id];
    return href(next, data.level);
  }
  let full = $derived(data.ids.length >= data.max);

  // Narrows the characters to choose from; those already chosen stay in view.
  let role = $state('');
  let roles = $derived([...new Map<string, any>(data.heroes.filter((hero: any) => hero.role).map((hero: any) => [hero.role.key, hero.role])).values()].sort((a, b) => a.id - b.id));
  let offered = $derived(data.heroes.filter((hero: any) => !role || hero.role?.key === role || chosen.has(hero.id)));

  const SKILLS = [
    { kind: 'normal', label: 'characters.normalAttack' },
    { kind: 'skill', label: 'characters.skill' },
    { kind: 'ultimate', label: 'characters.ultimate' }
  ] as const;
  let skillRows = $derived(SKILLS.filter(({ kind }) => data.compared.some((hero: any) => hero.skills[kind])));
  let skillLevels = $derived(Math.max(0, ...skillRows.flatMap(({ kind }) => data.compared.map((hero: any) => hero.skills[kind]?.levels.length ?? 0))));
  let skillLevel = $state(1);
  const levelOf = (skill: any) => skill.levels.find((row: any) => row.level === skillLevel);
  const ratesOf = (skill: any) =>
    ([['characters.mainRate', 'skillRateMil'], ['characters.secondaryRate', 'skillRate2Mil']] as const)
      .map(([label, field]) => ({ label, value: levelOf(skill)?.[field] ?? null }))
      .filter((rate) => rate.value !== null);

  let navItems = $derived([
    { id: 'compare-pick', label: t(locale, 'cmp.pick'), count: data.compared.length || null },
    { id: 'compare-stats', label: t(locale, 'cmp.stats') },
    ...(skillRows.length ? [{ id: 'compare-skills', label: t(locale, 'characters.skills') }] : [])
  ]);
  let planHref = $derived(`/planner?add=${data.compared.filter((hero: any) => hero.planned).map((hero: any) => `hero:${hero.id}`).join(',')}`);

  // Level choices: every 10 levels plus the cap, and the current one.
  let levelOptions = $derived(
    [...new Set([1, ...Array.from({ length: Math.floor(data.maxLevel / 10) }, (_, i) => (i + 1) * 10), data.maxLevel, data.level])]
      .filter((value) => value >= 1 && value <= data.maxLevel)
      .sort((a, b) => a - b)
  );

  // Rows in the attribute registry's order, only stats some compared character has.
  const FIELD_ORDER = Object.keys(ATTRIBUTE_FIELDS).filter((field) => field.startsWith('AttrType'));
  let rows = $derived(
    FIELD_ORDER.map((field) => {
      const cells = data.compared.map((hero: any) => {
        const base = hero.base[field] ?? 0;
        const bonus = hero.bonus[field] ?? 0;
        return { total: base + bonus, bonus };
      });
      const best = Math.max(...cells.map((cell: any) => cell.total));
      // Highlight only where the values differ.
      const differs = cells.some((cell: any) => cell.total !== best);
      return { field, max: best, label: formatAttributeField(field, 0, locale).label, cells, best: differs ? best : null };
    }).filter((row) => row.cells.some((cell: any) => cell.total !== 0))
  );
  const fmt = (field: string, value: number) => formatAttributeField(field, value, locale).value;
</script>

<svelte:head><title>{title} · {t(locale, 'site.title')}</title></svelte:head>

<PageHeader domain="crew" microLabel={t(locale, 'domain.crew.micro')} {title} description={t(locale, 'cmp.subtitle')} />

<SectionNav items={navItems} label={t(locale, 'common.onThisPage')} />

<div class="space-y-6">
  <section id="compare-pick" class="anchor-target" aria-labelledby="cmp-pick">
    <h2 id="cmp-pick" class="section-title mb-1">{t(locale, 'cmp.pick')}</h2>
    <p class="mb-3 text-xs text-foam-400">{tf(locale, 'cmp.pickDesc', { n: data.max })}</p>
    <div class="chip-row mb-3" role="radiogroup" aria-label={t(locale, 'characters.role')}>
      <label class="chip-option"><input type="radio" name="role" value="" bind:group={role} /><span>{t(locale, 'common.all')}</span></label>
      {#each roles as option (option.key)}
        <label class="chip-option"><input type="radio" name="role" value={option.key} bind:group={role} /><span><RoleIcon role={option.key} className="mr-1.5" /><RubyText text={text(option.name)} /></span></label>
      {/each}
    </div>
    <ul class="grid grid-cols-4 gap-1.5 sm:grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] sm:gap-2">
      {#each offered as hero (hero.id)}
        {@const on = chosen.has(hero.id)}
        {@const disabled = !on && full}
        <li>
          <a
            href={disabled ? undefined : toggleHref(hero.id)}
            aria-current={on ? 'true' : undefined}
            aria-disabled={disabled || undefined}
            data-sveltekit-preload-code={disabled ? 'false' : undefined}
            data-sveltekit-noscroll
            class="pick-tile h-full w-full px-1 py-2 text-center sm:px-2 {disabled ? 'pointer-events-none opacity-40' : ''}"
          >
            <span class="relative inline-grid overflow-hidden rounded-md">
              <Portrait src={hero.image} size={56} rarity={hero.rare} />
              {#if on}<span class="absolute inset-0 grid place-items-center bg-hull-950/50 text-foam-100"><Icon name="check" size={18} /></span>{/if}
            </span>
            <span class="line-clamp-1 text-xs text-foam-100"><RubyText text={text(hero.name)} /></span>
          </a>
        </li>
      {/each}
    </ul>
  </section>

  <section id="compare-stats" class="anchor-target" aria-labelledby="cmp-table">
    <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
      <h2 id="cmp-table" class="section-title grow">{t(locale, 'cmp.stats')}</h2>
      {#if data.compared.length}
        <form method="GET" class="flex items-center gap-2 text-sm" data-sveltekit-noscroll>
          <input type="hidden" name="ids" value={data.ids.join(',')} />
          <label for="cmp-level" class="text-foam-400">{t(locale, 'common.level')}</label>
          <select id="cmp-level" name="level" class="select" onchange={(event) => (event.currentTarget.form as HTMLFormElement).requestSubmit()}>
            {#each levelOptions as value (value)}<option {value} selected={value === data.level}>{levelText(value, locale)}</option>{/each}
          </select>
          <noscript><button type="submit" class="btn btn-ghost h-8 text-xs">OK</button></noscript>
        </form>
      {/if}
    </div>
    {#if !data.compared.length}
      <p class="panel p-4 text-sm text-foam-400">{t(locale, 'cmp.empty')}</p>
    {:else}
      <div class="panel overflow-x-auto p-0">
        <table
          class="w-full min-w-[calc(6rem+var(--n)*5.75rem)] table-fixed text-sm sm:min-w-[calc(10rem+var(--n)*7.5rem)]"
          style:--n={data.compared.length}
        >
          <thead>
            <tr class="border-b border-hull-600/60 align-bottom">
              <th class="sticky left-0 w-24 bg-hull-900/95 p-2 text-left sm:p-3 text-2xs uppercase tracking-wide text-foam-500 sm:w-40">{levelText(data.level, locale)}</th>
              {#each data.compared as hero (hero.id)}
                <th class="p-2 text-left align-top font-normal sm:p-3">
                  <a href={hero.path} class="flex items-center gap-2.5 font-display underline-offset-4 hover:underline max-sm:flex-col max-sm:items-start max-sm:gap-1.5">
                    <Portrait src={hero.image} size={44} rarity={hero.rare} />
                    <span class="hero-name title-crimson"><RubyText text={text(hero.name)} /></span>
                  </a>
                  <span class="mt-1 block text-2xs text-foam-400"><RubyText text={[text(hero.role), text(hero.formation), text(hero.damage)].filter(Boolean).join(' · ')} /></span>
                </th>
              {/each}
            </tr>
          </thead>
          <tbody>
            {#each rows as row (row.field)}
              <tr class="border-b border-hull-700/50 last:border-0">
                <th scope="row" class="sticky left-0 bg-hull-900/95 p-2 text-left sm:p-3 font-normal text-foam-300">{row.label}</th>
                {#each row.cells as cell, index (index)}
                  <td class="p-2 sm:p-3 tabular-nums {cell.total === row.best ? 'font-semibold text-brass-200' : 'text-foam-100'}">
                    {fmt(row.field, cell.total)}
                    {#if cell.bonus}<span class="ml-1 text-2xs font-normal text-foam-500">(+{fmt(row.field, cell.bonus)})</span>{/if}
                    {#if row.best !== null}
                      <span class="stat-rail mt-1.5 {cell.total === row.best ? 'text-brass-300' : 'text-foam-500'}" aria-hidden="true"><span class="stat-bar" style="width: {(100 * cell.total) / row.max}%"></span></span>
                    {/if}
                  </td>
                {/each}
              </tr>
            {/each}
            <tr>
              <th scope="row" class="sticky left-0 bg-hull-900/95 p-2 text-left sm:p-3 font-normal text-foam-300">{t(locale, 'cmp.breaks')}</th>
              {#each data.compared as hero (hero.id)}<td class="p-2 tabular-nums text-foam-100 sm:p-3">{hero.breakLevel ?? '—'}</td>{/each}
            </tr>
          </tbody>
        </table>
      </div>
      <p class="mt-2 text-xs text-foam-500"><RubyText text={t(locale, 'cmp.note')} /></p>
      <a href={planHref} class="btn mt-3 h-9"><Icon name="clipboard-check" size={14} />{t(locale, 'planner.addToPlan')}</a>
    {/if}
  </section>

  {#if skillRows.length}
    <section id="compare-skills" aria-labelledby="cmp-skills" class="anchor-target space-y-4">
      <div>
        <div class="mb-1 flex flex-wrap items-center justify-between gap-2">
          <h2 id="cmp-skills" class="section-title grow">{t(locale, 'characters.skills')}</h2>
          {#if skillLevels > 1}
            <label class="flex items-center gap-2 text-sm text-foam-400">
              {t(locale, 'characters.skillLevel')}
              <select class="select" bind:value={skillLevel}>
                {#each { length: skillLevels }, i}<option value={i + 1}>{i + 1}</option>{/each}
              </select>
            </label>
          {/if}
        </div>
        <p class="text-xs text-foam-400">{t(locale, 'cmp.skillNote')}</p>
      </div>
      {#each skillRows as row (row.kind)}
        <div>
          <h3 class="mb-2 text-sm font-semibold text-brass-300"><RubyText text={t(locale, row.label)} /></h3>
          <ul class="skill-row">
            {#each data.compared as hero (hero.id)}
              {@const skill = hero.skills[row.kind]}
              <li class="tile">
                <p class="flex items-center gap-2 text-xs text-foam-400"><Portrait src={hero.image} size={24} rarity={hero.rare} /><RubyText text={text(hero.name)} /></p>
                {#if skill}
                  <p class="mt-2 flex items-center gap-2 text-sm font-semibold text-foam-100">
                    {#if r2Src(skill.iconSrc)}<img src={r2Src(skill.iconSrc)} alt="" width="32" height="32" loading="lazy" decoding="async" class="h-8 w-8 shrink-0 rounded object-contain" />{/if}
                    <RubyText text={text(skill.name) ?? '—'} />
                  </p>
                  {#if skill.cooldown || skill.energy}
                    <p class="mt-1 text-2xs text-foam-400">{[skill.cooldown && tf(locale, 'characters.cooldown', { n: skill.cooldown }), skill.energy && tf(locale, 'characters.energy', { n: skill.energy })].filter(Boolean).join(' · ')}</p>
                  {/if}
                  {#if ratesOf(skill).length}
                    <p class="mt-1.5 flex flex-wrap gap-1.5 text-2xs">{#each ratesOf(skill) as rate (rate.label)}<span class="chip tabular-nums"><RubyText text={t(locale, rate.label)} /> <strong class="font-semibold text-foam-50">{formatPermilleAsPercent(rate.value, locale)}</strong></span>{/each}</p>
                  {/if}
                  <p class="mt-1.5 whitespace-pre-line text-[0.8125rem] leading-[1.55] text-foam-300">{#each skillText(text(skill.description) ?? '—', skill.values, levelOf(skill), locale) as part}{#if part.scaled}<strong class="skill-number">{part.text}</strong>{:else}<RubyText text={part.text} />{/if}{/each}</p>
                {:else}<p class="mt-2 text-sm text-foam-500">—</p>{/if}
              </li>
            {/each}
          </ul>
        </div>
      {/each}
    </section>
  {/if}
</div>

<style>
  /* The red of the big names is too dark for a name of this size. */
  .hero-name {
    --title-from: var(--color-crimson-300);
  }
  /* The look of a progress bar (thin rail, slanted end, node at the tip) in the colour of the value. */
  .stat-rail {
    display: block;
    height: 5px;
    background: linear-gradient(color-mix(in oklab, var(--color-hull-500) 75%, transparent) 0 0) 0 50% / 100% 2px no-repeat;
  }
  .stat-bar {
    display: block;
    height: 100%;
    background:
      radial-gradient(circle at calc(100% - 2.5px) 50%, currentColor 2.1px, transparent 2.6px),
      linear-gradient(125deg, currentColor calc(100% - 9px), transparent calc(100% - 8.5px));
  }
  @media (forced-colors: active) {
    .stat-rail {
      border-bottom: 1px solid CanvasText;
    }
    .stat-bar {
      background: CanvasText;
      forced-color-adjust: none;
    }
  }
  .skill-row {
    display: grid;
    gap: 0.5rem;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 14rem), 1fr));
  }
</style>
