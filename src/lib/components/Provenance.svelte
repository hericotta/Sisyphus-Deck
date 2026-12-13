<script lang="ts">
  import { onMount } from 'svelte';
  import { t, type Locale } from '#lib/i18n';
  import { translationSourceLabel } from '#lib/format';
  import Icon from './Icon.svelte';

  let { entity, locale }: { entity: any; locale: Locale } = $props();
  let provenance = $derived(entity?.provenance ?? {});
  let table = $derived(provenance.sourceTable ?? null);
  let rawTableHref = $derived(table ? `/database/${encodeURIComponent(table)}` : null);
  let sourceId = $derived(
    [table, provenance.originalId]
      .filter((value) => value !== null && value !== undefined && value !== '')
      .join(' #')
  );
  let translationSources = $derived(
    [...new Set([
      entity?.name?.viSource,
      entity?.names?.viSource,
      entity?.description?.viSource,
      entity?.titleValue?.viSource,
      entity?.textValue?.viSource
    ].filter(Boolean))]
  );

  let open = $state(true);
  let copied = $state(false);

  onMount(() => {
    const query = matchMedia('(min-width: 1024px)');
    open = query.matches;
    const onChange = () => (open = query.matches);
    query.addEventListener('change', onChange);
    return () => query.removeEventListener('change', onChange);
  });

  async function copySourceId() {
    try {
      await navigator.clipboard.writeText(sourceId);
      copied = true;
      setTimeout(() => (copied = false), 1200);
    } catch {
      copied = false;
    }
  }
</script>

<details
  class="group panel-flat text-xs text-foam-400"
  open={open}
  ontoggle={(event) => (open = event.currentTarget.open)}
>
  <summary class="flex cursor-pointer items-center gap-2 px-3 py-2 text-foam-300">
    <Icon name="git" size={14} />
    <span class="font-medium uppercase tracking-wider">{t(locale, 'common.provenance')}</span>
    <Icon name="chevron-down" size={12} className="ml-auto text-foam-500 transition-transform group-open:rotate-180" />
  </summary>

  <div class="border-t border-hull-600/40 p-3">
    <span class="sr-only" aria-live="polite">{copied ? t(locale, 'common.copied') : ''}</span>
    {#if sourceId}
      <div class="mb-2 flex items-center gap-2">
        <span class="truncate font-mono text-2xs text-foam-300">{sourceId}</span>
        <button
          type="button"
          class="ml-auto rounded border border-hull-600 bg-hull-800 p-1.5 text-foam-400 transition-colors hover:text-foam-100"
          aria-label={t(locale, 'detail.copySourceId')}
          title={t(locale, 'detail.copySourceId')}
          onclick={copySourceId}
        >
          <Icon name={copied ? 'check' : 'hash'} size={11} />
        </button>
      </div>
    {/if}
    <dl class="grid gap-x-4 gap-y-1 sm:grid-cols-2">
      <div class="flex justify-between gap-2 border-b border-hull-600/40 py-1">
        <dt>{t(locale, 'common.file')}</dt>
        <dd class="truncate text-right font-mono text-2xs text-foam-300">{provenance.sourceFile ?? '—'}</dd>
      </div>
      <div class="flex justify-between gap-2 border-b border-hull-600/40 py-1">
        <dt>{t(locale, 'common.table')}</dt>
        <dd class="font-mono text-foam-300">{table ?? '—'}</dd>
      </div>
      <div class="flex justify-between gap-2 border-b border-hull-600/40 py-1">
        <dt>{t(locale, 'common.originalId')}</dt>
        <dd class="font-mono text-foam-300">{provenance.originalId ?? '—'}</dd>
      </div>
      <div class="flex justify-between gap-2 border-b border-hull-600/40 py-1">
        <dt>{t(locale, 'common.row')}</dt>
        <dd class="font-mono text-foam-300">{provenance.row !== undefined ? provenance.row + 1 : '—'}</dd>
      </div>
    </dl>

    {#if translationSources.length}
      <div class="mt-2 border-t border-hull-600/40 pt-2">
        <p class="mb-1 font-mono text-2xs uppercase tracking-wider text-foam-500">{t(locale, 'admin.translation')}</p>
        <div class="flex flex-wrap gap-1">
          {#each translationSources as source}
            <span class="chip text-[9px]">{translationSourceLabel(locale, source)}</span>
          {/each}
        </div>
      </div>
    {/if}

    {#if rawTableHref}
      <a href={rawTableHref} class="mt-2 inline-flex items-center gap-1 text-2xs text-brass-400 transition-colors hover:text-brass-300">
        <Icon name="table" size={11} />
        {t(locale, 'common.viewRawTable')}
      </a>
    {/if}
  </div>
</details>
