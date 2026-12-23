<script lang="ts">
  import RubyText from '#lib/components/RubyText.svelte';
  /** Text cut to a few lines with a "show more" toggle that only appears when the text overflows. */
  import { t, type Locale } from '#lib/i18n';

  let {
    text,
    lines = 3,
    locale,
    class: className = ''
  }: { text: string; lines?: number; locale: Locale; class?: string } = $props();

  let open = $state(false);
  let overflows = $state(false);
  let el = $state<HTMLElement | null>(null);

  $effect(() => {
    if (!el) return;
    void text;
    const measure = () => {
      if (open) return;
      overflows = el!.scrollHeight > el!.clientHeight + 1;
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  });
</script>

<div class={className}>
  <p bind:this={el} class="whitespace-pre-line" style={open ? '' : `display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:${lines};overflow:hidden`}><RubyText text={open ? text : text.replace(/\n\s*\n/g, '\n')} /></p>
  {#if overflows || open}
    <button type="button" class="mt-1 text-xs font-medium text-crimson-300 hover:text-crimson-300" aria-expanded={open} onclick={() => (open = !open)}>
      {open ? t(locale, 'detail.showLess') : t(locale, 'detail.showMore')}
    </button>
  {/if}
</div>
