<script lang="ts">
  import { t, tf, type Locale } from '#lib/i18n';
  import { display, formatNumber, rarityStyle } from '#lib/format';
  import { cardSrc } from '#lib/assets';
  import { ATTRIBUTE_FIELDS, formatAttributeField } from '#lib/attribute-registry';
  import PageHeader from '#lib/components/PageHeader.svelte';
  import Icon from '#lib/components/Icon.svelte';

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
      return { field, label: formatAttributeField(field, 0, locale).label, cells, best: differs ? best : null };
    }).filter((row) => row.cells.some((cell: any) => cell.total !== 0))
  );
  const fmt = (field: string, value: number) => formatAttributeField(field, value, locale).value;
</script>

<svelte:head><title>{title} · {t(locale, 'site.title')}</title></svelte:head>

<PageHeader domain="crew" microLabel={t(locale, 'domain.crew.micro')} {title} description={t(locale, 'cmp.subtitle')} />

<div class="space-y-6">
  <section aria-labelledby="cmp-pick">
    <h2 id="cmp-pick" class="section-title mb-1">{t(locale, 'cmp.pick')}</h2>
    <p class="mb-3 text-xs text-foam-400">{tf(locale, 'cmp.pickDesc', { n: data.max })}</p>
    <ul class="grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] gap-2">
      {#each data.heroes as hero (hero.id)}
        {@const src = cardSrc(hero.card)}
        {@const on = chosen.has(hero.id)}
        {@const disabled = !on && full}
        <li>
          <a
            href={disabled ? undefined : toggleHref(hero.id)}
            aria-current={on ? 'true' : undefined}
            aria-disabled={disabled || undefined}
            data-sveltekit-noscroll
            class="flex w-full flex-col items-center gap-1 rounded-lg border p-2 text-center transition {on ? 'border-brass-400 bg-brass-500/15' : 'border-hull-600/60 bg-hull-900/40 hover:border-hull-500'} {disabled ? 'pointer-events-none opacity-40' : ''}"
          >
            <span class="relative grid h-12 w-12 place-items-center overflow-hidden rounded-full border border-hull-600/70 bg-hull-900/60 text-foam-500" style={rarityStyle(hero.rare)}>
              {#if src}<img {src} alt="" loading="lazy" class="h-full w-full object-cover object-top" />{:else}<Icon name="users" size={16} />{/if}
              {#if on}<span class="absolute inset-0 grid place-items-center bg-hull-950/50 text-brass-200"><Icon name="check" size={18} /></span>{/if}
            </span>
            <span class="line-clamp-1 text-xs text-foam-100">{text(hero.name)}</span>
          </a>
        </li>
      {/each}
    </ul>
  </section>

  <section aria-labelledby="cmp-table">
    <div class="mb-3 flex flex-wrap items-center justify-between gap-2">
      <h2 id="cmp-table" class="section-title">{t(locale, 'cmp.stats')}</h2>
      {#if data.compared.length}
        <form method="GET" class="flex items-center gap-2 text-sm" data-sveltekit-noscroll>
          <input type="hidden" name="ids" value={data.ids.join(',')} />
          <label for="cmp-level" class="text-foam-400">{t(locale, 'common.level')}</label>
          <select id="cmp-level" name="level" class="rounded-md border border-hull-600/70 bg-hull-900/60 px-2 py-1 text-foam-100" onchange={(event) => (event.currentTarget.form as HTMLFormElement).requestSubmit()}>
            {#each levelOptions as value (value)}<option {value} selected={value === data.level}>Lv.{value}</option>{/each}
          </select>
          <noscript><button type="submit" class="btn-ghost text-xs">OK</button></noscript>
        </form>
      {/if}
    </div>
    {#if !data.compared.length}
      <p class="panel p-4 text-sm text-foam-400">{t(locale, 'cmp.empty')}</p>
    {:else}
      <div class="panel overflow-x-auto p-0">
        <table class="w-full text-sm" style="min-width: {10 + data.compared.length * 8}rem">
          <thead>
            <tr class="border-b border-hull-600/60 align-bottom">
              <th class="sticky left-0 bg-hull-900/95 p-3 text-left text-2xs uppercase tracking-wide text-foam-500">Lv.{data.level}</th>
              {#each data.compared as hero (hero.id)}
                <th class="p-3 text-left font-normal">
                  <a href={hero.path} class="block font-semibold text-foam-100 hover:text-brass-300" style={rarityStyle(hero.rare)}>{text(hero.name)}</a>
                  <span class="mt-0.5 block text-2xs text-foam-400">{[text(hero.role), text(hero.formation), text(hero.damage)].filter(Boolean).join(' · ')}</span>
                </th>
              {/each}
            </tr>
          </thead>
          <tbody>
            {#each rows as row (row.field)}
              <tr class="border-b border-hull-700/50 last:border-0">
                <th scope="row" class="sticky left-0 bg-hull-900/95 p-3 text-left font-normal text-foam-300">{row.label}</th>
                {#each row.cells as cell, index (index)}
                  <td class="p-3 tabular-nums {cell.total === row.best ? 'font-semibold text-brass-200' : 'text-foam-100'}">
                    {fmt(row.field, cell.total)}
                    {#if cell.bonus}<span class="ml-1 text-2xs font-normal text-foam-500">(+{fmt(row.field, cell.bonus)})</span>{/if}
                  </td>
                {/each}
              </tr>
            {/each}
            <tr>
              <th scope="row" class="sticky left-0 bg-hull-900/95 p-3 text-left font-normal text-foam-300">{t(locale, 'cmp.breaks')}</th>
              {#each data.compared as hero (hero.id)}<td class="p-3 tabular-nums text-foam-100">{hero.breakLevel ?? '—'}</td>{/each}
            </tr>
          </tbody>
        </table>
      </div>
      <p class="mt-2 text-xs text-foam-500">{t(locale, 'cmp.note')}</p>
    {/if}
  </section>
</div>
