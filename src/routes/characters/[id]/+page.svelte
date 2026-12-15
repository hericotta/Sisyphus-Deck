<script lang="ts">
  import CharacterDetail from './CharacterDetail.svelte';
  import UpcomingEntity from '#lib/components/UpcomingEntity.svelte';

  let { data }: { data: any } = $props();
</script>

{#if data.upcoming}
  <UpcomingEntity entity={data.upcoming} locale={data.locale} />
{:else}
  <CharacterDetail {data} />
{/if}
