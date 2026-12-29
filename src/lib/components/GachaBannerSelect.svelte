<script lang="ts">
  import { t, type Locale } from '#lib/i18n';
  import { display } from '#lib/format';

  /** The choice of a banner; those of the second test stand in a group of their own. */
  let { options, test2, locale, value = $bindable() }: { options: { banner: any }[]; test2: any[]; locale: Locale; value: number | null } = $props();
  const old = (option: { banner: any }) => test2.some((banner) => banner.id === option.banner.id);
  let groups = $derived([
    { label: t(locale, 'gacha.new'), options: options.filter((option) => !old(option)) },
    { label: t(locale, 'gacha.test2'), options: options.filter(old) }
  ].filter((group) => group.options.length));
</script>

<select class="select w-full" bind:value>
  {#each groups as group (group.label)}
    <optgroup label={group.label}>
      {#each group.options as { banner } (banner.id)}
        <option value={banner.id}>{display(banner.name, locale).text ?? `#${banner.id}`}</option>
      {/each}
    </optgroup>
  {/each}
</select>
