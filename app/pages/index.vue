<script setup lang="ts">
import { useEventListener } from "@vueuse/core";
import type { Card } from "~/utils/cards";
import {
  ACTION_HELP,
  dealerContext,
  handContext,
  hint,
  why,
} from "~/utils/explain";
import type { Tone } from "~/utils/explain";
import type { Action, Code } from "~/utils/strategy";
import type { Deal, Focus } from "~/composables/useTrainer";

useSeoMeta({ title: "Train" });

const {
  rules,
  prefs,
  records,
  totalCells,
  masteredCount,
  weakCount,
  nextDeal,
  record,
} = useTrainer();

type Mode = "learn" | "practice" | "blitz";
const mode = ref<Mode>("practice");
const focus = ref<Focus>("all");

const BLITZ_MS = 60_000;
const BLITZ_PENALTY_MS = 3_000;

/* ------------------------------------------------------------------ deal */

interface Round extends Deal {
  id: number;
  player: [Card, Card];
  dealer: Card;
  code: Code;
  answer: Action;
}

let roundId = 0;
const round = ref<Round>(makeRound());

function makeRound(avoid?: string): Round {
  const deal = nextDeal(mode.value === "blitz" ? "all" : focus.value, avoid);
  const code = strategyCode(deal.row, deal.up, rules.value);
  return {
    ...deal,
    id: ++roundId,
    player: dealRow(deal.row),
    dealer: dealUpcard(deal.up),
    code,
    answer: codeToAction(code),
  };
}

const handLabel = computed(() => {
  const [a, b] = round.value.player;
  if (round.value.row.type === "pair") return rowTitle(round.value.row);
  if (round.value.row.type === "soft") return `Soft ${a.value + b.value}`;
  return `Hard ${a.value + b.value}`;
});

const isPair = computed(() => round.value.row.type === "pair");

const actions = computed<Action[]>(() => {
  const list: Action[] = ["hit", "stand", "double", "split"];
  if (rules.value.surrender) list.push("surrender");
  return list;
});

/* -------------------------------------------------------------- answering */

type Phase = "answering" | "feedback";
const phase = ref<Phase>("answering");
const last = ref<{ chosen: Action; ok: boolean } | null>(null);
/** Hint shown for this hand: the hand still plays, but isn't scored. */
const hinted = ref(false);
const panel = ref<HTMLElement | null>(null);

const session = reactive({ seen: 0, correct: 0 });
let advanceTimer: ReturnType<typeof setTimeout> | undefined;

const sessionAccuracy = computed(() =>
  session.seen ? Math.round((session.correct / session.seen) * 100) : 0,
);

function answer(chosen: Action) {
  if (phase.value !== "answering") return;
  if (mode.value === "blitz" && blitz.state !== "running") return;
  if (chosen === "split" && !isPair.value) return;

  const ok = chosen === round.value.answer;
  last.value = { chosen, ok };
  phase.value = "feedback";

  if (!hinted.value) {
    record(round.value.cell, ok);
    session.seen++;
    if (ok) session.correct++;
  }

  if (mode.value === "blitz") {
    blitz.seen++;
    if (ok) blitz.score++;
    else {
      blitz.deadline -= BLITZ_PENALTY_MS;
      blitz.misses.push({
        title: `${rowTitle(round.value.row)} vs ${upcardLabel(round.value.up)}`,
        chosen,
        answer: round.value.answer,
      });
    }
    advanceTimer = setTimeout(next, ok ? 180 : 1400);
  } else if (
    ok &&
    prefs.value.autoAdvance &&
    !prefs.value.explainAll &&
    // Voice mode deals the next hand itself, once it has finished speaking.
    !voice.enabled.value
  ) {
    advanceTimer = setTimeout(next, 650);
  } else {
    nextTick(() =>
      panel.value?.scrollIntoView({ behavior: "smooth", block: "nearest" }),
    );
  }
}

const showPanel = computed(
  () =>
    phase.value === "feedback" &&
    !!last.value &&
    (!last.value.ok ||
      mode.value === "learn" ||
      (mode.value === "practice" &&
        (prefs.value.explainAll || !prefs.value.autoAdvance))),
);

function resetRound() {
  hinted.value = false;
  if (mode.value === "learn") {
    // Learn mode: the correct play is already chosen, just read and move on.
    phase.value = "feedback";
    last.value = { chosen: round.value.answer, ok: true };
  } else {
    phase.value = "answering";
    last.value = null;
  }
}

