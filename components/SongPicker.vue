<script setup lang="ts">
import type { ITunesSearchResponse, SelectedSong } from '~/types/song'
import {
  ITUNES_RATE_LIMIT_MESSAGE,
  ItunesRateLimitError,
  getCachedItunesSearch,
  isItunesRateLimitError,
  setCachedItunesSearch,
} from '~/utils/itunesSearchCache'

const SEARCH_DEBOUNCE_MS = 450

const selectedSong = defineModel<SelectedSong | null>({ default: null })

defineProps<{
  error?: string
}>()

const { toggle, stop, isTrackPlaying, isTrackLoading, audioError } = useAudioPlayer()

const searchQuery = ref('')
const searchInputRef = ref<HTMLInputElement | null>(null)
const results = ref<SelectedSong[]>([])
const isSearching = ref(false)
const hasSearched = ref(false)
const fetchError = ref<string | null>(null)
const isRateLimited = ref(false)
const failedCovers = ref<Record<string, boolean>>({})

let debounceTimer: ReturnType<typeof setTimeout> | null = null
let activeAbortController: AbortController | null = null

const upgradeArtworkUrl = (url?: string) => {
  if (!url) return ''
  return url.replace(/100x100bb/gi, '300x300bb')
}

const searchSongs = async (query: string) => {
  const trimmed = query.trim()

  if (activeAbortController) {
    activeAbortController.abort()
    activeAbortController = null
  }

  if (trimmed.length < 2) {
    results.value = []
    hasSearched.value = false
    fetchError.value = null
    isRateLimited.value = false
    isSearching.value = false
    return
  }

  const cachedResults = getCachedItunesSearch(trimmed)
  if (cachedResults !== null) {
    results.value = cachedResults
    hasSearched.value = true
    fetchError.value = null
    isRateLimited.value = false
    isSearching.value = false
    return
  }

  const controller = new AbortController()
  activeAbortController = controller
  isSearching.value = true
  fetchError.value = null
  isRateLimited.value = false

  try {
    const endpoint = `https://itunes.apple.com/search?term=${encodeURIComponent(trimmed)}&entity=song&limit=5&country=ID`
    const response = await fetch(endpoint, { signal: controller.signal })

    if (response.status === 429) {
      throw new ItunesRateLimitError()
    }

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`)
    }

    const data: ITunesSearchResponse = await response.json()

    if (activeAbortController !== controller) return

    const mappedResults: SelectedSong[] = (data.results ?? [])
      .filter((item) => Boolean(item.trackName && item.artistName))
      .slice(0, 5)
      .map((item, idx) => ({
        trackId: String(item.trackId ?? `${item.trackName}-${item.artistName}-${idx}`),
        songTitle: item.trackName!.trim(),
        artistName: item.artistName!.trim(),
        albumCoverUrl: upgradeArtworkUrl(item.artworkUrl100 || item.artworkUrl60),
        previewAudioUrl: item.previewUrl || '',
      }))

    setCachedItunesSearch(trimmed, mappedResults)
    results.value = mappedResults
    hasSearched.value = true
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') return
    if (activeAbortController !== controller) return
    results.value = []
    hasSearched.value = true

    if (isItunesRateLimitError(err)) {
      isRateLimited.value = true
      fetchError.value = ITUNES_RATE_LIMIT_MESSAGE
    } else {
      isRateLimited.value = false
      fetchError.value = 'Gagal memuat hasil pencarian lagu. Coba lagi sebentar.'
    }
  } finally {
    if (activeAbortController === controller) {
      isSearching.value = false
    }
  }
}

watch(searchQuery, (newValue) => {
  if (debounceTimer) {
    clearTimeout(debounceTimer)
    debounceTimer = null
  }

  const trimmed = newValue.trim()
  if (trimmed.length < 2) {
    if (activeAbortController) {
      activeAbortController.abort()
      activeAbortController = null
    }
    results.value = []
    hasSearched.value = false
    fetchError.value = null
    isRateLimited.value = false
    isSearching.value = false
    return
  }

  // Jika query (case-insensitive & trimmed) sudah ada di cache memori, langsung tampilkan tanpa hit iTunes
  const cachedResults = getCachedItunesSearch(trimmed)
  if (cachedResults !== null) {
    if (activeAbortController) {
      activeAbortController.abort()
      activeAbortController = null
    }
    results.value = cachedResults
    hasSearched.value = true
    fetchError.value = null
    isRateLimited.value = false
    isSearching.value = false
    return
  }

  isSearching.value = true
  debounceTimer = setTimeout(() => {
    searchSongs(trimmed)
  }, SEARCH_DEBOUNCE_MS)
})

const handleSelectSong = (song: SelectedSong) => {
  // Jika audio lain sedang diputar dari daftar hasil, hentikan agar rapi
  if (!isTrackPlaying(song.trackId)) {
    stop()
  }
  selectedSong.value = song
}

const handleChangeSong = async () => {
  stop()
  selectedSong.value = null
  await nextTick()
  searchInputRef.value?.focus()
}

const handleClearSearch = () => {
  if (debounceTimer) {
    clearTimeout(debounceTimer)
    debounceTimer = null
  }
  if (activeAbortController) {
    activeAbortController.abort()
    activeAbortController = null
  }
  searchQuery.value = ''
  results.value = []
  hasSearched.value = false
  fetchError.value = null
  isRateLimited.value = false
  isSearching.value = false
  searchInputRef.value?.focus()
}

const handleRetrySearch = () => {
  if (debounceTimer) {
    clearTimeout(debounceTimer)
    debounceTimer = null
  }
  searchSongs(searchQuery.value)
}

const markCoverFailed = (trackId: string) => {
  failedCovers.value[trackId] = true
}

onUnmounted(() => {
  if (debounceTimer) clearTimeout(debounceTimer)
  if (activeAbortController) activeAbortController.abort()
})
</script>

<template>
  <div class="w-full">
    <div class="mb-2 flex items-center justify-between gap-2">
      <label for="song-search-input" class="text-sm font-semibold text-warm-text">
        Pilih Lagu <span class="text-warm-accent">*</span>
      </label>
      <span class="text-xs text-warm-muted">
        Preview 30 detik via iTunes
      </span>
    </div>

    <!-- State: Lagu Sudah Dipilih -->
    <div
      v-if="selectedSong"
      class="rounded-2xl border border-warm-accent/35 bg-warm-surface/90 p-3.5 shadow-warm-soft"
    >
      <div class="flex items-center gap-3">
        <div
          class="relative inline-flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-warm-border bg-warm-card text-warm-accent sm:h-14 sm:w-14"
        >
          <img
            v-if="selectedSong.albumCoverUrl && !failedCovers[selectedSong.trackId]"
            :src="selectedSong.albumCoverUrl"
            :alt="`Cover album ${selectedSong.songTitle}`"
            width="56"
            height="56"
            loading="lazy"
            decoding="async"
            class="h-full w-full object-cover"
            @error="markCoverFailed(selectedSong.trackId)"
          >
          <Icon
            v-else
            name="solar:vinyl-record-bold-duotone"
            class="h-6 w-6 shrink-0"
            aria-hidden="true"
          />
        </div>

        <div class="min-w-0 flex-1">
          <div class="mb-0.5 inline-flex items-center gap-1 text-[11px] font-semibold text-warm-accent">
            <Icon name="solar:check-circle-bold-duotone" class="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            <span>Lagu terpilih</span>
          </div>
          <p class="truncate text-sm font-semibold text-warm-text">
            {{ selectedSong.songTitle }}
          </p>
          <p class="truncate text-xs text-warm-muted">
            {{ selectedSong.artistName }}
          </p>
        </div>

        <button
          type="button"
          :disabled="!selectedSong.previewAudioUrl"
          :aria-label="
            !selectedSong.previewAudioUrl
              ? 'Pratinjau audio tidak tersedia'
              : isTrackPlaying(selectedSong.trackId)
                ? `Jeda pratinjau ${selectedSong.songTitle}`
                : `Putar pratinjau ${selectedSong.songTitle}`
          "
          :aria-pressed="isTrackPlaying(selectedSong.trackId)"
          class="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-warm-accent focus-visible:ring-offset-2 focus-visible:ring-offset-warm-surface"
          :class="
            selectedSong.previewAudioUrl
              ? isTrackPlaying(selectedSong.trackId)
                ? 'bg-warm-accent-hover text-warm-card'
                : 'bg-warm-accent text-warm-card hover:bg-warm-accent-hover'
              : 'cursor-not-allowed bg-warm-accent/25 text-warm-card/90'
          "
          @click="toggle(selectedSong.trackId, selectedSong.previewAudioUrl)"
        >
          <Icon
            v-if="isTrackLoading(selectedSong.trackId)"
            name="solar:refresh-linear"
            class="h-4 w-4 shrink-0 animate-spin"
            aria-hidden="true"
          />
          <Icon
            v-else-if="isTrackPlaying(selectedSong.trackId)"
            name="solar:pause-bold"
            class="h-4 w-4 shrink-0"
            aria-hidden="true"
          />
          <Icon
            v-else
            name="solar:play-bold"
            class="h-4 w-4 shrink-0 translate-x-[1px]"
            aria-hidden="true"
          />
        </button>
      </div>

      <div class="mt-3 flex items-center justify-between gap-3 border-t border-warm-border/75 pt-3">
        <p class="min-w-0 truncate text-xs text-warm-muted">
          <template v-if="isTrackPlaying(selectedSong.trackId)">
            Memutar pratinjau 30 detik...
          </template>
          <template v-else-if="selectedSong.previewAudioUrl">
            Ketuk tombol play untuk dengar cuplikan
          </template>
          <template v-else>
            Cuplikan audio tidak tersedia
          </template>
        </p>

        <button
          type="button"
          class="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-warm-border bg-warm-card px-3.5 text-xs font-semibold text-warm-text transition-colors hover:border-warm-accent/50 hover:text-warm-accent"
          @click="handleChangeSong"
        >
          <Icon name="solar:refresh-linear" class="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Ganti Lagu</span>
        </button>
      </div>
    </div>

    <!-- State: Pencarian Lagu -->
    <div v-else>
      <div class="relative flex items-center">
        <span
          class="pointer-events-none absolute left-3.5 inline-flex items-center justify-center text-warm-muted"
          aria-hidden="true"
        >
          <Icon
            v-if="isSearching"
            name="solar:refresh-linear"
            class="h-4 w-4 shrink-0 animate-spin text-warm-accent"
          />
          <Icon
            v-else
            name="solar:magnifer-linear"
            class="h-4 w-4 shrink-0"
          />
        </span>

        <input
          id="song-search-input"
          ref="searchInputRef"
          v-model="searchQuery"
          type="text"
          inputmode="search"
          autocomplete="off"
          placeholder="Cari judul lagu atau nama artis..."
          :aria-invalid="Boolean(error)"
          class="min-h-[44px] w-full rounded-xl border bg-warm-card py-2.5 pl-10 pr-11 text-base text-warm-text placeholder:text-warm-muted/75 transition-colors focus:border-warm-accent focus:outline-none sm:text-sm"
          :class="error ? 'border-red-400/80' : 'border-warm-border'"
        >

        <button
          v-if="searchQuery"
          type="button"
          aria-label="Hapus kata kunci pencarian"
          class="absolute right-1 inline-flex h-10 w-10 items-center justify-center rounded-lg text-warm-muted transition-colors hover:text-warm-text"
          @click="handleClearSearch"
        >
          <Icon name="solar:close-circle-linear" class="h-4 w-4 shrink-0" aria-hidden="true" />
        </button>
      </div>

      <!-- Helper text sebelum mengetik -->
      <p
        v-if="!isSearching && !hasSearched && searchQuery.trim().length < 2"
        class="mt-2 text-xs text-warm-muted"
      >
        Ketik minimal 2 huruf, contoh: <span class="font-medium text-warm-text">Hindia</span>, <span class="font-medium text-warm-text">Nadin Amizah</span>, atau <span class="font-medium text-warm-text">About You</span>.
      </p>

      <!-- State: Loading Skeleton -->
      <div v-if="isSearching && results.length === 0" class="mt-3 space-y-2" aria-live="polite">
        <div
          v-for="n in 3"
          :key="n"
          class="flex animate-pulse items-center gap-3 rounded-xl border border-warm-border/70 bg-warm-surface/50 p-2.5"
        >
          <div class="h-11 w-11 shrink-0 rounded-lg bg-warm-border/70" />
          <div class="min-w-0 flex-1 space-y-2">
            <div class="h-3.5 w-3/5 rounded bg-warm-border/70" />
            <div class="h-3 w-2/5 rounded bg-warm-border/50" />
          </div>
          <div class="h-11 w-11 shrink-0 rounded-full bg-warm-border/60" />
        </div>
      </div>

      <!-- State: Error Fetch / Rate Limit (429) -->
      <div
        v-else-if="fetchError"
        role="alert"
        class="mt-3 flex flex-col items-start justify-between gap-2.5 rounded-xl border p-3.5 text-xs sm:flex-row sm:items-center"
        :class="
          isRateLimited
            ? 'border-amber-200 bg-amber-50/80 text-amber-900'
            : 'border-red-200 bg-red-50/70 text-red-800'
        "
      >
        <div class="flex items-start gap-2">
          <Icon
            name="solar:danger-circle-bold-duotone"
            class="mt-0.5 h-4 w-4 shrink-0"
            :class="isRateLimited ? 'text-amber-600' : 'text-red-600'"
            aria-hidden="true"
          />
          <span>{{ fetchError }}</span>
        </div>
        <button
          type="button"
          class="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-lg border bg-white px-3 text-xs font-semibold transition-colors"
          :class="
            isRateLimited
              ? 'border-amber-200 text-amber-800 hover:bg-amber-50'
              : 'border-red-200 text-red-700 hover:bg-red-50'
          "
          @click="handleRetrySearch"
        >
          <Icon name="solar:refresh-linear" class="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>Coba Lagi</span>
        </button>
      </div>

      <!-- State: Tidak Ada Hasil -->
      <div
        v-else-if="hasSearched && !isSearching && results.length === 0"
        class="mt-3 rounded-xl border border-warm-border/80 bg-warm-surface/60 px-4 py-5 text-center"
      >
        <Icon
          name="solar:music-notes-bold-duotone"
          class="mx-auto h-6 w-6 text-warm-muted/70"
          aria-hidden="true"
        />
        <p class="mt-2 text-sm font-medium text-warm-text">
          Lagu tidak ditemukan
        </p>
        <p class="mt-0.5 text-xs text-warm-muted">
          Coba kata kunci lain atau periksa ejaan judul lagunya.
        </p>
      </div>

      <!-- State: Daftar Hasil Pencarian -->
      <div v-else-if="results.length > 0" class="mt-3 space-y-2">
        <p class="text-[11px] font-medium text-warm-muted">
          Ketuk lagu untuk memilih, atau tekan tombol putar untuk dengar cuplikan 30 detik.
        </p>

        <ul class="space-y-2" role="list">
          <li
            v-for="song in results"
            :key="song.trackId"
            class="flex items-center gap-2 rounded-xl border border-warm-border/80 bg-warm-card p-2 transition-colors hover:border-warm-accent/45 hover:bg-warm-surface/60 sm:gap-2.5 sm:p-2.5"
          >
            <!-- Area Klik Pilih Lagu -->
            <button
              type="button"
              class="flex min-h-[44px] min-w-0 flex-1 items-center gap-3 rounded-lg text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-warm-accent"
              @click="handleSelectSong(song)"
            >
              <div
                class="relative inline-flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-warm-border bg-warm-surface text-warm-accent"
              >
                <img
                  v-if="song.albumCoverUrl && !failedCovers[song.trackId]"
                  :src="song.albumCoverUrl"
                  :alt="`Cover album ${song.songTitle}`"
                  width="44"
                  height="44"
                  loading="lazy"
                  decoding="async"
                  class="h-full w-full object-cover"
                  @error="markCoverFailed(song.trackId)"
                >
                <Icon
                  v-else
                  name="solar:vinyl-record-bold-duotone"
                  class="h-5 w-5 shrink-0"
                  aria-hidden="true"
                />
              </div>

              <div class="min-w-0 flex-1">
                <p class="truncate text-sm font-semibold text-warm-text">
                  {{ song.songTitle }}
                </p>
                <p class="truncate text-xs text-warm-muted">
                  {{ song.artistName }}
                </p>
              </div>
            </button>

            <!-- Aksi Kanan: Play/Pause + Pill Pilih (di sm+) -->
            <div class="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                :disabled="!song.previewAudioUrl"
                :aria-label="
                  !song.previewAudioUrl
                    ? 'Pratinjau audio tidak tersedia'
                    : isTrackPlaying(song.trackId)
                      ? `Jeda pratinjau ${song.songTitle}`
                      : `Putar pratinjau ${song.songTitle}`
                "
                :aria-pressed="isTrackPlaying(song.trackId)"
                class="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-warm-accent"
                :class="
                  song.previewAudioUrl
                    ? isTrackPlaying(song.trackId)
                      ? 'border-warm-accent bg-warm-accent text-warm-card'
                      : 'border-warm-border bg-warm-surface text-warm-accent hover:border-warm-accent/50 hover:bg-warm-accent hover:text-warm-card'
                    : 'cursor-not-allowed border-warm-border/60 bg-warm-surface/50 text-warm-muted/50'
                "
                @click.stop="toggle(song.trackId, song.previewAudioUrl)"
              >
                <Icon
                  v-if="isTrackLoading(song.trackId)"
                  name="solar:refresh-linear"
                  class="h-4 w-4 shrink-0 animate-spin"
                  aria-hidden="true"
                />
                <Icon
                  v-else-if="isTrackPlaying(song.trackId)"
                  name="solar:pause-bold"
                  class="h-4 w-4 shrink-0"
                  aria-hidden="true"
                />
                <Icon
                  v-else
                  name="solar:play-bold"
                  class="h-4 w-4 shrink-0 translate-x-[1px]"
                  aria-hidden="true"
                />
              </button>

              <button
                type="button"
                class="hidden min-h-[44px] shrink-0 items-center justify-center rounded-lg border border-warm-accent/35 bg-warm-accent/10 px-3 text-xs font-semibold text-warm-accent transition-colors hover:bg-warm-accent hover:text-warm-card sm:inline-flex"
                @click="handleSelectSong(song)"
              >
                Pilih
              </button>
            </div>
          </li>
        </ul>
      </div>
    </div>

    <!-- Error Audio / Error Validasi Form -->
    <p v-if="audioError" class="mt-2 flex items-center gap-1.5 text-xs text-warm-accent" role="status">
      <Icon name="solar:danger-circle-bold-duotone" class="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{{ audioError }}</span>
    </p>
    <p v-if="error" class="mt-2 flex items-center gap-1.5 text-xs font-medium text-red-600" role="alert">
      <Icon name="solar:danger-circle-bold-duotone" class="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{{ error }}</span>
    </p>
  </div>
</template>
