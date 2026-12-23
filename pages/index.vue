<script setup lang="ts">
import type { MessagesListResponse, SongMessage } from '~/types/message'
import { SAMPLE_HERO_MESSAGE } from '~/utils/dummyMessages'

const SEARCH_LIMIT = 12
const { stop: stopAudio } = useAudioPlayer()

// Muat pesan awal marquee di level halaman via useFetch agar payload SSR ter-hidrasi tanpa double fetching
const { data: marqueeResponse } = await useFetch<MessagesListResponse>('/api/messages', {
  key: 'home-marquee-messages',
  query: { page: 1, limit: 12 },
  deep: false,
  watch: false,
  default: () => ({
    data: [],
    pagination: { page: 1, limit: 12, hasMore: false },
  }),
})

const initialMarqueeMessages = computed<SongMessage[]>(
  () => marqueeResponse.value?.data ?? [],
)

const sampleCard = SAMPLE_HERO_MESSAGE

const searchQuery = ref('')
const activeSearchQuery = ref('')
const searchResults = ref<SongMessage[]>([])
const currentPage = ref(1)
const hasMoreResults = ref(false)
const isSearching = ref(false)
const isLoadingMore = ref(false)
const searchError = ref<string | null>(null)
const loadMoreError = ref<string | null>(null)

const isSearchActive = computed(() => activeSearchQuery.value.length > 0)

let searchRequestId = 0
let activeAbortController: AbortController | null = null

const abortActiveRequest = () => {
  if (activeAbortController) {
    activeAbortController.abort()
    activeAbortController = null
  }
}

const fetchSearchResults = async (query: string, page: number, append: boolean) => {
  if (!append) {
    abortActiveRequest()
  }

  const requestId = ++searchRequestId
  const controller = new AbortController()
  activeAbortController = controller

  if (append) {
    isLoadingMore.value = true
    loadMoreError.value = null
  } else {
    isSearching.value = true
    searchError.value = null
    loadMoreError.value = null
  }

  try {
    const response = await $fetch<MessagesListResponse>('/api/messages', {
      query: {
        q: query,
        page,
        limit: SEARCH_LIMIT,
      },
      signal: controller.signal,
    })

    if (requestId !== searchRequestId) return

    const incoming = response.data ?? []

    if (append) {
      const existingIds = new Set(searchResults.value.map((item) => item.id))
      const uniqueIncoming = incoming.filter((item) => !existingIds.has(item.id))
      searchResults.value = [...searchResults.value, ...uniqueIncoming]
    } else {
      searchResults.value = incoming
    }

    currentPage.value = response.pagination?.page ?? page
    hasMoreResults.value = Boolean(response.pagination?.hasMore)
  } catch {
    if (controller.signal.aborted || requestId !== searchRequestId) return

    const message = 'Terjadi kendala saat mencari pesan. Coba lagi sebentar.'
    if (append) {
      loadMoreError.value = message
    } else {
      searchResults.value = []
      hasMoreResults.value = false
      searchError.value = message
    }
  } finally {
    if (requestId === searchRequestId) {
      if (activeAbortController === controller) {
        activeAbortController = null
      }
      isSearching.value = false
      isLoadingMore.value = false
    }
  }
}

const handleClearSearch = () => {
  abortActiveRequest()
  searchRequestId++
  searchQuery.value = ''
  activeSearchQuery.value = ''
  searchResults.value = []
  currentPage.value = 1
  hasMoreResults.value = false
  isSearching.value = false
  isLoadingMore.value = false
  searchError.value = null
  loadMoreError.value = null
}

const handleSearch = (query: string) => {
  const trimmed = query.trim()
  if (!trimmed) {
    handleClearSearch()
    return
  }

  searchQuery.value = trimmed
  activeSearchQuery.value = trimmed
  searchResults.value = []
  currentPage.value = 1
  hasMoreResults.value = false

  fetchSearchResults(trimmed, 1, false)
}

const handleLoadMore = () => {
  if (
    !isSearchActive.value
    || isSearching.value
    || isLoadingMore.value
    || !hasMoreResults.value
  ) {
    return
  }

  fetchSearchResults(activeSearchQuery.value, currentPage.value + 1, true)
}

const handleRetrySearch = () => {
  if (!activeSearchQuery.value) return
  fetchSearchResults(activeSearchQuery.value, 1, false)
}

onUnmounted(() => {
  abortActiveRequest()
  stopAudio()
})
</script>

<template>
  <div class="w-full overflow-x-clip">
    <div class="mx-auto w-full max-w-5xl px-4 pb-6 pt-10 sm:px-6 sm:pb-8 sm:pt-14">
      <HeroSection
        v-model="searchQuery"
        :is-searching="isSearching"
        @search="handleSearch"
        @clear="handleClearSearch"
      />

      <!-- Area Hasil Pencarian (Lazy-loaded, hanya dimuat saat user mencari) -->
      <LazySearchResultsSection
        v-if="isSearchActive"
        :query="activeSearchQuery"
        :messages="searchResults"
        :is-loading="isSearching"
        :is-loading-more="isLoadingMore"
        :has-more="hasMoreResults"
        :error-message="searchError"
        :load-more-error="loadMoreError"
        @close="handleClearSearch"
        @load-more="handleLoadMore"
        @retry="handleRetrySearch"
      />

      <!-- Preview Song Message Card (tampil pada kondisi normal) -->
      <section v-if="!isSearchActive" id="preview-card" class="mt-12 sm:mt-16">
        <div class="mx-auto max-w-md">
          <h2 class="mb-4 text-center text-xs font-semibold uppercase tracking-wider text-warm-muted">
            Contoh Kartu Pesan
          </h2>
          <MessageCard
            :recipient="sampleCard.recipient"
            :sender="sampleCard.sender"
            :message="sampleCard.message"
            :song-title="sampleCard.songTitle"
            :artist-name="sampleCard.artistName"
            :album-cover-url="sampleCard.album_cover_url"
            :preview-audio-url="sampleCard.preview_audio_url"
            :track-id="sampleCard.track_id || sampleCard.id"
            :time-ago="sampleCard.timeAgo"
            auto-resolve-preview
          />
        </div>
      </section>
    </div>

    <LazyMessageMarqueeSection :messages="initialMarqueeMessages" />
  </div>
</template>
