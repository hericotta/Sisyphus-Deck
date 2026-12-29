/**
 * Who says the lines whose name the script hides (？？？), where the picture on screen misleads.
 *
 * Such a line gets the portrait of the character lit on screen. In a few scripts the light lags a
 * line behind and is still on somebody else, and in stage 0-1 the one without a name is the player,
 * who has lost all memory. Every hidden line of the 117 scripts was read in its place; these are
 * the ones to correct. A number is the place of the line in the script, counted from 0.
 */
export const PLAYER = 'player';
export const NOBODY = 'nobody';

/** script → speaker → numbers of the lines. */
type SpeakerTable = Record<string, Record<string, number[]>>;

const HIDDEN: SpeakerTable = {
  // The player until the handbook is signed; the lines between them are a voice from elsewhere (75, 78…).
  // Paracel steps in at 98 and is named at 103.
  '1001ps': {
    [PLAYER]: [5, 8, 12, 14, 15, 16, 24, 27, 30, 32, 34, 37, 38, 40, 50, 62, 64, 66, 76, 80, 86, 88, 90, 92, 95, 96, 109, 117, 119, 122],
    Scorpion: [98, 100, 101]
  },
  // The boy from the sea, until he is given a name at 107.
  '2001ps': { Zero: [76, 78, 85, 94, 96, 97, 99, 102, 104] },
  // The one Paracel talks to never shows himself.
  '2014ps': { [NOBODY]: [126, 128] },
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
