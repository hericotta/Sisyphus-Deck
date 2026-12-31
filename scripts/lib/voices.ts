/** Voice lines: what the later build only took apart stays together, and clips no table names are listed here. */

import { splashBase } from './art.ts';
import type { Needs } from './types.ts';

/** The clips the game records of every character, by the last two digits of the line. */
const CLIPS: Record<number, string> = {
  1: 'Encounter', 2: 'Greet_Day', 3: 'Greet_Night', 4: 'Greet_Midnight',
  8: 'Gift_Thanks_01', 9: 'Gift_Thanks_02', 10: 'Gift_Thanks_03',
  11: 'Affinity_Up_01', 12: 'Affinity_Up_02', 13: 'Affinity_Up_03', 14: 'Affinity_Up_04', 15: 'Affinity_Up_05', 16: 'Affinity_Up_06',
  17: 'Ascend_01', 18: 'Ascend_02', 28: 'Ascend_03', 29: 'Ascend_04', 30: 'Ascend_05',
  20: 'Combat_Enter', 21: 'Ultimate_Cast', 22: 'Combat_NearDeath', 23: 'Combat_Victory',
  24: 'Birthday', 25: 'Talk_01', 26: 'Talk_02', 27: 'Talk_03', 31: 'Cabin_Settle_In',
  32: 'Anniversary', 33: 'SpringFestival', 34: 'ChildrensDay', 35: 'Christmas', 36: 'Valentine'
};
/** Name of the clip a line has by its number, or null. The clip need not be there. */
export const clipOf = (line: number, speaker: string | null | undefined) => (speaker && CLIPS[line % 100] ? `${speaker}_${CLIPS[line % 100]}` : null);

/**
 * Lines written before the tables name a clip for them: the clip goes by the number of the line,
 * unless another line of the tables has it.
 *
 * The later build left some lines of a character with a name alone. Their text and their clip
 * are still in the game's files, so they stay, unless the line now stands under another number.
 */
export function readVoiceRows({ tableData, earlierRows, voiceSrc }: Needs<'tableData' | 'earlierRows' | 'voiceSrc'>) {
  const earlier = new Map((earlierRows.Voice ?? []).map((row) => [row.ID, row]));
  const speaker = new Map(tableData.Hero.map((hero) => [hero.ID, splashBase(hero.DataName)]));
  const placed = new Set(tableData.Voice.flatMap((row) => (row.FileName ? [row.FileName] : [])));
  const named = new Set([...placed].map((file) => file.replace(/^\([^)]*\)/, '')));
  return tableData.Voice.map((row) => {
    if (row.FileName) return row;
    if (row.VoiceDes) {
      const clip = clipOf(row.ID, speaker.get(row.HeroID));
      return clip && voiceSrc(clip) && !named.has(clip) ? { ...row, FileName: `(HeroVoices_${speaker.get(row.HeroID)})${clip}` } : row;
    }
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
