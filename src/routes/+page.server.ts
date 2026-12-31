import type { PageServerLoad } from './$types';
import { getCharacters, getEquipment, getSystems, getTidemarks } from '#lib/server/data';
import { formatBirthday } from '#lib/format';
import { localizedLoad } from '#lib/server/locale-projection';
import { getStoryContents } from '#lib/server/story';
import { latestUpdates } from '#lib/server/updates';

const STRIP = 6;
const byRarity = (a: any, b: any) => (b.rareLevel ?? 0) - (a.rareLevel ?? 0) || a.id - b.id;

export const load: PageServerLoad = localizedLoad(({ locals }) => {
  // Only what the featured strips render (a full character record is ~200 KB),
  // and only entries that have card art: placeholders make a weak showcase.
  const characters = getCharacters()
    .filter((character) => character.assets?.cardSrc)
    .sort(byRarity)
    .slice(0, STRIP)
    .map((character) => ({
      id: character.id,
      path: character.path,
      name: character.name,
      rareLevel: character.rareLevel,
      image: character.assets.cardSrc
    }));
  const tidemarks = getTidemarks()
    .filter((card) => card.assets?.subCardSrc)
    .sort(byRarity)
    .slice(0, STRIP)
    .map((card) => ({ id: card.id, path: card.path, name: card.name, rareLevel: card.rareLevel, image: card.assets.subCardSrc }));
  // Totals for the hero ticket: the same counts the list pages show.
  const counts = {
    characters: getCharacters().length,
    tidemarks: getTidemarks().length,
    equipmentSets: new Set(getEquipment().map((item: any) => item.suit?.id ?? 0)).size
  };
  const birthdays = getCharacters()
    .filter((character) => character.birthday)
    .map((character) => ({
      id: character.id,
      path: character.path,
      name: character.name,
      rareLevel: character.rareLevel,
      src: character.assets?.avatarSrc ?? null,
      birthday: character.birthday,
      date: formatBirthday(character.birthday, locals.locale)
    }));
  // What the visitor's own marks are counted against: the addresses of the scripts and the marks
  // of the one-time achievements and tasks, in the order of their pages.
  const { chapters, characters: stories, events, arcs, unused } = getStoryContents();
  const { achievements, tasks } = getSystems();
  const progress = {
    scripts: [...[...chapters, ...stories, ...events, ...arcs].flatMap((group: any) => group.scripts), ...unused].map((script: any) => script.path),
    achievements: achievements.flatMap((group: any) => group.entries.map((entry: any) => `ach:${entry.id}`)),
    tasks: [...tasks.main, ...tasks.novice].map((task: any) => `task:${task.id}`)
  };
  // The page switches to the visitor's own calendar day once it runs in the browser.
  return { progress, characters, tidemarks, counts, birthdays, updates: latestUpdates(), today: new Date().toISOString().slice(0, 10) };
});
