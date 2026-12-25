<script lang="ts">
  import { CONTACTS } from '#lib/contact';
  import { t, type Locale } from '#lib/i18n';

  // Where to write to the owner of the site: one link each, opened in a new tab.
  let { locale, linkClass }: { locale: Locale; linkClass: string } = $props();
</script>

{#each CONTACTS as contact (contact.name)}
  <a
    href={contact.href}
    target="_blank"
    rel="noopener noreferrer"
    aria-label={`${contact.name} (${t(locale, 'nav.newTab')})`}
    class="inline-flex items-center gap-1.5 rounded-md border transition-colors hover:border-crimson-400 {linkClass}"
  >
    <svg viewBox="0 0 24 24" width="15" height="15" fill="currentColor" aria-hidden="true"><path d={contact.path} /></svg>
    {contact.name}
  </a>
{/each}
