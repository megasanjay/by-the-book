/**
 * Plain-language explanations for players who are new to blackjack.
 */
import type { Card } from "./cards";
import type { Action, HandRow, Rules, Upcard } from "./strategy";
import { strategyCode } from "./strategy";

/** What each button does, in one line. */
export const ACTION_HELP: Record<Action, { short: string; long: string }> = {
  hit: {
    short: "take a card",
    long: "Take one more card. You can keep hitting until you stand or go over 21 (bust).",
  },
  stand: {
    short: "stop here",
    long: "Keep the cards you have and end your turn. The dealer then plays.",
  },
  double: {
    short: "2× bet, 1 card",
    long: "Double your bet, take exactly one more card, and then you must stop. Only allowed on your first two cards.",
  },
  split: {
    short: "make 2 hands",
    long: "Only with two cards of the same value. They become two separate hands, each with its own bet, and each gets a new second card.",
  },
  surrender: {
    short: "get half back",
    long: "Give up the hand straight away and get half your bet back. Only allowed as your very first decision, and not at every casino.",
  },
};

/**
 * Rough chance the dealer busts (goes over 21), by upcard, for a
 * multi-deck game. Rounded so it's easy to remember.
 */
export const DEALER_BUST: Record<Upcard, number> = {
  2: 35,
  3: 38,
  4: 40,
  5: 43,
  6: 42,
  7: 26,
  8: 24,
  9: 23,
  10: 21,
  11: 12,
};

export const upcardName = (up: number) =>
  up === 11
    ? "an Ace"
    : up === 10
      ? "a 10 or face card"
      : up === 8
        ? "an 8"
        : `a ${up}`;

export const isWeakUpcard = (up: number) => up >= 2 && up <= 6;

/** Sentence about the dealer's card. */
export function dealerContext(up: Upcard): string {
  const bust = DEALER_BUST[up];
  if (isWeakUpcard(up))
    return `The dealer shows ${upcardName(up)}, a weak card. They must keep hitting until they reach 17, so they bust about ${bust}% of the time.`;
  return `The dealer shows ${upcardName(up)}, a strong card. They bust only about ${bust}% of the time and usually finish on 17-21.`;
}

/** Chance (0-100) that one more card busts a hard total. */
export function bustChance(hardTotal: number): number {
  let outs = 0;
  // 13 ranks: A counts as 1 here, so it never busts. 10/J/Q/K = 4 ranks.
  for (const v of [2, 3, 4, 5, 6, 7, 8, 9]) if (hardTotal + v > 21) outs++;
  if (hardTotal + 10 > 21) outs += 4;
  return Math.round((outs / 13) * 100);
}

/** Sentence about the player's own two cards. */
export function handContext(row: HandRow, cards: [Card, Card]): string {
  const [a, b] = cards;
  if (row.type === "pair") {
    if (row.value === 11)
      return "Two Aces. Together they count as 12 (one Ace has to count as 1). It's a pair, so you're allowed to split.";
    return `A pair of ${row.value === 10 ? "10-value cards" : `${row.value}s`} (total ${a.value + b.value}). Because it's a pair, you're allowed to split it.`;
  }
  if (row.type === "soft") {
    const t = a.value + b.value;
    return `Soft ${t}: your Ace counts as 11. If a big card comes, the Ace switches to 1 (making hard ${t - 10} plus that card), so one more card can never bust you.`;
  }
  const t = a.value + b.value;
  const bust = bustChance(t);
  if (bust === 0)
    return `Hard ${t}: no Ace counted as 11. One more card can't take you over 21.`;
  return `Hard ${t}: no Ace counted as 11. One more card would bust you about ${bust}% of the time.`;
}

/** Why the correct play is correct, in beginner terms. */
export function why(row: HandRow, up: Upcard, rules: Rules): string {
  const note = ruleNote(row, up, rules);
  const base = whyBase(row, up, rules);
  return note ? `${base} ${note}` : base;
}

/**
 * A sentence for cells where a table rule changes the play, so the player
 * knows why this cell differs from what they may have seen elsewhere.
 */
