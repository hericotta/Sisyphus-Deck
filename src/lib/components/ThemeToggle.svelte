<script lang="ts">
  import { onMount } from 'svelte';
  import { t, type Locale } from '#lib/i18n';
  import Icon from './Icon.svelte';

  let { locale }: { locale: Locale } = $props();

  type Theme = 'dark' | 'light';
  let theme = $state<Theme>('dark');

  onMount(() => {
    theme = document.documentElement.dataset.theme === 'light' ? 'light' : 'dark';
  });

  function toggle() {
    theme = theme === 'light' ? 'dark' : 'light';
    const root = document.documentElement;
    root.dataset.theme = theme;
    root.style.colorScheme = theme;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'light' ? '#f4f2ee' : '#0d0f14');
    try {
      localStorage.setItem('theme', theme);
    } catch {
      /* storage unavailable: the choice lasts for this page only */
    }
  }

  let label = $derived(t(locale, theme === 'light' ? 'theme.toDark' : 'theme.toLight'));
</script>

<button
  type="button"
  class="grid h-9 w-9 shrink-0 place-items-center rounded-md border border-hull-600 bg-hull-900 text-foam-300 transition-colors duration-[var(--duration-fast)] hover:border-hull-500 hover:text-foam-100"
  aria-label={label}
  title={label}
  onclick={toggle}
>
  <Icon name={theme === 'light' ? 'moon' : 'sun'} size={16} />
</button>
