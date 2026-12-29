import type { PageServerLoad } from './$types';
import { getCharacter, getCharacters } from '#lib/server/data';
import { localizedLoad } from '#lib/server/locale-projection';

const MAX = 4;
const statFields = (row: any) =>
  Object.fromEntries(Object.entries(row ?? {}).filter(([field, value]) => /^AttrType/.test(field) && typeof value === 'number'));

/** The highest level a breakthrough opens; the level table itself goes on past it. */
const levelCap = (hero: any): number => hero?.upgrade?.maxLevel ?? hero?.levelRange?.max ?? 1;
const skillOf = (skill: any) =>
  skill && {
    name: skill.name,
    description: skill.description,
    iconSrc: skill.iconSrc ?? null,
    cooldown: skill.cooldown ?? null,
    energy: skill.energy ?? null,
    energyGain: skill.energyGain ?? null,
    // Main and secondary multiplier of each skill level, in per mille.
    levels: skill.scaling?.levels ?? [],
    // The numbers of the description that they are for.
    values: skill.scaling?.values ?? []
  };

// Active breakthrough row at a level: the first whose cap is at or above it,
// else the last one (same rule as the character page, see #lib/ascension).
function activeBreak(breaks: any[], level: number) {
  const sorted = [...(breaks ?? [])].sort((a, b) => (Number(a.HeroLevelUpLimit) || 0) - (Number(b.HeroLevelUpLimit) || 0));
  return sorted.find((row) => (Number(row.HeroLevelUpLimit) || 0) >= level) ?? sorted[sorted.length - 1] ?? null;
}

export const load: PageServerLoad = localizedLoad(({ url }) => {
  const all = (getCharacters() as any[])
    .filter((hero) => hero.levelRange)
    .sort((a, b) => (b.rareLevel ?? 0) - (a.rareLevel ?? 0) || b.id - a.id);
  const byId = new Map(all.map((hero) => [hero.id, hero]));
  const ids = [...new Set((url.searchParams.get('ids') ?? '').split(',').map(Number).filter((id) => byId.has(id)))].slice(0, MAX);
  const maxLevel = Math.min(...(ids.length ? ids : [all[0]?.id]).map((id) => levelCap(byId.get(id))));
  const asked = Number(url.searchParams.get('level'));
  const level = Number.isFinite(asked) && asked >= 1 ? Math.min(Math.round(asked), maxLevel) : maxLevel;
  const heroes = all.map((hero) => ({ id: hero.id, role: hero.role ?? null, name: hero.name, rare: hero.rareLevel ?? null, image: hero.assets?.avatarSrc ?? null }));
  const compared = ids.map((id) => {
    const hero = getCharacter(id);
    const row = hero.levels.find((entry: any) => entry.Level === level) ?? hero.levels[hero.levels.length - 1];
    const ascension = activeBreak(hero.breaks, level);
    return {
      id: hero.id,
      name: hero.name,
      path: hero.path,
      rare: hero.rareLevel ?? null,
      image: hero.assets?.avatarSrc ?? null,
      role: hero.role?.name ?? null,
      formation: hero.formation?.name ?? null,
      damage: hero.damage?.name ?? null,
      planned: Boolean(hero.upgrade?.levels?.length),
      skills: { normal: skillOf(hero.skillGroups?.normal), skill: skillOf(hero.skillGroups?.skill), ultimate: skillOf(hero.skillGroups?.ultimate) },
      base: statFields(row),
      bonus: statFields(ascension),
      breakLevel: ascension?.BreakLevel ?? null
    };
  });
  return { heroes, compared, ids, level, maxLevel, max: MAX };
});
