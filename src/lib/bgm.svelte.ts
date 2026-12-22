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
const CURATED_TRACKS: BgmTrack[] = [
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

// Game OST imported from R2 (bgm/). Titles are the internal track names - no
// official titles are known for them - and durations are 0 (the audio element
// reports the real length at playback).
const ARCHIVE_TRACKS: BgmTrack[] = [
  { id: 'avg-comedy', title: 'AVG Comedy', titleZh: '', src: `${R2_PUBLIC_BASE}/bgm/Bgm_Avg_Comedy.mp3`, duration: 0 },
  { id: 'avg-daily', title: 'AVG Daily', titleZh: '', src: `${R2_PUBLIC_BASE}/bgm/Bgm_Avg_Daily.mp3`, duration: 0 },
  { id: 'avg-daily-2', title: 'AVG Daily 2', titleZh: '', src: `${R2_PUBLIC_BASE}/bgm/Bgm_Avg_Daily_2.mp3`, duration: 0 },
  { id: 'avg-intrigue', title: 'AVG Intrigue', titleZh: '', src: `${R2_PUBLIC_BASE}/bgm/Bgm_Avg_Intrigue.mp3`, duration: 0 },
  { id: 'avg-prebattle', title: 'AVG Prebattle', titleZh: '', src: `${R2_PUBLIC_BASE}/bgm/Bgm_Avg_Prebattle.mp3`, duration: 0 },
  { id: 'avg-sad-full', title: 'AVG Sad Full', titleZh: '', src: `${R2_PUBLIC_BASE}/bgm/Bgm_Avg_Sad_Full.mp3`, duration: 0 },
  { id: 'avg-sad-simple', title: 'AVG Sad Simple', titleZh: '', src: `${R2_PUBLIC_BASE}/bgm/Bgm_Avg_Sad_Simple.mp3`, duration: 0 },
  { id: 'avg-sentimental-temp', title: 'AVG Sentimental Temp', titleZh: '', src: `${R2_PUBLIC_BASE}/bgm/Bgm_Avg_Sentimental_Temp.mp3`, duration: 0 },
  { id: 'avg-warm', title: 'AVG Warm', titleZh: '', src: `${R2_PUBLIC_BASE}/bgm/Bgm_Avg_Warm.mp3`, duration: 0 },
  { id: 'battle-result-defeat', title: 'Battle Result Defeat', titleZh: '', src: `${R2_PUBLIC_BASE}/bgm/Bgm_Battle_Result_Defeat.mp3`, duration: 0 },
  { id: 'battle-result-victory', title: 'Battle Result Victory', titleZh: '', src: `${R2_PUBLIC_BASE}/bgm/Bgm_Battle_Result_Victory.mp3`, duration: 0 },
  { id: 'battle-victoria-01', title: 'Battle Victoria 01', titleZh: '', src: `${R2_PUBLIC_BASE}/bgm/Bgm_Battle_Victoria_01.mp3`, duration: 0 },
  { id: 'gacha', title: 'Gacha', titleZh: '', src: `${R2_PUBLIC_BASE}/bgm/Bgm_Gacha.mp3`, duration: 0 },
  { id: 'gacha-result', title: 'Gacha Result', titleZh: '', src: `${R2_PUBLIC_BASE}/bgm/Bgm_Gacha_Result.mp3`, duration: 0 },
  { id: 'gacha-sequence-01', title: 'Gacha Sequence 01', titleZh: '', src: `${R2_PUBLIC_BASE}/bgm/Bgm_Gacha_Sequence_01.mp3`, duration: 0 },
  { id: 'gacha-sequence-02', title: 'Gacha Sequence 02', titleZh: '', src: `${R2_PUBLIC_BASE}/bgm/Bgm_Gacha_Sequence_02.mp3`, duration: 0 },
  { id: 'nova-chapter-select', title: 'Nova Chapter Select', titleZh: '', src: `${R2_PUBLIC_BASE}/bgm/Bgm_Nova_Chapter_Select.mp3`, duration: 0 },
  { id: 'nova-fight', title: 'Nova Fight', titleZh: '', src: `${R2_PUBLIC_BASE}/bgm/Bgm_Nova_Fight.mp3`, duration: 0 },
  { id: 'prologue-boss-phase1', title: 'Prologue Boss Phase 1', titleZh: '', src: `${R2_PUBLIC_BASE}/bgm/Bgm_Prologue_Boss_Phase1.mp3`, duration: 0 },
  { id: 'prologue-boss-phase2', title: 'Prologue Boss Phase 2', titleZh: '', src: `${R2_PUBLIC_BASE}/bgm/Bgm_Prologue_Boss_Phase2.mp3`, duration: 0 },
  { id: 'purchase', title: 'Purchase', titleZh: '', src: `${R2_PUBLIC_BASE}/bgm/Bgm_Purchase.mp3`, duration: 0 },
  { id: 'sisyphus-top-home', title: 'Sisyphus Top Home', titleZh: '', src: `${R2_PUBLIC_BASE}/bgm/Bgm_Sisyphus_Top_Home.mp3`, duration: 0 },
  { id: 'ui-abyss-01', title: 'UI Abyss 01', titleZh: '', src: `${R2_PUBLIC_BASE}/bgm/Bgm_Ui_Abyss_01.mp3`, duration: 0 },
  { id: 'ui-login-01', title: 'UI Login 01', titleZh: '', src: `${R2_PUBLIC_BASE}/bgm/Bgm_Ui_Login_01.mp3`, duration: 0 },
  { id: 'ui-main-01', title: 'UI Main 01', titleZh: '', src: `${R2_PUBLIC_BASE}/bgm/Bgm_Ui_Main_01.mp3`, duration: 0 }
];

export const BGM_TRACKS: BgmTrack[] = [...CURATED_TRACKS, ...ARCHIVE_TRACKS];

/** Chinese pages use the Chinese title; Vietnamese and English pages use the official English one. */
export function trackTitle(track: BgmTrack, locale: string): { text: string; lang: string } {
  return locale === 'zh' && track.titleZh ? { text: track.titleZh, lang: 'zh-Hans' } : { text: track.title, lang: 'en' };
}

const STORAGE_KEY = 'bgm';

class BgmState {
  /** The user wants music on. */
  enabled = $state(false);
  trackId = $state(BGM_TRACKS[0].id);
  /** Track the open page brings along (the music of a story script), or null. */
  pageTrackId = $state<string | null>(null);
  /** The user wants to hear the page's track; not stored. */
  pageMusic = $state(false);
  /** Audio is actually playing. */
  playing = $state(false);
  /** Enabled, but the browser blocked autoplay until the next user gesture. */
  blocked = $state(false);
  /** A voice clip is playing: the music is lowered (BgmPlayer). */
  ducked = $state(false);

  private get onPageTrack(): boolean {
    return this.pageMusic && this.pageTrackId !== null;
  }

  /** Something should be playing. */
  get wanted(): boolean {
    return this.enabled || this.onPageTrack;
  }

  get track(): BgmTrack {
    const id = this.onPageTrack ? this.pageTrackId : this.trackId;
    return BGM_TRACKS.find((track) => track.id === id) ?? BGM_TRACKS[0];
  }

  /** The user's own choice (settings) also ends the page's music. */
  choose(id: string): void {
    this.trackId = id;
    this.enabled = true;
    this.pageMusic = false;
  }

  turnOff(): void {
    this.enabled = false;
    this.pageMusic = false;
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
