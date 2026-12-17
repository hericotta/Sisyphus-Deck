/**
 * Background music: shared state for the settings panel (SettingsMenu) and the
 * single <audio> element in the root layout (BgmPlayer), which survives client
 * navigation. Off by default; the choice is kept in localStorage.
 */
import { R2_PUBLIC_BASE } from '#lib/assets';

/** title: official English title (shown in VI and EN); titleZh: official Chinese title. */
export type BgmTrack = { id: string; title: string; titleZh: string; src: string; duration: number };

// Game OST. The first two were supplied by the site owner (static/audio, AAC
// remuxed without re-encoding); the third is on R2 (bgm/, game file Bgm_Character).
// Official titles: the game's Bilibili channel (赤潮零纪元) posts 「RED TIDE-赤红潮汐」;
// 无尽航程 is the Bridge background music (UI.BoardBg.BgmName.1) and 悠闲午后 the
// Crew Quarters one (UI.BoardBg.BgmName.4, BoardBg.Bgm = Bgm_Character).
export const BGM_TRACKS: BgmTrack[] = [
  { id: 'red-tide', title: 'RED TIDE', titleZh: '赤红潮汐', src: '/audio/bgm-red-tide.m4a', duration: 117 },
  { id: 'endless-voyage', title: 'The Endless Voyage', titleZh: '无尽航程', src: '/audio/bgm-endless-voyage.m4a', duration: 180 },
  {
    id: 'leisurely-afternoon',
    title: 'Leisurely Afternoon',
    titleZh: '悠闲午后',
    src: `${R2_PUBLIC_BASE}/bgm/Bgm_Character.mp3`,
    duration: 125
  }
];

/** Chinese pages use the Chinese title; Vietnamese and English pages use the official English one. */
export function trackTitle(track: BgmTrack, locale: string): { text: string; lang: string } {
  return locale === 'zh' ? { text: track.titleZh, lang: 'zh-Hans' } : { text: track.title, lang: 'en' };
}

const STORAGE_KEY = 'bgm';

class BgmState {
  /** The user wants music on. */
  enabled = $state(false);
  trackId = $state(BGM_TRACKS[0].id);
  /** Audio is actually playing. */
  playing = $state(false);
  /** Enabled, but the browser blocked autoplay until the next user gesture. */
  blocked = $state(false);
  /** A voice clip is playing: the music is lowered (BgmPlayer). */
  ducked = $state(false);

  get track(): BgmTrack {
    return BGM_TRACKS.find((track) => track.id === this.trackId) ?? BGM_TRACKS[0];
  }
}

export const bgm = new BgmState();

type Stored = { enabled?: boolean; track?: string; time?: number };

export function readStoredBgm(): Stored {
  try {
    const value = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
    return value && typeof value === 'object' ? value : {};
  } catch {
    return {};
  }
}

export function storeBgm(time = 0): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ enabled: bgm.enabled, track: bgm.trackId, time: Math.round(time * 10) / 10 }));
  } catch {
    /* storage unavailable */
  }
}

export function formatDuration(seconds: number): string {
  return `${Math.floor(seconds / 60)}:${String(Math.round(seconds % 60)).padStart(2, '0')}`;
}
