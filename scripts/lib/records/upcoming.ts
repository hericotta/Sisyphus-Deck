/** Characters and Tidemarks that have a name but no battle data yet. */
import type { Needs } from '../types.ts';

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
const BATTLE_NAME: Record<number, string> = { 4009: 'F', 5009: 'WuyuanLuo' };
/** The Ultimate is written six times, as it is for a released character: as it is learnt, and after each Reconstruction. */
const SKILLS = [
  ['normal', null, 'Attack_1'], ['skill', null, 'Attack_2'],
  ...[0, 1, 2, 3, 4, 5].map((tier): [string, number, string] => ['ultimate', tier, `Ultimate_${tier + 1}`])
] as const;
/** The two large nodes of the talent tree end in these digits. */
const TALENT_NODES = ['115', '125'];
const EFFECT_TIERS = [0, 1, 2, 3, 4, 5];

export function buildUpcoming({ tableData, zhMap, gameText, mediaSrc, profileOf, splashForBase }: Needs<'tableData' | 'zhMap' | 'gameText' | 'mediaSrc' | 'profileOf' | 'splashForBase'>) {
  const { Hero: heroRows, SubCard: subCardRows } = tableData;
  // Upcoming roster: characters and Tidemarks whose IDs carry textmap entries
  // (Heroname.{id} / SubCardName.{id}) but have no Hero / SubCard row in this
  // beta. Only their text is real, for some with skills, talents and the effect
  // of the Tidemark; every number of the tables is absent, so the site shows a
  // page of its own for them. Text that is a placeholder in the source ("？？",
  // "…描述") or a copy of a released entry's text is dropped.
  console.log('Building upcoming roster...');
  const upcoming = (() => {
    const heroIds = new Set(heroRows.map((row) => row.ID));
    const subIds = new Set(subCardRows.map((row) => row.ID));
    const placeholderText = (zh: string) => !zh || /^[？?\s]+$/.test(zh) || /描述$/.test(zh.trim());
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
      return text ? [{ slot, tier, ...text }] : [];
    });
    const talentsOf = (id: number) => TALENT_NODES.flatMap((node) => texts(`HeroTalentName.${id}${node}`, `HeroTalentDes.${id}${node}`) ?? []);
    const figureOf = (id: number) => {
      const { name, ...box } = FIGURE[id] ?? {};
      const src = mediaSrc('tachie', name);
      return src ? { src, ...box } : null;
    };
    const heroSeen = { des: releasedText('HeroDes', heroIds), info: releasedText('Heroinfo', heroIds), story: releasedText('HeroStory', heroIds) };
    const characters = idsFor(/^Heroname\.(\d{4})$/, heroIds).map((id) => ({
      kind: 'character',
      id,
      path: `/characters/${id}`,
      upcoming: true,
      name: gameText(`Heroname.${id}`),
      description: field(`HeroDes.${id}`, heroSeen.des),
      profile: profileOf(id, ownInfo(id), null).rows,
      story: field(`HeroStory.${id}`, heroSeen.story),
      skills: skillsOf(id),
      talents: talentsOf(id),
      assets: { ...splashForBase(String(id)), figure: figureOf(id) }
    }));
    const subSeen = { des: releasedText('SubCardDes', subIds), info: new Set<string>(), story: releasedText('SubCardStory', subIds) };
    const tidemarks = idsFor(/^SubCardName\.(\d{6})$/, subIds).map((id) => {
      const name = gameText(`SubCardName.${id}`);
      const info = field(`SubCardinfo.${id}`, subSeen.info);
      return {
        kind: 'tidemark',
        id,
        path: `/tidemarks/${id}`,
        upcoming: true,
        name,
        description: field(`SubCardDes.${id}`, subSeen.des),
        // SubCardinfo repeats the name for every upcoming card; keep it only when it says more.
        info: info && info.zh !== name.zh ? info : null,
        story: field(`SubCardStory.${id}`, subSeen.story),
        equipDesc: EFFECT_TIERS.filter((tier) => zhMap.has(`SubCardEquipDesc.${id}_${tier}`)).map((tier) => ({ tier, value: gameText(`SubCardEquipDesc.${id}_${tier}`) })),
        assets: splashForBase(String(id))
      };
    });
    return { characters, tidemarks };
  })();

  return upcoming;
}
