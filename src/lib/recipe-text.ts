import { display } from './format';
import { tf, type Locale } from './i18n';

/** What a recipe needs before it can be made: a skill level (the game's own sentence) or a workshop level. */
export function unlockText(unlock: any[], locale: Locale): string {
  return unlock
    .map((rule) => (rule.text ? display(rule.text, locale).text : tf(locale, 'recipes.workshopLevel', { 0: display(rule.building, locale).text ?? '', 1: rule.level })))
    .filter(Boolean)
    .join(' · ');
}
