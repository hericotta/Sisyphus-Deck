<script lang="ts">
  import UpdateList from '#lib/components/UpdateList.svelte';

  let { data } = $props();
</script>

<UpdateList kind="devlog" entries={data.entries} locale={data.locale} />
