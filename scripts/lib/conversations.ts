/**
 * Conversations the game tables keep one line per row, put back together:
 * the text messages a character sends before each of their stories
 * (HobbyDialogue) and the talks of the crew (CrewTopic, CrewLine, CrewReply).
 *
 * A line is { type, who, text, aside? }. `who` points into the cast; lines with
 * `aside` are not part of the conversation as it runs: the opening used at
 * another hour, or what the player can cut in with.
 */
import type { GameTables } from './game-tables.ts';
import { navigatorName } from './placeholders.ts';
import type { GameText, PageRef, Src, Text } from './types.ts';

/** A line of a talk (or of a script, story-scripts.ts); `who` is its place in the cast. */
export interface Line {
  type: string;
  who: number | null;
  text: GameText | string | null;
  textValue?: Text | null;
  aside?: boolean;
  label?: string | null;
  labelValue?: Text | null;
  sceneSrc?: string;
  /** Scripts: the option (1, 2…) this line is or answers, where the options lead to different lines. */
  branch?: number;
}
type Person = Pick<PageRef, 'name' | 'iconSrc' | 'path'>;
type DialogueRow = GameTables['HobbyDialogue'][number];
/** What both kinds of talk need: the short record of a character, a literal in every language, the player's portrait. */
interface Tools {
  hero: (id: number) => (Person & { id: number }) | null;
  localize: (zh: string) => GameText | null;
  playerIcon: Src;
}

const CHOICE = 2;
const END = 3;
const PLAYER = 1;
/**
 * Two rows of the talk with Joshua name each other's speaker: he says where the first-aid kit is, the
 * player finds it, and it is he who waits and falls asleep, as the story after it begins.
 */
const SWAPPED = new Set([40060412, 40060413]);
const isPlayer = (row: DialogueRow) => (row.Origin === PLAYER) !== SWAPPED.has(row.ID);
/** The button under the last message says no more than "Go". */
const GO = '前往';

/** One row writes the label and the button as "label:Go". */
const firstPart = ({ zh, vi, en }: GameText) => ({ key: null, zh: zh!.split(':')[0], vi: vi?.split(':')[0] ?? null, en: en?.split(':')[0] ?? null });

const person = (hero: Person) => ({ name: hero.name, iconSrc: hero.iconSrc, path: hero.path });
const player = (iconSrc: Src) => ({ name: navigatorName(), iconSrc, path: null, player: true });