function ruleNote(row: HandRow, up: Upcard, rules: Rules): string {
  const code = strategyCode(row, up, rules);
  const flip = (r: Partial<Rules>) =>
    strategyCode(row, up, { ...rules, ...r }) !== code;

  // Hard 11 and soft 19 already explain the soft 17 rule in whyBase.
  const softRuleExplained =
    (row.type === "hard" && row.value === 11) ||
    (row.type === "soft" && row.value === 8);
  if (!softRuleExplained && flip({ hitSoft17: !rules.hitSoft17 }))
    return rules.hitSoft17
      ? "This play depends on the table: this dealer hits soft 17, so they draw again instead of stopping there. That turns some of their 17s into busts and others into 18-21, which is enough to change the play here."
      : "This play depends on the table: this dealer stands on soft 17. At a table where the dealer hits soft 17, the play here is different.";

  // Pair of 4s already explains DAS in whyBase.
  if (row.type === "pair" && row.value !== 4 && flip({ das: !rules.das }))
    return rules.das
      ? "This split only pays because you can double after splitting: when a new hand gets a good card, you can double it."
      : "You can't double after splitting at this table, which makes the split not quite worth it here.";

  return "";
}

function whyBase(row: HandRow, up: Upcard, rules: Rules): string {
  const code = strategyCode(row, up, rules);
  const weak = isWeakUpcard(up);
  const upName = upcardName(up);

  if (row.type === "pair") {
    switch (row.value) {
      case 11:
        return "Two Aces are only 12 together, which is a poor hand. Split, and each Ace starts its own hand. Any 10-value card then gives you 21, and 4 out of every 13 cards are worth 10.";
      case 10:
        return "You already have 20, which wins most of the time. Splitting would swap one great hand for two hands that each start with just 10.";
      case 9:
        if (up === 7)
          return "Your 18 already beats the dealer's most likely result (17), so there's no need to split. Just stand.";
        if (up >= 10)
          return `Against ${upName} the dealer often ends on 19 or 20. Splitting would put twice the money on the table in a bad spot, so stand on 18.`;
        return "18 is fine, but two hands that each start with a 9 win even more often here. So split and get more money on the table.";
      case 8:
        return code === "Rp"
          ? "16 is the worst hand, and an Ace is the dealer's best card. Surrendering saves half your bet. If you can't surrender, splitting is still better than keeping 16."
          : "Together your 8s make 16, the worst total in blackjack. Two hands that each start with an 8 lose much less, even against strong dealer cards.";
      case 7:
        return weak || up === 7
          ? "14 is a losing hand. Against a dealer 2-7, two hands that each start with a 7 do better than one 14."
          : "Against a strong dealer card, two hands that each start with a 7 are still weak. Treat it as hard 14 and hit.";
      case 6:
        return code === "P"
          ? "12 is weak. The dealer's card is weak too, so split and get money out while they're likely to bust."
          : "Two hands that each start with a 6 won't beat a strong dealer card. Play it as hard 12 and hit.";
      case 5:
        return code === "D"
          ? "Never split 5s. Together they make 10, one of the best totals to double on. A single 5 is a poor starting card."
          : "Never split 5s: a single 5 is a poor starting card. Play them as hard 10. Against a 10 or Ace you won't be ahead often enough to double, so just hit.";
      case 4:
        return code === "P"
          ? "This split only pays because you can double the new hands afterwards (DAS), and the dealer shows 5 or 6, their weakest cards."
          : "8 is a fine total to hit, and two hands that each start with a 4 are weak. Just hit.";
      default:
        return code === "P"
          ? `Your total (${row.value * 2}) is weak and can't bust. Against ${upName}, two separate hands that each start with a ${row.value} win more often than one weak hand.`
          : `Against ${upName}, two weak hands don't help. Just hit your ${row.value * 2}.`;
    }
  }

  if (row.type === "soft") {
    const t = 11 + row.value;
    if (t === 20) return "Soft 20 is a great hand. Only 21 beats it, so stand.";
    if (t === 19)
      return code === "Ds"
        ? "19 is strong, but the dealer's 6 is their weakest card when they must hit soft 17. You can't bust with one card, so double and win more while they're likely to bust."
        : "19 is a strong hand. Stand and let the dealer try to beat it.";
    if (t === 18) {
      if (code === "Ds")
        return "18 is decent, and against a weak dealer card it gets even better: one more card can't bust you, and the dealer often busts. Doubling gets more money on the table while you're ahead.";
      if (code === "S")
        return `Against ${upName}, the dealer often ends on 17 or 18. Your 18 beats or ties that, so stand.`;
      return `This surprises most beginners. Against ${upName} the dealer usually reaches 19 or 20, so standing on 18 loses. One more card can't bust you (the Ace can drop to 1), so hit and try to improve.`;
    }
    if (code === "D")
      return `Soft ${t} isn't a winning hand yet, but one more card can't bust you and the dealer's card is weak. That makes this a cheap chance to double while the dealer is likely to bust.`;
    return `Soft ${t} is too weak to win by standing. One more card can never bust you (the Ace can drop to 1), so hit for free.`;
  }

  const t = row.value;
  if (code === "Rh" || code === "Rs")
    return `This is one of the worst spots in blackjack. You'll lose more than half the time whatever you do. Surrendering gives up half your bet and keeps the other half, which costs less on average.`;
  if (t <= 8)
    return "You can't bust: even a 10-value card only takes you to 18 at most. Your total is too low to win, so take a card.";
  if (t >= 18)
    return "This is a strong hand, and almost any card would bust you. Stand.";
  if (t === 17)
    return "17 isn't great, but any card from 5 up busts you, so hitting does more harm than good. Stand.";
  if (t === 11)
    return code === "D"
      ? "11 is the best hand to double on. A 10-value card (the most common card: 4 of every 13) gives you 21, and one card can't bust you."
      : "When the dealer stands on soft 17, their Ace is a little too strong to risk double the money. Just hit.";
  if (t === 10)
    return code === "D"
      ? "A 10-value card is the most likely next card, which gives you 20. You'll usually be ahead of this dealer card, so double your bet."
      : "Against a dealer 10 or Ace you won't be ahead often enough to risk more money. Just hit.";
  if (t === 9)
    return code === "D"
      ? "One card often makes this 19. The dealer's card is weak, so put more money out while they're likely to bust."
      : "9 is weak and can't bust. Against this dealer card you're not far enough ahead to double, so just hit.";
  if (t === 12) {
    if (code === "S")
      return "12 busts on any 10-value card (about 31% of the time). The dealer shows a 4-6, their weakest cards, so let them take the risk.";
    if (weak)
      return "A dealer 2 or 3 doesn't bust quite often enough, and 12 only busts on a 10-value card. Hitting wins slightly more here.";
    return "The dealer will probably finish on 17 or more, and 12 can't beat that. You have to hit.";
  }
  // 13-16
  if (weak)
    return `Hard ${t} is a "stiff" hand: too weak to win by itself, and one more card busts it about ${bustChance(t)}% of the time. The dealer's card is weak, so stand and let them bust.`;
  return `The dealer will probably finish on 17 or more, which beats your ${t}. Standing loses most of the time, so hit, even though you might bust.`;
}

