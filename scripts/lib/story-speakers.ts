/**
 * Who says the lines whose name the script hides (？？？), where the picture on screen misleads.
 *
 * Such a line gets the portrait of the character lit on screen. In a few scripts the light lags a
 * line behind and is still on somebody else, and in stage 0-1 the one without a name is the player,
 * who has lost all memory. A voice that comes over the ship's speakers or from outside the picture
 * lights nobody. Every hidden line of the scripts was read in its place; these are the ones to
 * correct. A number is the place of the line in the script, counted from 0.
 */
export const PLAYER = 'player';
export const NOBODY = 'nobody';

/** script → speaker → numbers of the lines. */
type SpeakerTable = Record<string, Record<string, number[]>>;

const HIDDEN: SpeakerTable = {
  // The player until the handbook is signed; the lines between them are a voice from elsewhere (1, 76, 78…).
  '1001ps': { [PLAYER]: [3, 4, 5, 8, 9, 18, 21, 22, 25, 27, 29, 31, 35, 38, 51, 54, 55, 56, 60, 61, 63, 65, 68, 75, 80, 83] },
  // Paracel speaks from the wall; the Navigator knows his voice in the next line.
  '1002bb': { Scorpion: [32] },
  // Paracel over the communicator at 22, and Ricochet, just out of the picture, at 61.
  '1003ps': { Scorpion: [22], Ricochet: [61] },
  // The boy from the sea, until he is given a name at 107.
  '2001ps': { Zero: [76, 78, 85, 94, 96, 97, 99, 102, 104] },
  // The blow comes from a far mountain; Ipharos appears later.
  '01002001bb': { [NOBODY]: [38] }
};

/** Lines that stand under the other speaker's name: the same table for named lines, label by label. */
const NAMED: SpeakerTable = {
  // They read wrong under the name the game gives; the owner chose who says them (2026-12-23).
  // About Opray, who then asks "你有说什么吗？".
  '03before': { '{Player}': [9] },
  // 2004ps tells that it was the Navigator who asked the boy for his name.
  '2001ps': { '{Player}': [30] },
  // The legend of the island, told by the one from the island.
  '01001007bb': { '瑟瓦尔': [8] }
};

const byLineOf = (table: SpeakerTable) => new Map(
  Object.entries(table).flatMap(([fileName, speakers]) =>
    Object.entries(speakers).flatMap(([speaker, lines]) => lines.map((line): [string, string] => [`${fileName}:${line}`, speaker]))
  )
);

const hidden = byLineOf(HIDDEN);
const named = byLineOf(NAMED);

/** The speaker of a hidden line: a sprite name, PLAYER, NOBODY, or undefined when the screen is right. */
export const hiddenSpeaker = (fileName: string, line: number) => hidden.get(`${fileName}:${line}`);

/** The label a named line should have, or undefined when its own is right. */
export const namedSpeaker = (fileName: string, line: number) => named.get(`${fileName}:${line}`);

/** Every corrected line, for the tests that keep the numbers on the lines they were read for. */
const listOf = (lines: Map<string, string>) => [...lines].map(([key, speaker]) => ({ fileName: key.split(':')[0], line: Number(key.split(':')[1]), speaker }));
export const correctedLines = listOf(hidden);
export const renamedLines = listOf(named);
