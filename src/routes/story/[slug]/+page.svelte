<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import { display, storyKindLabel, translationSourceLabel } from '#lib/format';
  import EntityDetailLayout from '#lib/components/EntityDetailLayout.svelte';
  import Provenance from '#lib/components/Provenance.svelte';
  import JsonBlock from '#lib/components/JsonBlock.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import DetailHeader from '#lib/components/DetailHeader.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let entry = $derived(data.entry);
  let title = $derived(display(entry.titleValue, locale));
  let body = $derived(display(entry.textValue, locale));
  let hasVi = $derived(Boolean(entry.titleValue?.vi || entry.textValue?.vi || entry.lines.some((line: any) => line.textValue?.vi)));
  let hasEn = $derived(Boolean(entry.titleValue?.en || entry.textValue?.en || entry.lines.some((line: any) => line.textValue?.en)));

  let tabs = $derived([
    { id: 'text', label: t(locale, 'detail.tab.story') },
    { id: 'lines', label: t(locale, 'story.lines'), count: entry.lines.length },
    { id: 'heroes', label: t(locale, 'story.heroes'), count: entry.heroes.length },
    { id: 'source', label: t(locale, 'detail.tab.source') }
  ]);

  function heroFor(line: any): any {
    if (line.heroId === undefined || line.heroId === null) return null;
    return entry.heroes.find((hero: any) => String(hero.id) === String(line.heroId)) ?? null;
  }
</script>

<svelte:head><title>{title.text ?? `Story #${entry.id}`} · {t(locale, 'story.title')}</title></svelte:head>

<EntityDetailLayout
  archetype="document"
  domain="comms"
  eyebrow={storyKindLabel(locale, entry.kind)}
  title={title.text ?? `Story #${entry.id}`}
  subtitle={`ID ${entry.id}`}
  {locale}
  {tabs}
>
  {#snippet chips()}
    {#if entry.subtitle}<span class="chip font-mono">{entry.subtitle}</span>{/if}
    {#if title.fallback}<span class="chip chip-missing">{t(locale, 'common.original')}</span>{/if}
    {#if hasVi}
      <span class="chip chip-jade" title={translationSourceLabel(locale, entry.titleValue?.viSource ?? entry.textValue?.viSource)}>VI</span>
    {:else}
      <span class="chip chip-missing">{t(locale, 'common.missingVi')}</span>
    {/if}
    {#if hasEn}
      <span class="chip chip-jade" title={translationSourceLabel(locale, entry.titleValue?.enSource ?? entry.textValue?.enSource)}>EN</span>
    {:else}
      <span class="chip chip-missing">{t(locale, 'common.missingEn')}</span>
    {/if}
  {/snippet}

  <section id="text" class="detail-section space-y-4">
    {#if entry.section}<p class="font-mono text-2xs uppercase tracking-wider text-foam-500">{entry.section}</p>{/if}
    {#if body.text}
      <div class="surface-light rounded-md border p-5">
        <h2 class="section-title mb-3">{t(locale, 'common.description')}</h2>
        <div class="prose-data whitespace-pre-wrap text-sm leading-[var(--leading-lore)]">
          {body.text}
          {#if body.fallback}<span class="ml-1 text-[9px] text-hull-500">ZH</span>{/if}
        </div>
      </div>
    {:else}
      <p class="text-xs text-foam-500">{t(locale, 'common.noData')}</p>
    {/if}
  </section>

  {#if entry.lines.length}
    <section id="lines" class="detail-section">
      <h2 class="section-title mb-2">{t(locale, 'story.lines')} · {entry.lines.length}</h2>
      <div class="space-y-2">
        {#each entry.lines as line, index (line.id ?? index)}
          {@const hero = heroFor(line)}
          {@const lineText = display(line.textValue, locale)}
          <div class="panel-flat p-3">
            <div class="mb-1 flex flex-wrap items-center gap-2 text-2xs">
              {#if hero}
                <a href={hero.path} class="link-muted">{display(hero.name, locale).text ?? t(locale, 'characters.title')}</a>
              {:else if line.label}
                <span class="text-foam-400">{line.label}</span>
              {/if}
              {#if line.heroId !== undefined}<span class="font-mono text-foam-500">hero {line.heroId}</span>{/if}
              {#if line.offset !== undefined}<span class="text-foam-500">offset {line.offset}</span>{/if}
              {#if line.id !== undefined}<span class="ml-auto font-mono text-foam-500">#{line.id}</span>{/if}
            </div>
            <p class="whitespace-pre-wrap text-sm leading-6 text-foam-200">
              {lineText.text ?? '—'}
              {#if lineText.fallback}<span class="ml-1 text-[9px] text-foam-500">ZH</span>{/if}
            </p>
          </div>
        {/each}
      </div>
    </section>
  {/if}

  {#if entry.heroes.length}
    <section id="heroes" class="detail-section">
      <h2 class="section-title mb-2">{t(locale, 'story.heroes')}</h2>
      <div class="flex flex-wrap gap-2">
        {#each entry.heroes as hero}
          <a href={hero.path} class="panel-flat flex items-center gap-2 px-3 py-2 transition-colors hover:border-brass-500/40">
            <Icon name="users" size={14} />
            <span class="text-xs text-foam-100">{display(hero.name, locale).text ?? t(locale, 'characters.title')}</span>
            <span class="font-mono text-2xs text-foam-500">#{hero.id}</span>
          </a>
        {/each}
      </div>
    </section>
  {/if}

  <section id="source" class="detail-section">
    <JsonBlock value={entry.raw} {locale} label={`${entry.kind} #${entry.id} · raw JSON`} />
  </section>

  {#snippet aside()}
    <Provenance entity={entry} {locale} />
    <section class="panel-flat p-3">
      <h3 class="mb-2 font-mono text-2xs font-semibold uppercase tracking-wider text-foam-500">{t(locale, 'story.sourceComment')}</h3>
      <p class="whitespace-pre-wrap text-xs leading-5 text-foam-400">{entry.comment ?? '—'}</p>
    </section>
    <section class="panel-flat p-3">
      <h3 class="mb-2 font-mono text-2xs font-semibold uppercase tracking-wider text-foam-500">{t(locale, 'common.notes')}</h3>
      <ul class="space-y-2 text-xs leading-5 text-foam-400">
        <li>{t(locale, 'story.localeNote')}</li>
        <li>{t(locale, 'story.translationPriority')}</li>
        <li>{t(locale, 'common.raw')}: <span class="font-mono">{entry.raw?.TitleKey ?? entry.raw?.TextKey ?? entry.raw?.Text ?? '—'}</span></li>
      </ul>
    </section>
  {/snippet}
</EntityDetailLayout>
