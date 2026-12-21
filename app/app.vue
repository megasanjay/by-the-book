<script setup lang="ts">
useHead({
  htmlAttrs: { lang: "en" },
  meta: [
    {
      name: "viewport",
      content: "width=device-width, initial-scale=1, viewport-fit=cover",
    },
    {
      name: "description",
      content: "Drill blackjack basic strategy until it's automatic.",
    },
  ],
});

useSeoMeta({
  titleTemplate: (title) => (title ? `${title} · By the Book` : "By the Book"),
});
</script>

<template>
  <UApp>
    <NuxtPwaManifest />

    <NuxtPwaAssets />

    <NuxtLayout>
      <NuxtPage />
    </NuxtLayout>
  </UApp>
</template>
