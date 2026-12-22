/** Lucky scratch cards: what a card gives back on average, and a run of cards. */
export type ScratchTicket = {
  price: number;
  dailyLimit: number;
  /** Best prize first; the card without a prize has the amount 0. */
  prizes: { rank: number; amount: number; chance: number }[];
};

/** Share of the price that comes back on average: 0.98 → 98 Cree for 100. */
export const averageReturn = (ticket: ScratchTicket): number =>
  ticket.prizes.reduce((sum, prize) => sum + prize.amount * prize.chance, 0) / ticket.price;

/** Chance of a prize worth more than the card. */
export const profitChance = (ticket: ScratchTicket): number =>
  ticket.prizes.reduce((sum, prize) => sum + (prize.amount > ticket.price ? prize.chance : 0), 0);

export function scratch(ticket: ScratchTicket, cards: number, random: () => number = Math.random) {
  const hits = ticket.prizes.map(() => 0);
  for (let card = 0; card < cards; card += 1) {
    let left = random();
    const index = ticket.prizes.findIndex((prize) => (left -= prize.chance) < 0);
    hits[index === -1 ? hits.length - 1 : index] += 1;
  }
  const won = ticket.prizes.reduce((sum, prize, index) => sum + prize.amount * hits[index], 0);
  return { hits, spent: cards * ticket.price, won };
}
