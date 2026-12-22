<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import { display, type Localized } from '#lib/format';

  // Rows of a character's profile card (birthplace, affiliation, likes …).
  // Rows the game leaves empty come from the fan archive and are marked.
  type Row = { key: string; label: Localized; value: Localized; archive?: boolean };
  let { rows, locale }: { rows: Row[]; locale: Locale } = $props();
  let fromArchive = $derived(rows.some((row) => row.archive));
</script>

<dl class="profile-list">
  {#each rows as row (row.key)}
    <div>
      <dt>{display(row.label, locale).text}</dt>
      <dd>{display(row.value, locale).text}{#if row.archive}<sup aria-hidden="true">*</sup>{/if}</dd>
    </div>
  {/each}
</dl>
{#if fromArchive}<p class="mt-2.5 text-2xs leading-4 text-foam-500"><span aria-hidden="true">* </span>{t(locale, 'characters.profileArchive')}</p>{/if}
