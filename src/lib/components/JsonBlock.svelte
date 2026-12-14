<script lang="ts">
  import { formatNumber, prettyJson } from '#lib/format';
  import { t, type Locale } from '#lib/i18n';
  import Icon from './Icon.svelte';

  let {
    value,
    locale,
    label = '',
    open = false
  }: { value: unknown; locale: Locale; label?: string; open?: boolean } = $props();
  let copied = $state(false);
  let expanded = $state(false);
  let text = $derived(prettyJson(value));

  async function copy() {
    try {
      await navigator.clipboard.writeText(text);
      copied = true;
      setTimeout(() => (copied = false), 1200);
    } catch {
      copied = false;
    }
  }
</script>

<details class="group rounded-md border border-hull-600/60 bg-hull-950/60" open={open}>
  <summary class="flex items-center gap-2 px-3 py-2 text-xs font-medium text-foam-300">
    <Icon name="chevron-right" size={13} className="transition-transform group-open:rotate-90" />
    <span>{label || t(locale, 'common.rawData')}</span>
    <span class="ml-auto font-mono text-2xs text-foam-500">
      {formatNumber(text.length, locale)}
      {t(locale, 'common.chars')}
    </span>
  </summary>
  <div class="relative border-t border-hull-600/50">
    <div class="absolute right-2 top-2 z-10 flex items-center gap-1">
      <button
        type="button"
        class="rounded border border-hull-600 bg-hull-800 px-2 py-1.5 text-2xs text-foam-300 transition-colors hover:text-foam-100"
        aria-label={`${t(locale, 'common.copy')} ${t(locale, 'common.rawData')}`}
        onclick={copy}
      >
        <Icon name={copied ? 'check' : 'file'} size={11} />
      </button>
      <button
        type="button"
        class="rounded border border-hull-600 bg-hull-800 px-2 py-1.5 text-2xs text-foam-300 transition-colors hover:text-foam-100"
        aria-expanded={expanded}
        onclick={() => (expanded = !expanded)}
      >
        {expanded ? t(locale, 'detail.collapseAll') : t(locale, 'detail.expandAll')}
      </button>
    </div>
    <span class="sr-only" aria-live="polite">{copied ? t(locale, 'common.copied') : ''}</span>
    <pre
      class="overflow-auto p-3 pr-24 font-mono text-xs leading-5 text-foam-300 {expanded ? 'max-h-none' : 'max-h-[28rem]'}">{text}</pre>
  </div>
</details>
