<script lang="ts">
  import RubyText from '#lib/components/RubyText.svelte';
  import type { Locale } from '#lib/i18n';
  import { display, type Localized } from '#lib/format';

  // Rows of a character's profile card (birthplace, affiliation, likes …).
  type Row = { key: string; label: Localized; value: Localized; archive?: boolean };
  let { rows, locale }: { rows: Row[]; locale: Locale } = $props();
</script>

<dl class="profile-list">
  {#each rows as row (row.key)}
    <div>
      <dt><RubyText text={display(row.label, locale).text} /></dt>
      <dd><RubyText text={display(row.value, locale).text} /></dd>
    </div>
  {/each}
</dl>
