<script lang="ts">
  import UpdateList from '#lib/components/UpdateList.svelte';

  let { data } = $props();
</script>

<UpdateList kind="announcements" entries={data.entries} locale={data.locale} />
