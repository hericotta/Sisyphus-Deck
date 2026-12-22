/**
 * Which story scripts this browser has read to the end, and the one opened last. Kept in
 * localStorage only; without it the marks last as long as the page.
 */
const STORAGE_KEY = 'st-story-read';

type Stored = { read: string[]; last: string | null };

/** What is stored, whatever state it is in. */
export function parseReading(text: string | null): Stored {
  try {
    const value = JSON.parse(text ?? '{}');
    return {
      read: Array.isArray(value?.read) ? [...new Set<string>(value.read.filter((path: unknown) => typeof path === 'string'))] : [],
      last: typeof value?.last === 'string' ? value.last : null
    };
  } catch {
    return { read: [], last: null };
  }
}

/** The script to go on with: the one left open, else the next unread one, else the first unread one. */
export function nextToRead(paths: string[], read: ReadonlySet<string>, last: string | null): string | null {
  const at = last ? paths.indexOf(last) : -1;
  return paths.slice(Math.max(at, 0)).find((path) => !read.has(path)) ?? paths.find((path) => !read.has(path)) ?? null;
}

class Reading {
  #read = $state<string[]>([]);
  last = $state<string | null>(null);
  read: ReadonlySet<string> = $derived(new Set(this.#read));

  /** Call in the browser only: takes over what other tabs have marked, too. */
  load() {
    let text: string | null = null;
    try {
      text = localStorage.getItem(STORAGE_KEY);
    } catch {
      return;
    }
    const stored = parseReading(text);
    this.#read = [...new Set([...this.#read, ...stored.read])];
    this.last = stored.last ?? this.last;
  }

  #save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ read: this.#read, last: this.last }));
    } catch {
      /* storage full or blocked: the marks just aren't kept */
    }
  }

  open(path: string) {
    this.load();
    this.last = path;
    this.#save();
  }

  finish(path: string) {
    if (this.read.has(path)) return;
    this.load();
    this.#read = [...new Set([...this.#read, path])];
    this.#save();
  }

  /** Adds what another browser has marked. */
  merge({ read, last }: Stored) {
    this.load();
    this.#read = [...new Set([...this.#read, ...read])];
    this.last = last ?? this.last;
    this.#save();
  }

  clear() {
    this.#read = [];
    this.last = null;
    this.#save();
  }
}

export const reading = new Reading();
