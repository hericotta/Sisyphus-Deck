<script lang="ts">
  import RubyText from '#lib/components/RubyText.svelte';
  import type { Locale } from '#lib/i18n';
  import { formatNumber } from '#lib/format';
  import type { StatColumn } from './StatTables.svelte';

  let {
    rows,
    columns,
    caption,
    locale,
    highlight
  }: {
    rows: any[];
    columns: StatColumn[];
    caption: string;
    locale: Locale;
    highlight?: (row: any) => boolean;
  } = $props();

  function cell(column: StatColumn, row: any): string {
    const value = row?.[column.field];
    if (column.format) return column.format(value, row);
    if (value === null || value === undefined || value === '') return '—';
    return typeof value === 'number' ? formatNumber(value, locale) : String(value);
  }
</script>

<div class="max-h-[70vh] overflow-auto rounded-lg border border-hull-600/70">
  <table class="data-table">
    <caption class="sr-only"><RubyText text={caption} /></caption>
    <thead class="sticky top-0"><tr>{#each columns as column (column.field)}<th><RubyText text={column.label} /></th>{/each}</tr></thead>
    <tbody>
      {#each rows as row, index (index)}
        <tr class={highlight?.(row) ? 'bg-crimson-500/10' : ''}>
          {#each columns as column (column.field)}
            <td class={column.field === 'text' ? 'min-w-[16rem] whitespace-normal text-2xs leading-5 text-foam-400' : ''}><RubyText text={cell(column, row)} /></td>
          {/each}
        </tr>
      {/each}
    </tbody>
  </table>
</div>
