<script setup lang="ts">
import type { Card, Suit } from "~/utils/cards";
import type { Action } from "~/utils/strategy";
import { ACTION_HELP, DEALER_BUST } from "~/utils/explain";

useSeoMeta({ title: "How to play" });

const { prefs } = useTrainer();
onMounted(() => (prefs.value.seenIntro = true));

const c = (rank: string, suit: Suit, value: number): Card => ({
  rank,
  suit,
  value,
});

const cardValues = [
  {
    cards: [c("2", "♣", 2), c("7", "♥", 7)],
    text: "2-10 are worth their number.",
  },
  {
    cards: [c("J", "♠", 10), c("Q", "♦", 10), c("K", "♣", 10)],
    text: "J, Q and K are all worth 10.",
  },
  {
    cards: [c("A", "♥", 11)],
    text: "An Ace is worth 1 or 11, whichever helps you more.",
  },
];

const handTypes = [
  {
    title: "Hard hand",
    cards: [c("10", "♠", 10), c("6", "♥", 6)],
    label: "Hard 16",
    text: "No Ace, or an Ace that has to count as 1. The total is fixed, so a big card can bust you.",
  },
  {
    title: "Soft hand",
    cards: [c("A", "♦", 11), c("7", "♣", 7)],
    label: "Soft 18",
    text: "An Ace counted as 11. If you draw a big card, the Ace drops to 1. So one more card can never bust you, and you can play it more aggressively.",
  },
  {
    title: "Pair",
    cards: [c("8", "♥", 8), c("8", "♠", 8)],
    label: "Pair of 8s",
    text: "Two cards of the same value. You may split them into two separate hands.",
  },
];

const actions: Action[] = ["hit", "stand", "double", "split", "surrender"];

const rulesOfThumb = [
  "Always split Aces and 8s.",
  "Never split 10s or 5s.",
  "Always stand on hard 17 or more.",
  "Always hit hard 8 or less.",
  "Double 11 against almost everything, 10 against 2-9, and 9 against 3-6.",
  "Hard 13-16: stand against a dealer 2-6, hit against 7 or higher.",
  "Hard 12: stand only against 4-6.",
  "Soft 18: hit against 9, 10 or Ace. This one surprises most people.",
  "Soft 19 and 20: stand.",
  "Never take insurance.",
];

const glossary = [
  {
    term: "Bust",
    text: "Going over 21. You lose immediately, even if the dealer busts later.",
  },
  {
    term: "Blackjack (natural)",
    text: "An Ace plus a 10-value card as your first two cards. It pays 3 to 2 (bet $10, win $15). You don't make any decision, so the trainer never deals it.",
  },
  {
    term: "Push",
    text: "A tie with the dealer. You get your bet back.",
  },
  {
    term: "Upcard / hole card",
    text: "The dealer's face-up card and face-down card.",
  },
  {
    term: "Stiff hand",
    text: "Hard 12-16. Not good enough to win by standing, and risky to hit.",
  },
  {
    term: "H17 / S17",
    text: "Whether the dealer hits or stands on soft 17 (such as Ace + 6). H17 is more common and slightly worse for you. It's printed on the table felt.",
  },
  {
    term: "DAS",
    text: "Double after split. You may double one of the new hands after splitting. Most casinos allow it.",
  },
  {
    term: "Surrender",
    text: "Some casinos let you give up a bad hand for half your bet. Turn it on in settings if yours does.",
  },
  {
    term: "Insurance",
    text: "A side bet offered when the dealer shows an Ace. It loses money in the long run, so basic strategy always says no.",
  },
  {
    term: "Decks",
    text: "Most casinos use 6 or 8 decks shuffled together. This trainer uses the strategy for 4-8 decks.",
  },
];

const steps = [
  {
    icon: "i-lucide-coins",
    title: "Bet",
    text: "You place a bet.",
  },
  {
    icon: "i-lucide-layers",
    title: "Deal",
    text: "You get two cards face up. The dealer gets one face up (the upcard) and one face down (the hole card).",
  },
  {
    icon: "i-lucide-hand",
    title: "You play",
    text: "Hit, stand, double, split or surrender. If you go over 21 you bust and lose straight away.",
  },
  {
    icon: "i-lucide-user-round",
    title: "Dealer plays",
    text: "The dealer turns over the hole card and follows fixed rules: they must hit until they have 17 or more. They have no choices.",
  },
  {
    icon: "i-lucide-trophy",
    title: "Settle up",
    text: "If the dealer busts, every player still in the hand wins. Otherwise the higher total wins, and a tie (a push) returns your bet.",
  },
];

