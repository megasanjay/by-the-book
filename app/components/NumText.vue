<script setup lang="ts">
/**
 * Renders plain text with every number in it (21, 12-16, $10, 0.5%) wrapped
 * in a `.num-inline` span so it stands out from the surrounding words.
 * Plurals like 4s count as numbers; digits inside words, like H17, do not.
 */
const props = defineProps<{ text: string }>();

const NUMBER = /(?<![\w$])(\$?\d+(?:\.\d+)?%?(?:\s?[-–]\s?\d+%?)?s?)(?!\w)/;

const parts = computed(() =>
  props.text
    .split(new RegExp(NUMBER.source, "g"))
    .map((value, i) => ({ value, isNumber: i % 2 === 1 })),
);
</script>

<template>
  <template v-for="(part, i) in parts" :key="i">
    <span v-if="part.isNumber" class="num-inline">{{ part.value }}</span>
    <template v-else>{{ part.value }}</template>
  </template>
</template>
