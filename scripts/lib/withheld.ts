/**
 * Texts of the game that the site does not show and this repository does not translate: suggestive
 * touching of characters the game itself writes and draws as young boys, and their lines that flirt.
 * Do not add them back. The touch lines of these characters (TouchLine.500901…, 501101…) are read
 * from no table and stay out as well. For the same reason the script LuWuyuanHobbyLevel2 of the package of 2026-12-31 is not in
 * data/archive-overlay/story-game.json.
 */
export const WITHHELD = new Set<string | null | undefined>([
  'SubCardStory.500901',
  'VoiceDes.500906', 'VoiceDes.500907', 'VoiceDes.500915', 'VoiceDes.500936',
  'VoiceDes.501107',
  'VoiceDes.501207', 'VoiceDes.501214'
]);