const trainerSteps = [
  {
    icon: "i-lucide-graduation-cap",
    title: "Start in Learn mode",
    text: "On the Train tab, each hand is dealt with the right play already picked and the reason shown, so you can just read and press next.",
  },
  {
    icon: "i-lucide-target",
    title: "Practice one kind at a time",
    text: "Switch to Practice, pick Hard and practise until it feels easy. Then do Soft, then Pairs.",
  },
  {
    icon: "i-lucide-book-open",
    title: "Read the reasons",
    text: "Every answer comes with the reason behind it and a Rule to remember. Read them, especially when you get one wrong.",
  },
  {
    icon: "i-lucide-lightbulb",
    title: "Stuck? Ask for a hint",
    text: "Give me a hint describes your hand and the dealer's card without giving the answer.",
  },
  {
    icon: "i-lucide-rotate-ccw",
    title: "Drill your mistakes",
    text: "Use Needs review to drill only the hands you've missed recently.",
  },
  {
    icon: "i-lucide-table",
    title: "Explore the chart",
    text: "On the Chart tab, tap any cell to see why that's the play, or turn on Quiz me to test yourself.",
  },
  {
    icon: "i-lucide-timer",
    title: "Make it automatic",
    text: "Once most of the chart is learned, try the Timed quiz to make the answers automatic.",
  },
];
</script>

