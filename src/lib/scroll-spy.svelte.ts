import { sectionAt } from './parts';

/**
 * Marks the section of a long page the reader is at, for a bar of in-page links.
 *
 * A section chosen in the bar keeps the mark until the reader scrolls on: a short one, or
 * one near the end of the page, never reaches the part of the screen that is watched.
 */
export class ScrollSpy {
  active = $state('');
  #chosen = false;
  #opened = false;
  #travelling: ReturnType<typeof setTimeout> | undefined;

  choose(id: string): void {
    this.active = id;
    this.#chosen = true;
    this.#travel();
  }

  /** Another page took this one's place: its address may name a section too. */
  reopen(): void {
    this.#opened = false;
  }

  /** Watches the sections, given in page order, in the `band` (root margin) of the screen. */
  watch(ids: string[], band: string): () => void {
    const inBand = new Set<string>();
    const mark = () => {
      if (this.#chosen) return;
      const first = ids.find((id) => inBand.has(id));
      if (first) this.active = first;
      // Back above all of them (Home key, a jump to the top): the mark goes with the reader.
      else if (this.active && (document.getElementById(ids[0])?.getBoundingClientRect().top ?? 0) > 0) this.active = ids[0];
    };
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { isIntersecting, target } of entries) {
          if (isIntersecting) inBand.add(target.id);
          else inBand.delete(target.id);
        }
        mark();
      },
      { rootMargin: band }
    );
    for (const id of ids) {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    }
    const onscroll = () => {
      if (this.#travelling) this.#travel();
      else if (this.#chosen) {
        this.#chosen = false;
        mark();
      }
    };
    addEventListener('scroll', onscroll, { passive: true });
    // Back, forward, and links elsewhere on the page.
    const onhash = () => {
      const named = sectionAt(ids, location.hash);
      if (named) this.choose(named);
    };
    addEventListener('hashchange', onhash);

    // The address names a section only for the opening of the page, not for a list that changes later.
    const linked = this.#opened ? undefined : sectionAt(ids, location.hash);
    this.#opened = true;
    if (linked) this.choose(linked);

    return () => {
      observer.disconnect();
      removeEventListener('scroll', onscroll);
      removeEventListener('hashchange', onhash);
      clearTimeout(this.#travelling);
      this.#travelling = undefined;
      this.#chosen = false;
    };
  }

  /** The page is on its way to the chosen section until it stops scrolling. */
  #travel(): void {
    clearTimeout(this.#travelling);
    this.#travelling = setTimeout(() => (this.#travelling = undefined), 200);
  }
}
