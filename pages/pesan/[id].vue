<script setup lang="ts">
import type { SongMessage } from '~/types/message'

const route = useRoute()
const { stop: stopAudio } = useAudioPlayer()

const messageId = computed(() => {
  const param = route.params.id
  return Array.isArray(param) ? param[0] || '' : String(param || '')
})

const {
  data: messageData,
  status,
  error,
  refresh,
} = await useFetch<SongMessage>(() => `/api/messages/${encodeURIComponent(messageId.value)}`, {
  key: `message-${messageId.value}`,
  deep: false,
})

const isPending = computed(() => status.value === 'pending')
const isNotFound = computed(() => {
  if (!error.value) return !isPending.value && !messageData.value
  return error.value.statusCode === 404
})

const seoTitle = computed(() => {
  if (!messageData.value) return 'Pesan & Lagu — UnsentSong'
  return `Pesan & Lagu untuk ${messageData.value.recipient_name} — UnsentSong`
})

const seoDescription = computed(() => {
  if (!messageData.value) {
    return 'Tulis catatan singkat disertai potongan lagu favoritmu untuk seseorang di UnsentSong.'
  }
  return `Seseorang menitipkan lagu "${messageData.value.song_title}" untukmu.`
})

const seoImage = computed(() => messageData.value?.album_cover_url || undefined)

useSeoMeta({
  title: () => seoTitle.value,
  description: () => seoDescription.value,
  ogTitle: () => seoTitle.value,
  ogDescription: () => seoDescription.value,
  ogImage: () => seoImage.value,
  ogType: 'website',
  twitterCard: () => (seoImage.value ? 'summary_large_image' : 'summary'),
  twitterTitle: () => seoTitle.value,
  twitterDescription: () => seoDescription.value,
  twitterImage: () => seoImage.value,
})

const spotifySearchUrl = computed(() => {
  if (!messageData.value) return 'https://open.spotify.com'
  const query = `${messageData.value.song_title} ${messageData.value.artist_name}`.trim()
  return `https://open.spotify.com/search/${encodeURIComponent(query)}`
})

const timeAgoText = computed(() =>
  formatTimeAgo(messageData.value?.created_at),
)

const isCopied = ref(false)
const copyError = ref(false)
let copyFeedbackTimer: ReturnType<typeof setTimeout> | null = null

const handleCopyLink = async () => {
  if (!import.meta.client) return

  const shareUrl = window.location.href
  copyError.value = false

  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(shareUrl)
    } else {
      const tempInput = document.createElement('textarea')
      tempInput.value = shareUrl
      tempInput.setAttribute('readonly', '')
      tempInput.style.position = 'fixed'
      tempInput.style.opacity = '0'
      document.body.appendChild(tempInput)
      tempInput.select()
      const copied = document.execCommand('copy')
      document.body.removeChild(tempInput)
      if (!copied) throw new Error('Clipboard fallback gagal')
    }

    isCopied.value = true
    if (copyFeedbackTimer) clearTimeout(copyFeedbackTimer)
    copyFeedbackTimer = setTimeout(() => {
      isCopied.value = false
    }, 2500)
  } catch {
    copyError.value = true
  }
}

onUnmounted(() => {
  if (copyFeedbackTimer) clearTimeout(copyFeedbackTimer)
  stopAudio()
})
</script>

