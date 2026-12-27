<script setup lang="ts">
import type { VoiceStatus } from "~/composables/useVoiceMode";

const props = defineProps<{
  status: VoiceStatus;
  heard: string;
  error: string;
  /** Learn mode only reads aloud. */
  readOnly: boolean;
}>();

const paused = defineModel<boolean>("paused", { required: true });
defineEmits<{ start: []; stop: [] }>();

const label = computed(() => {
  if (props.status === "speaking") return "Speaking…";
  if (props.status === "listening") return "Listening…";
  return "Paused";
});

const help = computed(() => {
  if (props.readOnly) return "Reads each hand and moves on by itself.";
  if (props.status === "paused") return "Say “resume” to carry on.";
  return "Say your play, or “hint”, “repeat”, “skip” or “pause”.";
});
</script>

<template>
  <div class="space-y-2">
    <UButton
      v-if="status === 'off'"
      size="sm"
      color="neutral"
      variant="subtle"
      icon="i-lucide-mic"
      :label="readOnly ? 'Read hands aloud' : 'Play by voice'"
      @click="$emit('start')"
    />

    <div
      v-else
      class="flex items-center gap-3 rounded-2xl border border-emerald-500/40 bg-emerald-500/10 p-3"
    >
      <UIcon
        v-if="status === 'listening'"
        name="i-lucide-mic"
        class="size-6 shrink-0 animate-pulse text-emerald-400"
      />
      <UIcon
        v-else-if="status === 'speaking'"
        name="i-lucide-volume-2"
        class="size-6 shrink-0 text-emerald-400"
      />
      <UIcon v-else name="i-lucide-pause" class="size-6 shrink-0 text-muted" />

      <div class="min-w-0 flex-1">
        <div class="truncate font-semibold">
          {{ label }}
          <span v-if="heard" class="font-normal text-muted">
            Heard “{{ heard }}”
          </span>
        </div>

        <p class="text-xs text-muted">{{ help }}</p>
      </div>

      <UButton
        color="neutral"
        variant="ghost"
        :icon="paused ? 'i-lucide-play' : 'i-lucide-pause'"
        :aria-label="paused ? 'Resume voice mode' : 'Pause voice mode'"
        @click="paused = !paused"
      />

      <UButton
        color="neutral"
        variant="ghost"
        icon="i-lucide-x"
        aria-label="Turn off voice mode"
        @click="$emit('stop')"
      />
    </div>

    <p v-if="error" role="alert" class="text-sm text-error">{{ error }}</p>
  </div>
</template>
