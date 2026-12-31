/**
 * Pictures the site takes from the unpacked game packages on R2.
 *
 * The owner uploads whole game versions as they are: thousands of files under
 * clean_{version}/, backfill_{version}/ and resources_{version}/ (what the installed
 * app carries itself), most of them menu parts and textures the site has no use for. Only the files named here are indexed, each
 * into a section of data/assets/media-registry.json: cut-out pictures (Sprite/), or
 * whole textures where `kind` says so. They fill names that have
 * no picture yet; a file in the bucket's own folders (icons/, roles/, ...)
 * always comes first, as those are the same pictures in a lighter format.
 */
const PACKAGE = /^((?:clean|backfill|resources)_[^/]+)\//;
const PICTURE = /\/(?:bundles|assets_from_serialized)\/(.+)\/(Sprite|Texture2D)\/([^/]+)$/;

const PICKS: { folder: string; file: RegExp; section: string; kind?: string }[] = [
  // Class talents (HeroTalentNode.Icon).
  { folder: 'window-herolist_assets_all', file: /^Trait_Icon_\w+\.png$/, section: 'icons' },
  // Currencies (Res.Icon).
  { folder: 'ui-sprite-common_assets_all', file: /^(?:cree|psyche)\.png$/, section: 'icons' },
  // Scarlet Crystal (Res.Icon), Everlight Key and first archive (Goods.Icon): the folder has no name.
  { folder: '3959510e7aaa9e74a8515b15b7e57c45', file: /^(?:coralite|classic_calling_card|archives_tier1)\.png$/, section: 'icons' },
  // The phone's own signs for the items used on it (PHONE_ICON in items.ts).
  { folder: 'ui-sprite_assets_assets/remote/remaster/sprite/homeland/phonechat', file: /^icon_pc_(?:supply|dice|mind|trace|calendar|letter)\.png$/, section: 'icons' },
  // The two dishes whose file is called what the dish is (DISH_ICON in items.ts).
  { folder: 'ui-sprite_assets_assets/remote/sprite/avg', file: /^icon_cook_(?:fish_and_fries|seafood_pot)\.png$/, section: 'icons' },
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
  },
  // Emblem of a stage chapter (StageChapter.ChaperIcon).
  { folder: 'commonart_assets_assets/remote/sprite/countryicon', file: /^country_(?:nova|ship|victoria)\.png$/, section: 'icons' },
  // Emblem of a class behind its talents (HeroTalentLayout.Bg).
  { folder: 'window-herolist_assets_all', file: /^Bg_(?:Output|Support|Warrior)\.png$/, section: 'ui' },
  // Rows of the formation and the two kinds of damage (RoleIcon.svelte).
  { folder: 'ui-sprite-herolist_assets_all', file: /^icon_(?:qianpai|zhongpai|houpai|wuli_bai|fashu_bai)\.png$/, section: 'icons' },
  // The game's character screen (src/lib/hero-screen.ts): the shards of the Reconstruction with the
  // six cuts of each character, the plates of the roster, and the nodes of the talent tree.
  {
    folder: 'ui-sprite-herolist_assets_all',
    file: /^(?:synergy_\d{4}_[1-6]|chongou_img_(?:(?:bolishang|xuanzhong)[1-6]|suipain[13467])|xihen_btn_touxiangdi_(?:hong|huang|lan|lv|zi)|equipment_icon_(?:gongji|fangyu)_bai)\.png$/,
    section: 'ui'
  },
  { folder: 'window-herolist_assets_all', file: /^xihen_img_(?:(?:jineng|tianfu)jiedian_huan|xiaotianfudi1|dayuandi|xuanzhongquan[12])\.png$/, section: 'ui' },
  { folder: 'ui-sprite_assets_assets/remote/remaster/sprite/homeland/stagebattle', file: /^combat_icon_(?:gongji|xueliang)\.png$/, section: 'ui' },
  // The four faces of a deck battle. The package holds two sets of the names emote_1 to emote_4;
  // these are the round ones, in the order of UI.SDeck.Emote.1-4.
  {
    folder: 'window-activity_assets_all',
    file: /^emote_(?:1|2_-2231806805259208453|3_4319179630024571621|4_8113103923747910163)\.png$/,
    section: 'icons'
  },
  // Expedition: icons of the breakthroughs (UI.TDGame.Hex.{name}) and maps of the challenges.
  { folder: 'window-activity_assets_all', file: /^hex_[A-Z][A-Za-z]+\.png$/, section: 'activity' },
  { folder: 'window-activity_assets_all', file: /^thumb_(?:c[123]|endless)\.png$/, section: 'activity' },
  // Small figures of the crew ("QQ人") and of two monsters.
  {
    folder: 'window-activity_assets_all',
    file: /^(?:AXE|Andoni|Cangqi|Fang|Heming|Igna|Joshua|KPW-3|Laimont|Liufeng|LuWuyuan|Mikololo|Oday|Opray|Piece|RTW-5|Ricochet|Rydon|Sacador|Scorpion|Serval|Serverin|Zero|Guiyi|heibanglaoda)\.png$/,
    section: 'activity'
  },
  // Banner of the kitchen (src/lib/page-art.ts).
  { folder: 'window-activity_assets_all', file: /^lemon_entry_card\.png$/, section: 'scenes' },
  // Recruitment banners (gacha.ts).
  { folder: 'ui-sprite_assets_assets/remote/remaster/sprite/homeland/gacha', file: /^img_(?:cktab_1[12]|ckbannerzx0[12])\.png$/, section: 'activity' },
  // The crew photos that photos/ does not have.
  {
    folder: 'ui-sprite-common_assets_all',
    file: /^farewell_photo_(?:AXE|Andoni|Coviello|Fang|Heming|Joshua|Liufeng|Oday|Opray|Ricochet|Sacador|Scorpion|Serval|Severin|Yuri)\.png$/,
    section: 'photos'
  },
  // Story figures of the two characters to come (upcoming.ts).
  { folder: 'commonart_assets_assets/remote/spineasset/tachiespine', file: /^Tachie_(?:Cangqi|LuWuyuan)\.png$/, section: 'tachie', kind: 'Texture2D' },
  // Laimont's Kitchen: what goes into the dishes, done to the right point, and the five stations.
  {
    folder: 'window-lemonkitchenai_assets_all',
    file: /^ai_(?:a_(?:base(?:Cocoa|DarkChoco|Matcha|Vanilla)_2|layer(?:Blueberry|Cream|Honey|Jam|Strawberry)_b|swirl|sand(?:Bacon|Cheese|Ham|Lettuce|Tomato)_b|sand(?:Egg|Toast)_2)|ui_(?:blueberry|cranberry|honeyBalls|strawberry)|v7_sand(?:Beef|PepperBeef)_2|v9_plateIcon_(?:donut|fries|nuggets|tart)|v6_season_(?:chili|cinnamon|nori|sugar)_0|sc_(?:coconut|foam|pearl)|v8_bg(?:Counter|Bake|Fry|Build|Drink))\.png$/,
    section: 'activity'
  }
];

/** Name of the package a key belongs to ("clean_0.1.3"), or null. */
export function packageOf(key: string) {
  return key.match(PACKAGE)?.[1] ?? null;
}

/** Library section and game name of a package file the site uses, or null. */
export function packagePick(key: string) {
  if (!packageOf(key)) return null;
  const [, folder, kind, file] = key.match(PICTURE) ?? [];
  const pick = folder && PICKS.find((entry) => entry.folder === folder && (entry.kind ?? 'Sprite') === kind && entry.file.test(file!));
  return pick ? { section: pick.section, name: file!.replace(/(?:_-?\d{15,})?\.png$/, '') } : null;
}

/** Reports of the unpacking tool at the top of the bucket: no assets. */
export const isReport = (key: string) => /^[^/]+\.(?:json|log|txt)$/.test(key);
