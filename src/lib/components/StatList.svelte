<script lang="ts" module>
  export type StatItem = { label: string; value: string | number | null | undefined; accent?: boolean };
</script>

<script lang="ts">
  import RubyText from '#lib/components/RubyText.svelte';
  let {
    items = [],
    className = ''
  }: {
    items?: StatItem[];
    className?: string;
  } = $props();
</script>

{#if items.length}
  <dl class="divide-y divide-ink-800/80 overflow-hidden rounded-lg border border-ink-700/70 bg-ink-900/40 {className}">
    {#each items as item}
      <div class="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-3 py-2 text-[0.6875rem]">
        <dt class="min-w-0 text-ink-400"><RubyText text={item.label} /></dt>
        <dd class="min-w-0 break-words text-right font-semibold tabular-nums {item.accent ? 'text-ember-300' : 'text-ink-100'}">
          <RubyText text={item.value ?? '—'} />
        </dd>
      </div>
    {/each}
  </dl>
{/if}
