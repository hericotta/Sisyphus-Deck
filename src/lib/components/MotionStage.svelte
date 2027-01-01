<script lang="ts">
  import { onDestroy, onMount } from 'svelte';
  import type { Motion } from '#lib/motions';
  import coreUrl from '../../vendor/live2dcubismcore.min.js?url';

  /**
   * Plays the original model instead of a rendered GIF.
   * Spine is drawn with the canvas runtime (no DOM markup, so the page's
   * Trusted Types policy stays intact). Bytes are the bucket files as stored.
   * Live2D uses the redistributable Cubism core and the model's own textures.
   */
  let { motion, onfail }: { motion: Motion; onfail?: () => void } = $props();

  let host: HTMLDivElement | undefined = $state();
  let canvas: HTMLCanvasElement | undefined = $state();
  let disposed = false;
  let cleanup: (() => void) | null = null;

  function fail() {
    if (!disposed) onfail?.();
  }

  async function loadCubismCore() {
    const windowWithCore = window as Window & { Live2DCubismCore?: unknown };
    if (windowWithCore.Live2DCubismCore) return;
    await new Promise<void>((resolve, reject) => {
      const script = document.createElement('script');
      // require-trusted-types-for blocks a raw script URL. The policy only
      // accepts this origin's Cubism core, which is redistributable.
      const windowWithPolicy = window as Window & {
        __modelRuntime?: { createScriptURL: (value: string) => string };
        trustedTypes?: {
          createPolicy: (
            name: string,
            rules: { createScriptURL: (value: string) => string }
          ) => { createScriptURL: (value: string) => string };
        };
      };
      if (!windowWithPolicy.__modelRuntime && windowWithPolicy.trustedTypes) {
        windowWithPolicy.__modelRuntime = windowWithPolicy.trustedTypes.createPolicy('model-runtime', {
          createScriptURL: (value) => {
            const parsed = new URL(value, window.location.href);
            if (parsed.origin !== window.location.origin || !parsed.pathname.includes('live2dcubismcore')) {
              throw new TypeError('refused');
            }
            return value;
          }
        });
      }
      const url = windowWithPolicy.__modelRuntime ? windowWithPolicy.__modelRuntime.createScriptURL(coreUrl) : coreUrl;
      script.src = url as string;
      script.async = true;
      script.onload = () => resolve();
      script.onerror = () => reject(new Error('Cubism core failed to load'));
      document.head.appendChild(script);
    });
  }

  onMount(() => {
    const element = host;
    if (!element) return;
    let cancelled = false;

    (async () => {
      try {
        if (motion.kind === 'live2d') {
          await loadCubismCore();
          if (cancelled) return;
          const PIXI = await import('pixi.js');
          // Pixi builds uniform setters with new Function, which this site's
          // Trusted Types policy rejects. The patch uses the static setters.
          const { install } = await import('@pixi/unsafe-eval');
          install(PIXI);
          (window as Window & { PIXI?: typeof PIXI }).PIXI = PIXI;
          const { Live2DModel } = await import('pixi-live2d-display/cubism4');
          if (cancelled) return;
          const app = new PIXI.Application({
            backgroundAlpha: 0,
            resizeTo: element,
            antialias: true,
            autoDensity: true,
            resolution: Math.min(window.devicePixelRatio || 1, 2)
          });
          element.appendChild(app.view as HTMLCanvasElement);
          const model = await Live2DModel.from(motion.model, { autoInteract: false });
          if (cancelled) {
            app.destroy(true, { children: true });
            return;
          }
          app.stage.addChild(model as never);
          const fit = () => {
            const width = element.clientWidth || 1;
            const height = element.clientHeight || 1;
            const baseWidth = model.internalModel?.originalWidth || model.width || 1;
            const baseHeight = model.internalModel?.originalHeight || model.height || 1;
            const scale = Math.min(width / baseWidth, height / baseHeight);
            model.scale.set(scale);
            model.x = (width - baseWidth * scale) / 2;
            model.y = (height - baseHeight * scale) / 2;
          };
          fit();
          void model.motion('Idle');
          const observer = new ResizeObserver(fit);
          observer.observe(element);
          cleanup = () => {
            observer.disconnect();
            app.destroy(true, { children: true });
          };
          return;
        }

        if (!canvas || !motion.atlas) return;
        const spine = await import('@esotericsoftware/spine-webgl');
        if (cancelled) return;
        const atlasUrl = motion.atlas;
        const modelUrl = motion.model;
        const binary = motion.kind === 'spine-binary';
        let skeleton: InstanceType<typeof spine.Skeleton> | null = null;
        let animationState: InstanceType<typeof spine.AnimationState> | null = null;
        let view = { x: 0, y: 0, width: 1, height: 1 };

        const frameBounds = (sk: InstanceType<typeof spine.Skeleton>, clipper: InstanceType<typeof spine.SkeletonClipping>) => {
          const offset = new spine.Vector2();
          const size = new spine.Vector2();
          sk.getBounds(offset, size, [], clipper);
          if (!Number.isFinite(size.x) || !Number.isFinite(size.y) || size.x <= 0 || size.y <= 0) return null;
          return { x: offset.x, y: offset.y, width: size.x, height: size.y };
        };

        const player = new spine.SpineCanvas(canvas, {
          webglConfig: { alpha: true, premultipliedAlpha: false },
          app: {
            loadAssets(stage) {
              stage.assetManager.loadTextureAtlas(atlasUrl);
              if (binary) stage.assetManager.loadBinary(modelUrl);
              else stage.assetManager.loadJson(modelUrl);
            },
            initialize(stage) {
              try {
                const atlas = stage.assetManager.require(atlasUrl);
                const loader = new spine.AtlasAttachmentLoader(atlas);
                const skeletonData = binary
                  ? new spine.SkeletonBinary(loader).readSkeletonData(stage.assetManager.require(modelUrl))
                  : new spine.SkeletonJson(loader).readSkeletonData(stage.assetManager.require(modelUrl));
                const sk = new spine.Skeleton(skeletonData);
                sk.setToSetupPose();
                sk.updateWorldTransform(spine.Physics.update);
                const state = new spine.AnimationState(new spine.AnimationStateData(skeletonData));
                const clip = 'idle';
                const animation =
                  skeletonData.findAnimation(clip) ??
                  skeletonData.findAnimation('Idle') ??
                  skeletonData.animations[0] ??
                  null;
                if (animation) state.setAnimation(0, animation.name, true);
                skeleton = sk;
                animationState = state;

                const clipper = stage.renderer.skeletonRenderer.getSkeletonClipping();
                let minX = Infinity;
                let minY = Infinity;
                let maxX = -Infinity;
                let maxY = -Infinity;
                const steps = animation && animation.duration > 0 ? 24 : 1;
                const step = animation && animation.duration > 0 ? animation.duration / steps : 0;
                for (let i = 0; i < steps; i++) {
                  sk.setToSetupPose();
                  if (animation) animation.apply(sk, i * step, i * step, false, [], 1, spine.MixBlend.setup, spine.MixDirection.mixIn);
                  sk.updateWorldTransform(spine.Physics.update);
                  const bounds = frameBounds(sk, clipper);
                  if (!bounds) continue;
                  minX = Math.min(minX, bounds.x);
                  minY = Math.min(minY, bounds.y);
                  maxX = Math.max(maxX, bounds.x + bounds.width);
                  maxY = Math.max(maxY, bounds.y + bounds.height);
                }
                sk.setToSetupPose();
                state.apply(sk);
                sk.updateWorldTransform(spine.Physics.update);
                if (Number.isFinite(minX) && maxX > minX && maxY > minY) {
                  view = { x: minX, y: minY, width: maxX - minX, height: maxY - minY };
                }
              } catch {
                fail();
                stage.dispose();
              }
            },
            update(_stage, delta) {
              if (!skeleton || !animationState) return;
              skeleton.update(delta);
              animationState.update(delta);
              animationState.apply(skeleton);
              skeleton.updateWorldTransform(spine.Physics.update);
            },
            render(stage) {
              if (!skeleton) return;
              const renderer = stage.renderer;
              renderer.resize(spine.ResizeMode.Expand);
              const html = stage.htmlCanvas;
              if (html.width < 2 || html.height < 2) return;
              const zoom =
                html.height / html.width > view.height / view.width ? view.width / html.width : view.height / html.height;
              renderer.camera.position.x = view.x + view.width / 2;
              renderer.camera.position.y = view.y + view.height / 2;
              renderer.camera.zoom = Number.isFinite(zoom) && zoom > 0 ? zoom : 1;
              renderer.camera.update();
              stage.clear(0, 0, 0, 0);
              renderer.begin();
              renderer.drawSkeleton(skeleton, false);
              renderer.end();
            },
            error() {
              fail();
            }
          }
        });
        cleanup = () => player.dispose();
      } catch {
        fail();
      }
    })();

    return () => {
      cancelled = true;
    };
  });

  onDestroy(() => {
    disposed = true;
    cleanup?.();
    cleanup = null;
  });
</script>

<div bind:this={host} class="motion-stage absolute inset-0 z-[1]" data-motion-stage data-motion-kind={motion.kind} data-motion-model={motion.model}>
  {#if motion.kind !== 'live2d'}
    <canvas bind:this={canvas} class="block h-full w-full"></canvas>
  {/if}
</div>

<style>
  .motion-stage :global(canvas) {
    width: 100%;
    height: 100%;
  }
</style>
