/**
 * Characters and Tidemarks the text map names and no table holds. One whose skills or effect are
 * written stands in the lists with the others (`written`); one with a name only is still to come.
 */
import { splashBase, type Splash } from '../art.ts';
import type { Needs } from '../types.ts';
import { clipOf } from '../voices.ts';

/**
 * Their figure in the story, Tachie_{name}. The sheet of Lu Wuyuan holds a second, hornless copy in
 * its right part and was squeezed to a power of two: w and h are the figure's true size and
 * `share` the part of the sheet's width it takes (from the .atlas beside it on R2).
 */
const FIGURE: Record<number, { name: string; w: number; h: number; share: number }> = {
  5008: { name: 'Tachie_Cangqi', w: 1986, h: 2017, share: 1 },
  5009: { name: 'Tachie_LuWuyuan', w: 9847, h: 6858, share: 9849 / 11392 }
};

/** The name of a character in the keys of the battle texts (Name…_Attack_1, Des…_Ultimate_3). */
const BATTLE_NAME: Record<number, string> = { 3008: 'Yuri', 4009: 'F', 5009: 'WuyuanLuo', 5012: 'Farrar' };
/** The name of a character in the files of the voice lines, for those whose lines are shown. */
const CLIP_NAME: Record<number, string> = { 3008: 'Yuri', 4009: 'F.' };
/** The name of a character in the files of the pictures, where it is another one. */
const PICTURE_NAME: Record<number, string> = { 5008: 'Cangqi', 5009: 'LuWuyuan' };
/**
 * Whose Tidemark it is: the banner texts say it of 500901 and 501101 (Gacha.Gacha5StarHeroDes23,
 * …25), the Echoes 265009–265012 of all four, numbered like the Notes of their characters.
 */
const TIDEMARK_OWNER: Record<number, number> = { 500901: 5009, 501001: 5010, 501101: 5011, 501201: 5012 };
/** The first digit of an ID is the rarity of every character and Tidemark of the tables whose ID starts
    with 4 or 5 (tests/data.test.mjs); of the IDs with 3, the cat and the two robots are lower. */
const rarityOf = (id: number) => Number(String(id)[0]);
/** The Ultimate is written six times, as it is for a released character: as it is learnt, and after each Reconstruction. */
const SKILLS: ['normal' | 'skill' | 'ultimate', number | null, string][] = [
  ['normal', null, 'Attack_1'],
  ['skill', null, 'Attack_2'],
  ...[0, 1, 2, 3, 4, 5].map((tier): ['ultimate', number, string] => ['ultimate', tier, `Ultimate_${tier + 1}`])
];
/** The two large nodes of the talent tree end in these digits; the last two are the place in the tree. */
const TALENT_NODES = [115, 125];
const EFFECT_TIERS = [0, 1, 2, 3, 4, 5];

