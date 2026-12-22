<script lang="ts" module>
  type Policy = { createHTML(json: string): string };
  type PolicyFactory = { createPolicy(name: string, rules: Policy): Policy };

  // Browsers with Trusted Types (vite.config.ts requires them) take markup only from a named policy.
  // This one can make nothing but a data script: `<` is escaped, so no value can close the tag.
  const rules: Policy = {
    createHTML: (json) => `<script type="application/ld+json">${json.replace(/</g, '\\u003c')}<\/script>`
  };
  const policy = (globalThis as { trustedTypes?: PolicyFactory }).trustedTypes?.createPolicy('json-ld', rules) ?? rules;
</script>

<script lang="ts">
  let { data }: { data: Record<string, unknown> } = $props();
  let markup = $derived(policy.createHTML(JSON.stringify(data)));
</script>

<svelte:head>
  {@html markup}
</svelte:head>
