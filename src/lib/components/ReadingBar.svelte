<script lang="ts">
  import { onMount } from 'svelte';
  import { t, tf, type Locale, type TranslationKey } from '#lib/i18n';
  import { display } from '#lib/format';
  import { nextToRead, reading } from '#lib/reading.svelte';

  // How much of the story this browser has read, and a button that goes on from there. The
  // server renders it for a new reader; the size is the same for everyone.
  let { scripts, locale }: { scripts: { path: string; title: any; stageIndex?: string | null }[]; locale: Locale } = $props();

  onMount(() => reading.load());

  let paths = $derived(scripts.map((script) => script.path));
  let done = $derived(paths.filter((path) => reading.read.has(path)).length);
  let next = $derived(scripts.find((script) => script.path === (nextToRead(paths, reading.read, reading.last) ?? paths[0])));
  let action = $derived<TranslationKey>(done === scripts.length ? 'story.readAgain' : done || reading.last ? 'story.readOn' : 'story.readStart');
</script>

{#if next}
  <div class="panel-flat mt-4 flex flex-wrap items-center gap-x-4 gap-y-3 p-3 sm:px-4">
    <div class="min-w-0 flex-1 basis-56">
      <p class="flex items-baseline gap-2 text-xs text-foam-400">
        {tf(locale, 'story.readCount', { n: done, total: scripts.length })}
        <button type="button" class="link-muted text-2xs {done || reading.last ? '' : 'invisible'}" onclick={() => reading.clear()}>{t(locale, 'story.readClear')}</button>
      </p>
      <p class="mt-0.5 truncate text-sm font-medium text-foam-100">{next.stageIndex ? `${next.stageIndex} · ` : ''}{display(next.title, locale).text}</p>
      <progress class="reading-progress" max={scripts.length} value={done} aria-label={tf(locale, 'story.readCount', { n: done, total: scripts.length })}></progress>
    </div>
    <a href={next.path} class="btn btn-primary shrink-0">{t(locale, action)}</a>
  </div>
{/if}

<style>
  .reading-progress {
    display: block;
    width: 100%;
    height: 3px;
    margin-top: 0.5rem;
    appearance: none;
    border: 0;
    border-radius: 2px;
    overflow: hidden;
    background: color-mix(in oklab, var(--color-hull-600) 70%, transparent);
  }
  .reading-progress::-webkit-progress-bar {
    background: transparent;
  }
  .reading-progress::-webkit-progress-value {
    background: var(--color-crimson-500);
  }
  .reading-progress::-moz-progress-bar {
    background: var(--color-crimson-500);
  }
</style>
