import { R2_PUBLIC_BASE } from './assets';

/**
 * Banner scene of each section, shown behind the page title by PageHeader.
 * Values are object keys of game art on R2; tests/assets.test.mjs checks that
 * every one of them exists. The longest matching route prefix wins.
 */
export const PAGE_ART: Record<string, string> = {
  '/characters': 'scenes/bg_dl01_1.webp',
  '/tidemarks': 'scenes/bg_subcard.webp',
  '/equipment': 'scenes/bg_zb.webp',
  '/planner': 'scenes/AVG_SCENE_005.webp',
  '/compare': 'scenes/AVG_SCENE_005.webp',
  '/gacha': 'scenes/bg_jrlt.webp',
  '/resource-totals': 'scenes/bg_sd.webp',
  '/shops': 'scenes/bg_sd.webp',
  '/top-up': 'scenes/bg_sd.webp',
  '/stages': 'scenes/bg_ct01.webp',
  '/resource-dungeons': 'scenes/bg_gkzd02.webp',
  '/abyss': 'scenes/abyss_dock.webp',
  // Tower.Background of the two routes (AbyssTowerBg_1001, AbyssTowerBg_1002).
  '/abyss/shallow-survey': 'ui/abyss_bg_tower_dock.webp',
  '/abyss/perilous-rift': 'scenes/abyss_tower.webp',
  '/enemies': 'scenes/LoadingBg_SisyphusDock.webp',
  '/expedition': 'clean_0.1.3/hot_update/increment_20261204/bundles/window-activity_assets_all/Sprite/qh_bg_td.png',
  '/deck-battle': 'clean_0.1.3/hot_update/increment_20261204/bundles/window-activity_assets_all/Sprite/keyart.png',
  '/laimont-kitchen': 'clean_0.1.3/hot_update/increment_20261204/bundles/window-activity_assets_all/Sprite/lemon_entry_card.png',
  '/piece-blocks': 'clean_0.1.3/hot_update/increment_20261204/bundles/window-activity_assets_all/Sprite/qh_bg_goose.png',
  '/mini-games': 'clean_0.1.3/hot_update/full_20261231/bundles/window-activity_assets_all/Sprite/qh_bg_pipi.png',
  // The kiosk of the shops, which the event has behind its cards.
  '/scratch-cards': 'scenes/bg_sd.webp',
  '/story': 'scenes/AVG_SCENE_010.webp',
  '/life': 'scenes/bg_bb.webp',
  '/cabin-live': 'scenes/board_room.webp',
  '/phone': 'scenes/Chatroom.webp',
  '/items': 'scenes/bg_bb.webp',
  '/drops': 'scenes/bg_chapter_town.webp',
  '/recipes': 'scenes/bg_bdjm.webp',
  '/player-level': 'scenes/bg_pq.webp',
  '/tasks': 'scenes/bg_pq.webp',
  '/achievements': 'scenes/bg_zhhd.webp',
  '/customization': 'scenes/CityStreet.webp',
  '/guide': 'scenes/LoadingBg_SisyphusDock.webp',
  '/profile': 'scenes/board_room.webp',
  '/announcements': 'scenes/bg_ct01.webp',
  '/devlog': 'scenes/bg_zb.webp'
};

/** Height of the faces in a scene that a strip across its middle would cut off (object-position). */
const FACES_AT: Record<string, string> = {
  '/gacha': '50% 24%',
  '/expedition': '50% 14%',
  '/mini-games': '50% 30%'
};

export const pageArtPosition = (pathname: string): string | undefined => FACES_AT[pathname];

export function pageArt(pathname: string): string | null {
  let best = '';
  for (const prefix of Object.keys(PAGE_ART)) {
    if (prefix.length > best.length && (pathname === prefix || pathname.startsWith(`${prefix}/`))) best = prefix;
  }
  return best ? `${R2_PUBLIC_BASE}/${PAGE_ART[best]}` : null;
}
