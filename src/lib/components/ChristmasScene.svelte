<script lang="ts">
  import ContourLines from './ContourLines.svelte';

  // The picture of the Christmas window (NewsPopup.svelte): a string of lights along the tear line,
  // falling snow, and a gift that opens by itself with this year's present on a ticket. All of it is
  // drawn here, and none of it says more than the text below does.
  const BULBS = ['red', 'gold', 'green', 'white'];
  /** Where each stands and how big it is, the ones in front last. */
  const TREES = [[116, 132, 0.8], [496, 131, 0.75], [-72, 131, 0.8], [672, 133, 0.8], [172, 137, 1.1], [440, 136, 1.05], [52, 136, 1], [556, 137, 1.1], [-14, 137, 0.95], [-128, 135, 1.05], [618, 137, 0.9], [728, 136, 1.05]];
  /** The same for the sparkles around the ticket. */
  const SPARKS = [[214, 34, 1], [392, 22, 1.2], [404, 70, 0.8], [200, 78, 0.8], [300, 14, 0.7]];
</script>

<div class="scene" aria-hidden="true">
  <ContourLines className="scene-contour" />
  <span class="snow snow-far"></span>

  <!-- One drawing in three sheets, so that the ticket can rise between the box and its lid. -->
  <svg class="sheet" viewBox="0 0 600 150">
    <defs>
      <g id="scene-tree">
        <path class="tree" d="M0-88 17-62H9L25-38H14L33-10H4V0H-4V-10H-33L-14-38H-25L-9-62H-17Z" />
        <path class="tree-snow" d="M0-88 17-62 8-66 0-61-8-66-17-62ZM9-62 25-38 13-43 0-37-13-43-25-38-9-62 0-56ZM14-38 33-10 17-16 0-10-17-16-33-10-14-38 0-31Z" />
      </g>
    </defs>
    {#each TREES as [x, y, size] (x)}
      <use href="#scene-tree" transform="translate({x} {y}) scale({size})" />
    {/each}
    <path class="ground" d="M-300 128Q-150 120 0 131Q75 119 160 130T330 128T480 129T600 125Q750 134 900 126V150H-300Z" />
    <path class="box-inside" d="M256 88H344V100H256Z" />
  </svg>

  <svg class="sheet present" viewBox="0 0 600 150">
    <g class="present-rise">
      <path class="present-card" d="M222 26H378V45A6 6 0 0 0 378 57V76H222V57A6 6 0 0 0 222 45Z" />
      <path class="present-stub" d="M222 26H266V76H222V57A6 6 0 0 0 222 45Z" />
      <path class="present-tear" d="M266 30V74" />
      <text class="present-code" x="245" y="58">RU</text>
      <text class="present-name" x="321" y="57">Русский</text>
    </g>
  </svg>

  <svg class="sheet" viewBox="0 0 600 150">
    <g class="box">
      <path class="box-front" d="M256 94H344V140H256Z" />
      <path class="box-shade" d="M256 94H344V100H256Z" />
      <path class="ribbon" d="M292 94H308V140H292Z" />
    </g>
    <g class="lid">
      <path class="box-lid" d="M250 80H350V95H250Z" />
      <path class="ribbon" d="M291 80H309V95H291Z" />
      <path class="ribbon" d="M300 80C286 62 268 62 270 72C271 79 288 81 300 80C312 81 329 79 330 72C332 62 314 62 300 80Z" />
      <path class="ribbon-shade" d="M295 74H305V82H295Z" />
    </g>
    <path class="ground" d="M-300 138Q-150 146 0 143Q110 134 230 140T420 139T600 137Q750 145 900 138V150H-300Z" />
    {#each SPARKS as [x, y, size], index (index)}
      <g transform="translate({x} {y}) scale({size})">
        <path class="spark" style="--at: {index * 0.12}s" d="M0-9 2.3-2.3 9 0 2.3 2.3 0 9-2.3 2.3-9 0-2.3-2.3Z" />
      </g>
    {/each}
  </svg>

  <span class="snow snow-near"></span>
  <span class="lights">
    {#each { length: 6 } as _, swag (swag)}
      <span class="swag">
        {#each [0, 1] as bulb (bulb)}
          <i class="bulb bulb-{BULBS[(swag * 2 + bulb) % BULBS.length]}" style="--at: {((swag * 5 + bulb * 3) % 7) * -0.35}s"></i>
        {/each}
      </span>
    {/each}
  </span>
</div>

<style>
  /* The red of the official tickets, whatever the theme of the site. */
  .scene {
    --contour: rgb(255 255 255 / 0.2);
    position: relative;
    isolation: isolate;
    height: 10rem;
    overflow: hidden;
    contain: strict;
    background:
      radial-gradient(circle at 30% 20%, rgb(255 255 255 / 0.07) 0 1px, transparent 1.5px) 0 0 / 6px 6px,
      radial-gradient(60% 90% at 50% 60%, rgb(255 214 170 / 0.32), transparent 70%),
      linear-gradient(170deg, #d32341 0%, #b81a37 55%, #8f142b 100%);
    user-select: none;
  }
  .scene > :global(.scene-contour) {
    z-index: -1;
  }
  /* As high as the scene, whatever its width: a narrow one cuts trees off, a wide one shows more. */
  .sheet {
    position: absolute;
    top: 0;
    left: 50%;
    height: 100%;
    width: auto;
    max-width: none;
    aspect-ratio: 4;
    translate: -50%;
    overflow: visible;
  }
  .tree {
    fill: #6d0f22;
  }
  .tree-snow {
    fill: rgb(255 255 255 / 0.82);
  }
  .ground {
    fill: #fff;
  }
  .sheet:first-of-type .ground {
    fill: #f3dfe0;
  }
  .box-inside {
    fill: #2a1216;
  }
  .box-front {
    fill: #f6ece3;
  }
  .box-shade,
  .ribbon-shade {
    fill: rgb(60 20 10 / 0.22);
  }
  .box-lid {
    fill: #fffaf4;
    stroke: rgb(120 60 40 / 0.25);
  }
  .ribbon {
    fill: #d9ab52;
  }
  .present-card {
    fill: #fffaf4;
  }
  .present-stub {
    fill: #1b1b1d;
  }
  .present-tear {
    fill: none;
    stroke: #1b1b1d;
    stroke-width: 1.5;
    stroke-dasharray: 3 3;
  }
  .present-code,
  .present-name {
    text-anchor: middle;
    font: 800 20px/1 var(--font-sans);
    fill: #c41d3b;
  }
  .present-code {
    font: 400 19px/1 var(--font-num);
    fill: #fff;
  }
  .spark {
    fill: #ffe9bf;
  }
  .present-rise,
  .lid,
  .box,
  .spark {
    transform-box: fill-box;
    transform-origin: 50% 50%;
  }
  /* The end of the opening, which is also the still picture: the lid leans on the box. */
  .present-rise {
    transform: rotate(-3deg);
  }
  .lid {
    transform: translate(82px, 41px) rotate(68deg);
  }

  /* Flakes on tiles: a sheet one tile higher than the scene moves down by one tile, over and over.
     The tiles are equally high; their widths differ, so that the flakes stand in no pattern. */
  .snow {
    --tile: 120px;
    position: absolute;
    inset: calc(var(--tile) * -1) 0 0;
    background:
      radial-gradient(circle, #fff 1.4px, transparent 2px) 12px 20px / 97px 120px,
      radial-gradient(circle, #fff 1px, transparent 1.6px) 55px 62px / 71px 120px,
      radial-gradient(circle, #fff 1.2px, transparent 1.8px) 78px 95px / 113px 120px;
    opacity: 0.6;
    pointer-events: none;
  }
  .snow-far {
    z-index: -1;
  }
  .snow-near {
    --tile: 180px;
    background:
      radial-gradient(circle, #fff 2.2px, transparent 3px) 30px 26px / 149px 180px,
      radial-gradient(circle, #fff 1.8px, transparent 2.6px) 104px 74px / 211px 180px,
      radial-gradient(circle, #fff 2px, transparent 2.8px) 60px 132px / 173px 180px;
    opacity: 0.85;
  }

  .lights {
    position: absolute;
    inset: -5px -0.5rem auto;
    display: flex;
  }
  .swag {
    position: relative;
    flex: 1;
    height: 15px;
    border-bottom: 2px solid #1b1b1d;
    border-radius: 0 0 50% 50% / 0 0 100% 100%;
  }
  .bulb {
    --glow: #ff5a74;
    position: absolute;
    left: -4px;
    top: 5px;
    width: 8px;
    height: 12px;
    border-radius: 45% 45% 50% 50%;
    background: linear-gradient(#1b1b1d 0 3px, var(--glow) 3px);
    box-shadow: 0 3px 9px 1px var(--glow);
  }
  .bulb:last-child {
    left: calc(50% - 4px);
    top: 13px;
  }
  .bulb-gold {
    --glow: #ffd27a;
  }
  .bulb-green {
    --glow: #6fd68a;
  }
  .bulb-white {
    --glow: #fff6e4;
  }

  @media (prefers-reduced-motion: no-preference) {
    .snow {
      animation: snow-fall 7s linear infinite;
    }
    .snow-near {
      animation-duration: 6s;
    }
    .bulb {
      animation: bulb-glow 2.45s ease-in-out var(--at) infinite;
    }
    .box {
      animation: gift-shake 0.7s ease-in-out 0.45s both;
    }
    .lid {
      animation:
        gift-shake 0.7s ease-in-out 0.45s backwards,
        lid-off 0.8s cubic-bezier(0.3, 0.7, 0.4, 1) 1.15s both;
    }
    .present-rise {
      animation: present-rise 0.9s cubic-bezier(0.25, 1.4, 0.45, 1) 1.2s both;
    }
    .present {
      animation: present-float 4s ease-in-out 2.2s infinite;
    }
    .spark {
      animation:
        spark-out 0.6s var(--ease-quart) calc(1.45s + var(--at)) backwards,
        spark-blink 2.6s ease-in-out calc(2.2s + var(--at) * 4) 4;
    }
  }
  @keyframes snow-fall {
    to {
      transform: translateY(var(--tile));
    }
  }
  @keyframes bulb-glow {
    50% {
      opacity: 0.4;
    }
  }
  @keyframes gift-shake {
    0%,
    100% {
      transform: none;
    }
    20%,
    60% {
      transform: rotate(-3deg) translateY(-2px);
    }
    40%,
    80% {
      transform: rotate(3deg);
    }
  }
  @keyframes lid-off {
    from {
      transform: none;
    }
    45% {
      transform: translate(48px, -44px) rotate(28deg);
    }
  }
  @keyframes present-rise {
    from {
      transform: translateY(58px) scale(0.12);
      opacity: 0;
    }
    25% {
      opacity: 1;
    }
  }
  @keyframes present-float {
    50% {
      transform: translateY(-3px);
    }
  }
  @keyframes spark-out {
    from {
      transform: scale(0) rotate(-90deg);
    }
  }
  @keyframes spark-blink {
    50% {
      transform: scale(0.5);
      opacity: 0.4;
    }
  }

  @media (width < 40rem) {
    .scene {
      height: 8.25rem;
    }
  }
  @media (height < 30rem) {
    .scene {
      height: 6rem;
    }
  }
  @media (forced-colors: active) {
    .scene {
      display: none;
    }
  }
</style>
