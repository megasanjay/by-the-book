<script setup lang="ts">
import type { CellStat } from "~/composables/useTrainer";
import type { Action, Code, HandRow, Upcard } from "~/utils/strategy";
import { dealerContext, why } from "~/utils/explain";

useSeoMeta({ title: "Strategy chart" });

const { rules, stats, masteredCount, totalCells } = useTrainer();

const hidden = ref(false);
const showMastery = ref(true);
const revealed = ref(new Set<string>());

watch(hidden, () => (revealed.value = new Set()));

const sections = [
  { title: "Hard totals", rows: HARD_ROWS },
  { title: "Soft totals", rows: SOFT_ROWS },
  { title: "Pairs", rows: PAIR_ROWS },
];

const code = (row: HandRow, up: Upcard): Code =>
  strategyCode(row, up, rules.value);

const selected = ref<{ row: HandRow; up: Upcard } | null>(null);
const explainOpen = computed({
  get: () => !!selected.value,
  set: (v) => {
    if (!v) selected.value = null;
  },
});

/** Quiz mode: first tap reveals. Otherwise a tap explains the cell. */
function tapCell(row: HandRow, up: Upcard) {
  const id = cellId(row, up);
  if (hidden.value && !revealed.value.has(id)) {
    revealed.value = new Set(revealed.value).add(id);
    return;
  }
  selected.value = { row, up };
}

function masteryClass(s: CellStat | undefined) {
  if (!s || s.seen === 0) return "";
  if (s.streak >= MASTERY_STREAK) return "bg-emerald-400";
  if (s.correct < s.seen && s.streak === 0) return "bg-rose-500";
  return "bg-amber-300";
}

const legend: { code: Code; action: Action }[] = [
  { code: "H", action: "hit" },
  { code: "S", action: "stand" },
  { code: "D", action: "double" },
  { code: "Ds", action: "double" },
  { code: "P", action: "split" },
  { code: "Rh", action: "surrender" },
];

const rulesSummary = computed(() =>
  [
    "4-8 decks",
    rules.value.hitSoft17 ? "dealer hits soft 17" : "dealer stands on soft 17",
    rules.value.das ? "double after split allowed" : "no double after split",
    rules.value.surrender ? "surrender allowed" : "no surrender",
  ].join(" · "),
);
</script>

