// Every rule that turns a name from the game tables into a file on the R2
// bucket, for scripts/build-data.ts. The registries in data/assets/ are
// written by scripts/assets/r2-index.ts from a listing of the bucket; only
// absolute R2 URLs are accepted (no repository-local images, apart from the
// card crops in static/cards made by scripts/assets/card-thumbs.py).
//
// {Base} is a hero's DataName without the _Data suffix (Serval_Data -> Serval).
// Tidemark art is keyed by the linked hero, not by the SubCard's own DataName.
import fs from 'node:fs';
import path from 'node:path';
import type { GameTables } from './game-tables.ts';
import type { Src } from './types.ts';

const R2_PREFIX = 'https://pub-c8b63c2a5d9646dbafb27caeb7e4dccc.r2.dev/';

/** A file the registries of data/assets list. */
export interface RegistryEntry { path: string; base: string; scope: string; mode: string; width?: number; height?: number; skillId: number }

/** The pictures of a character (or, `sub…`, of their Tidemark). */
export interface Splash {
  base: string | null;
  animatedSrc: Src;
  staticSrc: Src;
  cardSrc: Src;
  avatarSrc: Src;
  subAnimatedSrc: Src;
  subStaticSrc: Src;
  subStaticSize: { w: number; h: number } | null;
  subCardSrc: Src;
  subAvatarSrc: Src;
  favorCg: { src: string; w: number | null; h: number | null } | null;
  /** Added with the outfits (customization.ts). */
  fullBodySrc?: Src;
  photoSrc?: Src;
  /** Figure of the story where there is no splash art: its true size, and the part of the sheet's width it takes (upcoming.ts). */
  figure?: { src: string; w?: number; h?: number; share?: number } | null;
}

const EMPTY_SPLASH: Splash = {
  base: null,
  animatedSrc: null,
  staticSrc: null,
  cardSrc: null,
  avatarSrc: null,
  subAnimatedSrc: null,
  subStaticSrc: null,
  subStaticSize: null,
  subCardSrc: null,
  subAvatarSrc: null,
  favorCg: null
};