export type Tone = "good" | "bad" | "neutral";

export interface HintSide {
  /** Short verdict, such as "Weak card" or "Stiff hand". */
  tag: string;
  tone: Tone;
  /** One number worth remembering. */
  stat: string;
  statLabel: string;
  text: string;
}

export interface Hint {
  you: HintSide;
  dealer: HintSide;
  /** A question that points at the decision without giving it away. */
  ask: string;
}

function handHint(row: HandRow, cards: [Card, Card]): HintSide {
  const total = cards[0].value + cards[1].value;

  if (row.type === "pair") {
    const name =
      row.value === 11
        ? "Aces"
        : row.value === 10
          ? "10-value cards"
          : `${row.value}s`;
    const shown = row.value === 11 ? 12 : total;
    return {
      tag:
        row.value === 10
          ? "Strong pair"
          : row.value === 8
            ? "Bad total"
            : "Pair",
      tone: row.value === 10 ? "good" : row.value === 8 ? "bad" : "neutral",
      stat: String(shown),
      statLabel: "total as one hand",
      text:
        row.value === 11
          ? "Two Aces only make 12 together, because one has to count as 1. As a pair you may split them."
          : `A pair of ${name}. You can keep them as one hand of ${shown}, or split them into two hands that each start with a ${row.value}.`,
    };
  }

  if (row.type === "soft") {
    const t = 11 + row.value;
    return {
      tag: t >= 19 ? "Strong hand" : t === 18 ? "Decent hand" : "Weak but safe",
      tone: t >= 19 ? "good" : "neutral",
      stat: "0%",
      statLabel: "chance one card busts you",
      text: `Your Ace counts as 11 for now. If a big card comes it drops to 1, so one more card can't put you over 21.${t <= 17 ? ` But ${t} is too low to win as it stands.` : ""}`,
    };
  }

  const t = row.value;
  const bust = bustChance(t);
  if (t >= 17)
    return {
      tag: "Strong hand",
      tone: "good",
      stat: `${bust}%`,
      statLabel: "chance one card busts you",
      text: `${t} is a finished hand. Most cards would push you over 21.`,
    };
  if (t >= 12)
    return {
      tag: "Stiff hand",
      tone: "bad",
      stat: `${bust}%`,
      statLabel: "chance one card busts you",
      text: `${t} is too low to win on its own (the dealer always ends on 17 or more unless they bust), but a big card busts you.`,
    };
  return {
    tag: t >= 10 ? "Good start" : "Low total",
    tone: t >= 10 ? "good" : "neutral",
    stat: "0%",
    statLabel: "chance one card busts you",
    text:
      t >= 10
        ? `A 10-value card is the most common draw (4 in 13) and would give you ${t + 10}.`
        : `Even a 10-value card only takes you to ${t + 10}. You can't bust, but you can't win standing here either.`,
  };
}

