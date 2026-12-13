<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import Icon from './Icon.svelte';

  let { candidates = [], locale }: { candidates?: any[]; locale: Locale } = $props();
</script>

{#if candidates.length}
  <ul class="flex flex-wrap gap-1">
    {#each candidates as candidate}
      <li>
        <a
          href={candidate.path}
          class="inline-flex max-w-full items-center gap-1.5 rounded-md border border-hull-600/70 bg-hull-850/70 px-1.5 py-0.5 text-2xs text-foam-300 transition-colors duration-[var(--duration-fast)] hover:border-brass-500/40 hover:text-brass-300"
          title={candidate.kind === 'source-item' ? `${candidate.table}:${candidate.id}` : `${candidate.type}:${candidate.id}`}
        >
          <span class="h-1 w-1 shrink-0 rounded-full bg-brass-400/70" aria-hidden="true"></span>
          <span class="shrink-0 text-foam-500">{candidate.kind === 'source-item' ? candidate.table : candidate.type}</span>
          <span class="truncate">{candidate.name ?? `#${candidate.id}`}</span>
          <span class="shrink-0 font-mono text-hull-500">#{candidate.id}</span>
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
