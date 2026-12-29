<script lang="ts">
  /** A character's figure in the story, where there is no splash art. The sheet can hold more than the
      figure and is squeezed: its left share is shown, stretched back to the figure's true shape. */
  let { figure, title = '', className = '' }: { figure: { src: string; w: number; h: number; share: number }; title?: string; className?: string } = $props();
</script>

<div class="mx-auto max-w-full overflow-hidden {className}" style:aspect-ratio="{figure.w} / {figure.h}" data-story-figure>
  <img src={figure.src} alt={title} width={figure.w} height={figure.h} decoding="async" draggable="false" class="h-full max-w-none" style:width="{100 / figure.share}%" />
</div>
