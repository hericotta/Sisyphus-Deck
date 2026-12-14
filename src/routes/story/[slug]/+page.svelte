<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import { display, storyKindLabel } from '#lib/format';
  import EntityDetailLayout from '#lib/components/EntityDetailLayout.svelte';
  import Icon from '#lib/components/Icon.svelte';
  import DetailHeader from '#lib/components/DetailHeader.svelte';

  let { data }: { data: any } = $props();
  let locale: Locale = $derived(data.locale);
  let entry = $derived(data.entry);
  let title = $derived(display(entry.titleValue, locale));
  let body = $derived(display(entry.textValue, locale));

  let tabs = $derived([
    { id: 'text', label: t(locale, 'detail.tab.story') },
    { id: 'lines', label: t(locale, 'story.lines'), count: entry.lines.length },
    { id: 'heroes', label: t(locale, 'story.heroes'), count: entry.heroes.length }
  ]);

  function heroFor(line: any): any {
    if (line.heroId === undefined || line.heroId === null) return null;
    return entry.heroes.find((hero: any) => String(hero.id) === String(line.heroId)) ?? null;
  }
</script>

<svelte:head><title>{title.text ?? storyKindLabel(locale, entry.kind)} · {t(locale, 'story.title')}</title></svelte:head>

<EntityDetailLayout
  archetype="document"
  domain="comms"
  eyebrow={storyKindLabel(locale, entry.kind)}
  title={title.text ?? storyKindLabel(locale, entry.kind)}
  {locale}
  {tabs}
>
  {#snippet chips()}
    {#if entry.subtitle}<span class="chip">{entry.subtitle}</span>{/if}
  {/snippet}

  <section id="text" class="detail-section space-y-4">
    {#if entry.section}<p class="text-xs font-medium text-foam-400">{entry.section}</p>{/if}
    {#if body.text}
      <div class="surface-light rounded-md border p-5">
        <h2 class="section-title mb-3">{t(locale, 'common.description')}</h2>
        <div class="prose-data whitespace-pre-wrap text-sm leading-[var(--leading-lore)]">
          {body.text}
        </div>
      </div>
    {:else}
      <p class="text-xs text-foam-500">{t(locale, 'common.noData')}</p>
    {/if}
  </section>

  {#if entry.lines.length}
    <section id="lines" class="detail-section">
      <h2 class="section-title mb-2">{t(locale, 'story.lines')}</h2>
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
            </div>
            <p class="whitespace-pre-wrap text-sm leading-6 text-foam-200">
              {lineText.text ?? '—'}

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
          </a>
        {/each}
      </div>
    </section>
  {/if}

</EntityDetailLayout>
