<script setup lang="ts">
import type { MessageModalItem, MessagesListResponse, SongMessage } from '~/types/message'
import { STATIC_DUMMY_MESSAGES } from '~/utils/dummyMessages'

interface MarqueeMessage {
  id: string
  recipient: string
  sender: string
  message: string
  songTitle: string
  artistName: string
  album_cover_url: string
  preview_audio_url: string | null
  track_id: string | null
  timeAgo: string
  isFromDatabase: boolean
}

const MIN_MARQUEE_MESSAGES = 8

const props = defineProps<{
  messages?: SongMessage[]
}>()

const fetchedResponse = props.messages === undefined
  ? (
      await useFetch<MessagesListResponse>('/api/messages', {
        key: 'marquee-messages',
        query: { page: 1, limit: 12 },
        watch: false,
        deep: false,
        default: () => ({
          data: [],
          pagination: { page: 1, limit: 12, hasMore: false },
        }),
      })
    ).data
  : shallowRef<MessagesListResponse | null>(null)

const failedCoverUrls = reactive<Record<string, boolean>>({})
const hasOpenedModal = ref(false)
const selectedMessage = ref<MessageModalItem | null>(null)

const mapSongMessageToMarquee = (msg: SongMessage): MarqueeMessage => ({
  id: msg.id,
  recipient: msg.recipient_name,
  sender: msg.sender_name || 'Anonim',
  message: msg.message,
  songTitle: msg.song_title,
  artistName: msg.artist_name,
  album_cover_url: msg.album_cover_url || '',
  preview_audio_url: msg.preview_audio_url || null,
  track_id: msg.track_id || msg.id,
  timeAgo: formatTimeAgo(msg.created_at),
  isFromDatabase: true,
})

const sourceDbMessages = computed<MarqueeMessage[]>(() => {
  const list = props.messages !== undefined ? props.messages : (fetchedResponse.value?.data ?? [])
  return list.map(mapSongMessageToMarquee)
})

const combinedMessages = computed<MarqueeMessage[]>(() => {
  const dbItems = sourceDbMessages.value
  if (dbItems.length >= MIN_MARQUEE_MESSAGES) {
    return dbItems
  }

  // Jika data D1 masih kurang dari 8 pesan, gabungkan dengan data dummy statis agar marquee tetap penuh
  const neededCount = MIN_MARQUEE_MESSAGES - dbItems.length
  return [...dbItems, ...STATIC_DUMMY_MESSAGES.slice(0, neededCount)]
})

const marqueeRows = computed(() => {
  const rowOneBase: MarqueeMessage[] = []
  const rowTwoBase: MarqueeMessage[] = []

  combinedMessages.value.forEach((item, index) => {
    if (index % 2 === 0) {
      rowOneBase.push(item)
    } else {
      rowTwoBase.push(item)
    }
  })

  // Gandakan set per paruh agar animasi loop tetap penuh tanpa celah bahkan di layar ultrawide
  return [
    {
      id: 'row-1',
      trackClass: 'marquee-track-left',
      items: [...rowOneBase, ...rowOneBase],
    },
    {
      id: 'row-2',
      trackClass: 'marquee-track-right',
      items: [...rowTwoBase, ...rowTwoBase],
    },
  ]
})

const hasValidCover = (item: MarqueeMessage) =>
  Boolean(item.album_cover_url) && !failedCoverUrls[item.album_cover_url]

const markCoverFailed = (url?: string | null) => {
  if (url) {
    failedCoverUrls[url] = true
  }
}

const openModal = (item: MarqueeMessage) => {
  hasOpenedModal.value = true
  selectedMessage.value = {
    id: item.id,
    recipient: item.recipient,
    sender: item.sender,
    message: item.message,
    songTitle: item.songTitle,
    artistName: item.artistName,
    albumCoverUrl: item.album_cover_url,
    previewAudioUrl: item.preview_audio_url,
    trackId: item.track_id || item.id,
    timeAgo: item.timeAgo,
    isFromDatabase: item.isFromDatabase,
  }
}

const closeModal = () => {
  selectedMessage.value = null
}
</script>

