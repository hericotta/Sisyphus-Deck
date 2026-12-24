/** Skills (table Skill). */
import type { Needs } from '../types.ts';

export function buildSkills({ tableData, gameText, skillByDataName, skillIconSrc, characterById, heroBrief }: Needs<'tableData' | 'gameText' | 'skillByDataName' | 'skillIconSrc' | 'characterById' | 'heroBrief'>) {
  const { HeroStar: heroStarRows, Skill: skillRows } = tableData;
  console.log('Building skills...');
  const skillHeroes = new Map<number, Set<number>>();
  for (const star of heroStarRows) {
    for (const field of ['SkillID1', 'SkillID2', 'SkillID3'] as const) {
      const dataName = star[field];
      const skill = dataName ? skillByDataName.get(dataName) : null;
      if (!skill) continue;
      if (!skillHeroes.has(skill.ID)) skillHeroes.set(skill.ID, new Set());
      if (characterById.has(star.HeroID)) skillHeroes.get(skill.ID)!.add(star.HeroID);
    }
  }
  const skills = skillRows.map((skill) => ({
    kind: 'skill',
    id: skill.ID,
    name: gameText(skill.Name),
    description: gameText(skill.Description),
    dataName: skill.DataName || null,
    type: skill.Type || null,
    cd: skill.CD ?? null,
    isUltimate: Boolean(skill.IsUltimate),
    icon: skill.Icon || null,
    icon2: skill.Icon2 || null,
    iconSrc: skillIconSrc(skill),
    heroes: [...(skillHeroes.get(skill.ID) ?? [])].map((id) => heroBrief(characterById.get(id))),
    provenance: { sourceFile: 'ScarletTide-ZeroEra-GameTables.zip', sourceTable: 'Skill', originalId: skill.ID },
    raw: skill
  }));

  return skills;
}
