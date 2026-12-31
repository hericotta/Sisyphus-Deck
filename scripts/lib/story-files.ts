/**
 * The files the story scripts are read from:
 *
 * - data/archive-overlay/story-lines.json: the scripts of the archive with the corrections of
 *   story-edits.json, written by scripts/archive/build-story-overlay.ts;
 * - data/archive-overlay/story-game.json: the game's own files of the package of 2026-12-31, for the
 *   scripts it changed (`chapters`) and the new ones that no table names yet (`newChapters`).
 *
 * A script stands in one of them only.
 */
import fs from 'node:fs';
import path from 'node:path';
import type { Chapter, StoryOverlay } from './story-scripts.ts';

export const ARCHIVE_STORY = 'data/archive-overlay/story-lines.json';
export const GAME_STORY = 'data/archive-overlay/story-game.json';

export function readStoryFiles(root: string): StoryOverlay {
  const read = (file: string) => JSON.parse(fs.readFileSync(path.join(root, file), 'utf8'));
  const from = (file: string, chapters: Omit<Chapter, 'file'>[]): Chapter[] => chapters.map((chapter) => ({ ...chapter, file }));
  const archive = read(ARCHIVE_STORY);
  const game = read(GAME_STORY);
  return {
    chapters: [...from(ARCHIVE_STORY, archive.chapters), ...from(GAME_STORY, game.chapters)],
    extraChapters: [...from(ARCHIVE_STORY, archive.extraChapters), ...from(GAME_STORY, game.newChapters)]
  };
}
