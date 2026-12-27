<script lang="ts">
  /**
   * The talent tree of the game's character screen: Normal Attack, Skill, two major and ten
   * minor talents. A node opens what it does below the tree.
   */
  import RubyText from '#lib/components/RubyText.svelte';
  import SkillPanel from '#lib/components/SkillPanel.svelte';
  import TalentPanel from '#lib/components/TalentPanel.svelte';
  import { t, type Locale } from '#lib/i18n';
  import { r2Src } from '#lib/assets';
  import { display } from '#lib/format';
  import { attributeForType, formatAttributeType } from '#lib/attribute-registry';
  import { NODE, STAT_ICON, TREE_BOARD, TREE_NODES } from '#lib/hero-screen';

  let { character, locale }: { character: any; locale: Locale } = $props();

  const KIND = { 1: 'core', 2: 'minor', 3: 'major' } as const;
  // The first core node is the Normal Attack, the second the Skill.
  const skillOf = (slot: number) => (slot === 1 ? character.skillGroups.normal : character.skillGroups.skill);
  const skillTitle = (slot: number) => t(locale, slot === 1 ? 'characters.normalAttack' : 'characters.skill');

  let nodes = $derived(
    character.talents
      .filter((talent: any) => TREE_NODES[talent.Slot] && (talent.NodeType !== 1 || skillOf(talent.Slot)))
      .map((talent: any) => {
        const kind = KIND[talent.NodeType as 1 | 2 | 3];
        // Stat types without a known name are not shown.
        const attr = (talent.AttrList ?? []).find((entry: any) => attributeForType(entry.Type));
        const stat = attr ? formatAttributeType(attr.Type, attr.Val, locale) : null;
        const label =
          kind === 'core'
            ? `${skillTitle(talent.Slot)}: ${display(skillOf(talent.Slot).name, locale).text ?? ''}`
            : kind === 'major'
              ? `${t(locale, 'characters.talentMajor')}: ${display(talent.name, locale).text ?? ''}`
              : `${t(locale, 'characters.talentMinor')}: ${stat ? `${stat.label} +${stat.value}` : ''}`;
        return {
          talent,
          kind,
          slot: talent.Slot as number,
          place: TREE_NODES[talent.Slot]!,
          stat,
          statKey: attr ? attributeForType(attr.Type)!.key : null,
          icon: kind === 'core' ? r2Src(skillOf(talent.Slot).iconSrc) : r2Src(talent.iconSrc),
          label
        };
      })
      // Read from the top of the tree down.
      .sort((a: any, b: any) => a.place.y - b.place.y)
  );
  let picked = $state(2);
  let current = $derived(nodes.find((node: any) => node.slot === picked) ?? nodes[0]);

  const x = (value: number) => `${(value / TREE_BOARD.width) * 100}%`;
  const y = (value: number) => `${(value / TREE_BOARD.height) * 100}%`;
</script>

<div class="game-card">
<div class="game-board">
<div class="game-stage talent-tree" id="talents" role="group" aria-label={t(locale, 'characters.talents')} style:aspect-ratio="{TREE_BOARD.width} / {TREE_BOARD.height}">
  {#if r2Src(character.talentArtSrc)}<img class="talent-tree-emblem" src={r2Src(character.talentArtSrc)} alt="" width="240" height="238" loading="lazy" decoding="async" />{/if}
  <svg class="talent-tree-lines" viewBox="0 0 {TREE_BOARD.width} {TREE_BOARD.height}" aria-hidden="true">
    {#each nodes as node (node.slot)}
      {@const from = node.place.from ? TREE_NODES[node.place.from] : null}
      {#if from}<line x1={from.x} y1={from.y} x2={node.place.x} y2={node.place.y} />{/if}
    {/each}
  </svg>
  {#each nodes as node (node.slot)}
    <button
      type="button"
      class="talent-node talent-node-{node.kind}"
      style:left={x(node.place.x)}
      style:top={y(node.place.y)}
      aria-pressed={node.slot === current?.slot}
      aria-controls="talent-detail"
      aria-label={node.label}
      title={node.label}
      onclick={() => (picked = node.slot)}
    >
      <span class="talent-node-disc">
        <img src={node.kind === 'minor' ? NODE.small : NODE.disc} alt="" width="113" height="117" loading="lazy" decoding="async" />
        {#if node.kind !== 'minor'}
          {#if node.icon}<img class="talent-node-icon" src={node.icon} alt="" width="96" height="96" loading="lazy" decoding="async" />{/if}
          <img class="talent-node-ring" src={node.kind === 'core' ? NODE.coreRing : NODE.majorRing} alt="" width="164" height="164" loading="lazy" decoding="async" />
        {:else if node.statKey && STAT_ICON[node.statKey]}
          <img class="talent-node-stat" src={STAT_ICON[node.statKey]} alt="" width="30" height="30" loading="lazy" decoding="async" />
        {:else}
          <!-- Accuracy and Block have no icon of their own in the game's files. -->
          <svg class="talent-node-stat" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6">
            {#if node.statKey === 'attr.hit'}<circle cx="12" cy="12" r="7" /><path d="M12 1v7M12 16v7M1 12h7M16 12h7" />
            {:else}<path d="M4 3h16v9c0 5-3.5 7.5-8 9.5C7.5 19.500 4 17 4 12ZM4 10h16" />{/if}
          </svg>
        {/if}
        <img class="talent-node-picked" src={node.kind === 'minor' ? NODE.smallPicked : NODE.picked} alt="" width="121" height="121" loading="lazy" decoding="async" />
      </span>
      {#if node.kind === 'core'}<span class="talent-node-name"><RubyText text={skillTitle(node.slot)} readings={false} /></span>
      {:else if node.stat}<span class="talent-node-value">+{node.stat.value}</span>{/if}
    </button>
  {/each}
</div>
</div>

<div id="talent-detail" class="game-detail" aria-live="polite">
  {#if current?.kind === 'core'}
    {#key `${character.id}-${current.slot}`}
      <SkillPanel skill={skillOf(current.slot)} {locale} title={skillTitle(current.slot)} tone={current.slot === 1 ? 'chip' : 'chip-jade'} />
    {/key}
  {:else if current}
    <div class="tile">
      <span class="chip chip-gold"><RubyText text={t(locale, current.kind === 'major' ? 'characters.talentMajor' : 'characters.talentMinor')} /></span>
      <ul class="-mx-3"><TalentPanel talent={current.talent} {locale} /></ul>
    </div>
  {/if}
</div>
</div>
