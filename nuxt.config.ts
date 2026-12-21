// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: "2025-01-16",

  // Fully static, client-only app: progress lives in localStorage.
  ssr: false,

  modules: ["@nuxt/ui", "@vite-pwa/nuxt"],

  nitro: { preset: "static" },

  css: ["~/assets/css/main.css"],

  // Dark mode only. A fresh storage key ignores any "light" saved by the old toggle.
  colorMode: {
    preference: "dark",
    fallback: "dark",
    storageKey: "by-the-book-color-mode-dark",
  },

  devtools: { enabled: true },

  app: {
    head: {
      meta: [
        { name: "theme-color", content: "#0f6b45" },
        { name: "apple-mobile-web-app-capable", content: "yes" },
        {
          name: "apple-mobile-web-app-status-bar-style",
          content: "black-translucent",
        },
      ],
    },
  },

  // Bundle every icon so the app works offline (no Iconify API calls).
  icon: {
    provider: "none",
    clientBundle: {
      scan: true,
      // Icons used internally by Nuxt UI components.
      icons: [
        "lucide:x",
        "lucide:check",
        "lucide:chevron-down",
        // Action icons, defined in app/utils/strategy.ts (not scanned).
        "lucide:plus",
        "lucide:hand",
        "lucide:coins",
        "lucide:split",
        "lucide:flag",
      ],
    },
  },

  pwa: {
    registerType: "autoUpdate",
    pwaAssets: { config: true },
    manifest: {
      name: "By the Book: Blackjack Strategy Trainer",
      short_name: "By the Book",
      description: "Drill blackjack basic strategy until it's automatic.",
      theme_color: "#0f6b45",
      background_color: "#08432b",
      display: "standalone",
      orientation: "portrait",
      start_url: "/",
    },
    generateSW: {
      navigateFallback: "/",
      globPatterns: ["**/*.{js,css,html,svg,png,ico,woff,woff2}"],
    },
    client: {
      installPrompt: true,
    },
    devOptions: {
      enabled: false,
      type: "module",
    },
  },
});