function dealerHint(up: Upcard): HintSide {
  const bust = DEALER_BUST[up];
  const base = { stat: `${bust}%`, statLabel: "chance the dealer busts" };
  if (isWeakUpcard(up))
    return {
      ...base,
      tag: "Weak card",
      tone: "good",
      text: `The dealer must hit until 17. Starting from ${upcardName(up)}, they usually need two or more cards, and each one risks a bust.`,
    };
  if (up === 11)
    return {
      ...base,
      tag: "Strongest card",
      tone: "bad",
      text: "An Ace is the dealer's best card. They rarely bust and often finish on 19-21.",
    };
  return {
    ...base,
    tag: "Strong card",
    tone: "bad",
    text: `Assume the hidden card is a 10. That puts the dealer on ${up + 10} already, with no need to draw.`,
  };
}

function askHint(row: HandRow, up: Upcard): string {
  const weak = isWeakUpcard(up);
  if (row.type === "pair")
    return `Is ${row.value === 11 ? "12" : row.value * 2} better as one hand, or are two hands that each start with ${row.value === 11 ? "an Ace" : `a ${row.value}`} better against this dealer card?`;
  if (row.type === "soft")
    return weak
      ? "You can't bust with one card, and the dealer is likely to bust. Is this a chance to get more money on the table?"
      : "You can't bust with one card. Does your total beat where this dealer usually ends up?";
  const t = row.value;
  if (t >= 17)
    return "How many cards in the deck would keep you at 21 or under?";
  if (t >= 12)
    return weak
      ? "Someone has to take the risk of busting. Should it be you, or the dealer?"
      : "If the dealer ends on 17 or more, does your total win by standing?";
  return weak
    ? "You can't bust, and the dealer is weak. Is this a good moment to put more money down?"
    : "You can't bust. Are you far enough ahead of this dealer card to risk more money?";
}

/** Hint shown before answering. It describes the situation, not the answer. */
export function hint(row: HandRow, up: Upcard, cards: [Card, Card]): Hint {
  return {
    you: handHint(row, cards),
    dealer: dealerHint(up),
    ask: askHint(row, up),
  };
}
