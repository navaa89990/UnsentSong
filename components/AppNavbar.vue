<template>
  <header class="sticky top-0 z-30 border-b border-warm-border/80 bg-warm-bg/90 backdrop-blur-md">
    <div class="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6 sm:py-3">
      <NuxtLink
        to="/"
        class="inline-flex min-h-[44px] shrink-0 items-center text-warm-text transition-opacity hover:opacity-80"
      >
        <span class="block font-script text-[1.65rem] leading-none tracking-wide text-warm-text translate-y-[-2px] sm:text-[1.75rem]">
          UnsentSong
        </span>
      </NuxtLink>

      <NuxtLink
        to="/support"
        active-class="border-warm-accent/60 bg-warm-surface text-warm-accent"
        class="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-full border border-warm-border bg-warm-card px-3.5 text-xs font-semibold leading-none text-warm-text shadow-warm-soft transition-colors hover:border-warm-accent/50 hover:bg-warm-surface hover:text-warm-accent sm:px-4 sm:text-sm"
      >
        <Icon
          name="solar:cup-hot-bold-duotone"
          class="h-4 w-4 shrink-0 text-warm-accent"
          aria-hidden="true"
        />
        <span class="leading-none">Support Dev</span>
      </NuxtLink>
    </div>
  </header>
</template>
