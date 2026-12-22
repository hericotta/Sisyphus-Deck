// Which characters have their birthday next. Dates are plain calendar days:
// a birthday is "month.day" as in the data, today is "YYYY-MM-DD".

const DAY = 86_400_000;

/** Calendar day of the visitor, e.g. "2026-12-22". */
export function localDay(now: Date): string {
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/** Days from today to the next birthday (0 = today), or null without a date. */
export function daysUntilBirthday(birthday: string | null | undefined, today: string): number | null {
  const match = /^(\d{1,2})\.(\d{1,2})$/.exec(birthday ?? '');
  if (!match) return null;
  const [year, month, day] = today.split('-').map(Number);
  const start = Date.UTC(year, month - 1, day);
  const inYear = (value: number) => Date.UTC(value, Number(match[1]) - 1, Number(match[2]));
  const next = inYear(year) >= start ? inYear(year) : inYear(year + 1);
  return Math.round((next - start) / DAY);
}

/** The next `count` birthdays, soonest first. People without a date are left out. */
export function nextBirthdays<T extends { id: number; birthday?: string | null }>(people: T[], today: string, count: number): (T & { days: number })[] {
  return people
    .flatMap((person) => {
      const days = daysUntilBirthday(person.birthday, today);
      return days === null ? [] : [{ ...person, days }];
    })
    .sort((a, b) => a.days - b.days || a.id - b.id)
    .slice(0, count);
}
