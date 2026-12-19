<script lang="ts">
  let { data }: { data: Record<string, unknown> } = $props();
  // Escape `<` so a string value can never close the script tag early.
  let json = $derived(JSON.stringify(data).replace(/</g, '\\u003c'));
</script>

<svelte:head>
  {@html `<script type="application/ld+json">${json}</script>`}
</svelte:head>
