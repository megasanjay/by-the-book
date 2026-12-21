<script setup lang="ts">
import type { Card } from "~/utils/cards";

const props = defineProps<{ card: Card; small?: boolean }>();

const red = computed(() => isRed(props.card.suit));
</script>

<template>
  <div
    class="playing-card relative flex shrink-0 flex-col justify-between rounded-xl bg-white font-semibold shadow-lg ring-1 ring-black/10 select-none"
    :class="[
      small
        ? 'h-24 w-16 p-1.5 text-base'
        : 'h-28 w-20 p-1.5 text-lg sm:h-40 sm:w-28 sm:p-2 sm:text-xl',
      red ? 'text-red-600' : 'text-zinc-900',
    ]"
    :aria-label="`${card.rank} of ${card.suit}`"
    role="img"
  >
    <div class="leading-none">
      <div>{{ card.rank }}</div>

      <div :class="small ? 'text-sm' : 'text-lg'">{{ card.suit }}</div>
    </div>

    <div
      class="absolute inset-0 flex items-center justify-center"
      :class="small ? 'text-3xl' : 'text-4xl sm:text-5xl'"
    >
      {{ card.suit }}
    </div>

    <div class="rotate-180 self-end leading-none">
      <div>{{ card.rank }}</div>

      <div :class="small ? 'text-sm' : 'text-lg'">{{ card.suit }}</div>
    </div>
  </div>
</template>
