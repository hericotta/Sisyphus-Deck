<script lang="ts">
  /** Stands in for a picture the game data does not have. It fills its parent and follows the theme. */
  import Icon from './Icon.svelte';

  let { category, label = '' }: { category: 'character' | 'tidemark' | 'skill'; label?: string } = $props();

  const ICON = { character: 'users', tidemark: 'layers', skill: 'sparkles' };
</script>

<span class="entity-placeholder" role={label ? 'img' : undefined} aria-label={label || undefined} aria-hidden={label ? undefined : 'true'}>
  <Icon name={ICON[category]} size={48} strokeWidth={1.5} />
</span>
