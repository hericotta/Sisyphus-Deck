<script lang="ts">
  /**
   * The Reconstruction as the game shows it: the character in six shards of glass. Five are the
   * tiers that upgrade the Ultimate, the one at the bottom is the Ultimate as it is at first.
   */
  import RubyText from '#lib/components/RubyText.svelte';
  import SkillPanel from '#lib/components/SkillPanel.svelte';
  import { t, type Locale } from '#lib/i18n';
  import { display } from '#lib/format';
  import { ROMAN, SHARD_BOARD, SHARDS, SPLINTERS, shardCut } from '#lib/hero-screen';

  let { character, locale }: { character: any; locale: Locale } = $props();

  let tiers = $derived([
    ...(character.skillGroups.ultimate ? [{ tier: 0, skill: character.skillGroups.ultimate, title: t(locale, 'characters.ultimate'), node: null }] : []),
    ...character.skillGroups.resonance
      .filter((row: any) => row.skillId && row.level <= ROMAN.length)
      .map((row: any) => ({ tier: row.level, skill: row, title: `${t(locale, 'characters.resonance')} ${row.level}`, node: display(row.node, locale).text ?? null }))
  ]);
  let picked = $state(0);
  let current = $derived(tiers.find((entry) => entry.tier === picked) ?? tiers[0]);

  const box = (part: { x: number; y: number; w: number; h: number }, of: { width: number; height: number }) =>
    `left:${(part.x / of.width) * 100}%;top:${(part.y / of.height) * 100}%;width:${(part.w / of.width) * 100}%;height:${(part.h / of.height) * 100}%`;
</script>

<div class="game-card">
<div class="game-board">
<div class="game-stage shards" role="group" aria-label={t(locale, 'characters.resonance')} style:aspect-ratio="{SHARD_BOARD.width} / {SHARD_BOARD.height}">
  {#each SPLINTERS as splinter (splinter.src)}
    <img class="shard-splinter" style={box(splinter, SHARD_BOARD)} src={splinter.src} alt="" width={splinter.w} height={splinter.h} loading="lazy" decoding="async" />
  {/each}
  {#each tiers as entry (entry.tier)}
    {@const shard = SHARDS[entry.tier === 0 ? 5 : entry.tier - 1]!}
    {@const size = { width: shard.w, height: shard.h }}
    <button
      type="button"
      class="shard"
      style={box(shard, SHARD_BOARD)}
      aria-pressed={entry.tier === current?.tier}
      aria-controls="shard-detail"
      onclick={() => (picked = entry.tier)}
    >
      <img class="shard-glow" style={box(shard.glow, size)} src={shard.glow.src} alt="" width={shard.glow.w} height={shard.glow.h} loading="lazy" decoding="async" />
      <img class="shard-cut" style:clip-path="polygon({shard.outline})" src={shardCut(character.id, shard.cut)} alt="" width={shard.w} height={shard.h} loading="lazy" decoding="async" />
      <img class="shard-glass" style={box(shard.glass, size)} src={shard.glass.src} alt="" width={shard.glass.w} height={shard.glass.h} loading="lazy" decoding="async" />
      <span
        class="shard-label"
        style:left="{((shard.label.x - shard.x) / shard.w) * 100}%"
        style:top="{((shard.label.y - shard.y) / shard.h) * 100}%"
      >
        {#if entry.tier}<b>{ROMAN[entry.tier - 1]}</b><span class="shard-label-word"><RubyText text={entry.title} readings={false} /></span>
        {:else}<span><RubyText text={entry.title} readings={false} /></span>{/if}
      </span>
      <span class="sr-only">: {entry.node ?? display(entry.skill.name, locale).text ?? ''}</span>
    </button>
  {/each}
</div>
</div>

<div id="shard-detail" class="game-detail" aria-live="polite">
  {#if current}
    {#key `${character.id}-${current.tier}`}
      {#if current.node}<h3 class="mb-2 flex items-baseline gap-2 font-display text-lg text-foam-100"><span class="text-sm text-brass-300" aria-hidden="true">{ROMAN[current.tier - 1]}</span><RubyText text={current.node} /></h3>{/if}
      <SkillPanel skill={current.skill} {locale} title={current.title} tone={current.tier ? 'chip-gold' : 'chip-ember'} note={t(locale, 'characters.resonanceDesc')} />
    {/key}
  {/if}
</div>
</div>
