<script setup lang="ts">
const searchQuery = defineModel<string>({ default: '' })

defineProps<{
  isSearching?: boolean
}>()

const emit = defineEmits<{
  search: [query: string]
  clear: []
}>()

const handleSearch = () => {
  const trimmed = searchQuery.value.trim()
  if (!trimmed) {
    searchQuery.value = ''
    emit('clear')
    return
  }
  emit('search', trimmed)
}

const handleClear = () => {
  searchQuery.value = ''
  emit('clear')
}
</script>

<template>
  <section class="mx-auto w-full max-w-2xl text-center">
    <h1 class="text-3xl font-bold leading-tight tracking-tight text-warm-text sm:text-4xl sm:leading-tight">
      Kirim pesan lewat
      <span class="px-0.5 font-script text-4xl font-normal leading-none text-warm-accent sm:text-5xl">
        sebuah lagu
      </span>
    </h1>

    <p class="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-warm-muted sm:text-base">
      Tulis catatan singkat untuk seseorang, pilih lagu yang pas, lalu bagikan tautannya.
    </p>

    <div class="mt-6 flex flex-col items-center justify-center gap-3 sm:flex-row">
      <NuxtLink
        to="/kirim"
        class="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-warm-accent px-6 py-3 text-sm font-semibold leading-none text-warm-card shadow-warm-soft transition-colors hover:bg-warm-accent-hover sm:w-auto"
      >
        <Icon name="solar:plain-bold-duotone" class="h-4 w-4 shrink-0" aria-hidden="true" />
        <span class="leading-none">Kirim Pesan &amp; Lagu</span>
      </NuxtLink>
    </div>

    <!-- Search Bar Terhubung ke GET /api/messages -->
    <form
      role="search"
      aria-label="Cari pesan berdasarkan nama penerima"
      class="mx-auto mt-7 w-full max-w-lg"
      @submit.prevent="handleSearch"
    >
      <label for="recipient-search" class="sr-only">Cari pesan berdasarkan nama penerima</label>
      <div
        class="flex w-full items-center gap-2 rounded-full border border-warm-border bg-warm-card py-1.5 pl-3.5 pr-1.5 shadow-warm-soft transition-colors focus-within:border-warm-accent focus-within:ring-2 focus-within:ring-warm-accent/15 sm:gap-2.5 sm:pl-4"
      >
        <span
          class="pointer-events-none inline-flex shrink-0 items-center justify-center text-warm-muted"
          aria-hidden="true"
        >
          <Icon name="solar:magnifer-linear" class="h-4 w-4 shrink-0" />
        </span>

        <input
          id="recipient-search"
          v-model="searchQuery"
          type="search"
          enterkeyhint="search"
          autocomplete="off"
          placeholder="Cari namamu..."
          class="w-full min-w-0 flex-1 bg-transparent py-2 text-sm text-warm-text placeholder:text-warm-muted/80 focus:outline-none sm:text-base [&::-webkit-search-cancel-button]:hidden [&::-webkit-search-decoration]:hidden"
        >

        <button
          v-if="searchQuery.length > 0"
          type="button"
          aria-label="Hapus pencarian"
          class="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-warm-muted transition-colors hover:bg-warm-surface hover:text-warm-text focus:outline-none focus-visible:ring-2 focus-visible:ring-warm-accent sm:h-9 sm:w-9"
          @click="handleClear"
        >
          <Icon name="solar:close-circle-linear" class="h-4 w-4 shrink-0 sm:h-5 sm:w-5" aria-hidden="true" />
        </button>

        <button
          type="submit"
          :disabled="isSearching"
          class="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-warm-accent px-4 py-2 text-sm font-semibold text-warm-card shadow-warm-soft transition-colors hover:bg-warm-accent-hover disabled:cursor-not-allowed disabled:opacity-75 focus:outline-none focus-visible:ring-2 focus-visible:ring-warm-accent focus-visible:ring-offset-1 sm:px-5 sm:py-2.5"
        >
          <Icon
            v-if="isSearching"
            name="solar:refresh-linear"
            class="h-4 w-4 shrink-0 animate-spin"
            aria-hidden="true"
          />
          <span>Cari</span>
        </button>
      </div>
    </form>
  </section>
</template>
