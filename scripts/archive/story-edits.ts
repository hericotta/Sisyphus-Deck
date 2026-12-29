/**
 * What the game's own script files say differently from the scripts of the archive.
 *
 * data/archive-overlay/story-edits.json comes from comparing them with the CSV files of the
 * game (one per script, named like AvgConfig.FileName). They are newer than the archive's copy:
 * slips of the pen are corrected in them and parts of 3001ps and 3002bb are told anew. They
 * also hold every option of a choice; the archive keeps only the first one, and runs the
 * answers to all of them together.
 *
 * `lines`: at line `at` (counted from 0 in the archive's script) `remove` goes and `add`
 * comes in. `branches`: the options of a choice that lead to different lines, by the number
 * the first one has after that: how many lines answer each option. Options without an entry
 * here all lead to the next line.
 */
export interface OverlayLine { label: string | null; text: string; type: string | null; bg?: string; art?: string; branch?: number }
export interface ScriptEdits { lines: { at: number; remove: string[]; add: OverlayLine[] }[]; branches?: Record<string, number[]> }
export interface StoryEdits { schemaVersion: number; source: string; scripts: Record<string, ScriptEdits> }

export function editLines(fileName: string, lines: OverlayLine[], edits: ScriptEdits | undefined): OverlayLine[] {
  if (!edits) return lines;
  const edited: OverlayLine[] = [];
  let next = 0;
  for (const { at, remove, add } of edits.lines) {
    if (at < next) throw new Error(`${fileName}: edit at ${at} comes after one at ${next}`);
    edited.push(...lines.slice(next, at));
    remove.forEach((text, index) => {
      if (lines[at + index]?.text !== text) throw new Error(`${fileName}: line ${at + index} is "${lines[at + index]?.text}", not "${text}"`);
    });
    edited.push(...add);
    next = at + remove.length;
  }
  edited.push(...lines.slice(next));

  for (const [first, answers] of Object.entries(edits.branches ?? {})) {
    let at = Number(first);
    answers.forEach((count, option) => {
      if (edited[at]?.type !== 'OP') throw new Error(`${fileName}: line ${at} is not an option`);
      for (const end = at + count; at <= end; at++) {
        if (!edited[at]) throw new Error(`${fileName}: the script ends inside option ${option + 1}`);
        edited[at] = { ...edited[at]!, branch: option + 1 };
      }
    });
  }
  return edited;
}
