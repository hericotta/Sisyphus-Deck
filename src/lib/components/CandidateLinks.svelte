<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import { textOf } from '#lib/format';
  import { r2Src } from '#lib/assets';
  import Icon from './Icon.svelte';

  let { candidates = [], locale }: { candidates?: any[]; locale: Locale } = $props();
  // The item database and the source table often list the same item: show each name once.
  let unique = $derived(
    candidates
      .filter((candidate, index) => candidates.findIndex((other) => textOf(other.name, locale) === textOf(candidate.name, locale)) === index)
      .map((candidate) => ({
        ...candidate,
        icon:
          r2Src(candidate.iconSrc) ??
          r2Src(candidates.find((other) => textOf(other.name, locale) === textOf(candidate.name, locale) && other.iconSrc)?.iconSrc)
      }))
  );
</script>

{#if unique.length}
  <ul class="flex flex-wrap gap-1">
    {#each unique as candidate}
      <li>
        <a
          href={candidate.path}
          class="inline-flex max-w-full items-center gap-1.5 rounded-md border border-hull-600/70 bg-hull-850/70 px-1.5 py-0.5 text-2xs text-foam-300 transition-colors duration-[var(--duration-fast)] hover:border-brass-500/40 hover:text-brass-300"
        >
          {#if candidate.icon}
            <img src={candidate.icon} alt="" loading="lazy" decoding="async" class="-ml-0.5 h-5 w-5 shrink-0 object-contain" />
          {:else}
            <span class="h-1 w-1 shrink-0 rounded-full bg-brass-400/70" aria-hidden="true"></span>
          {/if}
          <span class="truncate">{textOf(candidate.name, locale) ?? t(locale, 'common.unknown')}</span>
        </a>
      </li>
    {/each}
  </ul>
{:else}
  <span class="inline-flex items-center gap-1 text-2xs text-foam-500">
    <Icon name="info" size={11} />
    {t(locale, 'common.noData')}
  </span>
{/if}
