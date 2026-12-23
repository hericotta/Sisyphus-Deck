<script lang="ts">
  import { onMount } from 'svelte';
  import { BGM_TRACKS, bgm, readStoredBgm, storeBgm, trackTitle } from '#lib/bgm.svelte';

  let { locale = 'en' }: { locale?: string } = $props();

  const VOLUME = 0.5;
  /** Volume while a voice clip plays (bgm.ducked). */
  const DUCKED = 0.1;
  const level = () => (bgm.ducked ? DUCKED : VOLUME);
  const FADE_MS = 700;

  let audio: HTMLAudioElement | undefined = $state();
  let ready = $state(false);
  let resumeAt = 0;
  let fadeTimer: ReturnType<typeof setInterval> | undefined;
  let removeGestureListeners: (() => void) | null = null;

  /** Volume ramp on a timer (not rAF, which stops in background tabs). iOS ignores volume. */
  function fade(to: number, done?: () => void) {
    clearInterval(fadeTimer);
    const el = audio;
    if (!el) return;
    const from = el.volume;
    const start = performance.now();
    fadeTimer = setInterval(() => {
      const k = Math.min(1, (performance.now() - start) / FADE_MS);
      el.volume = Math.min(1, Math.max(0, from + (to - from) * k));
      if (k >= 1) {
        clearInterval(fadeTimer);
        done?.();
      }
    }, 30);
  }

  function setMediaSession() {
    if (!('mediaSession' in navigator)) return;
    navigator.mediaSession.metadata = new MediaMetadata({
      title: trackTitle(bgm.track, locale).text,
      artist: locale === 'zh' ? '赤潮：零纪元' : locale === 'ja' ? '赤潮ZeroERA' : 'Scarlet Tide: ZeroERA',
      album: 'OST'
    });
    navigator.mediaSession.setActionHandler('play', () => {
      bgm.enabled = true;
      void start();
    });
    navigator.mediaSession.setActionHandler('pause', () => bgm.turnOff());
  }

  async function start() {
    const el = audio;
    if (!el) return;
    const track = bgm.track;
    if (el.dataset.track !== track.id) {
      if (el.dataset.track) resumeAt = 0;
      el.dataset.track = track.id;
      // Media fragment: resume where the last page left off (first start only).
      el.src = resumeAt > 0 && resumeAt < track.duration ? `${track.src}#t=${resumeAt}` : track.src;
      el.volume = 0;
    }
    try {
      await el.play();
      resumeAt = 0;
      bgm.blocked = false;
      setMediaSession();
      fade(level());
    } catch (error) {
      if ((error as DOMException)?.name === 'NotAllowedError') {
        bgm.blocked = true;
        waitForGesture();
      }
    }
  }

  function stop() {
    removeGestureListeners?.();
    bgm.blocked = false;
    const el = audio;
    if (!el || el.paused) return;
    fade(0, () => {
      if (!bgm.wanted) el.pause();
    });
  }

  /** Autoplay was refused: start on the first click, tap or key press anywhere. */
  function waitForGesture() {
    if (removeGestureListeners) return;
    const events = ['pointerup', 'keydown', 'touchend'] as const;
    const go = () => {
      removeGestureListeners?.();
      if (bgm.wanted) void start();
    };
    for (const name of events) window.addEventListener(name, go, { capture: true });
    removeGestureListeners = () => {
      for (const name of events) window.removeEventListener(name, go, { capture: true });
      removeGestureListeners = null;
    };
  }

  /** Where the user's own track is; a page's track is not resumed. */
  function position(): number {
    return (audio?.dataset.track === bgm.trackId && audio.currentTime) || resumeAt;
  }

  onMount(() => {
    const stored = readStoredBgm();
    if (BGM_TRACKS.some((track) => track.id === stored.track)) bgm.trackId = stored.track!;
    resumeAt = typeof stored.time === 'number' ? stored.time : 0;
    bgm.enabled = stored.enabled === true;
    ready = true;

    const save = () => storeBgm(position());
    const onVisibility = () => document.visibilityState === 'hidden' && save();
    window.addEventListener('pagehide', save);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pagehide', save);
      document.removeEventListener('visibilitychange', onVisibility);
      removeGestureListeners?.();
      clearInterval(fadeTimer);
    };
  });

  $effect(() => {
    void bgm.ducked;
    if (audio && bgm.wanted && !audio.paused) fade(level());
  });

  $effect(() => {
    const wanted = bgm.wanted;
    void bgm.track.id;
    if (!ready) return;
    if (wanted) void start();
    else stop();
    // Before the first start the element is empty: keep the saved position.
    storeBgm(position());
  });
</script>

<audio
  bind:this={audio}
  loop
  preload="none"
  onplay={() => (bgm.playing = true)}
  onpause={() => (bgm.playing = false)}
></audio>
