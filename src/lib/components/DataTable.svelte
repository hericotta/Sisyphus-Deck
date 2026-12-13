<script lang="ts">
  import type { Snippet } from 'svelte';
  import { shortJson } from '#lib/format';

  type Column = {
    key: string;
    label: string;
    align?: 'left' | 'right' | 'center';
    className?: string;
  };

  let {
    columns,
    rows,
    rowKey = (_row: any, index: number) => String(index),
    cell,
    mobile,
    caption = '',
    empty = 'No rows.',
    minWidth = '640px'
  }: {
    columns: Column[];
    rows: any[];
    rowKey?: (row: any, index: number) => string;
    cell?: Snippet<[any, Column]>;
    mobile?: Snippet<[any]>;
    caption?: string;
    empty?: string;
    minWidth?: string;
  } = $props();

  function text(value: unknown): string {
    if (value === null || value === undefined || value === '') return '—';
    if (typeof value === 'object') return shortJson(value, 140);
    return String(value);
  }

  function alignClass(column: Column, value: unknown): string {
    const align = column.align ?? (typeof value === 'number' ? 'right' : 'left');
    return align === 'right' ? 'text-right tabular-nums' : align === 'center' ? 'text-center' : '';
  }
</script>

{#snippet tableView()}
  <div class="table-wrap {mobile ? 'hidden md:block' : ''}">
    <table class="data-table" style={`min-width:${minWidth}`}>
      {#if caption}<caption class="sr-only">{caption}</caption>{/if}
      <thead class="sticky top-0 z-10">
        <tr>
          {#each columns as column}
            <th scope="col" class={column.className ?? ''}>{column.label}</th>
          {/each}
        </tr>
      </thead>
      <tbody>
        {#each rows as row, index (rowKey(row, index))}
          <tr>
            {#each columns as column}
              <td class="{alignClass(column, row[column.key])} {column.className ?? ''}">
                {#if cell}
                  {@render cell(row, column)}
                {:else}
                  {text(row[column.key])}
                {/if}
              </td>
            {/each}
          </tr>
        {:else}
          <tr><td colspan={columns.length} class="py-6 text-center text-xs text-foam-500">{empty}</td></tr>
        {/each}
      </tbody>
    </table>
  </div>
{/snippet}

{#if mobile}
  <ul class="space-y-2 md:hidden">
    {#each rows as row, index (rowKey(row, index))}
      <li>{@render mobile(row)}</li>
    {:else}
      <li class="empty-state">{empty}</li>
    {/each}
  </ul>
{/if}

{@render tableView()}
