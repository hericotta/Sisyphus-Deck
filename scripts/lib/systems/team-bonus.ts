/**
 * Formation bonus: what a character gives the whole team by class and rarity (table FormationBonus).
 * The battle adds one bonus for each such character and keeps it to the end; the same bonuses add
 * up (docs/DATA_DICTIONARY.md says where that comes from).
 */
import { fillLocalized, literal } from '../textmap.ts';
import type { GameText, Needs } from '../types.ts';

/** FormationBonus.AttrType: the text of the formation screen. */
const TEXT: Record<number, string> = { 1: 'UI.Formation.Bonus.MaxHp', 2: 'UI.Formation.Bonus.Att', 3: 'UI.Formation.Bonus.EnergyRegen' };
/** Value counts in 1/10000. The build writes 0,15% in Vietnamese (localized.ts). */
const percent = (value: number) => `${value / 100}%`;

type Source = Needs<'tableData' | 'textOrNull'>;

/** The bonuses that have a number; `occupation` is Unit.Occupation, as in `role.id` of a character. */
export function teamBonuses({ tableData, textOrNull }: Source) {
  return tableData.FormationBonus.flatMap((row) => {
    const text = row.AttrType && row.Value ? fillLocalized(textOrNull(TEXT[row.AttrType]), percent(row.Value)) : null;
    return text ? [{ occupation: row.Occupation, rareLevel: row.RareLevel, attr: row.AttrType!, value: row.Value!, text }] : [];
  });
}

export function addTeamBonus({ tableData, textOrNull, characters }: Needs<'tableData' | 'textOrNull' | 'characters'>) {
  const bonuses = teamBonuses({ tableData, textOrNull });
  for (const hero of characters) {
    hero.teamBonus = bonuses.find((row) => row.occupation === hero.role?.id && row.rareLevel === hero.rareLevel)?.text ?? null;
  }
}

/** The lines of the guide: one for each class, and how the bonuses add up. */
export function teamBonusGuide({ tableData, textOrNull }: Source): { title: GameText | null; text: GameText }[] {
  const bonuses = teamBonuses({ tableData, textOrNull });
  const of = (occupation: number) => bonuses.filter((row) => row.occupation === occupation).sort((a, b) => a.rareLevel - b.rareLevel);
  const guard = of(1);
  const damage = of(2);
  const lines = (rows: typeof bonuses) =>
    literal(
      rows.map((row) => `${row.rareLevel}★：${row.text.zh}`).join('\n'),
      rows.map((row) => `${row.rareLevel}★: ${row.text.vi}`).join('\n'),
      rows.map((row) => `${row.rareLevel}★: ${row.text.en}`).join('\n')
    );
  const bestGuard = guard.at(-1)!;
  const bestDamage = damage.at(-1)!;
  const hp = bestGuard.value;
  const attack = bestDamage.value * 2;
  return [
    { title: textOrNull('Enum.CareerWarrior'), text: lines(guard) },
    { title: textOrNull('Enum.CareerDamage'), text: lines(damage) },
    { title: textOrNull('Enum.CareerSupport'), text: literal('游戏尚未填写数值。', 'Game chưa điền số liệu.', 'The game has no numbers for it yet.') },
    {
      title: literal('加成如何计算', 'Cách cộng dồn', 'How It Adds Up'),
      text: literal(
        `每名符合条件的上阵角色各提供一份加成，整场战斗有效，同类加成相加。例如 1 名 5★ 铁卫加 2 名 5★ 泯灭：全队血量上限提升${percent(hp)}，全队基础攻击提升${percent(attack)}。`,
        `Mỗi nhân vật đủ điều kiện trong đội hình góp một phần, có hiệu lực suốt trận, cùng loại thì cộng lại. Ví dụ 1 Thủ Hộ 5★ và 2 Sát Thương 5★: toàn đội tăng ${percent(hp)} HP Tối Đa và ${percent(attack)} Tấn Công cơ bản.`,
        `Every qualifying character on the team gives one bonus for the whole battle, and bonuses of the same kind are added together. Example: one 5★ Defense and two 5★ Attack characters give the team Max HP +${percent(hp)} and base ATK +${percent(attack)}.`
      )
    }
  ];
}
