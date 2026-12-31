/** Cabin Live: who is where aboard, and when. */
import type { Needs } from '../types.ts';

export function buildCabinLive({ tableData, characters, heroBrief, textOrNull, mediaSrc }: Needs<'tableData' | 'characters' | 'heroBrief' | 'textOrNull' | 'mediaSrc'>) {
  // ---- Cabin Live (舱内实况): ShipCabin / HeroState / CabinLine / TheaterScene ----
  // HeroState rows place a character in a cabin for an hour range [From, To)
  // (wrapping past midnight; 0–0 is an all-day fallback). HeroId 0 rows are the
  // shared schedule. Rows marked Review 2 or Weight 0 are disabled, and the few
  // rows with a Cond (special conditions) are left out.
  const theaterById = new Map((tableData.TheaterScene || []).map((row) => [row.ID, row]));
  const deckKey: Record<number, string> = { 1: 'UI.ShipCabin.Deck.Upper', 2: 'UI.ShipCabin.Deck.Middle', 3: 'UI.ShipCabin.Deck.Lower' };
  const cabins = (tableData.ShipCabin || [])
    .filter((row) => row.Open !== 0)
    .sort((a, b) => (a.Order ?? a.ID) - (b.Order ?? b.ID))
    .map((row) => ({
      id: row.ID,
      name: textOrNull(row.NameKey),
      plate: row.En || null,
      deck: textOrNull(deckKey[row.Deck]),
      // The file the table names for the quarters (ShipDorm) is not on R2: the home screen's picture of them.
      artSrc: mediaSrc('scenes', row.Bg) ?? (row.ID === 7 ? mediaSrc('scenes', 'board_quarters_video') : null),
      nightSrc: mediaSrc('scenes', row.BgNight),
      description: theaterById.has(row.Theater) ? textOrNull(theaterById.get(row.Theater)!.DescKey) : null
    }));
  // Scenes of the mini-theater that are no cabin of the ship.
  const outside = (tableData.TheaterScene || [])
    .filter((row) => !row.Cabin)
    .map((row) => ({ id: row.ID, name: textOrNull(row.NameKey), description: textOrNull(row.DescKey) }))
    .filter((place) => place.name);
  // Source 9 is the everyday schedule. Other sources are situational and left
  // out of the timeline: 7 night watch (a rotation, listed separately), 5/8
  // dorm residents, 6 appointments, 3/4 item recovery, 1/2 removed dispatch.
  const liveStateRows = (tableData.HeroState || []).filter((row) => row.Review !== 2 && (row.Weight ?? 0) > 0 && !row.Cond);
  const nightWatchRows = liveStateRows.filter((row) => row.Source === 7);
  const cabinStates = liveStateRows
    .filter((row) => row.Source === 9)
    .map((row) => ({
      id: row.ID,
      hero: row.HeroId || 0,
      cabin: row.Cabin || 0,
      from: row.FromHour ?? 0,
      to: row.ToHour ?? 0,
      weight: row.Weight,
      place: textOrNull(row.PlaceKey),
      doing: textOrNull(row.DoingKey)
    }))
    .filter((row) => row.doing);
  const cabinLines = (tableData.CabinLine || [])
    .filter((row) => row.Review !== 2 && (row.Weight ?? 1) > 0)
    .map((row) => ({ id: row.ID, hero: row.HeroId || 0, cabin: row.Cabin || 0, period: row.Period || 0, level: row.MinLevel || null, text: textOrNull(row.TextKey) }))
    .filter((row) => row.text);
  // The ship as a place to walk through: its areas, the floors of the central tower, and what
  // the crew one meets there say.
  const homeland = (key: string) => textOrNull(`UI.ShipHomeland.${key}`);
  const areas = [
    ...['Plaza', 'Street', 'TowerTop', 'Dorm'].map((zone) => ({ id: zone, name: homeland(`Zone.${zone}`), description: homeland(`ZoneDesc.${zone}`) })),
    ...['Aquarium', 'Library', 'Reception'].map((floor) => ({ id: floor, name: homeland(`Tower.${floor}`), description: null }))
  ].filter((area) => area.name);
  const encounters = characters
    .map((hero) => ({ hero: hero.id, lines: [homeland(`Npc.${hero.id}`), homeland(`Npc.${hero.id}.2`)].filter(Boolean) }))
    .filter((row) => row.lines.length);
  const statedHeroes = new Set(cabinStates.map((row) => row.hero).filter(Boolean));
  const cabinLive = {
    title: textOrNull('UI.ShipCabin.Title'),
    labels: {
      offShip: textOrNull('UI.ShipCabin.Crew.OffShip'),
      day: textOrNull('UI.ShipCabin.Period.Morning'),
      night: textOrNull('UI.ShipCabin.Period.Evening')
    },
    cabins,
    outside,
    states: cabinStates,
    nightWatch: nightWatchRows.length
      ? {
          from: nightWatchRows[0].FromHour,
          to: nightWatchRows[0].ToHour,
          cabin: nightWatchRows[0].Cabin,
          doing: textOrNull(nightWatchRows[0].DoingKey),
          heroes: [...new Set(nightWatchRows.map((row) => row.HeroId).filter(Boolean))]
        }
      : null,
    lines: cabinLines,
    areas,
    encounters,
    heroes: characters
      .filter((hero) => hero.name && (statedHeroes.has(hero.id) || cabinLines.some((line) => line.hero === hero.id) || hero.unitId))
      .map((hero) => ({ ...heroBrief(hero), own: statedHeroes.has(hero.id) }))
  };

  return cabinLive;
}
