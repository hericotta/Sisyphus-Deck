/** The record pages opened last, newest first, for the search box. Paths only, kept in this browser. */
const STORAGE_KEY = 'st-recent';
const LIMIT = 12;

/** What is stored, whatever state it is in. */
export function parseRecent(text: string | null): string[] {
  try {
    const value = JSON.parse(text ?? '[]');
    if (!Array.isArray(value)) return [];
    return [...new Set<string>(value.filter((path) => typeof path === 'string' && /^\/[a-z-]+\/[\w-]+$/.test(path)))].slice(0, LIMIT);
  } catch {
    return [];
  }
}

export function withRecent(list: string[], path: string): string[] {
  return parseRecent(JSON.stringify([path, ...list]));
}

export function loadRecent(): string[] {
  try {
    return parseRecent(localStorage.getItem(STORAGE_KEY));
  } catch {
    return []; // storage blocked: nothing is remembered
  }
}

function save(list: string[]): void {
  try {
    if (list.length) localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    else localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* storage blocked */
  }
}

export const rememberVisit = (path: string): void => save(withRecent(loadRecent(), path));
export const forgetVisits = (): void => save([]);
