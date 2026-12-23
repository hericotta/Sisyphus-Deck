<script lang="ts">
  import RubyText from '#lib/components/RubyText.svelte';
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
      <p class="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-foam-400">
        <span class="digits"><RubyText text={tf(locale, 'story.readCount', { n: done, total: scripts.length })} /></span>
        <button type="button" class="link-muted text-2xs {done || reading.last ? '' : 'invisible max-sm:hidden'}" onclick={() => reading.clear()}>{t(locale, 'story.readClear')}</button>
        <label class="-my-1.5 ml-auto flex cursor-pointer items-center gap-2 py-1.5"><input type="checkbox" class="check-box" bind:checked={reading.hideRead} />{t(locale, 'story.hideRead')}</label>
      </p>
      <p class="mt-0.5 truncate text-sm font-medium text-foam-100">{next.stageIndex ? `${next.stageIndex} · ` : ''}<RubyText text={display(next.title, locale).text} /></p>
      <progress class="progress-bar mt-2" max={scripts.length} value={done} aria-label={tf(locale, 'story.readCount', { n: done, total: scripts.length })}></progress>
    </div>
    <a href={next.path} class="btn btn-primary shrink-0"><RubyText text={t(locale, action)} /></a>
  </div>
{/if}
