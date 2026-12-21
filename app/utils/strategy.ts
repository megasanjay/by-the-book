/**
 * Basic strategy for multi-deck (4-8 decks) blackjack, as published by the
 * Wizard of Odds basic strategy engine. Only the first decision on a fresh
 * two-card hand is modelled, so doubling and splitting are always available.
 */

export type Action = "hit" | "stand" | "double" | "split" | "surrender";

/**
 * Chart codes. `Ds` = double, otherwise stand (matters once you hold 3+ cards).
 * `Rh` / `Rs` / `Rp` = surrender, otherwise hit / stand / split.
 */
export type Code = "H" | "S" | "D" | "Ds" | "P" | "Rh" | "Rs" | "Rp";

export interface Rules {
  /** Dealer hits soft 17 (H17). False = dealer stands on all 17s (S17). */
  hitSoft17: boolean;
  /** Double after split allowed. */
  das: boolean;
  /** Late surrender allowed. */
  surrender: boolean;
}

export const DEFAULT_RULES: Rules = {
  hitSoft17: true,
  das: true,
  surrender: false,
};

/** Dealer upcards, in chart order. 10 covers 10/J/Q/K. */
export const DEALER_UPCARDS = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11] as const;
export type Upcard = (typeof DEALER_UPCARDS)[number];

export type HandType = "hard" | "soft" | "pair";

export interface HandRow {
  /** Stable id used for stats, e.g. "hard-12", "soft-18", "pair-8". */
  id: string;
  type: HandType;
  /** Label shown in the chart row header. */
  label: string;
  /**
   * hard: the total (5 = "8 or less", 18 = "18+" bucket representative)
   * soft: the non-ace card (2-9)
   * pair: the pair card value (2-11)
   */
  value: number;
}

export const HARD_ROWS: HandRow[] = [
  { id: "hard-8", type: "hard", label: "5-8", value: 8 },
  ...[9, 10, 11, 12, 13, 14, 15, 16, 17].map((t) => ({
    id: `hard-${t}`,
    type: "hard" as const,
    label: String(t),
    value: t,
  })),
  { id: "hard-18", type: "hard", label: "18+", value: 18 },
];

export const SOFT_ROWS: HandRow[] = [2, 3, 4, 5, 6, 7, 8, 9].map((x) => ({
  id: `soft-${x}`,
  type: "soft",
  label: `A,${x}`,
  value: x,
}));

export const PAIR_ROWS: HandRow[] = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11].map(
  (x) => ({
    id: `pair-${x}`,
    type: "pair",
    label: x === 11 ? "A,A" : x === 10 ? "T,T" : `${x},${x}`,
    value: x,
  }),
);

export const ALL_ROWS = [...HARD_ROWS, ...SOFT_ROWS, ...PAIR_ROWS];

export const cellId = (row: HandRow, up: Upcard) => `${row.id}|${up}`;

export const upcardLabel = (up: number) =>
  up === 11 ? "A" : up === 10 ? "10" : String(up);

const inRange = (up: number, lo: number, hi: number) => up >= lo && up <= hi;

function hardCode(total: number, up: Upcard, r: Rules): Code {
  if (total <= 8) return "H";
  if (total === 9) return inRange(up, 3, 6) ? "D" : "H";
  if (total === 10) return up <= 9 ? "D" : "H";
  if (total === 11) return up <= 10 || r.hitSoft17 ? "D" : "H";
  if (total === 12) return inRange(up, 4, 6) ? "S" : "H";
  if (total <= 14) return up <= 6 ? "S" : "H";
  if (total === 15) {
    if (up <= 6) return "S";
    if (up === 10 || (up === 11 && r.hitSoft17)) return "Rh";
    return "H";
  }
  if (total === 16) {
    if (up <= 6) return "S";
    if (up >= 9) return "Rh";
    return "H";
  }
  if (total === 17) return up === 11 && r.hitSoft17 ? "Rs" : "S";
  return "S";
}

