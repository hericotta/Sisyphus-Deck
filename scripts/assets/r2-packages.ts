/**
 * Pictures the site takes from the unpacked game packages on R2.
 *
 * The owner uploads whole game versions as they are: thousands of files under
 * clean_{version}/, backfill_{version}/ and resources_{version}/ (what the installed
 * app carries itself), most of them menu parts and textures the site has no use for. Only the files named here are indexed, each
 * into a section of data/assets/media-registry.json: cut-out pictures (Sprite/), or
 * whole textures where `kind` says so. They fill names that have
 * no picture yet; a file in the bucket's own folders (icons/, roles/, ...)
 * comes first, as those are the same pictures in a lighter format, unless the game has drawn the
 * picture anew since (`redrawn`). Of a name that several packages hold, the file of the latest one
 * is taken (packageAge).
 */
const PACKAGE = /^((?:clean|backfill|resources)_[^/]+)\//;
const PICTURE = /\/(?:bundles|assets_from_serialized)\/(.+)\/(Sprite|Texture2D)\/([^/]+)$/;

/**
 * `until`: date of the last package whose file of this name is the picture meant.
 * `redrawn`: date of the first package with a new picture under an old name; it replaces the one in
 * the bucket's own folder.
 */
const PICKS: { folder: string; file: RegExp; section: string; kind?: string; until?: number; redrawn?: number }[] = [
  // Drawn anew in the full package of 0.1.3: materials of the classes and talents, two more items,
  // Luo Wuyuan's portrait, the round heads of the characters (roundHead in src/lib/hero-screen.ts),
  // the list cards of two Tidemarks and the head of the scarecrow.
  {
    folder: 'commonart_assets_assets/remote/sprite/itemicon',
    file: /^(?:ie_mid_2200(?:2[5-9]|3[0-3])|ie_talent_[1-3][1-3]|(?:basic|advanced)_(?:attacker|defender|supporter)_badge|ie_home_coin|ie_seed_green)\.png$/,
    section: 'icons',
    kind: 'Texture2D', // square, as the icons they replace
    redrawn: 20261231
  },
  { folder: 'sprite-subcard_assets_assets/remote/sprite/subcardsprite/legacy', file: /^Role_List2_LuWuyuan_1\.png$/, section: 'roles', redrawn: 20261231 },
  { folder: 'sprite-subcard_assets_assets/remote/sprite/subcardsprite/list2', file: /^Role_List_(?:KPW-3|RTW-5)Sub1_2\.png$/, section: 'roles', redrawn: 20261231 },
  { folder: 'sprite-hero_assets_assets/remote/sprite/herosprite/heroroundhead', file: /^Round_Role_Head_[\w-]+_1\.png$/, section: 'head', redrawn: 20261231 },
  { folder: 'spritemonster_assets_assets/remote/sprite/mosterheadicon', file: /^Monster_Square_Head_Scarecrow_AI\.png$/, section: 'head', redrawn: 20261231 },
  // Everything the game keeps an icon for: the items of the tables (Goods.Icon, Box.Icon, ...) and
  // those the texts alone name (ITEM_ICON in items.ts).
  { folder: 'commonart_assets_assets/remote/sprite/itemicon', file: /^[\w-]+\.png$/, section: 'icons' },
  // Signs of the Tidemarks' own talents (HeroTalentNode.Icon), and the skills of the characters who
  // are in the texts alone (upcoming.ts).
  {
    folder: 'commonart_assets_assets/remote/sprite/skill/skillicon',
    file: /^(?:(?:Andoni|Fang|Heming|Igna|Joshua|Laimont|Liufeng|Oday|Rydon|Sacador|Scorpion|Serval)Sub1|SkillIcon_(?:F|Yuri|WuyuanLuo|Farrar)_(?:Attack_[12]|Ultimate_[1-6]))\.png$/,
    section: 'icons'
  },
  // Class talents (HeroTalentNode.Icon).
  { folder: 'window-herolist_assets_all', file: /^Trait_Icon_\w+\.png$/, section: 'icons' },
  // Abyss supports (Buff.Icon) and the route's picture (Tower.Banner).
  { folder: 'ui-sprite_assets_assets/remote/remaster/sprite/abyss', file: /^AbyssBuff_9\d{4}\.png$/, section: 'icons' },
  { folder: 'ui-sprite_assets_assets/remote/remaster/sprite/abyss', file: /^AbyssTower_1001\.png$/, section: 'scenes' },
  // Resource dungeons (ResDungeon.BannerIcon).
  { folder: 'window-stage_assets_all', file: /^ResDungeonBanner_\d{4}\.png$/, section: 'scenes' },
  // Heads of the enemies: one the tables ask for, and those the texts alone name (HEAD_NAME in enemies.ts).
  {
    folder: 'spritemonster_assets_assets/remote/sprite/mosterheadicon',
    file: /^Monster_Square_Head_(?:Coviello|lazhuguai|Pumpkin|Fennu|Xqyz|(?:Tideng|Pianzi|Guishen|NovaOfficer|Yanjiuyuan|Wuran)_AI|(?:StoneMan|GoldToad|Lantern|HotPot|HeixinTanfan|Ditoushe|Liexi|Aoman|Landuo)_placeholder)\.png$/,
    section: 'head'
  },
  { folder: 'sprite-hero_assets_assets/remote/sprite/herosprite/heroskinlist', file: /^Skin_List_(?:(?:KPW-3|RTW-5|Ricochet)Sub1|F|Yuri|Farrar|LuWuyuan)_1\.png$/, section: 'skins' },
  // Backgrounds of the story chapters (AVG_SCENE_… and CG of story-scripts.ts).
  {
    folder: 'ui-sprite_assets_assets/remote/sprite/avg',
    file: /^(?:AVG_SCENE_(?:013_NIGHT|04[1-36-9]|94[356]|WHITE)|avg_cg_0(?:11|20|30))\.png$/i,
    section: 'scenes'
  },
  // Square portraits. The package holds a round and a square file of each under
  // one name, told apart only by a number; these are the square ones.
  {
    folder: 'sprite-subcard_assets_assets/remote/sprite/subcardsprite/legacy',
    file: /^Role_List2_(?:KPW-3Sub1_1|RTW-5Sub1_1|RicochetSub1_1_-1007056053708988529|F_1_-6530273417851102292|Yuri_1_-1568596914912417362|Farrar_1|FarrarSub1_1|FavorAXE_1_4417176335275382578|FavorMikololo_1_-1863602403834177145)\.png$/,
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
  // Scenes of the event pages (src/lib/page-art.ts).
  { folder: 'window-activity_assets_all', file: /^(?:lemon_entry_card|qh_bg_(?:td|goose|pipi)|keyart)\.png$/, section: 'scenes' },
  { folder: 'prefabs_assets_assets/remote/prefabs/homeland', file: /^map_place_(?:lounge|restaurant)\.png$/, section: 'scenes' },
  { folder: 'ui-sprite-herolist_assets_all', file: /^bg_form_common\.png$/, section: 'scenes' },
  // The bridge and the quarters as the home screen of the game shows them (page-art.ts, cabin-live.ts).
  { folder: 'ui-sprite_assets_assets/remote/remaster/sprite/homeland/index', file: /^board_(?:bridge|quarters_video)\.png$/, section: 'scenes' },
  // The game's own picture of each event at play, from its help (events.ts, deck-battle.ts, mini-games.ts).
  { folder: 'window-activity_assets_all', file: /^qh_help_pic_(?:td|goose|lemon|scratch|pipi)\.png$/, section: 'activity' },
  { folder: 'common_assets_assets/remote/prefabs/ui/window/guide', file: /^qh_help_pic_sdeck\.png$/, section: 'activity' },
  // The Spring Festival event and three of its games (mini-games.ts); the top-up events (economy.ts).
  {
    folder: 'window-activity_assets_all',
    file: /^(?:Kv_Still|spring_minigame_(?:riddle|ringtoss)|spring_activity_background|pass_icon_yuanyang|stage|shouchong_bg|re_kv_cumulative|chongzhifanli_img_bg)\.png$/,
    section: 'activity'
  },
  { folder: 'ui-sprite_assets_assets/remote/remaster/sprite/homeland/shop', file: /^shop_rec_art_(?:yueka|xinshoulibao|tegongpeixun)\.png$/, section: 'activity' },
  // Recruitment banners (gacha.ts).
  {
    folder: 'ui-sprite_assets_assets/remote/remaster/sprite/homeland/gacha',
    file: /^(?:img_(?:cktab_1[12]|ckbannerzx0[12])|gacha_(?:banner_(?:xinshoukachi|changuikachi|up24)|img_luowuyuan1))\.png$/,
    section: 'activity'
  },
  // The crew photos that photos/ does not have.
  {
    folder: 'ui-sprite-common_assets_all',
    file: /^farewell_photo_(?:AXE|Andoni|Coviello|Fang|Heming|Joshua|Liufeng|Oday|Opray|Ricochet|Sacador|Scorpion|Serval|Severin|Yuri)\.png$/,
    section: 'photos'
  },
  // Story figure of a character without splash art (upcoming.ts). Later packages may have a sheet of loose parts under the name.
  { folder: 'commonart_assets_assets/remote/spineasset/tachiespine', file: /^Tachie_Cangqi\.png$/, section: 'tachie', kind: 'Texture2D', until: 20261204 },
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

/** Date of the package a key belongs to (…/increment_20261204/…); 0 for the one the app was installed with. */
export function packageAge(key: string) {
  return Number(key.match(/\/(?:increment|full)_(\d{8})\//)?.[1] ?? 0);
}

/** Library section and game name of a package file the site uses, and whether it replaces an older picture; or null. */
export function packagePick(key: string) {
  if (!packageOf(key)) return null;
  const [, folder, kind, file] = key.match(PICTURE) ?? [];
  const pick = folder && PICKS.find((entry) => entry.folder === folder && (entry.kind ?? 'Sprite') === kind && entry.file.test(file!) && packageAge(key) <= (entry.until ?? Infinity) && packageAge(key) >= (entry.redrawn ?? 0));
  return pick ? { section: pick.section, name: file!.replace(/(?:_-?\d{15,})?\.png$/, ''), redrawn: Boolean(pick.redrawn) } : null;
}

/** Reports of the unpacking tool at the top of the bucket: no assets. */
export const isReport = (key: string) => /^[^/]+\.(?:json|log|txt)$/.test(key);
