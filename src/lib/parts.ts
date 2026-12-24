/**
 * Long pages show one part at a time on small screens: the wrapper has the class `parts` (phones)
 * or `parts-wide` (everything below the computer layout), and the bar of sections picks the part.
 * The styles are in official.css; wider screens and paper always get the whole page.
 */
export function showPart(ids: string[], shown: string): void {
  for (const id of ids) {
    const part = document.getElementById(id);
    if (!part) continue;
    part.toggleAttribute('data-off', id !== shown);
    part.closest<HTMLElement>('.parts, .parts-wide')?.setAttribute('data-at', shown);
  }
}

/** The one of these sections that is, or holds, what the address points at. */
export function sectionAt(ids: string[], hash: string): string | undefined {
  const target = hash.length > 1 ? document.getElementById(hash.slice(1)) : null;
  return target ? ids.find((id) => document.getElementById(id)?.contains(target)) : undefined;
}
