<script lang="ts">
  /** The game's emblem of a class (white line art on R2). Decorative: the name of the class stands beside it or on the parent. */
  import { R2_PUBLIC_BASE } from '#lib/assets';

  let { role, size = 16, className = '' }: { role: string; size?: number; className?: string } = $props();

  // The game numbers its classes: 1 guard, 2 damage, 3 support (4 is the healing kind of support).
  const EMBLEM: Record<string, number> = { defense: 1, attack: 2, support: 3 };
</script>

{#if EMBLEM[role]}
  <img src={`${R2_PUBLIC_BASE}/icons/role_class_icon_${EMBLEM[role]}.webp`} alt="" width={size} height={size} loading="lazy" decoding="async" class="role-icon {className}" />
{/if}
