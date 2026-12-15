<script lang="ts">
  import TidemarkDetail from './TidemarkDetail.svelte';
  import UpcomingEntity from '#lib/components/UpcomingEntity.svelte';

  let { data }: { data: any } = $props();
</script>

{#if data.upcoming}
  <UpcomingEntity entity={data.upcoming} locale={data.locale} />
{:else}
  <TidemarkDetail {data} />
{/if}
