/**
 * Pictures of the game's own character screen, and where they stand: the talent tree, the
 * shards of the Reconstruction and the plates of the roster. All of them come from R2.
 * tests/hero-screen.test.mjs checks that each file exists.
 */
import { R2_PUBLIC_BASE } from './assets';

const LIST = 'backfill_0.1.2/bundles/ui-sprite-herolist_assets_all/Sprite';
const LATER_LIST = 'clean_0.1.3/hot_update/full_20261231/bundles/ui-sprite-herolist_assets_all/Sprite';
const TREE = 'clean_0.1.3/hot_update/increment_20261204/bundles/window-herolist_assets_all/Sprite';
const FIGHT = 'clean_0.1.3/hot_update/baseline_013/bundles/ui-sprite_assets_assets/remote/remaster/sprite/homeland/stagebattle/Sprite';
const at = (folder: string, name: string) => `${R2_PUBLIC_BASE}/${folder}/${name}.png`;

/* ---- Roster ---- */

const PLATE = ['lv', 'lan', 'zi', 'huang', 'hong'];
/** Round plate in the colour of a rarity (1 to 5). */
export const rosterPlate = (rarity: number) => at(LIST, `xihen_btn_touxiangdi_${PLATE[Math.min(5, Math.max(1, rarity)) - 1]}`);
/** The round head goes with the square portrait of the lists; who has only another small picture shows that one. */
export const roundHead = ({ base, avatarSrc }: { base: string | null; avatarSrc: string | null }) =>
  avatarSrc?.includes('/roles/') ? `${R2_PUBLIC_BASE}/head/Round_Role_Head_${base}_1.webp` : avatarSrc;

/* ---- Talent tree ---- */

export const NODE = {
  disc: at(TREE, 'xihen_img_dayuandi'),
  small: at(TREE, 'xihen_img_xiaotianfudi1'),
  coreRing: at(TREE, 'xihen_img_jinengjiedian_huan'),
  majorRing: at(TREE, 'xihen_img_tianfujiedian_huan'),
  picked: at(TREE, 'xihen_img_xuanzhongquan1'),
  smallPicked: at(TREE, 'xihen_img_xuanzhongquan2')
};

/** White icons of the attributes that have one of their own in the game. */
export const STAT_ICON: Record<string, string> = {
  'attr.atk': at(FIGHT, 'combat_icon_gongji'),
  'attr.hp': at(FIGHT, 'combat_icon_xueliang'),
  'attr.def': at(LIST, 'equipment_icon_fangyu_bai'),
  // The game's file is named after attack, but shows the burst it uses for critical hits.
  'attr.cri': at(LIST, 'equipment_icon_gongji_bai')
};

/** Size of the drawing the places below are given in. */
export const TREE_BOARD = { width: 500, height: 535 };

type TreeNode = {
  x: number;
  y: number;
  /** The slot its line comes from, and the point that line bends towards. */
  from?: number;
  via?: [number, number];
};
type Tree = {
  /** Place of the emblem of the role behind the nodes. */
  emblem: { x: number; y: number; w: number; h: number };
  /** Place of each node, by HeroTalentNode.Slot. */
  nodes: Record<number, TreeNode>;
};

/** The game draws one tree for each role: along the whirl, the sword and the wings of its emblem. */
export const TREES: Record<'attack' | 'defense' | 'support', Tree> = {
  attack: {
    emblem: { x: -131, y: -81, w: 748, h: 739 },
    nodes: {
      2: { x: 250, y: 290 },
      1: { x: 156, y: 182, from: 2 },
      11: { x: 92, y: 116, from: 1 },
      16: { x: 126, y: 38, from: 11 },
      21: { x: 194, y: 84, from: 11 },
      15: { x: 350, y: 206, from: 2 },
      12: { x: 432, y: 138, from: 15 },
      13: { x: 344, y: 96, from: 12 },
      14: { x: 456, y: 238, from: 12 },
      25: { x: 150, y: 374, from: 2 },
      22: { x: 66, y: 436, from: 25 },
      23: { x: 46, y: 346, from: 22 },
      24: { x: 156, y: 480, from: 22 },
      26: { x: 340, y: 392, from: 2 }
    }
  },
  defense: {
    emblem: { x: -67, y: -33, w: 634, h: 645 },
    nodes: {
      2: { x: 250, y: 284 },
      1: { x: 250, y: 146, from: 2 },
      11: { x: 250, y: 38, from: 1 },
      16: { x: 168, y: 61, from: 11, via: [212, 40] },
      21: { x: 332, y: 61, from: 11, via: [288, 40] },
      15: { x: 132, y: 284, from: 2 },
      12: { x: 31, y: 284, from: 15 },
      13: { x: 49, y: 202, from: 12, via: [32, 240] },
      14: { x: 49, y: 369, from: 12, via: [32, 330] },
      25: { x: 368, y: 284, from: 2 },
      22: { x: 469, y: 284, from: 25 },
      23: { x: 451, y: 202, from: 22, via: [468, 240] },
      24: { x: 451, y: 369, from: 22, via: [468, 330] },
      26: { x: 250, y: 408, from: 2 }
    }
  },
  support: {
    emblem: { x: -77, y: -64, w: 654, h: 691 },
    nodes: {
      2: { x: 250, y: 340 },
      1: { x: 250, y: 181, from: 2 },
      11: { x: 250, y: 38, from: 1 },
      16: { x: 170, y: 56, from: 11, via: [208, 40] },
      21: { x: 330, y: 56, from: 11, via: [292, 40] },
      15: { x: 130, y: 291, from: 2, via: [198, 331] },
      12: { x: 33, y: 196, from: 15 },
      13: { x: 61, y: 123, from: 12, via: [42, 157] },
      14: { x: 45, y: 277, from: 12, via: [33, 238] },
      25: { x: 370, y: 291, from: 2, via: [302, 331] },
      22: { x: 467, y: 196, from: 25 },
      23: { x: 439, y: 123, from: 22, via: [458, 157] },
      24: { x: 455, y: 277, from: 22, via: [467, 238] },
      26: { x: 250, y: 475, from: 2 }
    }
  }
};

