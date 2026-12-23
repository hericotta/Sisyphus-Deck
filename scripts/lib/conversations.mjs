/**
 * Conversations the game tables keep one line per row, put back together:
 * the text messages a character sends before each of their stories
 * (HobbyDialogue) and the talks of the crew (CrewTopic, CrewLine, CrewReply).
 *
 * A line is { type, who, text, aside? }. `who` points into the cast; lines with
 * `aside` are not part of the conversation as it runs: the opening used at
 * another hour, or what the player can cut in with.
 */
import { navigatorName } from './placeholders.mjs';

const CHOICE = 2;
const END = 3;
const PLAYER = 1;
/**
 * Two rows of the talk with Joshua name each other's speaker: he says where the first-aid kit is, the
 * player finds it, and it is he who waits and falls asleep, as the story after it begins.
 */
const SWAPPED = new Set([40060412, 40060413]);
const isPlayer = (row) => (row.Origin === PLAYER) !== SWAPPED.has(row.ID);
/** The button under the last message says no more than "Go". */
const GO = '前往';

/** One row writes the label and the button as "label:Go". */
const firstPart = ({ zh, vi, en }) => ({ key: null, zh: zh.split(':')[0], vi: vi?.split(':')[0] ?? null, en: en?.split(':')[0] ?? null });

const person = (hero) => ({ name: hero.name, iconSrc: hero.iconSrc, path: hero.path });
const player = (iconSrc) => ({ name: navigatorName(), iconSrc, path: null, player: true });

/** hero(id): the short record other pages use. localize(zh): localized value of a literal. */
export function readTextMessages({ rows, levels, pushes, hero, localize, playerIcon }) {
  const byId = new Map(rows.map((row) => [row.ID, row]));
  const levelOf = new Map(levels.filter((level) => level.Dialogue).map((level) => [level.Dialogue, level]));
  const pushOf = new Map(pushes.map((push) => [push.ID, push]));

  return [...Map.groupBy(rows, (row) => row.Fid)].map(([id, group]) => {
    const level = levelOf.get(id);
    const sender = level && hero(level.HeroID);
    if (!sender) throw new Error(`HobbyDialogue ${id}: no character sends it`);
    const told = new Set();
    let action = null;

    function read(start, aside) {
      const lines = [];
      for (let row = byId.get(start); row && !told.has(row.ID); row = byId.get(row.Next[0])) {
        told.add(row.ID);
        if (row.Class === END) {
          if (row.Text[0] !== GO) action = firstPart(localize(row.Text[0]));
          break;
        }
        if (row.Class !== CHOICE) {
          lines.push({ type: 'speech', who: isPlayer(row) ? 1 : 0, text: localize(row.Text[0]), ...aside });
          continue;
        }
        // Each option is a row of its own that repeats the text; all lead to the same answer.
        const options = row.Next.map((next) => byId.get(next));
        for (const option of options) {
          told.add(option.ID);
          lines.push({ type: 'choice', who: 1, text: localize(option.Text[0]), ...aside });
        }
        if (new Set(options.map((option) => option.Next[0])).size !== 1) throw new Error(`HobbyDialogue ${row.ID}: the options lead to different answers`);
        row = options[0];
      }
      return lines;
    }

    const lines = read(group[0].ID);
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

export function readCrewTalks({ topics, lines, replies, hero, localize, playerIcon }) {
  return topics.map((topic) => {
    const said = lines.filter((line) => line.TopicId === topic.ID);
    const answers = replies.filter((reply) => reply.TopicId === topic.ID);
    const heroIds = [...new Set([...topic.Heroes, ...said.map((line) => line.HeroId), ...answers.flatMap((reply) => [reply.Hero1, reply.Hero2])])].filter(Boolean);
    const speech = (heroId, text) => ({ type: 'speech', who: heroIds.indexOf(heroId), text: localize(text) });
    return {
      heroIds,
      cast: [...heroIds.map((id) => person(hero(id))), ...(answers.length ? [player(playerIcon)] : [])],
      lines: [
        ...said.map((line) => speech(line.HeroId, line.Text)),
        ...answers.flatMap((reply) =>
          [
            { type: 'choice', who: heroIds.length, text: localize(reply.Text) },
            reply.Hero1 && speech(reply.Hero1, reply.Reply1),
            reply.Hero2 && speech(reply.Hero2, reply.Reply2)
          ]
            .filter(Boolean)
            .map((line) => ({ ...line, aside: true }))
        )
      ],
      said,
      replies: answers
    };
  });
}