/** Case- and separator-insensitive file name ("BUFF_ DamageUP.webp" -> "buff_damageup"). */
function stem(name: string) {
  return String(name)
    .replace(/\.[a-z0-9]+$/i, '')
    .toLowerCase()
    .replace(/[\s_-]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

export function splashBase(dataName: string | null | undefined) {
  return String(dataName || '').replace(/_Data$/i, '') || null;
}

export function loadArt(root: string) {
  const read = <T>(name: string, fallback: T): T => {
    const file = path.join(root, 'data', 'assets', name);
    return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : fallback;
  };
  const onR2 = (entry?: Pick<RegistryEntry, 'path'>) => String(entry?.path ?? '').startsWith(R2_PREFIX);
  const inRepo = (file: string) => fs.existsSync(path.join(root, 'static', file));

  const splash = read('splash-registry.json', { assets: [] as RegistryEntry[] }).assets.filter(onR2);
  const splashByBase = Map.groupBy(splash, (entry) => entry.base);
  const library = read('media-registry.json', { sections: {} as Record<string, Record<string, RegistryEntry>> }).sections ?? {};
  const skillIconById = new Map(read('skill-icon-registry.json', { icons: [] as RegistryEntry[] }).icons.filter(onR2).map((icon) => [icon.skillId, icon.path]));

  /** File `name` of one bucket folder (icons, scenes, head, ...), or null. */
  function mediaSrc(section: string, name: string | null | undefined): Src {
    if (!name) return null;
    const entry = library[section]?.[stem(name)];
    return onR2(entry) ? entry.path : null;
  }
  /** Size of a picture of the bucket, for its box in the layout. */
  const sizes = new Map(read('r2-objects.json', { objects: [] as { key: string; width?: number; height?: number }[] }).objects.map((object) => [`${R2_PREFIX}${object.key}`, object]));
  const sizeOf = (src: Src) => {
    const { width, height } = sizes.get(src!) ?? {};
    return width && height ? { w: width, h: height } : null;
  };
  /** Icon field of an item, equipment, recipe, Tidemark talent... */
  function iconSrc(name: string | null | undefined): Src {
    // "Item_1" is a sheet of many small icons, not the picture of item 1 (Metal).
    if (!name || stem(name) === 'item_1') return null;
    // A Tidemark's own talent uses its portrait: "FangSub1".
    return mediaSrc('icons', name) ?? mediaSrc('other', name) ?? (/Sub\d$/.test(name) ? mediaSrc('roles', `Role_List2_${name}_1`) : null);
  }

  /** The game's square portraits, used wherever a small avatar is shown. */
  const avatarSrc = (base: string | null | undefined) => (base ? mediaSrc('roles', `Role_List2_${base}_1`) ?? mediaSrc('head', base) : null);
  const subAvatarSrc = (base: string | null) => (base ? mediaSrc('roles', `Role_List2_${base}Sub1_1`) ?? mediaSrc('head', `Fight_Role_Head_${base}Sub1_1`) : null);

  /** Head cut from a story figure, for the people the game has no portrait of (card-thumbs.py). */
  const castSrc = (sprite: string) => (inRepo(`cards/cast/${sprite}.webp`) ? `/cards/cast/${sprite}.webp` : null);

  function splashForBase(base: string | null): Splash {
    if (!base) return { ...EMPTY_SPLASH };
    const entries = splashByBase.get(base) ?? [];
    const find = (scope: string, mode: string) => entries.find((entry) => entry.scope === scope && entry.mode === mode)?.path ?? null;
    // The splash registry is first; the rendered spine GIF (Tachie_{Base}) stands in
    // where a character has no idle in the tables (e.g. Fang, Piece).
    const animatedSrc = find('character', 'dynamic') ?? mediaSrc('spine-gif', `Tachie_${base}`);
    // No splash yet: the character photo (farewell_photo_{Base}, a scene) stands in.
    const staticSrc = find('character', 'static') ?? find('character', 'photo') ?? mediaSrc('photos', `farewell_photo_${base}`);
    // Affinity CG ({Base}_FavorCG_HQ): wide illustration, with its size for the layout box.
    const cg = entries.find((entry) => entry.scope === 'character' && entry.mode === 'favor-cg');
    // Likewise for the Tidemark idle (Tachie_{Base}Sub1): the four Tidemarks with no
    // table row (upcoming.ts) use the landscape animated WebP rendered from the spine,
    // keyed by their picture/battle name; other GIF-only Tidemarks keep their portrait GIF.
    const subAnimatedSrc = find('tidemark', 'dynamic') ?? mediaSrc('spine-anim', `Tachie_${base}Sub1`) ?? mediaSrc('spine-gif', `Tachie_${base}Sub1`);
    // No FullArt-T: the still frame rendered from the spine (landscape, the full scene),
    // else the outfit-screen scene (1024x1024), else the narrow list card (393x512).
    // Never none next to an animation: the page would load that instead, up to 46 MB.
    const subStaticSrc = find('tidemark', 'static') ?? mediaSrc('spine-still', `Tachie_${base}Sub1`) ?? mediaSrc('skins', `Skin_Display_${base}Sub1_2`) ?? mediaSrc('roles', `Role_List_${base}Sub1_2`);
    return {
      base,
      animatedSrc,
      staticSrc,
      cardSrc: inRepo(`cards/${base}.webp`) ? `/cards/${base}.webp` : find('character', 'card'),
      avatarSrc: avatarSrc(base),
      subAnimatedSrc,
      subStaticSrc,
      subStaticSize: sizeOf(subStaticSrc),
      subCardSrc: inRepo(`cards/tm/${base}.webp`) ? `/cards/tm/${base}.webp` : null,
      subAvatarSrc: subAvatarSrc(base),
      favorCg: cg ? { src: cg.path, w: cg.width ?? null, h: cg.height ?? null } : null
    };
  }

  return {
    splashCount: new Set(splash.map((entry) => entry.path)).size,
    splashForBase,
    mediaSrc,
    iconSrc,
    avatarSrc,
    castSrc,
    skillIconSrc: (skill: GameTables['Skill'][number]) => skillIconById.get(skill.ID) ?? iconSrc(skill.Icon),
    // Voice FileName is "(HeroVoices_X)File"; the clip is voice/File.mp3, or File_v2.mp3 where the line was recorded anew.
    voiceSrc: (fileName: string | null | undefined) => {
      const file = String(fileName || '').replace(/^\([^)]*\)/, '');
      return file ? mediaSrc('voice', `${file}_v2`) ?? mediaSrc('voice', file) : null;
    }
  };
}
