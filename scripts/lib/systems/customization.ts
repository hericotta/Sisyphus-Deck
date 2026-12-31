/** Outfits, player avatars and home-screen backgrounds. */
import { splashBase } from '../art.ts';
import type { Character, GameText, Needs } from '../types.ts';

export function addOutfits({ tableData, mediaSrc, characters, tidemarkById, textOrNull }: Needs<'tableData' | 'mediaSrc' | 'characters' | 'tidemarkById' | 'textOrNull'>) {
  // Skin.SourceType 5: the first copy of a Tidemark brings the outfit (UI.BoxChoose.NewSubCardSkin).
  const tidemarkOf = new Map((tableData.Skin || []).filter((row) => row.SourceType === 5).map((row) => [row.ID, tidemarkById.get(Number(row.Source))]));
  // A character without a table row (upcoming.ts) has the texts of the outfits.
  // The second outfit of the newest ones stands in the texts only, too.
  const known = new Set((tableData.Skin || []).map((row) => row.ID));
  const unlisted = characters.flatMap((hero) =>
    [1, 2]
      .map((no) => hero.id * 100 + no)
      .filter((id) => !known.has(id))
      .map((id) => ({ ID: id, HeroID: hero.id, SkinName: `SkinName.${id}`, SkinDes: `SkinDes.${id}`, Series: undefined }))
  );
  const outfits = [...(tableData.Skin || []), ...unlisted]
    .map((row) => ({ id: row.ID, heroId: row.HeroID, name: textOrNull(row.SkinName), description: textOrNull(row.SkinDes), series: textOrNull(row.Series) }))
    .filter((row) => row.name);
  // Outfit art on R2: the default form is skins/Skin_List_{Base}_{n}.webp
  // (n = the outfit's number: 300101 -> 1). A hero's single alternate outfit is
  // stored as the "Sub1" skin family instead (Skin_List_{Base}Sub1_1 /
  // Skin_Display_{Base}Sub1_2), so those are the fallback for the second outfit.
  // The character's full-body art is tachie/{Base}.webp.
  const outfitArt = (base: string | null, outfitId: number, index: number) => {
    if (!base) return null;
    const direct = mediaSrc('skins', `Skin_List_${base}_${outfitId % 100}`);
    if (direct) return direct;
    // A lone outfit whose id doesn't end in 1 still uses the base skin.
    if (index === 0) return mediaSrc('skins', `Skin_List_${base}_1`);
    return mediaSrc('skins', `Skin_List_${base}Sub1_1`) ?? mediaSrc('skins', `Skin_Display_${base}Sub1_2`) ?? null;
  };
  for (const hero of characters) {
    const base = hero.assets?.base;
    hero.outfits = outfits
      .filter((outfit) => outfit.heroId === hero.id)
      .map((outfit, index) => {
        const imageSrc = outfitArt(base, outfit.id, index);
        const tidemark = tidemarkOf.get(outfit.id);
        if (tidemark) tidemark.outfit = { path: `${hero.path}#outfits`, imageSrc };
        return { ...outfit, imageSrc, tidemarkPath: tidemark?.path ?? null };
      });
    if (hero.assets) {
      hero.assets.fullBodySrc = base ? mediaSrc('tachie', base) : null;
      hero.assets.photoSrc = base ? mediaSrc('photos', `farewell_photo_${base}`) : null;
    }
  }
}

// BoardBg.Bg names the 3 MB original; the same rooms are on R2 as story scenes of 70 KB.
const BOARD_SCENE: Record<string, string> = { board_bridge: 'AVG_SCENE_004', board_quarters_video: 'AVG_SCENE_019' };

export function buildCustomization({ tableData, mediaSrc, characters, characterById, heroBrief, textOrNull }: Needs<
  'tableData' | 'mediaSrc' | 'characters' | 'characterById' | 'heroBrief' | 'textOrNull'
>) {
  // ---- Customization: player avatars (HeadIcon) and home-screen backgrounds (BoardBg) ----
  // HeadIcon.EventType: 0 owned by default, 11 own the character (Cond1 = hero),
  // 1016 own the outfit (Cond1 = skin), 4 affinity level Num with hero Cond1,
  // 5 own item Cond1. Rows the textmap cannot name (outfits and items with no
  // string yet) are left out; affinity avatars are named after their hero.
  const heroByBase = new Map(characters.filter((hero) => hero.dataName).map((hero) => [splashBase(hero.dataName), hero]));
  const skinRowById = new Map((tableData.Skin || []).map((row) => [row.ID, row]));
  const avatarKinds: Record<number, string> = { 0: 'default', 11: 'character', 1016: 'outfit', 4: 'affinity', 5: 'item' };
  const avatars = (tableData.HeadIcon || [])
    .map((row) => {
      const kind = avatarKinds[row.EventType];
      if (!kind) return null;
      const iconBase = /^Role_List2_([A-Za-z0-9-]+?)(?:Sub1|Favor)?_1$/.exec(row.Icon || '')?.[1] ?? null;
      const favorBase = /^Role_List2_Favor([A-Za-z0-9-]+)_1$/.exec(row.Icon || '')?.[1] ?? null;
      let hero: Character | null = null;
      let skin: GameText | null = null;
      if (kind === 'character' || kind === 'affinity') hero = characterById.get(row.Cond1) ?? null;
      if (kind === 'outfit') {
        const skinRow = skinRowById.get(row.Cond1!);
        skin = skinRow ? textOrNull(skinRow.SkinName) : null;
        hero = skinRow ? characterById.get(skinRow.HeroID) ?? null : null;
      }
      if (kind === 'default') hero = heroByBase.get(favorBase ?? iconBase) ?? null;
      const name = textOrNull(row.Name);
      if (!name && kind !== 'affinity' && !(kind === 'default' && hero)) return null;
      if (kind === 'outfit' && !skin) return null;
      if (kind === 'item') return null;
      return { id: row.ID, kind, name, hero: heroBrief(hero), skin, level: kind === 'affinity' ? row.Num ?? null : null, iconSrc: mediaSrc('roles', row.Icon) };
    })
    .filter(Boolean);
  const customization = {
    avatars,
    backgrounds: (tableData.BoardBg || [])
      .slice()
      .sort((a, b) => (a.Sort ?? 0) - (b.Sort ?? 0))
      .map((row) => ({
        id: row.ID,
        name: textOrNull(row.Name),
        description: textOrNull(row.Des),
        imageSrc: mediaSrc('scenes', BOARD_SCENE[/([^/]+)\.png$/.exec(row.Bg || '')?.[1]!]),
        music: textOrNull(row.BgmName),
        animated: Boolean(row.Spine || row.Video),
        unlock: row.UnlockType ? { type: row.UnlockType, param: row.UnlockParam ?? null } : null
      }))
  };

  return customization;
}
