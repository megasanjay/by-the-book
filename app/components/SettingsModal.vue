<script setup lang="ts">
const { rules, prefs, resetProgress } = useTrainer();
const toast = useToast();

const open = ref(false);
const confirmingReset = ref(false);

function reset() {
  resetProgress();
  confirmingReset.value = false;
  toast.add({ title: "Progress reset", icon: "i-lucide-rotate-ccw" });
}
</script>

<template>
  <UModal v-model:open="open" title="Settings">
    <UButton
      icon="i-lucide-settings"
      color="neutral"
      variant="ghost"
      aria-label="Settings"
    />

    <template #body>
      <div class="space-y-6">
        <section class="space-y-3">
          <h3 class="text-xs font-semibold tracking-wide text-muted uppercase">
            Table rules
          </h3>

          <p class="text-sm text-muted">
            These change a few answers. If you're not sure, leave the defaults:
            they match most casinos. They're usually printed on the table.
          </p>

          <USwitch
            v-model="rules.hitSoft17"
            label="Dealer hits soft 17 (H17)"
            description="Whether the dealer takes another card on a 17 that includes an Ace counted as 11 (like A + 6). Off means the dealer stands on every 17 (S17)."
          />

          <USwitch
            v-model="rules.das"
            label="Double after split (DAS)"
            description="Whether you may double one of your new hands after splitting a pair. Changes when you split 2s, 3s, 4s and 6s."
          />

          <USwitch
            v-model="rules.surrender"
            label="Late surrender"
            description="Whether you may give up a bad hand for half your bet. Adds a Surrender button."
          />
        </section>

        <section class="space-y-3">
          <h3 class="text-xs font-semibold tracking-wide text-muted uppercase">
            Gameplay
          </h3>

          <USwitch
            v-model="prefs.explainAll"
            label="Explain every hand"
            description="Show why after every answer, not only after mistakes. Recommended while learning."
          />

          <USwitch
            v-model="prefs.showTotal"
            label="Show hand total"
            description="Turn off to practise adding up the cards yourself."
          />

          <USwitch
            v-model="prefs.autoAdvance"
            label="Auto-deal after a correct answer"
            description="Only applies when 'Explain every hand' is off."
          />
        </section>

        <section class="space-y-3">
          <h3 class="text-xs font-semibold tracking-wide text-muted uppercase">
            Progress
          </h3>

          <div v-if="!confirmingReset">
            <UButton
              color="error"
              variant="soft"
              icon="i-lucide-rotate-ccw"
              label="Reset all progress"
              @click="confirmingReset = true"
            />
          </div>

          <div v-else class="flex flex-wrap items-center gap-2">
            <span class="text-sm">Clear your progress and quiz results?</span>

            <UButton color="error" label="Yes, reset" @click="reset" />

            <UButton
              color="neutral"
              variant="ghost"
              label="Cancel"
              @click="confirmingReset = false"
            />
          </div>
        </section>
      </div>
    </template>
  </UModal>
</template>
