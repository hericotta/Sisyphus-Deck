<script lang="ts">
  type Tab = { id: string; label: string; count?: number | string | null };

  let {
    tabs,
    active = $bindable(''),
    mode = 'anchors',
    label = ''
  }: { tabs: Tab[]; active?: string; mode?: 'anchors' | 'tabs'; label?: string } = $props();

  function onkeydown(event: KeyboardEvent, index: number) {
    let next = index;
    if (event.key === 'ArrowRight') next = (index + 1) % tabs.length;
    else if (event.key === 'ArrowLeft') next = (index - 1 + tabs.length) % tabs.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = tabs.length - 1;
    else return;
    event.preventDefault();
    active = tabs[next].id;
    const element = document.getElementById(`tab-${tabs[next].id}`);
    element?.focus();
  }
</script>

{#if mode === 'anchors'}
  <nav
    class="sticky top-[var(--topbar-height)] z-10 -mx-1 mb-4 flex gap-1 overflow-x-auto border-b border-hull-600/50 bg-hull-950/85 px-1 py-2 backdrop-blur-md [scrollbar-width:none] lg:top-[var(--topbar-height-lg)] [&::-webkit-scrollbar]:hidden"
    aria-label={label}
  >
    {#each tabs as tab}
      <a
        href={`#${tab.id}`}
        class="tab-link"
        aria-current={active === tab.id ? 'true' : undefined}
        onclick={() => (active = tab.id)}
      >
        <span>{tab.label}</span>
        {#if tab.count !== null && tab.count !== undefined}
          <span class="font-mono text-2xs text-foam-500">{tab.count}</span>
        {/if}
      </a>
    {/each}
  </nav>
{:else}
  <div
    class="mb-4 flex gap-1 overflow-x-auto border-b border-hull-600/50 pb-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
    role="tablist"
    aria-label={label}
  >
    {#each tabs as tab, index}
      <button
        id={`tab-${tab.id}`}
        type="button"
        role="tab"
        aria-selected={active === tab.id}
        aria-controls={`panel-${tab.id}`}
        tabindex={active === tab.id ? 0 : -1}
        class="inline-flex shrink-0 items-center gap-1.5 rounded-md border px-3 py-2 text-xs transition-[color,background-color,border-color] duration-[var(--duration-fast)] {active ===
        tab.id
          ? 'border-crimson-500/50 bg-crimson-500/10 text-crimson-300'
          : 'border-transparent text-foam-400 hover:bg-hull-800 hover:text-foam-100'}"
        onclick={() => (active = tab.id)}
        onkeydown={(event) => onkeydown(event, index)}
      >
        <span>{tab.label}</span>
        {#if tab.count !== null && tab.count !== undefined}
          <span class="font-mono text-[9px] text-foam-500">{tab.count}</span>
        {/if}
      </button>
    {/each}
  </div>
{/if}