function next() {
  clearTimeout(advanceTimer);
  if (mode.value === "blitz" && blitz.state !== "running") return;
  round.value = makeRound(round.value.cell);
  resetRound();
}

watch(
  [focus, rules],
  () => {
    clearTimeout(advanceTimer);
    round.value = makeRound();
    resetRound();
  },
  { deep: true },
);

/* ------------------------------------------------------------------ blitz */

const blitz = reactive({
  state: "idle" as "idle" | "running" | "done",
  deadline: 0,
  remaining: BLITZ_MS,
  score: 0,
  seen: 0,
  newBest: false,
  misses: [] as { title: string; chosen: Action; answer: Action }[],
});
let raf = 0;

function startBlitz() {
  clearTimeout(advanceTimer);
  Object.assign(blitz, {
    state: "running",
    deadline: Date.now() + BLITZ_MS,
    remaining: BLITZ_MS,
    score: 0,
    seen: 0,
    newBest: false,
    misses: [],
  });
  round.value = makeRound();
  resetRound();
  tick();
}

function tick() {
  blitz.remaining = Math.max(0, blitz.deadline - Date.now());
  if (blitz.remaining <= 0) return endBlitz();
  raf = requestAnimationFrame(tick);
}

function endBlitz() {
  cancelAnimationFrame(raf);
  clearTimeout(advanceTimer);
  blitz.state = "done";
  if (blitz.score > records.value.blitzBest) {
    records.value.blitzBest = blitz.score;
    blitz.newBest = true;
  }
}

function stopBlitz() {
  cancelAnimationFrame(raf);
  clearTimeout(advanceTimer);
  blitz.state = "idle";
}

watch(mode, (m) => {
  if (m === "blitz") voice.stop();
  else {
    stopBlitz();
    round.value = makeRound();
    resetRound();
  }
});

onBeforeUnmount(() => {
  cancelAnimationFrame(raf);
  clearTimeout(advanceTimer);
});

const blitzSeconds = computed(() => Math.ceil(blitz.remaining / 1000));
const blitzAccuracy = computed(() =>
  blitz.seen ? Math.round((blitz.score / blitz.seen) * 100) : 0,
);

/* --------------------------------------------------------------- keyboard */

const keyMap: Record<string, Action> = Object.fromEntries(
  (Object.keys(ACTION_META) as Action[]).map((a) => [ACTION_META[a].key, a]),
);

useEventListener(window, "keydown", (e: KeyboardEvent) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const target = e.target as HTMLElement | null;
  if (target?.closest("input, textarea, [role=dialog]")) return;

  const key = e.key.toLowerCase();
  if (key === " " || key === "enter") {
    if (mode.value === "blitz" && blitz.state !== "running") {
      e.preventDefault();
      startBlitz();
    } else if (phase.value === "feedback" && mode.value !== "blitz") {
      e.preventDefault();
      next();
    }
    return;
  }
  const action = keyMap[key];
  if (action && actions.value.includes(action)) {
    e.preventDefault();
    answer(action);
  }
});

/* ------------------------------------------------------------------ voice */

const dealText = () =>
  dealSpeech(
    round.value.player,
    round.value.dealer,
    prefs.value.showTotal || mode.value === "learn" ? handLabel.value : null,
  );

function feedbackText() {
  const { row, up, answer: play } = round.value;
  const label = ACTION_META[play].label;
  const reason = why(row, up, rules.value);
  const rule = tip(row, up, rules.value);

  if (mode.value === "learn")
    return `${dealText()} ${label}. ${reason} Rule to remember: ${rule}`;
  if (last.value && !last.value.ok)
    return `Not quite. You picked ${ACTION_META[last.value.chosen].label.toLowerCase()}. The right play is ${label.toLowerCase()}. ${reason} Rule to remember: ${rule}`;
  return prefs.value.explainAll ? `Correct! ${rule}` : "Correct!";
}

const voice = useVoiceMode({
  key: () => `${round.value.id}:${phase.value}`,
  readOnly: () => mode.value === "learn",
  answering: () => phase.value === "answering",
  dealText,
  feedbackText,
  hintText: () => {
    hinted.value = true;
    const { you, dealer, ask } = hintData.value;
    return `${you.text} ${dealer.text} ${ask}`;
  },
  blocked: (action) => {
    if (action === "split" && !isPair.value)
      return "You can only split a pair. Pick another play.";
    if (!actions.value.includes(action))
      return "Surrender is off in your table rules. Pick another play.";
    return null;
  },
  choices: () => {
    const names = actions.value
      .filter((a) => a !== "split" || isPair.value)
      .map((a) => ACTION_META[a].label.toLowerCase());
    return `You can say ${names.slice(0, -1).join(", ")}, or ${names.at(-1)}.`;
  },
  answer,
  next,
});
const {
  status: voiceStatus,
  heard: voiceHeard,
  error: voiceError,
  paused: voicePaused,
} = voice;

