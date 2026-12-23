<script setup lang="ts">
const currentYear = new Date().getFullYear()
</script>

<template>
  <footer class="border-t border-warm-border/80 bg-warm-bg py-6 text-xs text-warm-muted">
    <div class="mx-auto flex max-w-5xl flex-col items-center justify-between gap-2.5 px-4 text-center sm:flex-row sm:px-6 sm:text-left">
      <p class="inline-flex items-center gap-2 leading-snug">
        <Icon
          name="solar:music-note-2-bold-duotone"
          class="h-4 w-4 shrink-0 text-warm-accent"
          aria-hidden="true"
        />
        <span>UnsentSong &bull; &copy; {{ currentYear }}</span>
      </p>
      <div class="flex flex-col items-center gap-1.5 sm:flex-row sm:gap-4">
        <p class="leading-relaxed">
          Kirim pesan singkat lewat potongan lagu favoritmu.
        </p>
        <NuxtLink
          to="/support"
          class="inline-flex min-h-[44px] items-center gap-1.5 font-medium text-warm-text transition-colors hover:text-warm-accent sm:min-h-0"
        >
          <Icon
            name="solar:cup-hot-bold-duotone"
            class="h-3.5 w-3.5 shrink-0 text-warm-accent"
            aria-hidden="true"
          />
          <span>Support Dev</span>
        </NuxtLink>
      </div>
    </div>
  </footer>
</template>
