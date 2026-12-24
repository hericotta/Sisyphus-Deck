/**
 * Runtime placeholders of the game's text, filled with the word a reader outside
 * the game would see. Every function takes a localized value ({ zh, vi, en, … }).
 */
const LANGUAGES = ['zh', 'vi', 'en', 'ja'];
const NAVIGATOR = { zh: '领航者', vi: 'Người Dẫn Lối', en: 'Navigator', ja: 'ナビゲーター' };
const CHARACTER = { zh: '角色', vi: 'nhân vật', en: 'the character', ja: 'キャラクター' };

function fill(value, pattern, words) {
  if (!value || typeof value !== 'object') return value;
  const swap = (text, language) => {
    if (typeof text !== 'string') return text;
    return text.replace(pattern, (match, offset) => {
      const word = words[language];
      return offset === 0 ? word[0].toUpperCase() + word.slice(1) : word;
    });
  };
  const filled = { ...value };
  for (const language of LANGUAGES) if (language in filled) filled[language] = swap(filled[language], language);
  if (filled.translations) {
    filled.translations = Object.fromEntries(
      Object.entries(filled.translations).map(([language, text]) => [language, swap(text, language in words ? language : 'en')])
    );
  }
  return filled;
}

/**
 * Story scripts call the player {Player}, and the later ones 玩家 in Chinese: the Navigator. Where they
 * give the title and the name in a row ("领航者{Player}"), the word stands once.
 */
export function fillPlayer(value) {
  if (!value?.zh) return fill(value, /\{player\}/gi, NAVIGATOR);
  const zh = value.zh.replace(/领航者(?:，(?=\{player\}。))?\{player\}|玩家/gi, NAVIGATOR.zh);
  return fill({ ...value, zh }, /\{player\}/gi, NAVIGATOR);
}

/** Phone items name the character the player is chatting with through {0}. */
export const fillCharacter = (value) => fill(value, /\{0\}/g, CHARACTER);

/** The speaker label of the player's own lines. */
export const navigatorName = () => ({ key: null, ...NAVIGATOR });
