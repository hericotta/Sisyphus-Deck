// Every rule that turns a name from the game tables into a file on the R2
// bucket, for scripts/build-data.mjs. The registries in data/assets/ are
// written by scripts/assets/r2-index.mjs from a listing of the bucket; only
// absolute R2 URLs are accepted (no repository-local images, apart from the
// card crops in static/cards made by scripts/assets/card-thumbs.py).
//
// {Base} is a hero's DataName without the _Data suffix (Serval_Data -> Serval).
// Tidemark art is keyed by the linked hero, not by the SubCard's own DataName.
import fs from 'node:fs';
import path from 'node:path';

const R2_PREFIX = 'https://pub-c8b63c2a5d9646dbafb27caeb7e4dccc.r2.dev/';

// Heroes with a TextMap name but no table row: their portraits on R2 are filed
// under the pinyin of that name (Heroname.5008 沧契, Heroname.5009 陆无愿).
const UPCOMING_PORTRAIT = { 5008: 'Cangqi', 5009: 'LuWuyuan' };

const EMPTY_SPLASH = {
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
function stem(name) {
  return String(name)
    .replace(/\.[a-z0-9]+$/i, '')
    .toLowerCase()
    .replace(/[\s_-]+/g, '_')
    .replace(/^_+|_+$/g, '');
}

export function splashBase(dataName) {
  return String(dataName || '').replace(/_Data$/i, '') || null;
}

export function loadArt(root) {
  const read = (name, fallback) => {
    const file = path.join(root, 'data', 'assets', name);
    return fs.existsSync(file) ? JSON.parse(fs.readFileSync(file, 'utf8')) : fallback;
  };
  const onR2 = (entry) => String(entry?.path ?? '').startsWith(R2_PREFIX);
  const inRepo = (file) => fs.existsSync(path.join(root, 'static', file));

  const splash = read('splash-registry.json', { assets: [] }).assets.filter(onR2);
  const splashByBase = Map.groupBy(splash, (entry) => entry.base);
  const library = read('media-registry.json', { sections: {} }).sections ?? {};
  const skillIconById = new Map(read('skill-icon-registry.json', { icons: [] }).icons.filter(onR2).map((icon) => [icon.skillId, icon.path]));

  /** File `name` of one bucket folder (icons, scenes, head, ...), or null. */
  function mediaSrc(section, name) {
    if (!name) return null;
    const entry = library[section]?.[stem(name)];
    return onR2(entry) ? entry.path : null;
  }
  /** Size of a picture of the bucket, for its box in the layout. */
  const sizes = new Map(read('r2-objects.json', { objects: [] }).objects.map((object) => [`${R2_PREFIX}${object.key}`, object]));
  const sizeOf = (src) => {
    const { width, height } = sizes.get(src) ?? {};
    return width && height ? { w: width, h: height } : null;
  };
  /** Icon field of an item, equipment, recipe, Tidemark talent... */
  function iconSrc(name) {
    // "Item_1" is a sheet of many small icons, not the picture of item 1 (Metal).
    if (!name || stem(name) === 'item_1') return null;
    // A Tidemark's own talent uses its portrait: "FangSub1".
    return mediaSrc('icons', name) ?? mediaSrc('other', name) ?? (/Sub\d$/.test(name) ? mediaSrc('roles', `Role_List2_${name}_1`) : null);
  }

  /** The game's square portraits, used wherever a small avatar is shown. */
  const avatarSrc = (base) => (base ? mediaSrc('roles', `Role_List2_${UPCOMING_PORTRAIT[base] ?? base}_1`) : null);
  const subAvatarSrc = (base) => (base ? mediaSrc('roles', `Role_List2_${base}Sub1_1`) ?? mediaSrc('head', `Fight_Role_Head_${base}Sub1_1`) : null);

  /** Head cut from a story figure, for the people the game has no portrait of (card-thumbs.py). */
  const castSrc = (sprite) => (inRepo(`cards/cast/${sprite}.webp`) ? `/cards/cast/${sprite}.webp` : null);

  function splashForBase(base) {
    if (!base) return { ...EMPTY_SPLASH };
    const entries = splashByBase.get(base) ?? [];
    const find = (scope, mode) => entries.find((entry) => entry.scope === scope && entry.mode === mode)?.path ?? null;
    const animatedSrc = find('character', 'dynamic');
    // No splash yet: the character photo (farewell_photo_{Base}, a scene) stands in.
    const staticSrc = find('character', 'static') ?? find('character', 'photo');
    // Affinity CG ({Base}_FavorCG_HQ): wide illustration, with its size for the layout box.
    const cg = entries.find((entry) => entry.scope === 'character' && entry.mode === 'favor-cg');
    const subAnimatedSrc = find('tidemark', 'dynamic');
    // Without splash art: the scene of the outfit screen (1024x1024), else the list card (393x512).
    // Never none next to an animation: the page would load that instead, up to 46 MB.
    const subStaticSrc = find('tidemark', 'static') ?? mediaSrc('skins', `Skin_Display_${base}Sub1_2`) ?? mediaSrc('roles', `Role_List_${base}Sub1_2`);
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
    skillIconSrc: (skill) => skillIconById.get(skill.ID) ?? iconSrc(skill.Icon),
    // Voice FileName is "(HeroVoices_X)File"; the clip is voice/File.mp3.
    voiceSrc: (fileName) => mediaSrc('voice', String(fileName || '').replace(/^\([^)]*\)/, ''))
  };
}