<template>
  <article class="space-y-10 pb-8">
    <header class="space-y-2">
      <h1 class="text-3xl font-bold">Blackjack from zero</h1>

      <p class="text-muted">
        Everything you need to understand the trainer. Takes about 5 minutes. No
        experience needed.
      </p>

      <UAlert
        icon="i-lucide-info"
        color="neutral"
        variant="subtle"
        title="This is for learning, not for winning money."
      >
        <template #description>
          <NumText
            text="Even with perfect strategy, the casino keeps a small edge (about 0.5% of what you bet). Basic strategy is simply the way to lose the least. Treat any money you play with as the price of entertainment."
          />
        </template>
      </UAlert>
    </header>

    <!-- 1 -->
    <section class="space-y-3">
      <h2 class="text-xl font-bold">
        <span class="num mr-1.5">01</span>The goal
      </h2>

      <p>
        You play against the dealer, not the other players. You win if your
        cards add up closer to <span class="num-inline">21</span> than the
        dealer's, without going over. Going over
        <span class="num-inline">21</span> is called <strong>busting</strong>,
        and it loses immediately.
      </p>
    </section>

    <!-- 2 -->
    <section class="space-y-3">
      <h2 class="text-xl font-bold">
        <span class="num mr-1.5">02</span>What the cards are worth
      </h2>

      <p class="text-sm text-muted">Suits (♠ ♥ ♦ ♣) don't matter at all.</p>

      <div class="grid gap-3 sm:grid-cols-3">
        <div
          v-for="(item, i) in cardValues"
          :key="i"
          class="space-y-2 rounded-2xl bg-elevated p-3"
        >
          <div class="flex gap-1.5">
            <PlayingCard
              v-for="(card, j) in item.cards"
              :key="j"
              :card="card"
              small
            />
          </div>

          <p class="text-sm"><NumText :text="item.text" /></p>
        </div>
      </div>

      <p>
        Because <span class="num-inline">10</span>, J, Q and K are all worth
        <span class="num-inline">10</span>,
        <strong
          ><span class="num-inline">4</span> out of every
          <span class="num-inline">13</span> cards are worth
          <span class="num-inline">10</span></strong
        >. That's the single most useful fact in blackjack, and most strategy
        decisions follow from it.
      </p>
    </section>

    <!-- 3 -->
    <section class="space-y-3">
      <h2 class="text-xl font-bold">
        <span class="num mr-1.5">03</span>How a round works
      </h2>

      <ol class="relative">
        <li
          v-for="(step, i) in steps"
          :key="i"
          class="relative flex gap-3 pb-4 last:pb-0"
        >
          <div
            v-if="i < steps.length - 1"
            class="absolute top-9 bottom-0 left-4.5 w-px bg-(--ui-border-accented)"
            aria-hidden="true"
          />

          <span
            class="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/15 text-primary"
          >
            <UIcon :name="step.icon" class="size-4.5" />
          </span>

          <div class="pt-1.5">
            <div class="font-semibold">
              <span class="num mr-1 text-sm">{{
                String(i + 1).padStart(2, "0")
              }}</span>
              {{ step.title }}
            </div>

            <p class="text-sm text-muted"><NumText :text="step.text" /></p>
          </div>
        </li>
      </ol>

      <UAlert
        icon="i-lucide-triangle-alert"
        color="warning"
        variant="subtle"
        title="This is where the casino's edge comes from"
        description="Because you play before the dealer, if you bust you lose even when the dealer would have busted too."
      />
    </section>

    <!-- 4 -->
    <section class="space-y-3">
      <h2 class="text-xl font-bold">
        <span class="num mr-1.5">04</span>Hard, soft and pairs
      </h2>

      <p>
        The trainer labels your hand in one of three ways, and each kind is
        played differently.
      </p>

      <div class="grid gap-3 sm:grid-cols-3">
        <div
          v-for="item in handTypes"
          :key="item.title"
          class="space-y-2 rounded-2xl bg-elevated p-3"
        >
          <div class="font-semibold">{{ item.title }}</div>

          <div class="flex items-center gap-1.5">
            <PlayingCard
              v-for="(card, j) in item.cards"
              :key="j"
              :card="card"
              small
            />

            <span
              class="ml-1 rounded-full bg-emerald-700 px-2 py-0.5 text-xs font-semibold text-white"
            >
              {{ item.label }}
            </span>
          </div>

          <p class="text-sm"><NumText :text="item.text" /></p>
        </div>
      </div>
    </section>

    <!-- 5 -->
    <section class="space-y-3">
      <h2 class="text-xl font-bold">
        <span class="num mr-1.5">05</span>Your choices
      </h2>

      <ul class="space-y-3">
        <li v-for="action in actions" :key="action" class="flex gap-3">
          <span
            class="flex h-fit w-28 shrink-0 items-center gap-1.5 rounded-md px-2 py-1 text-sm font-bold"
            :class="ACTION_META[action].color"
          >
            <UIcon :name="ACTION_META[action].icon" class="size-4 shrink-0" />
            {{ ACTION_META[action].label }}
          </span>

          <span><NumText :text="ACTION_HELP[action].long" /></span>
        </li>
      </ul>
    </section>

    <!-- 6 -->
    <section class="space-y-3">
      <h2 class="text-xl font-bold">
        <span class="num mr-1.5">06</span>The secret: look at the dealer's card
      </h2>

      <p>
        Your decision depends on two things: your total <em>and</em> the
        dealer's upcard. The dealer must keep hitting until they reach
        <span class="num-inline">17</span>, so their upcard tells you how likely
        they are to bust.
      </p>

      <p class="text-sm text-muted">
        How often the dealer busts, roughly, by the card they show:
      </p>

      <div class="grid grid-cols-5 gap-1.5 text-center sm:grid-cols-10">
        <div
          v-for="up in DEALER_UPCARDS"
          :key="up"
          class="rounded-lg py-1.5"
          :class="
            up <= 6
              ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
              : 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
          "
        >
          <div class="text-lg font-bold">{{ upcardLabel(up) }}</div>

          <div class="text-xs font-semibold tabular-nums">
            {{ DEALER_BUST[up] }}%
          </div>
        </div>
      </div>

      <ul class="list-inside list-disc space-y-2">
        <li>
          <strong
            >Dealer shows <span class="num-inline">2-6</span>: weak.</strong
          >
          They bust often. Play it safe and let them bust, and double your bet
          when you have a good chance.
        </li>

        <li>
          <strong
            >Dealer shows <span class="num-inline">7</span>-Ace: strong.</strong
          >
          Assume the hidden card is a <span class="num-inline">10</span>. With a
          <span class="num-inline">7</span> showing, expect
          <span class="num-inline">17</span>. With a
          <span class="num-inline">10</span> showing, expect
          <span class="num-inline">20</span>. A low total like
          <span class="num-inline">13</span> won't win, so you have to hit.
        </li>
      </ul>
    </section>

    <!-- 7 -->
    <section class="space-y-3">
      <h2 class="text-xl font-bold">
        <span class="num mr-1.5">07</span>Why is there one "correct" play?
      </h2>

      <p>
        For every combination of your hand and the dealer's card, computers have
        played out millions of hands to find the option that wins the most (or
        loses the least) in the long run. That table of best plays is called
        <strong>basic strategy</strong>, and it's what the
        <NuxtLink to="/chart" class="text-primary underline">Chart</NuxtLink>
        shows.
      </p>

      <div class="grid gap-3 sm:grid-cols-2">
        <div class="flex gap-3 rounded-2xl bg-elevated p-3">
          <UIcon
            name="i-lucide-dices"
            class="mt-0.5 size-5 shrink-0 text-muted"
          />

          <div>
            <div class="font-semibold">One hand</div>

            <p class="text-sm text-muted">
              The correct play can still lose. Luck decides any single hand.
            </p>
          </div>
        </div>

        <div class="flex gap-3 rounded-2xl bg-primary/10 p-3">
          <UIcon
            name="i-lucide-trending-up"
            class="mt-0.5 size-5 shrink-0 text-primary"
          />

          <div>
            <div class="font-semibold">Thousands of hands</div>

            <p class="text-sm text-muted">
              The correct play does best on average. Don't let one bad result
              make you doubt it.
            </p>
          </div>
        </div>
      </div>

      <div class="flex gap-3 rounded-2xl border border-default p-3">
        <UIcon
          name="i-lucide-users"
          class="mt-0.5 size-5 shrink-0 text-muted"
        />

        <div class="space-y-1">
          <div class="font-semibold">
            <UBadge
              label="Myth"
              color="warning"
              variant="subtle"
              size="sm"
              class="mr-1.5 align-middle"
            />
            "Bad players at the table cost me money."
          </div>

          <p class="text-sm text-muted">
            You only play against the dealer, so the strategy is the same
            whether you're alone or the table is full. When someone makes an odd
            play, the card they take was just as likely to help the dealer as
            hurt them. You notice when it goes against you and forget when it
            helps. Over many hands it evens out.
          </p>
        </div>
      </div>
    </section>

    <!-- 8 -->
    <section class="space-y-3">
      <h2 class="text-xl font-bold">
        <span class="num mr-1.5">08</span>Ten rules that cover most of it
      </h2>

      <ol class="grid gap-2 sm:grid-cols-2">
        <li
          v-for="(rule, i) in rulesOfThumb"
          :key="i"
          class="flex items-start gap-3 rounded-2xl bg-elevated p-3"
        >
          <span
            class="num flex size-6 shrink-0 items-center justify-center rounded-full bg-primary text-xs font-bold text-inverted!"
          >
            {{ i + 1 }}
          </span>

          <span class="text-sm"><NumText :text="rule" /></span>
        </li>
      </ol>
    </section>

    <!-- 9 -->
    <section class="space-y-3">
      <h2 class="text-xl font-bold">
        <span class="num mr-1.5">09</span>Words you'll see
      </h2>

      <dl class="grid gap-2 sm:grid-cols-2">
        <div
          v-for="item in glossary"
          :key="item.term"
          class="space-y-1 rounded-2xl bg-elevated p-3"
        >
          <dt class="font-semibold">{{ item.term }}</dt>

          <dd class="text-sm text-muted"><NumText :text="item.text" /></dd>
        </div>
      </dl>
    </section>

    <!-- 10 -->
    <section class="space-y-3">
      <h2 class="text-xl font-bold">
        <span class="num mr-1.5">10</span>How to use this trainer
      </h2>

      <ol class="grid gap-2 sm:grid-cols-2">
        <li
          v-for="(step, i) in trainerSteps"
          :key="i"
          class="flex gap-3 rounded-2xl bg-elevated p-3"
        >
          <span
            class="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/15 text-primary"
          >
            <UIcon :name="step.icon" class="size-4.5" />
          </span>

          <div>
            <div class="font-semibold">
              <span class="num mr-1 text-sm">{{
                String(i + 1).padStart(2, "0")
              }}</span>
              {{ step.title }}
            </div>

            <p class="text-sm text-muted"><NumText :text="step.text" /></p>
          </div>
        </li>
      </ol>

      <UButton
        to="/"
        size="lg"
        icon="i-lucide-play"
        label="Start practising"
        class="mt-2"
      />
    </section>
  </article>
</template>
