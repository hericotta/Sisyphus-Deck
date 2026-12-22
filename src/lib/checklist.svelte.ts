/**
 * Achievements and tasks this visitor has ticked off, kept in this browser only.
 * Ids are "ach:1071" and "task:1001".
 */
const STORAGE_KEY = 'checklist.v1';

export function parseChecklist(value: unknown): string[] {
  return Array.isArray(value) ? [...new Set<string>(value.filter((id) => typeof id === 'string' && /^(ach|task):\d{1,9}$/.test(id)))] : [];
}

class Checklist {
  #done = $state<string[]>([]);
  done: ReadonlySet<string> = $derived(new Set(this.#done));
  /** The marks have been read: from now on they can be changed. */
  ready = $state(false);

  /** Call in the browser only: takes over what other tabs have changed, too. */
  load() {
    try {
      this.#done = parseChecklist(JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '[]'));
    } catch {
      /* blocked or damaged: the marks last as long as the page */
    }
    this.ready = true;
  }

  #change(change: (done: Set<string>) => void) {
    this.load();
    const done = new Set(this.#done);
    change(done);
    this.#done = [...done];
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.#done));
    } catch {
      /* storage full or blocked: the marks just aren't kept */
    }
  }

  mark(id: string, on: boolean) {
    this.#change((done) => (on ? done.add(id) : done.delete(id)));
  }
  /** Adds what another browser has ticked off. */
  merge(ids: string[]) {
    this.#change((done) => ids.forEach((id) => done.add(id)));
  }
  clear(ids: string[]) {
    this.#change((done) => ids.forEach((id) => done.delete(id)));
  }
}

export const checklist = new Checklist();
