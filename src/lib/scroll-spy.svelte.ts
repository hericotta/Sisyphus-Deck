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

  /** Watches the sections, given in page order, in the `band` (root margin) of the screen. */
  watch(ids: string[], band: string): () => void {
    const inBand = new Set<string>();
    const mark = () => {
      const first = ids.find((id) => inBand.has(id));
      if (first && !this.#chosen) this.active = first;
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

    // The address names a section only for the opening of the page, not for a list that changes later.
    const linked = this.#opened ? undefined : ids.find((id) => `#${id}` === location.hash);
    this.#opened = true;
    if (linked) this.choose(linked);

    return () => {
      observer.disconnect();
      removeEventListener('scroll', onscroll);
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