/* ---- Shards of the Reconstruction ---- */

export const SHARD_BOARD = { width: 1290, height: 1020 };

type Shard = {
  /** The cut of the character it shows (synergy_{id}_{cut}) and its box on the board. */
  cut: number;
  x: number;
  y: number;
  w: number;
  h: number;
  /** Outline of the glass in that box. */
  outline: string;
  /** Glass and red glow around it: file number, and the offset and size of each. */
  glass: { src: string; x: number; y: number; w: number; h: number };
  glow: { src: string; x: number; y: number; w: number; h: number };
  /** Middle of its label on the board. */
  label: { x: number; y: number };
};

const layer = (kind: string, file: number, x: number, y: number, w: number, h: number) => ({ src: at(LIST, `chongou_img_${kind}${file}`), x, y, w, h });

/** Clockwise from the lower right, as in the game: tiers 1 to 5; the sixth is the Ultimate itself. */
export const SHARDS: Shard[] = [
  {
    cut: 1, x: 740, y: 480, w: 527, h: 234,
    outline: '99.6% 65.8%,96.2% 72.6%,94.7% 79.5%,77.6% 93.2%,44% 98.7%,40.8% 98.7%,19% 88.5%,17.6% 64.5%,15.6% 50%,.2% 11.1%,55.6% .4%,87.7% 31.2%',
    glass: layer('bolishang', 3, -18, -23, 621, 291),
    glow: layer('xuanzhong', 3, -22, -21, 569, 280),
    label: { x: 1090, y: 745 }
  },
  {
    cut: 2, x: 730, y: 145, w: 274, h: 320,
    outline: '97.4% 51.6%,95.6% 68.1%,63.9% 85.6%,46.4% 90.9%,30.7% 92.8%,19.3% 98.8%,6.9% 99.4%,3.3% 99.4%,.7% 94.7%,12.8% 51.6%,16.4% 38.8%,30.3% 22.2%,88.3% .3%,96.7% 5.9%,99.6% 29.1%',
    glass: layer('bolishang', 4, -92, -14, 401, 384),
    glow: layer('xuanzhong', 4, -22, -22, 320, 366),
    label: { x: 1130, y: 215 }
  },
  {
    cut: 3, x: 425, y: 20, w: 299, h: 414,
    outline: '96% 47.3%,99.3% 59.2%,97.3% 70.8%,93% 80%,95% 89.6%,88.6% 99.8%,80.3% 98.6%,16.7% 64.5%,.7% 47.3%,.3% 2.9%,10% .2%,46.2% 10.6%,91% 29.7%',
    glass: layer('bolishang', 5, -16, -22, 355, 549),
    glow: layer('xuanzhong', 5, -23, -25, 346, 461),
    label: { x: 730, y: 65 }
  },
  {
    cut: 4, x: 20, y: 215, w: 552, h: 270,
    outline: '99.3% 48.5%,97.3% 53.3%,89.7% 64.4%,81.3% 67%,73.6% 73%,67.2% 82.2%,37.5% 99.3%,11.6% 86.3%,9.8% 61.9%,6.7% 48.5%,2.2% 30.4%,.2% 17.8%,50.5% 0,60.3% 7%,88.9% 44.1%',
    glass: layer('bolishang', 6, -21, -19, 680, 327),
    glow: layer('xuanzhong', 6, -27, -30, 602, 325),
    label: { x: 175, y: 175 }
  },
  {
    cut: 5, x: 140, y: 485, w: 415, h: 384,
    outline: '90.4% 53.1%,77.6% 79.9%,36.4% 94.3%,8.7% 99.5%,.2% 95.1%,14.5% 53.1%,18.3% 41.4%,35.4% 26%,93% .3%,98.1% 1.3%,99.5% 12.8%,95.2% 22.7%,94.9% 36.5%,93% 47.7%',
    glass: layer('bolishang', 1, -21, -107, 479, 510),
    glow: layer('xuanzhong', 1, -24, -25, 460, 430),
    label: { x: 175, y: 910 }
  },
  {
    cut: 6, x: 505, y: 480, w: 279, h: 520,
    outline: '98.2% 51.2%,99.3% 77.9%,78.9% 99.6%,45.5% 88.8%,.4% 68.3%,4.3% 51.2%,9.3% 27.7%,38.7% .2%,84.2% 20.2%,97.8% 41.9%',
    glass: layer('bolishang', 2, -69, -17, 371, 646),
    glow: layer('xuanzhong', 2, -25, -20, 326, 563),
    label: { x: 905, y: 965 }
  }
];
/** Characters whose cuts came with a later package than those of the others. */
const CUT_LATER = new Set([3008, 4009, 5009]);
export const shardCut = (heroId: number, cut: number) => at(CUT_LATER.has(heroId) ? LATER_LIST : LIST, `synergy_${heroId}_${cut}`);

/** Loose splinters between the shards. */
export const SPLINTERS = [
  { ...layer('suipain', 7, 215, 25, 214, 132) },
  { ...layer('suipain', 3, 1010, 385, 224, 65) },
  { ...layer('suipain', 6, 15, 590, 173, 143) },
  { ...layer('suipain', 4, 1135, 800, 92, 69) },
  { ...layer('suipain', 1, 340, 950, 104, 40) }
];

export const ROMAN = ['I', 'II', 'III', 'IV', 'V'];
