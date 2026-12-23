<script lang="ts" module>
  import { attributeForField, attributeLabel, formatAttributeField } from '#lib/attribute-registry';
  import { t, type Locale } from '#lib/i18n';
  import type { StatItem } from './StatList.svelte';

  export type StatTab = { id: string; label: string; count?: number };
  export type StatColumn = { field: string; label: string; format?: (value: unknown, row: any) => string };

  /** Attribute columns that carry a non-zero value in at least one row, labelled from the registry. */
  export function attributeColumns(rows: any[], locale: Locale, skip: string[] = []): StatColumn[] {
    const fields = new Set<string>();
    for (const row of rows) {
      for (const [field, value] of Object.entries(row ?? {})) {
        if (skip.includes(field) || typeof value !== 'number' || value === 0) continue;
        if (attributeForField(field)) fields.add(field);
      }
    }
    // HP, ATK, DEF first (flat, then percent), then the remaining rates in source order.
    const RANK = ['attr.hp', 'attr.atk', 'attr.def'];
    const rank = (field: string) => {
      const def = attributeForField(field)!;
      const base = RANK.indexOf(def.key);
      return base === -1 ? 10 : base + (def.unit === 'permille' ? 3 : 0);
    };
    const order = [...new Set([...Object.keys(rows[0] ?? {}), ...fields])].filter((field) => fields.has(field));
    return order
      .map((field, index) => ({ field, index }))
      .sort((a, b) => rank(a.field) - rank(b.field) || a.index - b.index)
      .map(({ field }) => field)
      .map((field) => ({
        field,
        label: attributeLabel(attributeForField(field)!, locale),
        format: (value: unknown) => formatAttributeField(field, value, locale).value
      }));
  }

  /** The attributes of one row, in the order and wording of the full table. */
  export function attributeStats(rows: any[], row: any, locale: Locale): StatItem[] {
    return attributeColumns(rows, locale).map(({ field, label, format }) => ({ label, value: format!(row?.[field], row) }));
  }
</script>

<script lang="ts">
  import RubyText from '#lib/components/RubyText.svelte';
  import type { Snippet } from 'svelte';
  import Icon from './Icon.svelte';

  let {
    tabs,
    label,
    locale,
    content
  }: { tabs: StatTab[]; label: string; locale: Locale; content: Snippet<[string]> } = $props();

  let dialog = $state<HTMLDialogElement | null>(null);
  let active = $state('');
  let current = $derived(tabs.some((tab) => tab.id === active) ? active : (tabs[0]?.id ?? ''));

  export function open(id?: string) {
    if (id) active = id;
    dialog?.showModal();
  }
</script>

{#if tabs.length}
  <button
    type="button"
    class="grid h-8 w-8 shrink-0 place-items-center rounded-md border border-hull-600/70 text-foam-300 transition-colors hover:border-crimson-400/60 hover:text-crimson-300"
    title={label}
    aria-label={label}
    aria-haspopup="dialog"
    onclick={() => open()}
  >
    <Icon name="table" className="h-4 w-4" />
  </button>

  <dialog
    bind:this={dialog}
    class="stat-dialog"
    aria-label={label}
    onclick={(event) => { if (event.target === dialog) dialog?.close(); }}
  >
    <div class="flex max-h-[85vh] flex-col">
      <div class="flex items-center justify-between gap-2 border-b border-hull-600/60 px-4 py-3">
        <div class="flex min-w-0 flex-wrap gap-1" role="tablist">
          {#each tabs as tab (tab.id)}
            <button type="button" role="tab" aria-selected={current === tab.id} class="chip {current === tab.id ? 'chip-ember' : ''}" onclick={() => (active = tab.id)}>
              <RubyText text={tab.label} />{#if tab.count}<span class="ml-1 font-normal tabular-nums">{tab.count}</span>{/if}
            </button>
          {/each}
        </div>
        <button type="button" class="grid h-8 w-8 shrink-0 place-items-center rounded-md text-foam-300 hover:text-crimson-300" aria-label={t(locale, 'common.close')} onclick={() => dialog?.close()}>
          <Icon name="x" className="h-4 w-4" />
        </button>
      </div>
      <div class="min-h-0 flex-1 overflow-auto p-3">
        {@render content(current)}
      </div>
    </div>
  </dialog>
{/if}
