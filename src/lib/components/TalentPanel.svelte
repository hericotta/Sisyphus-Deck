<script lang="ts">
  import RubyText from '#lib/components/RubyText.svelte';
  import type { Locale } from '#lib/i18n';
  import { r2Src } from '#lib/assets';
  import { display } from '#lib/format';
  import { attributeForType, formatAttributeType } from '#lib/attribute-registry';

  let { talent, locale }: { talent: any; locale: Locale } = $props();
  let name = $derived(display(talent.name, locale).text);
  let description = $derived(display(talent.description, locale).text);
  let attrs = $derived((talent.AttrList ?? []).filter((attr: any) => attributeForType(attr.Type)));
</script>

<li class="flex items-start gap-3 px-3 py-2.5">
  {#if r2Src(talent.iconSrc)}<span class="glyph-plate size-11"><img src={r2Src(talent.iconSrc)} alt="" width="32" height="32" loading="lazy" decoding="async" class="size-8 object-contain" /></span>{/if}
  <div class="min-w-0">
    {#if name}<p class="text-sm font-medium text-foam-100"><RubyText text={name} /></p>{/if}
    {#if description}
      <p class="whitespace-pre-wrap text-sm leading-6 text-foam-300" class:mt-1={name}><RubyText text={description} /></p>
    {/if}
    {#if attrs.length}
      <p class="mt-1 flex flex-wrap gap-x-3 text-sm tabular-nums text-foam-200">
        {#each attrs as attr}
          {@const entry = formatAttributeType(attr.Type, attr.Val, locale)}
          <span><span class="text-foam-500">{entry.label}</span> +{entry.value}</span>
        {/each}
      </p>
    {/if}
  </div>
</li>
