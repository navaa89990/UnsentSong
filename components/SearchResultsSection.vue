<script setup lang="ts">
import type { MessageModalItem, SongMessage } from '~/types/message'

defineProps<{
  query: string
  messages: SongMessage[]
  isLoading: boolean
  isLoadingMore: boolean
  hasMore: boolean
  errorMessage?: string | null
  loadMoreError?: string | null
}>()

const emit = defineEmits<{
  close: []
  loadMore: []
  retry: []
}>()

const failedCoverUrls = reactive<Record<string, boolean>>({})
const hasOpenedModal = ref(false)
const selectedMessage = ref<MessageModalItem | null>(null)

const hasValidCover = (url?: string | null) =>
  Boolean(url) && !failedCoverUrls[url!]

const markCoverFailed = (url?: string | null) => {
  if (url) {
    failedCoverUrls[url] = true
  }
}

const openMessageModal = (msg: SongMessage) => {
  hasOpenedModal.value = true
  selectedMessage.value = {
    id: msg.id,
    recipient: msg.recipient_name,
    sender: msg.sender_name || 'Anonim',
    message: msg.message,
    songTitle: msg.song_title,
    artistName: msg.artist_name,
    albumCoverUrl: msg.album_cover_url || '',
    previewAudioUrl: msg.preview_audio_url || null,
    trackId: msg.track_id || msg.id,
    timeAgo: formatTimeAgo(msg.created_at),
    isFromDatabase: true,
  }
}

const closeModal = () => {
  selectedMessage.value = null
}
</script>

