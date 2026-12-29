<script lang="ts">
  import RubyText from '#lib/components/RubyText.svelte';
  import { t, tf, type Locale } from '#lib/i18n';
  import { display } from '#lib/format';
  import { reading } from '#lib/reading.svelte';
  import Icon from './Icon.svelte';

  // Rows linking to story scripts: the stage number or affinity level, the
  // title, and where the script sits (before or after the battle, or the
  // messages before a story).
  type Script = { path: string; title: any; part: 'before' | 'after' | 'story' | 'chat'; stageIndex: string | null; level: number | null; lines?: number };

  let {
    scripts,
    locale,
    current = '',
    hideRead = false,
    columns = false,
    underLevel = false
  }: { scripts: Script[]; locale: Locale; /** Path of the open script. */ current?: string; /** Leaves out what is read. */ hideRead?: boolean; /** Side by side where there is room. */ columns?: boolean; /** The affinity level stands in the heading above. */ underLevel?: boolean } = $props();

  let shown = $derived(hideRead ? scripts.filter((script) => !reading.read.has(script.path)) : scripts);

  // The title of a chat is only who writes and at which level.
  const title = (script: Script) => (underLevel && script.part === 'chat' ? t(locale, 'story.part.chat') : display(script.title, locale).text);

  function detail(script: Script): string {
    return [
      script.level === null || (script.part === 'chat' && !underLevel) ? t(locale, `story.part.${script.part}`) : '',
      script.lines ? tf(locale, 'story.lineCount', { count: script.lines }) : ''
    ]
      .filter(Boolean)
      .join(' · ');
  }
</script>

{#if shown.length}
  <ol class="{columns ? 'fit-columns' : 'grid'} gap-1.5">
    {#each shown as script (script.path)}
      <li class="min-w-0">
        <a href={script.path} class="script-link" aria-current={script.path === current ? 'page' : undefined}>
          <span class="script-link-mark">
            {#if script.stageIndex}{script.stageIndex}{:else if script.level !== null && !underLevel}{script.level}{:else}<Icon name={script.part === 'chat' ? 'phone' : 'notebook'} size={15} />{/if}
          </span>
          <span class="min-w-0 flex-1">
            <span class="link-tile-title"><RubyText text={title(script)} /></span>
            <span class="block truncate text-2xs leading-4 text-foam-500"><RubyText text={detail(script)} /></span>
          </span>
          <span class="script-link-read">{#if reading.read.has(script.path)}<Icon name="check" size={14} /><span class="sr-only">{t(locale, 'story.read')}</span>{/if}</span>
        </a>
      </li>
    {/each}
  </ol>
{:else}
  <p class="flex items-center gap-1.5 text-xs text-foam-400"><Icon name="check" size={13} className="text-jade-400" /><RubyText text={t(locale, 'story.allRead')} /></p>
{/if}

<style>
  .script-link {
    display: flex;
    align-items: stretch;
    gap: 0.75rem;
    min-height: 2.75rem;
    overflow: hidden;
    border: 1px solid color-mix(in oklab, var(--color-hull-600) 60%, transparent);
    border-radius: var(--radius-md);
    background: color-mix(in oklab, var(--color-hull-850) 70%, transparent);
    padding-right: 0.75rem;
    transition: border-color 150ms;
  }
  .script-link > :nth-child(2) {
    align-self: center;
    padding-block: 0.375rem;
  }
  /* Keeps its place, so that a mark moves nothing. */
  .script-link-read {
    flex: none;
    align-self: center;
    width: 0.875rem;
    color: var(--color-jade-400);
  }
  .script-link:hover {
    border-color: color-mix(in oklab, var(--color-crimson-500) 50%, transparent);
  }
  .script-link:hover :global(.link-tile-title) {
    color: var(--color-crimson-300);
  }
  /* The number sits on a slanted plate, like the official site's tabs, that is the stub of a
     ticket: serrated on the left, a tear line along the slant. Its width is fixed, for the late
     font of the numerals. */
  .script-link-mark {
    position: relative;
    display: grid;
    flex: none;
    width: 3.5rem;
    place-items: center;
    background: color-mix(in oklab, var(--color-hull-700) 80%, transparent);
    clip-path: polygon(0 0, 100% 0, calc(100% - 0.5rem) 100%, 0 100%);
    mask: radial-gradient(circle 2px at 0 50%, #0000 94%, #000) 0 0 / 100% 7px round;
    padding: 0 0.75rem 0 0.5rem;
    font: 400 0.8125rem/1 var(--font-num);
    color: var(--color-foam-200);
    transition:
      background-color 150ms,
      color 150ms;
  }
  .script-link-mark::after {
    content: '';
    position: absolute;
    inset-block: 0;
    right: 0.625rem;
    border-right: 1px dashed color-mix(in oklab, currentColor 40%, transparent);
    transform: skewX(-9.5deg);
  }
  @media (hover: hover) {
    .script-link:hover .script-link-mark {
      background: var(--color-crimson-500);
      color: #fff;
    }
  }
  .script-link[aria-current] {
    border-color: var(--color-crimson-500);
  }
  .script-link[aria-current] .script-link-mark {
    background: var(--color-crimson-500);
    color: #fff;
  }
</style>