export function buildUpcoming({ tableData, zhMap, gameText, mediaSrc, iconSrc, voiceSrc, profileOf, splashForBase }: Needs<
  'tableData' | 'zhMap' | 'gameText' | 'mediaSrc' | 'iconSrc' | 'voiceSrc' | 'profileOf' | 'splashForBase'
>) {
  const { Hero: heroRows, SubCard: subCardRows } = tableData;
  // Characters and Tidemarks whose IDs carry textmap entries (Heroname.{id} /
  // SubCardName.{id}) but have no Hero / SubCard row in this beta. Only their
  // text is real, for some with skills, talents and the effect of the Tidemark;
  // every number of the tables is absent. Text that is a placeholder in the source
  // ("？？", "…描述", "待文案") or a copy of a released entry's text is dropped.
  console.log('Building the roster of the text map...');
  const roster = (() => {
    const heroIds = new Set(heroRows.map((row) => row.ID));
    const subIds = new Set(subCardRows.map((row) => row.ID));
    const placeholderText = (zh: string) => !zh || /^[？?\s]+$/.test(zh) || /描述$|^待(?:文案|补)$/.test(zh.trim());
    const field = (key: string, released: Set<string>) => {
      if (!zhMap.has(key)) return null;
      const zh = String(zhMap.get(key));
      if (placeholderText(zh) || released.has(zh)) return null;
      return gameText(key);
    };
    const releasedText = (prefix: string, ids: Set<number>) => new Set([...ids].map((id) => zhMap.get(`${prefix}.${id}`)).filter(Boolean).map(String));
    const idsFor = (re: RegExp, known: Set<number>) =>
      [...new Set([...zhMap.keys()].map((key) => String(key).match(re)?.[1]).filter(Boolean).map(Number))]
        .filter((id) => !known.has(id))
        .sort((a, b) => b - a);
    // An older text of a released character can stand under the ID of one who is not: it names its owner.
    const heroNames = new Map([...zhMap].flatMap(([key, zh]) => (/^Heroname\.\d{4}$/.test(String(key)) ? [[String(zh), Number(String(key).slice(9))]] : [])));
    const ownInfo = (id: number) => {
      const info = field(`Heroinfo.${id}`, heroSeen.info);
      const owner = heroNames.get(/【(?:姓名|代号)】\s*(\S+)/.exec(info?.zh ?? '')?.[1] ?? '');
      return owner && owner !== id ? null : info;
    };
    const texts = (nameKey: string, textKey: string) =>
      zhMap.has(nameKey) && zhMap.has(textKey) ? { name: gameText(nameKey), description: gameText(textKey) } : null;
    const skillsOf = (id: number) => SKILLS.flatMap(([slot, tier, key]) => {
      const text = texts(`Name${BATTLE_NAME[id]}_${key}`, `Des${BATTLE_NAME[id]}_${key}`);
      // Yuri and Farrar have one icon for the Ultimate and all it grows into, as released characters do.
      const icon = iconSrc(`SkillIcon_${BATTLE_NAME[id]}_${key}`) ?? (tier ? iconSrc(`SkillIcon_${BATTLE_NAME[id]}_Ultimate_1`) : null);
      return text ? [{ slot, tier, dataName: `${BATTLE_NAME[id]}_${key}`, iconSrc: icon, ...text }] : [];
    });
    const talentsOf = (id: number) =>
      TALENT_NODES.flatMap((node) => {
        const text = texts(`HeroTalentName.${id}${node}`, `HeroTalentDes.${id}${node}`);
        return text ? [{ id: Number(`${id}${node}`), slot: node % 100, ...text }] : [];
      });
    // Lines and records are numbered as for a released character: HeroStory.{id}_{level}, read at that
    // level of affinity, and VoiceName / VoiceDes.{id}{01…}; the clips go by the same numbers
    // (clipOf in voices.ts). The lines of F. and Yuri are shown; those of Luo Wuyuan (5009) and Farrar (5012) have not been added.
    const chaptersOf = (id: number) =>
      [2, 3, 4, 5, 6].flatMap((level) => {
        const text = texts(`HeroStoryTitle.${level}`, `HeroStory.${id}_${level}`);
        return text ? [{ level, title: text.name, text: text.description }] : [];
      });
    const voicesOf = (id: number) =>
      Array.from({ length: CLIP_NAME[id] ? 99 : 0 }, (_, at) => id * 100 + at + 1).flatMap((line) => {
        const text = texts(`VoiceName.${line}`, `VoiceDes.${line}`);
        return text ? [{ ID: line, HeroID: id, VoiceName: `VoiceName.${line}`, VoiceDes: `VoiceDes.${line}`, ...text, audioSrc: voiceSrc(clipOf(line, CLIP_NAME[id])) }] : [];
      });
    const figureOf = (id: number) => {
      const { name, ...box } = FIGURE[id] ?? {};
      const src = mediaSrc('tachie', name);
      return src ? { src, ...box } : null;
    };
    const heroSeen = { des: releasedText('HeroDes', heroIds), info: releasedText('Heroinfo', heroIds), story: releasedText('HeroStory', heroIds) };
    const pictureName = (id: number) => splashBase(heroRows.find((row) => row.ID === id)?.DataName) ?? PICTURE_NAME[id] ?? BATTLE_NAME[id] ?? String(id);
    // Splash art uploaded before the character has a table row goes by the ID (r2-index.ts), the
    // pictures of the game by one of two names.
    const picturesOf = (id: number) => {
      const named = splashForBase(pictureName(id));
      const found = [splashForBase(String(id)), named, splashForBase(BATTLE_NAME[id] ?? null)];
      const best = (Object.keys(named) as (keyof Splash)[]).map((key) => [key, found.find((art) => art[key])?.[key] ?? null]);
      return { ...(Object.fromEntries(best) as Splash), base: named.base };
    };
    const characters = idsFor(/^Heroname\.(\d{4})$/, heroIds).map((id) => {
      const { rows: profile, birthday } = profileOf(id, ownInfo(id), null);
      return {
        kind: 'character',
        id,
        path: `/characters/${id}`,
        upcoming: true,
        rareLevel: rarityOf(id),
        name: gameText(`Heroname.${id}`),
        description: field(`HeroDes.${id}`, heroSeen.des),
        profile,
        birthday,
        cv: gameText(`CV.${id}`),
        story: field(`HeroStory.${id}`, heroSeen.story),
        storyChapters: chaptersOf(id),
        voices: voicesOf(id),
        skills: skillsOf(id),
        talents: talentsOf(id),
        assets: { ...picturesOf(id), figure: figureOf(id) }
      };
    });
    const subSeen = { des: releasedText('SubCardDes', subIds), info: new Set<string>(), story: releasedText('SubCardStory', subIds) };
    const tidemarks = idsFor(/^SubCardName\.(\d{6})$/, subIds).map((id) => {
      const name = gameText(`SubCardName.${id}`);
      const info = field(`SubCardinfo.${id}`, subSeen.info);
      const owner = TIDEMARK_OWNER[id] ?? null;
      return {
        kind: 'tidemark',
        id,
        path: `/tidemarks/${id}`,
        upcoming: true,
        rareLevel: rarityOf(id),
        heroId: owner,
        name,
        description: field(`SubCardDes.${id}`, subSeen.des),
        // SubCardinfo repeats the name for every upcoming card; keep it only when it says more.
        info: info && info.zh !== name.zh ? info : null,
        story: field(`SubCardStory.${id}`, subSeen.story),
        equipDesc: EFFECT_TIERS.filter((tier) => zhMap.has(`SubCardEquipDesc.${id}_${tier}`)).map((tier) => ({ tier, value: gameText(`SubCardEquipDesc.${id}_${tier}`) })),
        assets: owner ? picturesOf(owner) : splashForBase(String(id))
      };
    });
    return { characters, tidemarks };
  })();

  const written = {
    characters: roster.characters.filter((hero) => hero.skills.length),
    tidemarks: roster.tidemarks.filter((card) => card.equipDesc.length)
  };
  const upcoming = {
    characters: roster.characters.filter((hero) => !hero.skills.length),
    tidemarks: roster.tidemarks.filter((card) => !card.equipDesc.length)
  };
  return { written, upcoming };
}
