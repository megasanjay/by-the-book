<script setup lang="ts">
const route = useRoute();
const { $pwa } = useNuxtApp();

const nav = computed(() => [
  { label: "Train", to: "/", icon: "i-lucide-gamepad-2" },
  { label: "Chart", to: "/chart", icon: "i-lucide-table" },
  { label: "How to play", to: "/how-to-play", icon: "i-lucide-book-open" },
]);
</script>

<template>
  <div class="flex min-h-dvh flex-col">
    <header
      class="sticky top-0 z-20 border-b border-default bg-default/80 pt-[env(safe-area-inset-top)] backdrop-blur"
    >
      <div
        class="mx-auto flex h-14 max-w-3xl items-center justify-between gap-2 px-3"
      >
        <NuxtLink
          to="/"
          class="flex shrink-0 items-center gap-2 font-bold"
          aria-label="By the Book home"
        >
          <span
            class="grid size-8 place-items-center rounded-lg bg-emerald-700 text-lg text-white"
          >
            ♠
          </span>

          <span class="hidden sm:inline">By the Book</span>
        </NuxtLink>

        <nav class="flex min-w-0 items-center gap-1">
          <UButton
            v-for="item in nav"
            :key="item.to"
            :to="item.to"
            :icon="item.icon"
            :label="item.label"
            :aria-label="item.label"
            :ui="{ label: 'hidden sm:inline' }"
            :variant="route.path === item.to ? 'soft' : 'ghost'"
            :color="route.path === item.to ? 'primary' : 'neutral'"
          />
        </nav>

        <div class="flex shrink-0 items-center gap-1">
          <UButton
            v-if="$pwa?.showInstallPrompt && !$pwa?.isPWAInstalled"
            icon="i-lucide-download"
            color="neutral"
            variant="ghost"
            aria-label="Install app"
            @click="$pwa.install()"
          />

          <SettingsModal />
        </div>
      </div>
    </header>

    <main
      class="mx-auto w-full max-w-3xl flex-1 px-3 pt-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))]"
    >
      <slot />
    </main>
  </div>
</template>
