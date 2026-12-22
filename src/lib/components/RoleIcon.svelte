<script lang="ts">
  /** The game's emblem of a class (white line art on R2). Decorative: the name of the class stands beside it or on the parent. */
  import { R2_PUBLIC_BASE } from '#lib/assets';

  let { role, size = 16, className = '' }: { role: string; size?: number; className?: string } = $props();

  // The owner chose the winged mask (4) for Support, not the game's number 3.
  const EMBLEM: Record<string, number> = { defense: 1, attack: 2, support: 4 };
</script>

{#if EMBLEM[role]}
  <img src={`${R2_PUBLIC_BASE}/icons/role_class_icon_${EMBLEM[role]}.webp`} alt="" width={size} height={size} loading="lazy" decoding="async" class="role-icon {className}" />
{/if}