function softCode(other: number, up: Upcard, r: Rules): Code {
  // other = the non-ace card; soft total = 11 + other
  switch (other) {
    case 2:
    case 3:
      return inRange(up, 5, 6) ? "D" : "H";
    case 4:
    case 5:
      return inRange(up, 4, 6) ? "D" : "H";
    case 6:
      return inRange(up, 3, 6) ? "D" : "H";
    case 7:
      if (up === 2) return r.hitSoft17 ? "Ds" : "S";
      if (up <= 6) return "Ds";
      if (up <= 8) return "S";
      return "H";
    case 8:
      return up === 6 && r.hitSoft17 ? "Ds" : "S";
    default:
      return "S";
  }
}

function pairCode(card: number, up: Upcard, r: Rules): Code {
  switch (card) {
    case 11:
      return "P";
    case 10:
      return "S";
    case 9:
      return up === 7 || up >= 10 ? "S" : "P";
    case 8:
      return up === 11 && r.hitSoft17 ? "Rp" : "P";
    case 7:
      return up <= 7 ? "P" : "H";
    case 6:
      if (r.das) return up <= 6 ? "P" : "H";
      return inRange(up, 3, 6) ? "P" : "H";
    case 5:
      return hardCode(10, up, r);
    case 4:
      return r.das && inRange(up, 5, 6) ? "P" : "H";
    default:
      // 2,2 and 3,3
      if (r.das) return up <= 7 ? "P" : "H";
      return inRange(up, 4, 7) ? "P" : "H";
  }
}

/** Raw chart code (with surrender codes stripped when surrender is off). */
export function strategyCode(row: HandRow, up: Upcard, rules: Rules): Code {
  let code: Code;
  if (row.type === "hard") code = hardCode(row.value, up, rules);
  else if (row.type === "soft") code = softCode(row.value, up, rules);
  else code = pairCode(row.value, up, rules);

  if (!rules.surrender) {
    if (code === "Rh") return "H";
    if (code === "Rs") return "S";
    if (code === "Rp") return "P";
  }
  return code;
}

/** The one correct action for a fresh two-card hand. */
export function codeToAction(code: Code): Action {
  switch (code) {
    case "H":
      return "hit";
    case "S":
      return "stand";
    case "D":
    case "Ds":
      return "double";
    case "P":
      return "split";
    default:
      return "surrender";
  }
}

export const ACTION_META: Record<
  Action,
  { label: string; key: string; short: string; color: string; icon: string }
> = {
  hit: {
    label: "Hit",
    key: "h",
    short: "H",
    color: "action-hit",
    icon: "i-lucide-plus",
  },
  stand: {
    label: "Stand",
    key: "s",
    short: "S",
    color: "action-stand",
    icon: "i-lucide-hand",
  },
  double: {
    label: "Double",
    key: "d",
    short: "D",
    color: "action-double",
    icon: "i-lucide-coins",
  },
  split: {
    label: "Split",
    key: "p",
    short: "P",
    color: "action-split",
    icon: "i-lucide-split",
  },
  surrender: {
    label: "Surrender",
    key: "r",
    short: "R",
    color: "action-surrender",
    icon: "i-lucide-flag",
  },
};

export const CODE_LABEL: Record<Code, string> = {
  H: "Hit",
  S: "Stand",
  D: "Double (else hit)",
  Ds: "Double (else stand)",
  P: "Split",
  Rh: "Surrender (else hit)",
  Rs: "Surrender (else stand)",
  Rp: "Surrender (else split)",
};

export function rowTitle(row: HandRow): string {
  if (row.type === "hard") {
    if (row.value <= 8) return "Hard 8 or less";
    if (row.value >= 18) return "Hard 18+";
    return `Hard ${row.value}`;
  }
  if (row.type === "soft") return `Soft ${11 + row.value} (${row.label})`;
  return `Pair of ${row.value === 11 ? "Aces" : row.value === 10 ? "Tens" : `${row.value}s`}`;
}

/**
 * A short memory hook explaining the decision for a cell. It's shown on its
 * own in the timed quiz and the chart, so it must name the play and the
 * dealer cards it applies to.
 */