/** hero(id): the short record other pages use. localize(zh): localized value of a literal. */
export function readTextMessages({ rows, levels, pushes, hero, localize, playerIcon }: Tools & {
  rows: DialogueRow[]; levels: GameTables['HobbyLevel']; pushes: GameTables['HobbyPush'];
}) {
  const byId = new Map(rows.map((row) => [row.ID, row]));
  const levelOf = new Map(levels.filter((level) => level.Dialogue).map((level) => [level.Dialogue!, level]));
  const pushOf = new Map(pushes.map((push) => [push.ID, push]));

  return [...Map.groupBy(rows, (row) => row.Fid)].map(([id, group]) => {
    const level = levelOf.get(id);
    const sender = level && hero(level.HeroID);
    if (!sender) throw new Error(`HobbyDialogue ${id}: no character sends it`);
    const told = new Set<number>();
    let action: Text | null = null;

    function reachesTold(startId: number) {
      const seen = new Set<number>();
      let row = byId.get(startId);
      for (let guard = 0; row && guard < 40; guard++) {
        if (told.has(row.ID)) return true;
        if (seen.has(row.ID)) return false;
        seen.add(row.ID);
        if (row.Class === END) return false;
        const nextId = row.Class === CHOICE ? byId.get(row.Next[0])?.Next[0] : row.Next[0];
        if (nextId === undefined || nextId === -1) return false;
        if (told.has(nextId)) return true;
        row = byId.get(nextId);
      }
      return false;
    }

    function read(start: number, aside?: { aside: true }) {
      const lines: Line[] = [];
      const visit = (startId: number) => {
        for (let row = byId.get(startId); row && !told.has(row.ID); ) {
          told.add(row.ID);
          if (row.Class === END) {
            if (!aside && row.Text[0] !== GO) action = firstPart(localize(row.Text[0])!);
            break;
          }
          if (row.Class !== CHOICE) {
            lines.push({ type: 'speech', who: isPlayer(row) ? 1 : 0, text: localize(row.Text[0]), ...aside });
            const next = row.Next[0];
            row = next && next !== -1 ? byId.get(next) : undefined;
            continue;
          }
          const choiceId = row.ID;
          const options = row.Next.map((next) => {
            const option = byId.get(next);
            if (!option) throw new Error(`HobbyDialogue ${choiceId}: missing option ${next}`);
            return option;
          });
          for (const option of options) {
            if (told.has(option.ID)) continue;
            told.add(option.ID);
            lines.push({ type: 'choice', who: 1, text: localize(option.Text[0]), ...aside });
          }
          const nextIds = [...new Set(options.map((option) => option.Next[0]))];
          if (nextIds.length <= 1) {
            const next = nextIds[0];
            row = next && next !== -1 ? byId.get(next) : undefined;
            continue;
          }
          // The answers are not the same line. Follow each one until it rejoins.
          for (const next of nextIds) {
            if (next && next !== -1 && !told.has(next)) visit(next);
          }
          break;
        }
      };
      visit(start);
      return lines;
    }

    const lines = read(group[0].ID);
    // Some prompts sit beside the chain and step back onto a line already read.
    // They are still the game's own words, so they stay, marked as asides.
    let absorbed = true;
    while (absorbed) {
      absorbed = false;
      for (const row of group) {
        if (told.has(row.ID) || !reachesTold(row.ID)) continue;
        lines.push(...read(row.ID, { aside: true }));
        absorbed = true;
        break;
      }
    }
    const push = pushOf.get(id);
    const opening = push ? read(push.DayStartId, { aside: true }) : [];
    const lost = group.filter((row) => !told.has(row.ID));
    if (lost.length) throw new Error(`HobbyDialogue ${id}: nothing leads to ${lost.map((row) => row.ID).join(', ')}`);
    return {
      id,
      heroId: level.HeroID,
      level: level.Level,
      story: level.Story,
      action,
      cast: [person(sender), player(playerIcon)],
      lines: [...lines, ...opening],
      hours: push ? { from: push.FromHour, to: push.ToHour } : null,
      rows: group
    };
  });
}

export function readCrewTalks({ topics, lines, replies, hero, localize, playerIcon }: Tools & {
  topics: GameTables['CrewTopic']; lines: GameTables['CrewLine']; replies: GameTables['CrewReply'];
}) {
  return topics.map((topic) => {
    const said = lines.filter((line) => line.TopicId === topic.ID);
    const answers = replies.filter((reply) => reply.TopicId === topic.ID);
    const heroIds = [...new Set([...topic.Heroes, ...said.map((line) => line.HeroId), ...answers.flatMap((reply) => [reply.Hero1, reply.Hero2!])])].filter(Boolean);
    const speech = (heroId: number, text: string): Line => ({ type: 'speech', who: heroIds.indexOf(heroId), text: localize(text) });
    return {
      heroIds,
      cast: [...heroIds.map((id) => person(hero(id)!)), ...(answers.length ? [player(playerIcon)] : [])],
      lines: [
        ...said.map((line) => speech(line.HeroId, line.Text)),
        ...answers.flatMap((reply) =>
          [
            { type: 'choice', who: heroIds.length, text: localize(reply.Text) },
            reply.Hero1 && speech(reply.Hero1, reply.Reply1),
            reply.Hero2 && speech(reply.Hero2, reply.Reply2!)
          ]
            .filter(Boolean)
            .map((line) => ({ ...(line as Line), aside: true }))
        )
      ],
      said,
      replies: answers
    };
  });
}
