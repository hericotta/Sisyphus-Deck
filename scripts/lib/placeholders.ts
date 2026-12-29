import type { Text } from './types.ts';

/**
 * Runtime placeholders of the game's text, filled with the word a reader outside
 * the game would see. Every function takes a localized value ({ zh, vi, en, … }).
 */
const LANGUAGES = ['zh', 'vi', 'en', 'ja', 'ru'] as const;
type Words = Record<string, string>;
type Translated = Text & { translations?: Words };
const NAVIGATOR = { zh: '领航者', vi: 'Người Dẫn Lối', en: 'Navigator', ja: 'ナビゲーター', ru: 'Навигатор' };
const CHARACTER = { zh: '角色', vi: 'nhân vật', en: 'the character', ja: 'キャラクター', ru: 'персонаж' };

function fill<T extends Translated | null | undefined>(value: T, pattern: RegExp, words: Words): T {
  if (!value || typeof value !== 'object') return value;
  const swap = <V>(text: V, language: string) => {
    if (typeof text !== 'string') return text;
    return text.replace(pattern, (match, offset) => {
      const word = words[language];
      return offset === 0 ? word[0].toUpperCase() + word.slice(1) : word;
    });
  };
  const filled: Translated = { ...value };
  for (const language of LANGUAGES) if (language in filled) filled[language] = swap(filled[language], language) as string;
  if (filled.translations) {
    filled.translations = Object.fromEntries(
      Object.entries(filled.translations).map(([language, text]) => [language, swap(text, language in words ? language : 'en') as string])
    );
  }
  return filled as T;
}

/**
 * Story scripts call the player {Player}, and the later ones 玩家 in Chinese: the Navigator. Where they
 * give the title and the name in a row ("领航者{Player}"), the word stands once.
 */
export function fillPlayer<T extends Translated | null | undefined>(value: T): T {
  if (!value?.zh) return fill(value, /\{player\}/gi, NAVIGATOR);
  const zh = value.zh.replace(/领航者(?:，(?=\{player\}。))?\{player\}|玩家/gi, NAVIGATOR.zh);
  return fill({ ...value, zh }, /\{player\}/gi, NAVIGATOR);
}

/** The scenes that open a Tidemark's chat call the player {领航者}; their translations say "you". */
export const fillNavigator = <T extends Translated | null | undefined>(value: T): T => fill(value, /\{领航者\}/g, NAVIGATOR);

/** Phone items name the character the player is chatting with through {0}. */
export const fillCharacter = <T extends Translated | null | undefined>(value: T): T => fill(value, /\{0\}/g, CHARACTER);

/** The speaker label of the player's own lines. */
export const navigatorName = () => ({ key: null, ...NAVIGATOR });
