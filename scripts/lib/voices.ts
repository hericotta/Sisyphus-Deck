/** Voice lines: what the later build only took apart stays together, and clips no table names are listed here. */

import type { Needs } from './types.ts';

/**
 * The later build left some lines of a character with a name alone. Their text and their clip
 * are still in the game's files, so they stay, unless the line now stands under another number.
 */
export function readVoiceRows({ tableData, earlierRows }: Needs<'tableData' | 'earlierRows'>) {
  const earlier = new Map((earlierRows.Voice ?? []).map((row) => [row.ID, row]));
  const placed = new Set(tableData.Voice.flatMap((row) => (row.FileName ? [row.FileName] : [])));
  return tableData.Voice.map((row) => {
    if (row.FileName || row.VoiceDes) return row;
    const { FileName, VoiceDes } = earlier.get(row.ID) ?? {};
    return FileName && VoiceDes && !placed.has(FileName) ? { ...row, FileName, VoiceDes } : row;
  });
}

/** Clips of the bucket that no table names: another take of the line with this number, without a text of its own. */
export const OTHER_TAKES: Record<number, string> = {
  300221: 'Igna_Ultimate_Cast_Alt2',
  500707: 'Ricochet_Gift_Interaction',
  501121: 'Mikololo_Ultimate_Cast_Alt1'
};