<template>
  <div class="w-full overflow-x-clip">
    <div class="mx-auto w-full max-w-xl px-4 pb-16 pt-6 sm:px-6 sm:pb-20 sm:pt-10">
      <!-- Navigasi Atas -->
      <div class="mb-6 flex items-center justify-between gap-3">
        <NuxtLink
          to="/"
          class="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-warm-border bg-warm-card px-4 text-sm font-medium text-warm-text shadow-warm-soft transition-colors hover:border-warm-accent/50 hover:bg-warm-surface hover:text-warm-accent"
        >
          <Icon name="solar:arrow-left-linear" class="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Beranda</span>
        </NuxtLink>

        <span
          v-if="messageData?.preview_audio_url"
          class="inline-flex items-center gap-1.5 rounded-full border border-warm-border/80 bg-warm-surface/90 px-3 py-1.5 text-[11px] font-medium text-warm-muted"
        >
          <Icon name="solar:repeat-linear" class="h-3.5 w-3.5 shrink-0 text-warm-accent" aria-hidden="true" />
          <span>Preview 30 dtk berulang</span>
        </span>
        <span
          v-else-if="messageData"
          class="inline-flex items-center gap-1.5 rounded-full border border-warm-border/80 bg-warm-surface/75 px-3 py-1.5 text-[11px] font-medium text-warm-muted"
        >
          <Icon name="solar:danger-circle-bold-duotone" class="h-3.5 w-3.5 shrink-0 text-warm-muted" aria-hidden="true" />
          <span>Preview audio tidak tersedia</span>
        </span>
      </div>

      <!-- State: Loading Skeleton -->
      <div
        v-if="isPending"
        class="mx-auto max-w-md space-y-4"
        aria-live="polite"
        aria-busy="true"
      >
        <div class="animate-pulse rounded-2xl border border-warm-border bg-warm-card p-5 shadow-warm-card sm:p-6">
          <div class="border-b border-warm-border/70 pb-3">
            <div class="h-7 w-40 rounded-lg bg-warm-border/70" />
          </div>
          <div class="my-6 space-y-3">
            <div class="h-6 w-full rounded bg-warm-border/60" />
            <div class="h-6 w-5/6 rounded bg-warm-border/60" />
            <div class="h-6 w-2/3 rounded bg-warm-border/50" />
          </div>
          <div class="flex items-center gap-3 rounded-xl border border-warm-border/80 bg-warm-surface p-3">
            <div class="h-12 w-12 shrink-0 rounded-lg bg-warm-border/70" />
            <div class="min-w-0 flex-1 space-y-2">
              <div class="h-4 w-3/5 rounded bg-warm-border/70" />
              <div class="h-3 w-2/5 rounded bg-warm-border/50" />
            </div>
            <div class="h-11 w-11 shrink-0 rounded-full bg-warm-border/70" />
          </div>
          <div class="mt-5 flex items-end justify-between border-t border-warm-border/70 pt-3.5">
            <div class="space-y-1.5">
              <div class="h-5 w-28 rounded bg-warm-border/60" />
              <div class="h-3 w-16 rounded bg-warm-border/50" />
            </div>
            <div class="h-3 w-16 rounded bg-warm-border/50" />
          </div>
        </div>
      </div>

      <!-- State: 404 / Pesan Tidak Ditemukan -->
      <section
        v-else-if="isNotFound"
        aria-labelledby="not-found-title"
        class="mx-auto max-w-md rounded-2xl border border-warm-border bg-warm-card p-6 text-center shadow-warm-card sm:p-8"
      >
        <div
          class="mx-auto mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-warm-border bg-warm-surface text-warm-accent"
          aria-hidden="true"
        >
          <Icon name="solar:letter-bold-duotone" class="h-6 w-6 shrink-0" />
        </div>

        <h1 id="not-found-title" class="text-xl font-bold text-warm-text sm:text-2xl">
          Pesan Tidak Ditemukan
        </h1>
        <p class="mt-2 text-sm leading-relaxed text-warm-muted">
          Tautan pesan ini mungkin salah ketik, belum pernah dibuat, atau sudah tidak tersedia.
        </p>

        <div class="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
          <NuxtLink
            to="/kirim"
            class="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-warm-accent px-5 py-2.5 text-sm font-semibold text-warm-card shadow-warm-soft transition-colors hover:bg-warm-accent-hover"
          >
            <Icon name="solar:plain-bold-duotone" class="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Buat Pesan Sendiri</span>
          </NuxtLink>
          <NuxtLink
            to="/"
            class="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border border-warm-border bg-warm-surface px-5 py-2.5 text-sm font-semibold text-warm-text transition-colors hover:border-warm-accent/50 hover:text-warm-accent"
          >
            <span>Kembali ke Beranda</span>
          </NuxtLink>
        </div>
      </section>

      <!-- State: Error Server / Jaringan -->
      <section
        v-else-if="error"
        aria-labelledby="fetch-error-title"
        class="mx-auto max-w-md rounded-2xl border border-red-200 bg-warm-card p-6 text-center shadow-warm-card sm:p-8"
      >
        <div
          class="mx-auto mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-red-200 bg-red-50 text-red-600"
          aria-hidden="true"
        >
          <Icon name="solar:danger-circle-bold-duotone" class="h-6 w-6 shrink-0" />
        </div>

        <h1 id="fetch-error-title" class="text-lg font-bold text-warm-text sm:text-xl">
          Gagal Memuat Pesan
        </h1>
        <p class="mt-2 text-sm leading-relaxed text-warm-muted">
          Terjadi kendala saat mengambil data pesan. Coba muat ulang sebentar lagi.
        </p>

        <div class="mt-6 flex justify-center">
          <button
            type="button"
            class="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full bg-warm-accent px-5 py-2.5 text-sm font-semibold text-warm-card shadow-warm-soft transition-colors hover:bg-warm-accent-hover"
            @click="refresh()"
          >
            <Icon name="solar:refresh-linear" class="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Coba Lagi</span>
          </button>
        </div>
      </section>

      <!-- State: Pesan Ditemukan -->
      <div v-else-if="messageData" class="mx-auto max-w-md">
        <!-- Heading singkat untuk aksesibilitas (sr-only agar area kartu bersih untuk screenshot) -->
        <h1 class="sr-only">
          Pesan &amp; Lagu untuk {{ messageData.recipient_name }}
        </h1>

        <!-- Area Kartu Utama (Screenshot-Worthy) -->
        <section aria-label="Kartu pesan dan lagu" class="py-1 sm:py-2">
          <MessageCard
            :recipient="messageData.recipient_name"
            :sender="messageData.sender_name"
            :message="messageData.message"
            :song-title="messageData.song_title"
            :artist-name="messageData.artist_name"
            :album-cover-url="messageData.album_cover_url"
            :preview-audio-url="messageData.preview_audio_url"
            :track-id="messageData.track_id || messageData.id"
            :time-ago="timeAgoText"
            loop-audio
            eager-image
          />
        </section>

        <!-- Error salin link jika clipboard gagal -->
        <p
          v-if="copyError"
          role="status"
          class="mt-3 text-center text-xs text-red-600"
        >
          Gagal menyalin otomatis. Kamu bisa menyalin link langsung dari bilah alamat browser.
        </p>

        <!-- Tombol Aksi Sekunder di Bawah Kartu -->
        <div class="mt-6 space-y-2.5 sm:mt-7">
          <div class="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <!-- Tombol Salin Link -->
            <button
              type="button"
              class="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full border px-4 py-2.5 text-sm font-semibold shadow-warm-soft transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-warm-accent focus-visible:ring-offset-2 focus-visible:ring-offset-warm-bg"
              :class="
                isCopied
                  ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                  : 'border-warm-border bg-warm-card text-warm-text hover:border-warm-accent/50 hover:bg-warm-surface hover:text-warm-accent'
              "
              @click="handleCopyLink"
            >
              <Icon
                :name="isCopied ? 'solar:check-circle-bold-duotone' : 'solar:share-bold-duotone'"
                class="h-4 w-4 shrink-0"
                :class="isCopied ? 'text-emerald-600' : 'text-warm-accent'"
                aria-hidden="true"
              />
              <span>{{ isCopied ? 'Tersalin!' : 'Salin Link' }}</span>
            </button>

            <!-- Tombol Dengar Full di Spotify -->
            <a
              :href="spotifySearchUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-full border border-warm-border bg-warm-card px-4 py-2.5 text-sm font-semibold text-warm-text shadow-warm-soft transition-colors hover:border-warm-accent/50 hover:bg-warm-surface hover:text-warm-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-warm-accent focus-visible:ring-offset-2 focus-visible:ring-offset-warm-bg"
            >
              <Icon
                name="solar:headphones-round-sound-bold-duotone"
                class="h-4 w-4 shrink-0 text-warm-accent"
                aria-hidden="true"
              />
              <span class="truncate">Dengar Full di Spotify</span>
              <Icon
                name="solar:arrow-right-up-linear"
                class="h-3.5 w-3.5 shrink-0 opacity-75"
                aria-hidden="true"
              />
            </a>
          </div>

          <!-- Tombol Kirim Balasan / Buat Pesan Sendiri -->
          <NuxtLink
            to="/kirim"
            class="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-warm-accent px-5 py-3 text-center text-sm font-semibold text-warm-card shadow-warm-soft transition-colors hover:bg-warm-accent-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-warm-accent focus-visible:ring-offset-2 focus-visible:ring-offset-warm-bg"
          >
            <Icon name="solar:plain-bold-duotone" class="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Kirim Balasan / Buat Pesan Sendiri</span>
          </NuxtLink>
        </div>

        <p class="mt-4 text-center text-xs leading-relaxed text-warm-muted">
          Tip: Ketuk tombol play pada kartu untuk memutar potongan lagu sambil membaca pesan, lalu screenshot untuk dibagikan.
        </p>
      </div>
    </div>
  </div>
</template>