<template>
  <section
    id="search-results"
    aria-labelledby="search-results-heading"
    class="mt-10 w-full sm:mt-12"
  >
    <!-- Header Area Hasil Pencarian -->
    <div class="mb-5 flex flex-col gap-3 border-b border-warm-border/80 pb-4 sm:mb-6 sm:flex-row sm:items-center sm:justify-between">
      <div class="min-w-0">
        <h2
          id="search-results-heading"
          class="break-words text-lg font-bold tracking-tight text-warm-text sm:text-xl"
        >
          Hasil pencarian untuk
          <span class="text-warm-accent">"{{ query }}"</span>
        </h2>
        <p
          v-if="!isLoading && !errorMessage && messages.length > 0"
          class="mt-0.5 text-xs text-warm-muted sm:text-sm"
        >
          Menampilkan {{ messages.length }} pesan{{ hasMore ? '+' : '' }} — ketuk kartu untuk membaca penuh &amp; memutar lagu.
        </p>
      </div>

      <button
        type="button"
        class="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 self-start rounded-full border border-warm-border bg-warm-card px-4 py-2 text-xs font-semibold text-warm-text shadow-warm-soft transition-colors hover:border-warm-accent/50 hover:bg-warm-surface hover:text-warm-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-warm-accent sm:self-auto sm:text-sm"
        @click="emit('close')"
      >
        <Icon name="solar:close-circle-linear" class="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>Tutup Pencarian</span>
      </button>
    </div>

    <!-- State: Loading Awal (Spinner Ringan + Skeleton Grid) -->
    <div
      v-if="isLoading"
      aria-live="polite"
      aria-busy="true"
      class="space-y-5"
    >
      <div class="flex items-center justify-center gap-2 text-xs font-medium text-warm-muted sm:text-sm">
        <Icon
          name="solar:refresh-linear"
          class="h-4 w-4 shrink-0 animate-spin text-warm-accent"
          aria-hidden="true"
        />
        <span>Mencari pesan untuk "{{ query }}"...</span>
      </div>

      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
        <div
          v-for="n in 3"
          :key="n"
          class="animate-pulse rounded-2xl border border-warm-border bg-warm-card p-4 shadow-warm-card sm:p-5"
        >
          <div class="border-b border-warm-border/70 pb-2.5">
            <div class="h-6 w-32 rounded-lg bg-warm-border/70" />
          </div>
          <div class="my-4 space-y-2.5">
            <div class="h-5 w-full rounded bg-warm-border/60" />
            <div class="h-5 w-5/6 rounded bg-warm-border/60" />
            <div class="h-5 w-2/3 rounded bg-warm-border/50" />
          </div>
          <div class="flex items-center gap-3 rounded-xl border border-warm-border/80 bg-warm-surface p-2.5">
            <div class="h-10 w-10 shrink-0 rounded-lg bg-warm-border/70" />
            <div class="min-w-0 flex-1 space-y-1.5">
              <div class="h-3.5 w-3/5 rounded bg-warm-border/70" />
              <div class="h-3 w-2/5 rounded bg-warm-border/50" />
            </div>
            <div class="h-7 w-7 shrink-0 rounded-full bg-warm-border/60" />
          </div>
          <div class="mt-3.5 flex items-center justify-between border-t border-warm-border/70 pt-2.5">
            <div class="h-4 w-24 rounded bg-warm-border/60" />
            <div class="h-3 w-14 rounded bg-warm-border/50" />
          </div>
        </div>
      </div>
    </div>

    <!-- State: Error Fetch Awal -->
    <div
      v-else-if="errorMessage"
      role="alert"
      class="mx-auto max-w-md rounded-2xl border border-red-200 bg-warm-card p-6 text-center shadow-warm-soft sm:p-8"
    >
      <div
        class="mx-auto mb-3.5 inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-red-200 bg-red-50 text-red-600"
        aria-hidden="true"
      >
        <Icon name="solar:danger-circle-bold-duotone" class="h-6 w-6 shrink-0" />
      </div>
      <h3 class="text-base font-bold text-warm-text sm:text-lg">
        Gagal Memuat Pencarian
      </h3>
      <p class="mt-1.5 text-sm leading-relaxed text-warm-muted">
        {{ errorMessage }}
      </p>
      <div class="mt-5 flex justify-center">
        <button
          type="button"
          class="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-warm-accent px-5 py-2.5 text-sm font-semibold text-warm-card shadow-warm-soft transition-colors hover:bg-warm-accent-hover"
          @click="emit('retry')"
        >
          <Icon name="solar:refresh-linear" class="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Coba Lagi</span>
        </button>
      </div>
    </div>

    <!-- State: Kosong (0 Hasil) -->
    <div
      v-else-if="messages.length === 0"
      class="mx-auto max-w-md rounded-2xl border border-warm-border bg-warm-card p-6 text-center shadow-warm-soft sm:p-8"
    >
      <div
        class="mx-auto mb-3.5 inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-warm-border bg-warm-surface text-warm-accent"
        aria-hidden="true"
      >
        <Icon name="solar:letter-bold-duotone" class="h-6 w-6 shrink-0" />
      </div>
      <h3 class="break-words text-base font-bold leading-snug text-warm-text sm:text-lg">
        Belum ada pesan untuk "{{ query }}". Jadilah yang pertama!
      </h3>
      <p class="mt-2 text-sm leading-relaxed text-warm-muted">
        Titipkan catatan singkat dan lagu favoritmu untuknya sekarang.
      </p>
      <div class="mt-5 flex justify-center">
        <NuxtLink
          to="/kirim"
          class="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-warm-accent px-6 py-2.5 text-sm font-semibold text-warm-card shadow-warm-soft transition-colors hover:bg-warm-accent-hover sm:w-auto"
        >
          <Icon name="solar:plain-bold-duotone" class="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Kirim Pesan &amp; Lagu</span>
        </NuxtLink>
      </div>
    </div>

    <!-- State: Daftar Kartu Hasil Pencarian -->
    <div v-else>
      <div class="grid grid-cols-1 gap-4 sm:grid-cols-2 sm:gap-5 lg:grid-cols-3">
        <article
          v-for="item in messages"
          :key="item.id"
          role="button"
          tabindex="0"
          :aria-label="`Baca pesan lengkap untuk ${item.recipient_name} dengan lagu ${item.song_title}`"
          class="flex h-full w-full cursor-pointer flex-col justify-between rounded-2xl border border-warm-border bg-warm-card p-4 text-left shadow-warm-card transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-1 hover:border-warm-accent/50 hover:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-warm-accent focus-visible:ring-offset-2 focus-visible:ring-offset-warm-bg sm:p-5"
          @click="openMessageModal(item)"
          @keydown.enter.prevent="openMessageModal(item)"
          @keydown.space.prevent="openMessageModal(item)"
        >
          <header class="border-b border-warm-border/70 pb-2">
            <p class="truncate font-script text-2xl leading-snug text-warm-text">
              To: {{ item.recipient_name }}
            </p>
          </header>

          <!-- Cuplikan Pesan dengan Efek Fade Halus -->
          <div class="relative my-3.5 h-[100px] max-h-[100px] overflow-hidden">
            <p class="whitespace-pre-wrap break-words font-message text-[1.55rem] leading-snug text-warm-text [overflow-wrap:anywhere] sm:text-[1.7rem] sm:leading-snug">
              {{ item.message }}
            </p>
            <div
              class="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-warm-card via-warm-card/85 to-transparent"
              aria-hidden="true"
            />
          </div>

          <div>
            <!-- Music Box -->
            <div class="flex items-center gap-3 rounded-xl border border-warm-border/80 bg-warm-surface p-2.5">
              <div
                class="relative inline-flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-warm-border bg-warm-card text-warm-accent"
              >
                <img
                  v-if="hasValidCover(item.album_cover_url)"
                  :src="item.album_cover_url"
                  :alt="`Cover album ${item.song_title}`"
                  width="40"
                  height="40"
                  loading="lazy"
                  decoding="async"
                  class="h-10 w-10 rounded-lg object-cover"
                  @error="markCoverFailed(item.album_cover_url)"
                >
                <Icon
                  v-else
                  name="solar:vinyl-record-bold-duotone"
                  class="h-5 w-5 shrink-0"
                  aria-hidden="true"
                />
              </div>

              <div class="min-w-0 flex-1">
                <p class="truncate text-xs font-semibold text-warm-text sm:text-sm">
                  {{ item.song_title }}
                </p>
                <p class="truncate text-[11px] text-warm-muted">
                  {{ item.artist_name }}
                </p>
              </div>

              <span
                class="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-warm-accent/15 text-warm-accent"
                aria-hidden="true"
              >
                <Icon name="solar:play-bold" class="h-3 w-3 shrink-0 translate-x-[0.5px]" />
              </span>
            </div>

            <footer class="mt-3.5 flex items-baseline justify-between gap-2 border-t border-warm-border/70 pt-2.5">
              <p class="truncate font-script text-lg leading-snug text-warm-text">
                From: {{ item.sender_name || 'Anonim' }}
              </p>
              <span class="shrink-0 text-[11px] text-warm-muted">
                {{ formatTimeAgo(item.created_at) }}
              </span>
            </footer>
          </div>
        </article>
      </div>

      <!-- Error Saat Load More -->
      <p
        v-if="loadMoreError"
        role="alert"
        class="mt-4 flex items-center justify-center gap-1.5 text-center text-xs font-medium text-red-600"
      >
        <Icon name="solar:danger-circle-bold-duotone" class="h-4 w-4 shrink-0" aria-hidden="true" />
        <span>{{ loadMoreError }}</span>
      </p>

      <!-- Pagination: Muat Lebih Banyak -->
      <div v-if="hasMore" class="mt-6 flex justify-center sm:mt-8">
        <button
          type="button"
          :disabled="isLoadingMore"
          class="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-warm-border bg-warm-card px-6 py-2.5 text-sm font-semibold text-warm-text shadow-warm-soft transition-colors hover:border-warm-accent/50 hover:bg-warm-surface hover:text-warm-accent disabled:cursor-not-allowed disabled:opacity-70 focus:outline-none focus-visible:ring-2 focus-visible:ring-warm-accent sm:w-auto"
          @click="emit('loadMore')"
        >
          <Icon
            v-if="isLoadingMore"
            name="solar:refresh-linear"
            class="h-4 w-4 shrink-0 animate-spin text-warm-accent"
            aria-hidden="true"
          />
          <span>{{ isLoadingMore ? 'Memuat...' : 'Muat Lebih Banyak' }}</span>
        </button>
      </div>
    </div>

    <!-- Modal Pop-up Kartu Pesan Penuh (Lazy-loaded saat pertama kali diklik) -->
    <LazyMessageDetailModal
      v-if="hasOpenedModal"
      :message="selectedMessage"
      @close="closeModal"
    />
  </section>
</template>
