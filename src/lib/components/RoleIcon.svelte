<script lang="ts">
  /** The game's white emblem of a class, a row of the formation or a kind of damage, from R2. Decorative: the name stands beside it or on the parent. */
  import { R2_PUBLIC_BASE } from '#lib/assets';

  let { role, size = 16, className = '' }: { role: string; size?: number; className?: string } = $props();

  const LIST = 'backfill_0.1.2/bundles/ui-sprite-herolist_assets_all/Sprite';
  const EMBLEM: Record<string, string> = {
    // The owner chose the winged mask (4) for Support, not the game's number 3.
    defense: 'icons/role_class_icon_1.webp',
    attack: 'icons/role_class_icon_2.webp',
    support: 'icons/role_class_icon_4.webp',
    front: `${LIST}/icon_qianpai.png`,
    middle: `${LIST}/icon_zhongpai.png`,
    back: `${LIST}/icon_houpai.png`,
    physical: `${LIST}/icon_wuli_bai.png`,
    magic: `${LIST}/icon_fashu_bai.png`
  };
  // The three rows are drawn side by side: a wide picture (60x34).
  let wide = $derived(role === 'front' || role === 'middle' || role === 'back');
</script>

{#if EMBLEM[role]}
  <img src={`${R2_PUBLIC_BASE}/${EMBLEM[role]}`} alt="" width={wide ? Math.round(size * 1.5) : size} height={size} loading="lazy" decoding="async" class="role-icon {className}" />
{/if}
