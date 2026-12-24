/**
 * Pictures the site takes from the unpacked game packages on R2.
 *
 * The owner uploads whole game versions as they are: thousands of files under
 * clean_{version}/ and backfill_{version}/, most of them menu parts and textures
 * the site has no use for. Only the files named here are indexed, each
 * into a section of data/assets/media-registry.json. They fill names that have
 * no picture yet; a file in the bucket's own folders (icons/, roles/, ...)
 * always comes first, as those are the same pictures in a lighter format.
 */
const PACKAGE = /^((?:clean|backfill)_[^/]+)\//;
const SPRITE = /\/bundles\/(.+)\/Sprite\/([^/]+)$/;

const PICKS = [
  // Class talents (HeroTalentNode.Icon).
  { folder: 'window-herolist_assets_all', file: /^Trait_Icon_\w+\.png$/, section: 'icons' },
  // Currencies (Res.Icon).
  { folder: 'ui-sprite-common_assets_all', file: /^(?:cree|psyche)\.png$/, section: 'icons' },
  // Gifts, named by item ID.
  { folder: 'ui-sprite_assets_assets/remote/sprite/avg', file: /^item_82\d{4}\.png$/, section: 'icons' },
  // Abyss supports (Buff.Icon) and the route's picture (Tower.Banner).
  { folder: 'ui-sprite_assets_assets/remote/remaster/sprite/abyss', file: /^AbyssBuff_9\d{4}\.png$/, section: 'icons' },
  { folder: 'ui-sprite_assets_assets/remote/remaster/sprite/abyss', file: /^AbyssTower_1001\.png$/, section: 'scenes' },
  // Resource dungeons (ResDungeon.BannerIcon).
  { folder: 'window-stage_assets_all', file: /^ResDungeonBanner_\d{4}\.png$/, section: 'scenes' },
  { folder: 'spritemonster_assets_assets/remote/sprite/mosterheadicon', file: /^Monster_Square_Head_Coviello\.png$/, section: 'head' },
  { folder: 'sprite-hero_assets_assets/remote/sprite/herosprite/heroskinlist', file: /^Skin_List_(?:KPW-3|RTW-5|Ricochet)Sub1_1\.png$/, section: 'skins' },
  // Square portraits. The package holds a round and a square file of each under
  // one name, told apart only by a number; these are the square ones.
  {
    folder: 'sprite-subcard_assets_assets/remote/sprite/subcardsprite/legacy',
    file: /^Role_List2_(?:KPW-3Sub1_1|RTW-5Sub1_1|RicochetSub1_1_-1007056053708988529|FavorAXE_1_4417176335275382578|FavorMikololo_1_-1863602403834177145)\.png$/,
    section: 'roles'
  }
];

/** Name of the package a key belongs to ("clean_0.1.3"), or null. */
export function packageOf(key) {
  return key.match(PACKAGE)?.[1] ?? null;
}

/** Library section and game name of a package file the site uses, or null. */
export function packagePick(key) {
  if (!packageOf(key)) return null;
  const [, folder, file] = key.match(SPRITE) ?? [];
  const pick = folder && PICKS.find((entry) => entry.folder === folder && entry.file.test(file));
  return pick ? { section: pick.section, name: file.replace(/(?:_-?\d{15,})?\.png$/, '') } : null;
}

/** Reports of the unpacking tool at the top of the bucket: no assets. */
export const isReport = (key) => /^[^/]+\.(?:json|log|txt)$/.test(key);
