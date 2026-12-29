import type { Attachment } from 'svelte/attachments';

/**
 * A row that scrolls sideways says on which sides it goes on: `data-more` is `start`, `end` or
 * `both`, and gone while the whole row is in view. The styles fade those sides, and RowSteps
 * shows a button there to those who use a mouse. `content` is what the row holds, as text: with
 * other content it is measured anew.
 */
export function scrollRow(content: string): Attachment<HTMLElement> {
  return (row) => {
    void content;
    const mark = () => {
      const start = row.scrollLeft > 2;
      const end = row.scrollLeft + row.clientWidth < row.scrollWidth - 2;
      if (start || end) row.dataset.more = start && end ? 'both' : start ? 'start' : 'end';
      else delete row.dataset.more;
    };
    const sizes = new ResizeObserver(mark);
    sizes.observe(row);
    for (const child of row.children) sizes.observe(child);
    row.addEventListener('scroll', mark, { passive: true });
    return () => {
      sizes.disconnect();
      row.removeEventListener('scroll', mark);
    };
  };
}

/** Brings an entry of the row into view. Only the row moves: `scrollIntoView` may move the page too. */
export function keepInRow(row: HTMLElement, entry: HTMLElement | null | undefined): void {
  if (!entry) return;
  const box = row.getBoundingClientRect();
  const at = entry.getBoundingClientRect();
  // Room for the faded side and its button.
  const room = Math.min(48, box.width / 6);
  if (at.left < box.left + room) row.scrollBy({ left: at.left - box.left - room });
  else if (at.right > box.right - room) row.scrollBy({ left: at.right - box.right + room });
}
