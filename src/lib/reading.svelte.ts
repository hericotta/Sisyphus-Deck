/**
 * Which story scripts this browser has read to the end, and the one opened last. Kept in
 * localStorage only; without it the marks last as long as the page.
 */
const STORAGE_KEY = 'st-story-read';
/** '1': the table of contents leaves out what is read. */
const HIDE_KEY = 'st-story-hide';

/** `at`: how many blocks of the script opened last are behind the reader. */
type Stored = { read: string[]; last: string | null; at: number };

/** What is stored, whatever state it is in. */
export function parseReading(text: string | null): Stored {
  try {
    const value = JSON.parse(text ?? '{}');
    return {
      read: Array.isArray(value?.read) ? [...new Set<string>(value.read.filter((path: unknown) => typeof path === 'string'))] : [],
      last: typeof value?.last === 'string' ? value.last : null,
      at: Number.isInteger(value?.at) && value.at > 0 ? value.at : 0
    };
  } catch {
    return { read: [], last: null, at: 0 };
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
  #at = 0;
  read: ReadonlySet<string> = $derived(new Set(this.#read));
  #hideRead = $state(false);

  /** Whether the table of contents leaves out what is read. */
  get hideRead() {
    return this.#hideRead;
  }
  set hideRead(value: boolean) {
    this.#hideRead = value;
    try {
      if (value) localStorage.setItem(HIDE_KEY, '1');
      else localStorage.removeItem(HIDE_KEY);
    } catch {
      /* storage blocked: it lasts as long as the page */
    }
  }

  /** Call in the browser only: takes over what other tabs have marked, too. */
  load() {
    let text: string | null = null;
    try {
      text = localStorage.getItem(STORAGE_KEY);
      this.#hideRead = localStorage.getItem(HIDE_KEY) === '1';
    } catch {
      return;
    }
    const stored = parseReading(text);
    this.#read = [...new Set([...this.#read, ...stored.read])];
    this.last = stored.last ?? this.last;
    this.#at = stored.at;
  }

  #save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ read: this.#read, last: this.last, at: this.#at }));
    } catch {
      /* storage full or blocked: the marks just aren't kept */
    }
  }

  /** Returns the block to go on from, 0 for the start. */
  open(path: string): number {
    this.load();
    if (this.last !== path) this.#at = 0;
    this.last = path;
    this.#save();
    return this.#at;
  }

  /** Keeps the place in the open script. */
  leave(path: string, at: number) {
    this.load();
    if (this.last !== path) return;
    this.#at = at;
    this.#save();
  }

  finish(path: string) {
    if (this.read.has(path)) return;
    this.load();
    this.#read = [...new Set([...this.#read, path])];
    this.#save();
  }

  /** Adds what another browser has marked. */
  merge({ read, last }: Omit<Stored, 'at'>) {
    this.load();
    this.#read = [...new Set([...this.#read, ...read])];
    if (last && last !== this.last) this.#at = 0;
    this.last = last ?? this.last;
    this.#save();
  }

  clear() {
    this.#read = [];
    this.last = null;
    this.#at = 0;
    this.#save();
  }
}

export const reading = new Reading();