/* ------------------------------------------------------------------- misc */

const focusItems = computed(() => [
  { label: "All", value: "all" },
  { label: "Hard", value: "hard" },
  { label: "Soft", value: "soft" },
  { label: "Pairs", value: "pair" },
  { label: `Needs review (${weakCount.value})`, value: "weak" },
]);

const modeItems = [
  { label: "Learn", value: "learn", icon: "i-lucide-book-open" },
  { label: "Practice", value: "practice", icon: "i-lucide-graduation-cap" },
  { label: "Timed quiz", value: "blitz", icon: "i-lucide-timer" },
];

const hintData = computed(() =>
  hint(round.value.row, round.value.up, round.value.player),
);

const hintSides = computed(() => [
  { title: `You: ${handLabel.value}`, ...hintData.value.you },
  {
    title: `Dealer: ${upcardLabel(round.value.up)}`,
    ...hintData.value.dealer,
  },
]);

const TONE_CLASS: Record<Tone, string> = {
  good: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
  bad: "bg-rose-500/15 text-rose-700 dark:text-rose-300",
  neutral: "bg-elevated text-toned",
};

// "Next" is shown on the button itself, so only the action keys are listed.
const shortcuts = computed(() =>
  mode.value === "learn"
    ? []
    : actions.value.map((a) => ({
        key: ACTION_META[a].key.toUpperCase(),
        label: ACTION_META[a].label.toLowerCase(),
      })),
);

const showTable = computed(
  () => mode.value !== "blitz" || blitz.state === "running",
);
</script>

