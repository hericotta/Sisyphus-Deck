import type { PageServerLoad } from './$types';
import { error } from '@sveltejs/kit';
import { getStoryEntry } from '#lib/server/data';
import { localizedLoad } from '#lib/server/locale-projection';

export const load: PageServerLoad = localizedLoad(({ params }) => {
  const full = getStoryEntry(params.slug);
  if (!full) throw error(404, 'Story entry not found');
  // Only what the page renders: no raw row, comment or provenance, and each
  // line once (the projected text already falls back to Chinese).
  const { kind, titleValue, textValue, bgSrc, audioSrc, heroes } = full;
  return {
    entry: {
      kind,
      titleValue,
      textValue,
      bgSrc,
      audioSrc,
      heroes,
      lines: full.lines.map((line: any) => ({
        heroId: line.heroId ?? null,
        label: line.labelValue ?? (line.label ? { zh: line.label } : null),
        text: line.textValue
      }))
    }
  };
});
