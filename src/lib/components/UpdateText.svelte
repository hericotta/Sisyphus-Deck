<script lang="ts">
  import RubyText from '#lib/components/RubyText.svelte';
  import { textOf } from '#lib/format';
  import type { Locale } from '#lib/i18n';
  import type { Update } from '#lib/server/updates';
  import Icon from './Icon.svelte';

  // What an announcement or a devlog entry says, below its title.
  let { entry, locale }: { entry: Update; locale: Locale } = $props();
</script>

{#each entry.text ?? [] as paragraph, index (index)}
  <p class="mt-2 max-w-3xl text-sm leading-6 text-foam-200"><RubyText text={textOf(paragraph, locale)} /></p>
{/each}
{#if entry.points?.length}
  <ul class="mt-2 max-w-3xl space-y-1.5 text-sm leading-6 text-foam-200">
    {#each entry.points as point, index (index)}<li class="update-point"><RubyText text={textOf(point, locale)} /></li>{/each}
  </ul>
{/if}
{#if entry.link}
  <p class="mt-3">
    <a href={entry.link.href} class="inline-flex items-center gap-1 text-sm font-medium text-brass-400 transition-colors hover:text-crimson-300">
      <RubyText text={textOf(entry.link.label, locale)} />
      <Icon name="arrow-right" size={13} />
    </a>
  </p>
{/if}

<style>
  .update-point {
    position: relative;
    padding-left: 1rem;
  }
  .update-point::before {
    content: '';
    position: absolute;
    left: 0;
    top: 0.6rem;
    width: 6px;
    height: 6px;
    background: var(--color-crimson-500);
    clip-path: polygon(0 0, 100% 50%, 0 100%);
  }
</style>