export function tip(row: HandRow, up: Upcard, rules: Rules): string {
  const base = baseTip(row, up, rules);
  // Point out cells that would be a surrender at a table that allows it.
  if (!rules.surrender) {
    const withSurrender = strategyCode(row, up, { ...rules, surrender: true });
    if (
      withSurrender === "Rh" ||
      withSurrender === "Rs" ||
      withSurrender === "Rp"
    ) {
      // "Always split 8s" / "Always stand on hard 17" aren't quite always
      // here, so drop the "Always" next to the surrender note.
      const rule = base.startsWith("Always ")
        ? base[7]!.toUpperCase() + base.slice(8)
        : base;
      return `${rule} (With late surrender, surrender instead.)`;
    }
  }
  return base;
}

function baseTip(row: HandRow, up: Upcard, rules: Rules): string {
  const code = strategyCode(row, up, rules);
  const dealerWeak = up >= 2 && up <= 6;

  if (row.type === "pair") {
    switch (row.value) {
      case 11:
        return "Always split Aces.";
      case 10:
        return "Never split tens. 20 is already a great hand.";
      case 8:
        return code === "Rp"
          ? "8,8 vs Ace when the dealer hits soft 17: surrender if allowed, otherwise split."
          : "Always split 8s. 16 is the worst hand in the game.";
      case 5:
        return "Never split 5s. Play them as hard 10: double vs 2-9, hit vs 10 or A.";
      case 9:
        if (up === 7)
          return "Split 9s vs 2-9, but stand vs 7. Your 18 already beats the dealer's likely 17.";
        if (up >= 10)
          return "Split 9s vs 2-9 except 7. Stand vs 10 or A: don't put more money out against a strong card.";
        return "Split 9s vs 2-9 except 7. Stand vs 7, 10, or A.";
      case 7:
        return "Split 7s vs 2-7, otherwise hit.";
      case 6:
        return rules.das
          ? "Split 6s against 2-6."
          : "Split 6s against 3-6 (when you can't double after splitting).";
      case 4:
        return rules.das
          ? "Split 4s only against 5 or 6, and only if you can double after splitting."
          : "If you can't double after splitting, never split 4s. Hit.";
      default:
        return rules.das
          ? "Split 2s and 3s against 2-7."
          : "Split 2s and 3s against 4-7 (when you can't double after splitting).";
    }
  }

  if (row.type === "soft") {
    const t = 11 + row.value;
    if (t >= 20) return "Always stand on soft 20.";
    if (t === 19)
      return code === "Ds"
        ? "Soft 19 vs 6: double when the dealer hits soft 17."
        : "Stand on soft 19.";
    if (t === 18)
      return rules.hitSoft17
        ? "Soft 18: double vs 2-6, stand vs 7 or 8, hit vs 9, 10, or A."
        : "Soft 18: double vs 3-6, stand vs 2, 7, or 8, hit vs 9, 10, or A.";
    // Soft 13-17: double vs the weakest dealer cards, otherwise hit.
    if (t === 17) return "Soft 17: double vs 3-6, otherwise hit.";
    if (t >= 15) return "Soft 15-16: double vs 4-6, otherwise hit.";
    return "Soft 13-14: double vs 5-6, otherwise hit.";
  }

  const t = row.value;
  if (code === "Rh" || code === "Rs")
    return `Surrender hard ${t} vs ${upcardLabel(up)}. You lose less than you would by playing it out.`;
  if (t <= 8) return "Always hit 8 or less.";
  if (t >= 18) return "Always stand on hard 18+.";
  if (t === 17) return "Always stand on hard 17.";
  if (t === 11)
    return code === "D"
      ? "Double 11 against everything (except an Ace when the dealer stands on soft 17)."
      : "11 vs Ace when the dealer stands on soft 17: just hit.";
  if (t === 10) return "Double 10 vs 2-9.";
  if (t === 9) return "Double 9 vs 3-6.";
  if (t === 12) {
    if (code === "S") return "Stand on 12 vs 4-6 only.";
    if (dealerWeak) return "Hit 12 vs 2 or 3. The dealer isn't weak enough.";
    return "Hit 12 vs 7 or higher. The dealer will usually make 17 or more.";
  }
  if (dealerWeak) return "Hard 13-16 against a weak dealer card (2-6): stand.";
  return "Hard 13-16 against 7 or higher: hit.";
}