<template>
  <section
    aria-labelledby="marquee-heading"
    class="relative mt-14 w-full overflow-x-clip pb-16 pt-6 sm:mt-20 sm:pb-20 sm:pt-8"
  >
    <!-- Header Section -->
    <div class="relative z-20 mx-auto max-w-2xl px-4 text-center sm:px-6">
      <div
        class="marquee-header-glow pointer-events-none absolute inset-x-0 -top-6 -bottom-10 -z-10 sm:-inset-x-8"
        aria-hidden="true"
      />
      <h2
        id="marquee-heading"
        class="text-2xl font-bold tracking-tight text-warm-text sm:text-3xl"
      >
        Temukan Pesan
        <span class="font-script text-3xl font-normal leading-none text-warm-accent sm:text-4xl">
          Untukmu
        </span>
      </h2>
      <p class="mt-2.5 text-sm leading-relaxed text-warm-muted sm:text-base">
        Siapa tahu ada seseorang yang menitipkan lagu untukmu di sini.
      </p>
    </div>

    <!-- Marquee Container + Soft Cloud Fades -->
    <div class="relative mt-3 w-full overflow-hidden pb-6 pt-10 sm:mt-4 sm:pb-8 sm:pt-12">
      <!-- Top Soft Cloud Transition (Judul & Caption -> Area Kartu, tanpa GPU blur berat) -->
      <div
        class="marquee-cloud-top pointer-events-none absolute inset-x-0 top-0 z-20 h-14 sm:h-16"
        aria-hidden="true"
      />
      <div
        class="marquee-cloud-glow pointer-events-none absolute inset-x-0 top-0 z-10 h-20"
        aria-hidden="true"
      />

      <!-- Bottom Subtle Cloud Fade -->
      <div
        class="marquee-cloud-bottom pointer-events-none absolute inset-x-0 bottom-0 z-20 h-8 sm:h-10"
        aria-hidden="true"
      />

      <!-- Left & Right Soft Cloud Edge Fades -->
      <div
        class="marquee-fade-left pointer-events-none absolute inset-y-0 left-0 z-30 w-8 sm:w-24 md:w-40"
        aria-hidden="true"
      />
      <div
        class="marquee-fade-right pointer-events-none absolute inset-y-0 right-0 z-30 w-8 sm:w-24 md:w-40"
        aria-hidden="true"
      />

      <!-- Baris 1 (kanan -> kiri) & Baris 2 (kiri -> kanan) -->
      <div class="relative z-10 flex flex-col gap-5 sm:gap-6">
        <div
          v-for="row in marqueeRows"
          :key="row.id"
          class="marquee-row w-full py-1"
        >
          <div
            class="marquee-track hover:[animation-play-state:paused]"
            :class="[
              row.trackClass,
              selectedMessage ? '[animation-play-state:paused]' : '',
            ]"
          >
            <div
              v-for="copyIndex in 2"
              :key="`${row.id}-copy-${copyIndex}`"
              :aria-hidden="copyIndex === 2 ? 'true' : undefined"
              class="flex shrink-0 items-stretch gap-4 pr-4 sm:gap-5 sm:pr-5"
            >
              <article
                v-for="(item, idx) in row.items"
                :key="`${row.id}-${copyIndex}-${item.id}-${idx}`"
                role="button"
                :tabindex="copyIndex === 2 ? -1 : 0"
                :aria-label="`Baca pesan lengkap untuk ${item.recipient} dengan lagu ${item.songTitle}`"
                class="flex h-full w-[268px] shrink-0 cursor-pointer flex-col justify-between rounded-2xl border border-warm-border bg-warm-card p-4 text-left shadow-warm-card transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-1 hover:border-warm-accent/50 hover:shadow-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-warm-accent focus-visible:ring-offset-2 focus-visible:ring-offset-warm-bg sm:w-[320px] sm:p-5"
                @click="openModal(item)"
                @keydown.enter.prevent="openModal(item)"
                @keydown.space.prevent="openModal(item)"
              >
                <header class="border-b border-warm-border/70 pb-2">
                  <p class="truncate font-script text-2xl leading-snug text-warm-text">
                    To: {{ item.recipient }}
                  </p>
                </header>

                <!-- Area Pesan dengan Tinggi Tetap + Efek Fade Awan -->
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
                  <div class="flex items-center gap-3 rounded-xl border border-warm-border/80 bg-warm-surface p-2.5">
                    <div
                      class="relative inline-flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-warm-border bg-warm-card text-warm-accent"
                    >
                      <img
                        v-if="hasValidCover(item)"
                        :src="item.album_cover_url"
                        :alt="`Cover album ${item.songTitle}`"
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
                        {{ item.songTitle }}
                      </p>
                      <p class="truncate text-[11px] text-warm-muted">
                        {{ item.artistName }}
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
                      From: {{ item.sender }}
                    </p>
                    <span class="shrink-0 text-[11px] text-warm-muted">
                      {{ item.timeAgo }}
                    </span>
                  </footer>
                </div>
              </article>
            </div>
          </div>
        </div>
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