<template>
  <div class="space-y-4">
    <!-- First-visit welcome -->
    <div
      v-if="!prefs.seenIntro"
      class="rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-4"
    >
      <div class="flex items-start gap-3">
        <UIcon
          name="i-lucide-book-open"
          class="mt-0.5 size-6 shrink-0 text-emerald-600 dark:text-emerald-400"
        />

        <div class="space-y-1">
          <div class="font-semibold">New to blackjack?</div>

          <p class="text-sm text-muted">
            Read the short guide first. It explains the rules and how to read
            your hand. Then use Learn mode to see the right play for each hand,
            and switch to Practice when you're ready to choose yourself.
          </p>
        </div>
      </div>

      <div class="mt-3 flex flex-wrap gap-2">
        <UButton
          to="/how-to-play"
          icon="i-lucide-book-open"
          label="Read the guide"
          @click="prefs.seenIntro = true"
        />

        <UButton
          color="neutral"
          variant="ghost"
          label="I know the rules"
          @click="prefs.seenIntro = true"
        />
      </div>
    </div>

    <UTabs v-model="mode" :items="modeItems" :content="false" class="w-full" />

    <!-- Progress strip -->
    <div v-if="mode !== 'learn'" class="grid grid-cols-3 gap-2 text-center">
      <template v-if="mode !== 'blitz'">
        <div class="rounded-xl bg-elevated p-2">
          <div class="text-xs text-muted">This session</div>

          <div class="text-xl font-bold tabular-nums">
            {{ sessionAccuracy }}%
          </div>

          <div class="text-xs text-muted">
            {{ session.correct }}/{{ session.seen }} right
          </div>
        </div>

        <NuxtLink to="/chart" class="block rounded-xl bg-elevated p-2">
          <div class="text-xs text-muted">Learned</div>

          <div class="text-xl font-bold tabular-nums">
            {{ masteredCount }}
          </div>

          <div class="text-xs text-muted">of {{ totalCells }} situations</div>
        </NuxtLink>

        <div class="rounded-xl bg-elevated p-2">
          <div class="text-xs text-muted">Needs review</div>

          <div class="text-xl font-bold tabular-nums">{{ weakCount }}</div>

          <div class="text-xs text-muted">recent mistakes</div>
        </div>
      </template>

      <template v-else>
        <div class="rounded-xl bg-elevated p-2">
          <div class="text-xs text-muted">Correct</div>

          <div class="text-xl font-bold tabular-nums">{{ blitz.score }}</div>

          <div class="text-xs text-muted">this round</div>
        </div>

        <div class="rounded-xl bg-elevated p-2">
          <div class="text-xs text-muted">Accuracy</div>

          <div class="text-xl font-bold tabular-nums">{{ blitzAccuracy }}%</div>

          <div class="text-xs text-muted">this round</div>
        </div>

        <div class="rounded-xl bg-elevated p-2">
          <div class="text-xs text-muted">Best round</div>

          <div class="text-xl font-bold tabular-nums">
            {{ records.blitzBest }}
          </div>

          <div class="text-xs text-muted">correct</div>
        </div>
      </template>
    </div>

    <!-- Practice focus -->
    <div
      v-if="mode !== 'blitz'"
      class="-mx-3 flex gap-2 overflow-x-auto px-3 pb-1"
    >
      <UButton
        v-for="item in focusItems"
        :key="item.value"
        :label="item.label"
        size="sm"
        class="shrink-0 rounded-full"
        :color="focus === item.value ? 'primary' : 'neutral'"
        :variant="focus === item.value ? 'solid' : 'subtle'"
        :disabled="item.value === 'weak' && weakCount === 0"
        @click="focus = item.value as Focus"
      />
    </div>

    <VoiceBar
      v-if="mode !== 'blitz'"
      v-model:paused="voicePaused"
      :status="voiceStatus"
      :heard="voiceHeard"
      :error="voiceError"
      :read-only="mode === 'learn'"
      @start="voice.start"
      @stop="voice.stop"
    />

    <!-- Blitz timer -->
    <div v-if="mode === 'blitz' && blitz.state === 'running'" class="space-y-1">
      <div class="flex justify-between text-sm font-medium tabular-nums">
        <span>{{ blitzSeconds }}s</span>

        <span class="text-muted">wrong = −3s</span>
      </div>

      <UProgress
        :model-value="blitz.remaining"
        :max="BLITZ_MS"
        :color="blitzSeconds <= 10 ? 'error' : 'primary'"
      />
    </div>

    <!-- Table -->
    <div
      v-if="showTable"
      class="felt relative overflow-hidden rounded-4xl px-4 py-4 text-white sm:py-6"
      :class="{ shake: last && !last.ok }"
    >
      <div class="flex flex-col items-center gap-2">
        <div
          class="text-xs font-semibold tracking-widest text-white/70 uppercase"
        >
          Dealer shows
        </div>

        <div :key="`d${round.id}`" class="deal-in">
          <PlayingCard :card="round.dealer" />
        </div>
      </div>

      <div
        class="my-2 text-center text-[10px] tracking-[0.3em] text-amber-200/50 uppercase sm:my-4"
      >
        Blackjack pays 3 to 2
      </div>

      <div class="flex flex-col items-center gap-2">
        <div :key="`p${round.id}`" class="flex gap-2">
          <div v-for="(card, i) in round.player" :key="i" class="deal-in">
            <PlayingCard :card="card" />
          </div>
        </div>

        <div
          class="h-6 rounded-full bg-black/25 px-3 py-0.5 text-sm font-semibold"
          :class="{
            invisible: !prefs.showTotal && phase === 'answering',
          }"
        >
          {{ handLabel }}
        </div>
      </div>

      <div
        v-if="phase === 'answering'"
        class="mt-3 text-center text-sm text-white/80"
      >
        What should you do?
      </div>

      <!-- Feedback overlay -->
      <Transition
        enter-active-class="transition duration-150"
        enter-from-class="opacity-0 scale-95"
        leave-active-class="transition duration-100"
        leave-to-class="opacity-0"
      >
        <div
          v-if="phase === 'feedback' && last?.ok && mode !== 'learn'"
          class="pointer-events-none absolute inset-x-0 top-1/2 flex -translate-y-1/2 justify-center"
        >
          <div
            class="flex items-center gap-2 rounded-full bg-emerald-500 px-5 py-2 text-lg font-bold shadow-xl"
          >
            <UIcon name="i-lucide-check" class="size-6" />
            {{ ACTION_META[round.answer].label }}
          </div>
        </div>
      </Transition>
    </div>

    <!-- Action buttons -->
    <div
      v-if="showTable"
      class="grid gap-2"
      :class="actions.length === 5 ? 'grid-cols-6' : 'grid-cols-4'"
    >
      <button
        v-for="(action, i) in actions"
        :key="action"
        type="button"
        class="flex h-20 cursor-pointer flex-col items-center justify-center gap-0.5 rounded-2xl font-bold shadow-sm transition active:scale-95 disabled:cursor-not-allowed disabled:opacity-25"
        :class="[
          ACTION_META[action].color,
          actions.length === 5 ? (i < 3 ? 'col-span-2' : 'col-span-3') : '',
          phase === 'feedback' && action === round.answer
            ? 'ring-4 ring-emerald-400 ring-offset-2 ring-offset-bg disabled:opacity-100'
            : '',
          phase === 'feedback' && last?.chosen === action && !last.ok
            ? 'opacity-50'
            : '',
        ]"
        :disabled="phase !== 'answering' || (action === 'split' && !isPair)"
        :title="ACTION_HELP[action].long"
        @click="answer(action)"
      >
        <UIcon :name="ACTION_META[action].icon" class="size-5" />

        <span>{{ ACTION_META[action].label }}</span>

        <span
          class="text-[11px] leading-tight font-medium opacity-80 [&_.num-inline]:text-current"
        >
          <NumText :text="ACTION_HELP[action].short" />
        </span>
      </button>
    </div>

    <!-- Hint (before answering) -->
    <div
      v-if="showTable && mode === 'practice' && phase === 'answering'"
      class="space-y-2"
    >
      <div class="flex flex-wrap items-center justify-between gap-2">
        <UButton
          v-if="!hinted"
          size="sm"
          color="neutral"
          variant="subtle"
          icon="i-lucide-lightbulb"
          label="Give me a hint"
          @click="hinted = true"
        />

        <span v-else class="text-xs text-muted">
          Hint used, so this hand won't count toward your progress.
        </span>
      </div>

      <div
        v-if="hinted"
        class="space-y-3 rounded-2xl border border-amber-500/40 bg-amber-500/5 p-3"
      >
        <div class="grid gap-3 sm:grid-cols-2">
          <div
            v-for="side in hintSides"
            :key="side.title"
            class="space-y-2 rounded-xl bg-default p-3 ring ring-default"
          >
            <div class="flex items-center justify-between gap-2">
              <span
                class="text-xs font-semibold tracking-wider text-muted uppercase"
              >
                {{ side.title }}
              </span>

              <span
                class="rounded-full px-2 py-0.5 text-xs font-semibold"
                :class="TONE_CLASS[side.tone]"
              >
                {{ side.tag }}
              </span>
            </div>

            <div class="flex items-baseline gap-2">
              <span class="text-2xl font-bold tabular-nums">
                {{ side.stat }}
              </span>

              <span class="text-xs text-muted">{{ side.statLabel }}</span>
            </div>

            <p class="text-sm text-toned"><NumText :text="side.text" /></p>
          </div>
        </div>

        <div class="flex items-start gap-2 text-sm">
          <UIcon
            name="i-lucide-lightbulb"
            class="mt-0.5 size-4 shrink-0 text-amber-500"
          />

          <p>
            <span class="font-semibold">Ask yourself: </span
            ><NumText :text="hintData.ask" />
          </p>
        </div>
      </div>
    </div>

    <!-- Explanation (after answering) -->
    <div
      v-if="showTable && showPanel && last"
      ref="panel"
      class="scroll-mb-4 rounded-2xl border p-4"
      :class="
        last.ok
          ? 'border-emerald-500/40 bg-emerald-500/10'
          : 'border-rose-500/40 bg-rose-500/10'
      "
    >
      <div class="flex items-start gap-3">
        <UIcon
          :name="last.ok ? 'i-lucide-check-circle' : 'i-lucide-x-circle'"
          class="mt-0.5 size-6 shrink-0"
          :class="last.ok ? 'text-emerald-500' : 'text-rose-500'"
        />

        <div class="min-w-0 flex-1 space-y-3">
          <div class="text-lg leading-snug font-semibold text-highlighted">
            <template v-if="mode !== 'learn'">
              {{ last.ok ? "Correct! " : "Not quite. " }}
            </template>
            <NumText
              :text="`${rowTitle(round.row)} vs dealer ${upcardLabel(round.up)}: `"
            />
            <span
              class="rounded-md px-1.5 py-0.5 whitespace-nowrap"
              :class="ACTION_META[round.answer].color"
            >
              {{ ACTION_META[round.answer].label }}
            </span>
          </div>

          <p v-if="!last.ok" class="text-base">
            You picked
            <strong>{{ ACTION_META[last.chosen].label.toLowerCase() }}</strong>.
          </p>

          <template v-if="mode !== 'blitz'">
            <p class="text-base leading-relaxed text-default">
              <NumText :text="why(round.row, round.up, rules)" />
            </p>

            <div
              class="flex items-start gap-2 rounded-lg border border-default bg-default px-3 py-2.5"
            >
              <UIcon
                name="i-lucide-lightbulb"
                class="mt-0.5 size-5 shrink-0 text-amber-500"
              />
              <div class="text-base leading-relaxed">
                <div class="font-semibold">Rule to remember</div>
                <p><NumText :text="tip(round.row, round.up, rules)" /></p>
              </div>
            </div>

            <dl
              class="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1.5 border-t border-default pt-3 text-sm leading-relaxed text-toned"
            >
              <dt class="font-medium text-default">Your hand</dt>
              <dd><NumText :text="handContext(round.row, round.player)" /></dd>

              <dt class="font-medium text-default">Dealer</dt>
              <dd><NumText :text="dealerContext(round.up)" /></dd>

              <dt class="font-medium text-default">
                {{ ACTION_META[round.answer].label }}
              </dt>
              <dd><NumText :text="ACTION_HELP[round.answer].long" /></dd>
            </dl>
          </template>

          <p v-else class="text-base leading-relaxed text-toned">
            <NumText :text="tip(round.row, round.up, rules)" />
          </p>
        </div>
      </div>

      <UButton
        v-if="mode !== 'blitz'"
        block
        class="mt-3"
        label="Next hand"
        @click="next"
      >
        <template #trailing>
          <UKbd value="space" class="hidden sm:inline-flex" />
        </template>
      </UButton>
    </div>

    <!-- Blitz intro -->
    <div
      v-if="mode === 'blitz' && blitz.state === 'idle'"
      class="felt rounded-4xl px-6 py-12 text-center text-white"
    >
      <UIcon name="i-lucide-timer" class="size-12 text-amber-300" />

      <h2 class="mt-2 text-2xl font-bold">60-second quiz</h2>

      <p class="mx-auto mt-2 max-w-sm text-white/80">
        A quick check once you know the chart. Answer as many hands as you can
        in a minute. Each mistake costs 3 seconds, and you can review every
        mistake at the end.
      </p>

      <p class="mt-1 text-sm text-white/60">Best: {{ records.blitzBest }}</p>

      <UButton
        size="xl"
        class="mt-6"
        icon="i-lucide-play"
        label="Start"
        color="warning"
        @click="startBlitz"
      />
    </div>

    <!-- Blitz results -->
    <div v-if="mode === 'blitz' && blitz.state === 'done'" class="space-y-4">
      <div class="felt rounded-4xl px-6 py-10 text-center text-white">
        <div
          v-if="blitz.newBest"
          class="text-sm font-semibold tracking-widest text-amber-300 uppercase"
        >
          Your best round so far
        </div>

        <div class="text-6xl font-black tabular-nums">{{ blitz.score }}</div>

        <div class="mt-1 text-white/80">
          {{ blitzAccuracy }}% accuracy · best {{ records.blitzBest }}
        </div>

        <UButton
          size="xl"
          class="mt-6"
          icon="i-lucide-rotate-ccw"
          label="Play again"
          color="warning"
          @click="startBlitz"
        />
      </div>

      <div v-if="blitz.misses.length" class="space-y-2">
        <h3 class="font-semibold">Review your mistakes</h3>

        <ul class="divide-y divide-default rounded-xl border border-default">
          <li
            v-for="(miss, i) in blitz.misses"
            :key="i"
            class="flex items-center justify-between gap-2 px-3 py-2 text-sm"
          >
            <span>{{ miss.title }}</span>

            <span class="flex items-center gap-1.5">
              <span class="text-muted line-through">
                {{ ACTION_META[miss.chosen].label }}
              </span>

              <span
                class="rounded-md px-1.5 py-0.5 font-semibold"
                :class="ACTION_META[miss.answer].color"
              >
                {{ ACTION_META[miss.answer].label }}
              </span>
            </span>
          </li>
        </ul>
      </div>
    </div>

    <div
      v-if="showTable && shortcuts.length"
      class="hidden flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-muted sm:flex"
    >
      <span
        v-for="item in shortcuts"
        :key="item.key"
        class="flex items-center gap-1.5"
      >
        <UKbd :value="item.key" />
        {{ item.label }}
      </span>
    </div>
  </div>
</template>
