import type { HandRow, Rules, Upcard } from "~/utils/strategy";
import { useLocalStorage } from "@vueuse/core";

export interface CellStat {
  seen: number;
  correct: number;
  /** Consecutive correct answers for this cell. */
  streak: number;
}

export interface Records {
  blitzBest: number;
  totalSeen: number;
  totalCorrect: number;
}

export interface Prefs {
  showTotal: boolean;
  autoAdvance: boolean;
  /** Explain every hand, not only mistakes. */
  explainAll: boolean;
  /** Dismissed the first-visit welcome card. */
  seenIntro: boolean;
}

export type Focus = "all" | "hard" | "soft" | "pair" | "weak";

export interface Deal {
  row: HandRow;
  up: Upcard;
  cell: string;
}

/** Correct this many times in a row and a cell counts as mastered. */
export const MASTERY_STREAK = 3;

const rules = useLocalStorage<Rules>("by-the-book:rules", DEFAULT_RULES, {
  mergeDefaults: true,
});
const prefs = useLocalStorage<Prefs>(
  "by-the-book:prefs",
  { showTotal: true, autoAdvance: true, explainAll: true, seenIntro: false },
  { mergeDefaults: true },
);
const stats = useLocalStorage<Record<string, CellStat>>(
  "by-the-book:stats",
  {},
);
const records = useLocalStorage<Records>(
  "by-the-book:records",
  { blitzBest: 0, totalSeen: 0, totalCorrect: 0 },
  { mergeDefaults: true },
);

const ALL_CELLS: Deal[] = ALL_ROWS.flatMap((row) =>
  DEALER_UPCARDS.map((up) => ({ row, up, cell: cellId(row, up) })),
);

function isWeak(s: CellStat | undefined) {
  return !!s && s.seen > 0 && s.streak < MASTERY_STREAK && s.correct < s.seen;
}

/** Higher weight = dealt more often. Unseen and missed cells come up most. */
function weightOf(s: CellStat | undefined) {
  if (!s || s.seen === 0) return 4;
  if (s.streak >= MASTERY_STREAK + 2) return 0.15;
  if (s.streak >= MASTERY_STREAK) return 0.4;
  const missRate = 1 - s.correct / s.seen;
  return 1 + 4 * missRate + (s.streak === 0 ? 2 : 0);
}

export function useTrainer() {
  const masteredCount = computed(
    () =>
      ALL_CELLS.filter(
        (c) => (stats.value[c.cell]?.streak ?? 0) >= MASTERY_STREAK,
      ).length,
  );

  const weakCount = computed(
    () => ALL_CELLS.filter((c) => isWeak(stats.value[c.cell])).length,
  );

  function cellsFor(focus: Focus): Deal[] {
    if (focus === "all") return ALL_CELLS;
    if (focus === "weak")
      return ALL_CELLS.filter((c) => isWeak(stats.value[c.cell]));
    return ALL_CELLS.filter((c) => c.row.type === focus);
  }

  function nextDeal(focus: Focus, avoid?: string): Deal {
    let pool = cellsFor(focus);
    if (pool.length === 0) pool = ALL_CELLS;
    if (pool.length > 1 && avoid) pool = pool.filter((c) => c.cell !== avoid);

    const weights = pool.map((c) => weightOf(stats.value[c.cell]));
    const total = weights.reduce((a, b) => a + b, 0);
    let r = Math.random() * total;
    for (let i = 0; i < pool.length; i++) {
      r -= weights[i]!;
      if (r <= 0) return pool[i]!;
    }
    return pool[pool.length - 1]!;
  }

  function record(cell: string, correct: boolean) {
    const prev = stats.value[cell] ?? { seen: 0, correct: 0, streak: 0 };
    stats.value = {
      ...stats.value,
      [cell]: {
        seen: prev.seen + 1,
        correct: prev.correct + (correct ? 1 : 0),
        streak: correct ? prev.streak + 1 : 0,
      },
    };
    records.value.totalSeen++;
    if (correct) records.value.totalCorrect++;
  }

  function resetProgress() {
    stats.value = {};
    records.value = {
      blitzBest: 0,
      totalSeen: 0,
      totalCorrect: 0,
    };
  }

  return {
    rules,
    prefs,
    stats,
    records,
    totalCells: ALL_CELLS.length,
    masteredCount,
    weakCount,
    nextDeal,
    record,
    resetProgress,
  };
}
