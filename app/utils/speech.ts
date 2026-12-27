/**
 * Text helpers for voice mode: turning on-screen text into something that
 * sounds right out loud, and turning what the player said into an intent.
 */
import type { Card } from "./cards";
import type { Action } from "./strategy";

export type VoiceCommand = "repeat" | "hint" | "skip" | "pause" | "resume";
export type VoiceIntent =
  | { type: "action"; action: Action }
  | { type: "command"; command: VoiceCommand };

const PLURALS: Record<string, string> = {
  2: "twos",
  3: "threes",
  4: "fours",
  5: "fives",
  6: "sixes",
  7: "sevens",
  8: "eights",
  9: "nines",
  10: "tens",
  17: "seventeens",
};

/** Rewrites chart shorthand ("8,8 vs 2-6") the way a person would say it. */
export function toSpeech(text: string): string {
  return text
    .replace(/\s*\((?:DAS|H17|S17)\)/g, "")
    .replace(/\b(\d+),\1\b/g, "a pair of $1s")
    .replace(/\bvs\b/g, "against")
    .replace(/(\d)\s?[-–]\s?(?=\d)/g, "$1 to ")
    .replace(/(\d)\+/g, "$1 or more")
    .replace(/\b(or|against) A\b/g, "$1 Ace")
    .replace(/\b(\d+)s\b/g, (match, n: string) => PLURALS[n] ?? match)
    .replace(/"/g, "");
}

const RANK_NAMES: Record<string, string> = {
  A: "an Ace",
  K: "a King",
  Q: "a Queen",
  J: "a Jack",
  8: "an 8",
};

const cardName = (card: Card) => RANK_NAMES[card.rank] ?? `a ${card.rank}`;

/** Reads out the hand. `label` is the total, or null to leave it out. */
export function dealSpeech(
  [a, b]: [Card, Card],
  dealer: Card,
  label: string | null,
): string {
  const total = label ? ` ${label}.` : "";
  return `You have ${cardName(a)} and ${cardName(b)}.${total} Dealer shows ${cardName(dealer)}.`;
}

const ACTION_WORDS: Record<Action, RegExp> = {
  hit: /\b(?:hit|hits|hitting)\b/,
  stand: /\b(?:stand|stands|standing|stay|stick)\b/,
  double: /\b(?:double|doubles|doubling)\b/,
  split: /\b(?:split|splits|splitting)\b/,
  surrender: /\b(?:surrender|surrenders|give up|fold)\b/,
};

// "Stop" could mean "stand" or "stop talking". Pausing never costs a hand.
const COMMAND_WORDS: Record<VoiceCommand, RegExp> = {
  repeat: /\b(?:repeat|again|pardon)\b/,
  hint: /\b(?:hint|help)\b/,
  skip: /\b(?:skip|next)\b/,
  pause: /\b(?:pause|stop|wait)\b/,
  resume: /\b(?:resume|continue|start|go on|keep going)\b/,
};

/** Common mishearings, accepted only when they're all that was heard. */
const SOUNDS_LIKE: Record<string, Action> = {
  it: "hit",
  hid: "hit",
  hip: "hit",
  heat: "hit",
  stan: "stand",
  stent: "stand",
  dabble: "double",
  spit: "split",
  slit: "split",
};

/**
 * Finds the intent in the recognizer's guesses, best guess first. A guess that
 * names two plays ("hit or stand") is ambiguous, so it's ignored.
 */
export function parseIntent(guesses: string[]): VoiceIntent | null {
  const cleaned = guesses.map((g) =>
    g
      .toLowerCase()
      .replace(/[^a-z\s]/g, " ")
      .replace(/\s+/g, " ")
      .trim(),
  );

  for (const text of cleaned) {
    const actions = (Object.keys(ACTION_WORDS) as Action[]).filter((a) =>
      ACTION_WORDS[a].test(text),
    );
    if (actions.length === 1) return { type: "action", action: actions[0]! };
    if (actions.length > 1) return null;

    const command = (Object.keys(COMMAND_WORDS) as VoiceCommand[]).find((c) =>
      COMMAND_WORDS[c].test(text),
    );
    if (command) return { type: "command", command };
  }

  for (const text of cleaned) {
    const action = SOUNDS_LIKE[text];
    if (action) return { type: "action", action };
  }
  return null;
}
