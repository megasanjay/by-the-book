import type { HandRow, Upcard } from "./strategy";

export type Suit = "♠" | "♥" | "♦" | "♣";
export const SUITS: Suit[] = ["♠", "♥", "♦", "♣"];

export interface Card {
  rank: string;
  suit: Suit;
  /** Blackjack value, aces = 11. */
  value: number;
}

const pick = <T>(arr: readonly T[]): T =>
  arr[Math.floor(Math.random() * arr.length)]!;

export const isRed = (suit: Suit) => suit === "♥" || suit === "♦";

/** A random card of the given blackjack value (10 → 10/J/Q/K, 11 → A). */
export function cardOf(value: number): Card {
  let rank: string;
  if (value === 11) rank = "A";
  else if (value === 10) rank = pick(["10", "J", "Q", "K"]);
  else rank = String(value);
  return { rank, suit: pick(SUITS), value };
}

/** Two non-ace, non-pair card values summing to `total`. */
function hardPairs(total: number): [number, number][] {
  const out: [number, number][] = [];
  for (let a = 2; a <= 10; a++) {
    const b = total - a;
    if (b > a && b <= 10) out.push([a, b]);
  }
  return out;
}

/** Deal player cards that realise a chart row. */
export function dealRow(row: HandRow): [Card, Card] {
  let values: [number, number];
  if (row.type === "pair") values = [row.value, row.value];
  else if (row.type === "soft") values = [11, row.value];
  else {
    const totals =
      row.value <= 8 ? [5, 6, 7, 8] : row.value >= 18 ? [18, 19] : [row.value];
    values = pick(hardPairs(pick(totals)));
  }
  const cards: [Card, Card] = [cardOf(values[0]), cardOf(values[1])];
  return Math.random() < 0.5 ? cards : [cards[1], cards[0]];
}

export const dealUpcard = (up: Upcard): Card => cardOf(up);
