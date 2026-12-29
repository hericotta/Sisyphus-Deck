<script lang="ts">
  /**
   * The Reconstruction as the game shows it: the character in six shards of glass. Five are the
   * tiers that upgrade the Ultimate, the one at the bottom is the Ultimate as it is at first.
   * Without cuts of its own (character.shardArt) the glass lies over the figure of the story, or over nothing.
   */
  import RubyText from '#lib/components/RubyText.svelte';
  import SkillPanel from '#lib/components/SkillPanel.svelte';
  import { r2Src } from '#lib/assets';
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

  // The figure behind the whole board, its face in the large shard at the top.
  const ZOOM = 1.9;
  const FACE = { x: 0.47, y: 0.235 };
  const FACE_AT = { x: 585, y: 245 };
  let figure = $derived(!character.shardArt && r2Src(character.assets?.figure?.src) ? character.assets.figure : null);
  let sheet = $derived.by(() => {
    if (!figure) return null;
    const h = SHARD_BOARD.height * ZOOM;
    const w = (h * figure.w) / figure.h;
    return { x: FACE_AT.x - w * FACE.x, y: FACE_AT.y - h * FACE.y, w: w / figure.share, h };
  });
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
      {#if character.shardArt}
        <img class="shard-cut" style:clip-path="polygon({shard.outline})" src={shardCut(character.id, shard.cut)} alt="" width={shard.w} height={shard.h} loading="lazy" decoding="async" />
      {:else}
        <span class="shard-cut" style:clip-path="polygon({shard.outline})">
          {#if sheet}<img style={box({ ...sheet, x: sheet.x - shard.x, y: sheet.y - shard.y }, size)} src={figure.src} alt="" loading="lazy" decoding="async" />{/if}
        </span>
      {/if}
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