<template>
  <div class="space-y-5">
    <div class="flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 class="text-2xl font-bold">Basic strategy</h1>

        <p class="text-sm text-muted">
          <NumText :text="rulesSummary" />. Change these in settings
          <UIcon name="i-lucide-settings" class="align-middle" />.
        </p>
      </div>

      <div class="text-sm text-muted">
        {{ masteredCount }}/{{ totalCells }} learned
      </div>
    </div>

    <div class="space-y-2 rounded-2xl bg-elevated p-4 text-sm">
      <h2 class="font-semibold">How to read this chart</h2>

      <p>
        1. Find <strong>your hand</strong> on the left. Use
        <em>Hard totals</em> if you have no Ace, <em>Soft totals</em> if you
        have an Ace (A,7 = Ace + 7), and <em>Pairs</em> if both cards match.
      </p>

      <p>
        2. Find <strong>the dealer's face-up card</strong> along the top (A =
        Ace, 10 = any 10, J, Q or K).
      </p>

      <p>
        3. Where they meet is the best play. Example: you have
        <strong>hard 16</strong> and the dealer shows a <strong>10</strong>. Row
        16, column 10 says
        <span class="action-hit rounded px-1 font-bold">H</span>, so you hit.
      </p>

      <p class="text-muted">Tap any cell to see why that's the play.</p>
    </div>

    <div class="flex flex-wrap gap-x-6 gap-y-2">
      <USwitch
        v-model="hidden"
        label="Quiz me"
        description="Hide the answers. Tap a cell to check yourself."
      />

      <USwitch
        v-model="showMastery"
        label="Show my progress"
        description="A dot on each hand you've practised."
      />
    </div>

    <section v-for="section in sections" :key="section.title" class="space-y-2">
      <h2 class="font-semibold">{{ section.title }}</h2>

      <div class="overflow-x-auto">
        <table
          class="w-full min-w-88 table-fixed border-separate border-spacing-0.5 text-center text-xs sm:text-sm"
        >
          <thead>
            <tr>
              <th class="w-12 text-left font-medium text-muted sm:w-16">
                <span class="sr-only">Hand</span>
              </th>

              <th
                v-for="up in DEALER_UPCARDS"
                :key="up"
                class="pb-1 font-semibold text-muted"
              >
                {{ upcardLabel(up) }}
              </th>
            </tr>
          </thead>

          <tbody>
            <tr v-for="row in section.rows" :key="row.id">
              <th class="pr-1 text-left font-semibold whitespace-nowrap">
                {{ row.label }}
              </th>

              <td
                v-for="up in DEALER_UPCARDS"
                :key="up"
                class="relative h-8 rounded-md p-0 font-bold sm:h-9"
                :class="[
                  hidden && !revealed.has(cellId(row, up))
                    ? 'bg-elevated text-muted'
                    : ACTION_META[codeToAction(code(row, up))].color,
                  'cursor-pointer',
                ]"
                :title="`${rowTitle(row)} vs ${upcardLabel(up)}: ${CODE_LABEL[code(row, up)]}`"
                @click="tapCell(row, up)"
              >
                <span v-if="!hidden || revealed.has(cellId(row, up))">
                  {{ code(row, up) }}
                </span>

                <span v-else>?</span>

                <span
                  v-if="showMastery && masteryClass(stats[cellId(row, up)])"
                  class="absolute top-0.5 right-0.5 size-1.5 rounded-full ring-1 ring-black/20"
                  :class="masteryClass(stats[cellId(row, up)])"
                />
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section class="space-y-2">
      <h2 class="font-semibold">Legend</h2>

      <div class="flex flex-wrap gap-2 text-sm">
        <span
          v-for="item in legend"
          :key="item.code"
          class="flex items-center gap-1.5"
        >
          <span
            class="flex items-center gap-1 rounded-md px-1.5 py-0.5 font-bold"
            :class="ACTION_META[item.action].color"
          >
            <UIcon :name="ACTION_META[item.action].icon" class="size-3.5" />
            {{ item.code }}
          </span>

          <span class="text-muted">{{ CODE_LABEL[item.code] }}</span>
        </span>
      </div>

      <div v-if="showMastery" class="flex flex-wrap gap-4 text-sm text-muted">
        <span class="flex items-center gap-1.5">
          <span class="size-2 rounded-full bg-emerald-400" />Learned (right 3
          times in a row)
        </span>

        <span class="flex items-center gap-1.5">
          <span class="size-2 rounded-full bg-amber-300" />Learning
        </span>

        <span class="flex items-center gap-1.5">
          <span class="size-2 rounded-full bg-rose-500" />Missed last time
        </span>
      </div>

      <p class="text-sm text-muted">
        Why two kinds of double? You can only double on your first two cards. If
        you've already hit and the chart says D, hit instead. If it says Ds,
        stand instead. The surrender codes work the same way: Rh means
        "surrender, or hit if you can't". The trainer only deals fresh two-card
        hands, so the first word is always the answer here.
      </p>
    </section>

    <UModal
      v-model:open="explainOpen"
      :title="
        selected
          ? `${rowTitle(selected.row)} vs dealer ${upcardLabel(selected.up)}`
          : ''
      "
    >
      <template #body>
        <div v-if="selected" class="space-y-3">
          <div>
            <span
              class="rounded-md px-2 py-1 font-bold"
              :class="
                ACTION_META[codeToAction(code(selected.row, selected.up))].color
              "
            >
              {{ CODE_LABEL[code(selected.row, selected.up)] }}
            </span>
          </div>

          <p class="text-base leading-relaxed text-default">
            <NumText :text="why(selected.row, selected.up, rules)" />
          </p>

          <div
            class="flex items-start gap-2 rounded-lg border border-default bg-elevated px-3 py-2.5"
          >
            <UIcon
              name="i-lucide-lightbulb"
              class="mt-0.5 size-5 shrink-0 text-amber-500"
            />
            <div class="text-base leading-relaxed">
              <div class="font-semibold">Rule to remember</div>
              <p><NumText :text="tip(selected.row, selected.up, rules)" /></p>
            </div>
          </div>

          <dl
            class="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 border-t border-default pt-3 text-sm leading-relaxed text-toned"
          >
            <dt class="font-medium text-default">Dealer</dt>
            <dd><NumText :text="dealerContext(selected.up)" /></dd>
          </dl>

          <p
            v-if="stats[cellId(selected.row, selected.up)]"
            class="text-sm text-toned"
          >
            You've answered this
            <span class="num-inline">{{
              stats[cellId(selected.row, selected.up)]!.seen
            }}</span>
            times and got it right
            <span class="num-inline">{{
              stats[cellId(selected.row, selected.up)]!.correct
            }}</span
            >.
          </p>
        </div>
      </template>
    </UModal>
  </div>
</template>
