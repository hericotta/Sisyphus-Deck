<script lang="ts">
  import RubyText from '#lib/components/RubyText.svelte';
  import type { Locale } from '#lib/i18n';
  import { display } from '#lib/format';
  import { attributeForType, formatAttributeType } from '#lib/attribute-registry';

  let { talent, locale }: { talent: any; locale: Locale } = $props();
  let name = $derived(display(talent.name, locale).text);
  let description = $derived(display(talent.description, locale).text);
  let attrs = $derived((talent.AttrList ?? []).filter((attr: any) => attributeForType(attr.Type)));
</script>

<li class="px-3 py-2.5">
  {#if name}<p class="text-sm font-medium text-foam-100"><RubyText text={name} /></p>{/if}
  {#if description}
    <p class="whitespace-pre-wrap text-sm leading-6 text-foam-300" class:mt-1={name}><RubyText text={description} /></p>
  {/if}
  {#if attrs.length}
    <p class="mt-1 flex flex-wrap gap-x-3 text-sm tabular-nums text-foam-200">
      {#each attrs as attr}
        {@const entry = formatAttributeType(attr.Type, attr.Val, locale)}
        <span><span class="text-foam-500"><RubyText text={entry.label} /></span> +<RubyText text={entry.value} /></span>
      {/each}
    </p>
  {/if}
</li>
