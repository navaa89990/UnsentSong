<script setup lang="ts">
import {
  getCachedItunesPreview,
  isValidPreviewAudioUrl,
  resolveItunesPreview,
} from '~/utils/itunesPreview'
import {
  ITUNES_RATE_LIMIT_MESSAGE,
  isItunesRateLimitError,
} from '~/utils/itunesSearchCache'

const props = withDefaults(
  defineProps<{
    recipient?: string
    sender?: string
    message?: string
    songTitle?: string
    artistName?: string
    albumCoverUrl?: string | null
    previewAudioUrl?: string | null
    trackId?: string | null
    timeAgo?: string
    isPreview?: boolean
    loopAudio?: boolean
    isAudioLoading?: boolean
    eagerImage?: boolean
    autoResolvePreview?: boolean
  }>(),
  {
    recipient: '',
    sender: '',
    message: '',
    songTitle: '',
    artistName: '',
    albumCoverUrl: '',
    previewAudioUrl: '',
    trackId: '',
    timeAgo: 'Baru saja',
    isPreview: false,
    loopAudio: false,
    isAudioLoading: false,
    eagerImage: false,
    autoResolvePreview: false,
  },
)

const { toggle, isTrackPlaying, isTrackLoading, getTrackError } = useAudioPlayer()

const coverLoadFailed = ref(false)
const resolvedPreviewUrl = ref<string | null>(null)
const resolvedCoverUrl = ref<string | null>(null)
const resolvedTrackId = ref<string | null>(null)
const isResolvingPreview = ref(false)
const previewResolutionExhausted = ref(false)
const localAudioNotice = ref<string | null>(null)

let resolveAbortController: AbortController | null = null
let noticeResetTimer: ReturnType<typeof setTimeout> | null = null

const clearNoticeTimer = () => {
  if (noticeResetTimer) {
    clearTimeout(noticeResetTimer)
    noticeResetTimer = null
  }
}

const showTemporaryNotice = (message: string, autoClearMs = 0) => {
  clearNoticeTimer()
  localAudioNotice.value = message
  if (autoClearMs > 0) {
    noticeResetTimer = setTimeout(() => {
      localAudioNotice.value = null
      noticeResetTimer = null
    }, autoClearMs)
  }
}

const abortPendingResolve = () => {
  if (resolveAbortController) {
    resolveAbortController.abort()
    resolveAbortController = null
  }
}

const syncCachedPreview = () => {
  if (
    !import.meta.client
    || !props.autoResolvePreview
    || isValidPreviewAudioUrl(props.previewAudioUrl)
    || !props.songTitle.trim()
    || !props.artistName.trim()
  ) {
    return
  }

  const cached = getCachedItunesPreview(props.songTitle, props.artistName)
  if (cached) {
    resolvedPreviewUrl.value = cached.previewAudioUrl
    resolvedTrackId.value = cached.trackId
    if (!props.albumCoverUrl && cached.albumCoverUrl) {
      resolvedCoverUrl.value = cached.albumCoverUrl
    }
  }
}

watch(
  () => [props.albumCoverUrl, props.previewAudioUrl, props.songTitle, props.artistName, props.trackId],
  () => {
    abortPendingResolve()
    clearNoticeTimer()
    coverLoadFailed.value = false
    resolvedPreviewUrl.value = null
    resolvedCoverUrl.value = null
    resolvedTrackId.value = null
    isResolvingPreview.value = false
    previewResolutionExhausted.value = false
    localAudioNotice.value = null
    syncCachedPreview()
  },
)

onMounted(() => {
  syncCachedPreview()
})

onUnmounted(() => {
  abortPendingResolve()
  clearNoticeTimer()
})

const trimmedRecipient = computed(() => props.recipient.trim())
const trimmedSender = computed(() => props.sender.trim())
const trimmedMessage = computed(() => props.message.trim())

const displayRecipient = computed(() => trimmedRecipient.value || 'Seseorang')
const displaySender = computed(() => trimmedSender.value || 'Anonim')
const displayMessage = computed(() => {
  if (trimmedMessage.value) return props.message
  if (props.isPreview) {
    return 'Tulis pesan singkatmu di sini, nanti tampilannya langsung muncul di kartu ini...'
  }
  return ''
})

const messageFontSizeClass = computed(() => {
  const length = trimmedMessage.value.length
  if (length > 600) {
    return 'text-xl leading-relaxed sm:text-[1.375rem] sm:leading-relaxed'
  }
  if (length > 250) {
    return 'text-[1.35rem] leading-relaxed sm:text-2xl sm:leading-relaxed'
  }
  return 'text-2xl leading-relaxed sm:text-3xl sm:leading-relaxed'
})

const hasSong = computed(() => Boolean(props.songTitle.trim()))
const displaySongTitle = computed(() => props.songTitle.trim() || 'Belum ada lagu dipilih')
const displayArtistName = computed(() => props.artistName.trim() || 'Pilih lagu favoritmu untuk melengkapi pesan')

const effectiveCoverUrl = computed(() => props.albumCoverUrl || resolvedCoverUrl.value || '')

const effectivePreviewAudioUrl = computed(() => {
  if (isValidPreviewAudioUrl(props.previewAudioUrl)) {
    return props.previewAudioUrl!.trim()
  }
  if (isValidPreviewAudioUrl(resolvedPreviewUrl.value)) {
    return resolvedPreviewUrl.value!.trim()
  }
  return ''
})

const effectiveTrackId = computed(() => {
  if (props.trackId) return props.trackId
  if (resolvedTrackId.value) return resolvedTrackId.value
  if (effectivePreviewAudioUrl.value) return effectivePreviewAudioUrl.value
  return `${displaySongTitle.value}-${displayArtistName.value}`
})

const hasAudioPreview = computed(() => Boolean(effectivePreviewAudioUrl.value))

const canAttemptResolve = computed(() =>
  Boolean(
    props.autoResolvePreview
    && hasSong.value
    && props.artistName.trim()
    && !previewResolutionExhausted.value,
  ),
)

const canPlayAudio = computed(() => hasAudioPreview.value || canAttemptResolve.value)
const isPlayUnavailable = computed(() => !canPlayAudio.value && !loading.value)

const playing = computed(() => isTrackPlaying(effectiveTrackId.value))
const loading = computed(
  () =>
    props.isAudioLoading
    || isResolvingPreview.value
    || isTrackLoading(effectiveTrackId.value),
)

const playerError = computed(() => getTrackError(effectiveTrackId.value))

const activeAudioNotice = computed(() => {
  if (playerError.value) return playerError.value
  if (localAudioNotice.value) return localAudioNotice.value
  return null
})

const showStaticUnavailableHint = computed(
  () => hasSong.value && isPlayUnavailable.value && !activeAudioNotice.value,
)

const playButtonTitle = computed(() => {
  if (loading.value) return 'Memuat pratinjau lagu...'
  if (!hasSong.value) return 'Pilih lagu terlebih dahulu'
  if (isPlayUnavailable.value) return 'Preview audio tidak tersedia untuk lagu ini'
  return playing.value
    ? `Jeda pratinjau ${displaySongTitle.value}`
    : `Putar pratinjau ${displaySongTitle.value}`
})

const handleToggleAudio = async () => {
  if (loading.value) return

  // Jika belum ada lagu dipilih (misal di Live Preview halaman /kirim)
  if (!hasSong.value) {
    showTemporaryNotice('Pilih lagu terlebih dahulu untuk memutar pratinjau.', 3500)
    return
  }

  // Jika URL preview sudah tersedia & valid -> langsung putar / jeda
  if (effectivePreviewAudioUrl.value) {
    localAudioNotice.value = null
    const ok = await toggle(effectiveTrackId.value, effectivePreviewAudioUrl.value, {
      loop: props.loopAudio,
    })

    // Jika URL lama gagal diputar pada kartu autoResolvePreview, coba segarkan 1x dari iTunes
    if (
      !ok
      && props.autoResolvePreview
      && !previewResolutionExhausted.value
      && playerError.value
      && !playerError.value.includes('Browser memblokir')
    ) {
      await resolveAndPlay(true)
    }
    return
  }

  // Jika kartu mendukung resolusi preview on-demand (data dummy)
  if (canAttemptResolve.value) {
    await resolveAndPlay(false)
    return
  }

  // Jika preview benar-benar kosong / tidak tersedia -> beri pesan jelas (jangan diam)
  showTemporaryNotice('Preview audio tidak tersedia untuk lagu ini.')
}

const resolveAndPlay = async (forceRefresh: boolean) => {
  abortPendingResolve()
  const controller = new AbortController()
  resolveAbortController = controller

  isResolvingPreview.value = true
  localAudioNotice.value = null

  try {
    const resolved = await resolveItunesPreview(props.songTitle, props.artistName, {
      signal: controller.signal,
      forceRefresh,
    })

    if (controller.signal.aborted) return

    if (!resolved || !isValidPreviewAudioUrl(resolved.previewAudioUrl)) {
      previewResolutionExhausted.value = true
      showTemporaryNotice('Preview audio tidak tersedia untuk lagu ini.')
      return
    }

    resolvedPreviewUrl.value = resolved.previewAudioUrl
    resolvedTrackId.value = resolved.trackId
    if (!props.albumCoverUrl && resolved.albumCoverUrl) {
      resolvedCoverUrl.value = resolved.albumCoverUrl
      coverLoadFailed.value = false
    }

    const nextTrackId = props.trackId || resolved.trackId || resolved.previewAudioUrl
    await toggle(nextTrackId, resolved.previewAudioUrl, {
      loop: props.loopAudio,
    })
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') return
    if (isItunesRateLimitError(err)) {
      showTemporaryNotice(ITUNES_RATE_LIMIT_MESSAGE)
    } else {
      showTemporaryNotice('Gagal memuat pratinjau audio. Periksa koneksi lalu coba lagi.')
    }
  } finally {
    if (resolveAbortController === controller) {
      resolveAbortController = null
    }
    isResolvingPreview.value = false
  }
}
</script>

<template>
  <article
    class="flex w-full flex-col justify-between overflow-hidden rounded-2xl border border-warm-border bg-warm-card p-5 shadow-warm-card sm:p-6"
  >
    <!-- Header: To (Great Vibes) -->
    <header class="border-b border-warm-border/70 pb-3">
      <p
        class="break-words font-script text-2xl leading-snug sm:text-3xl"
        :class="isPreview && !trimmedRecipient ? 'text-warm-muted/70' : 'text-warm-text'"
      >
        To: {{ displayRecipient }}
      </p>
    </header>

    <!-- Body: Pesan (Lavishly Yours) -->
    <div class="my-5 min-h-[5.5rem] min-w-0 sm:my-6">
      <p
        class="whitespace-pre-wrap break-words font-message [overflow-wrap:anywhere]"
        :class="[
          messageFontSizeClass,
          isPreview && !trimmedMessage ? 'text-warm-muted/65' : 'text-warm-text',
        ]"
      >
        {{ displayMessage }}
      </p>
    </div>

    <!-- Music Box (#F5EFE6) -->
    <div class="space-y-2">
      <div
        class="flex items-center gap-3 rounded-xl border border-warm-border/80 bg-warm-surface p-3"
      >
        <div
          class="relative inline-flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-warm-border bg-warm-card text-warm-accent"
        >
          <img
            v-if="effectiveCoverUrl && !coverLoadFailed"
            :src="effectiveCoverUrl"
            :alt="`Cover album ${displaySongTitle}`"
            width="48"
            height="48"
            :loading="eagerImage ? 'eager' : 'lazy'"
            :fetchpriority="eagerImage ? 'high' : undefined"
            decoding="async"
            class="h-full w-full object-cover"
            @error="coverLoadFailed = true"
          >
          <Icon
            v-else
            name="solar:vinyl-record-bold-duotone"
            class="h-6 w-6 shrink-0"
            :class="playing ? 'animate-spin' : ''"
            aria-hidden="true"
          />
        </div>

        <div class="min-w-0 flex-1">
          <p
            class="truncate text-sm font-semibold"
            :class="hasSong ? 'text-warm-text' : 'text-warm-muted'"
          >
            {{ displaySongTitle }}
          </p>
          <p class="truncate text-xs text-warm-muted">
            {{ displayArtistName }}
          </p>
          <p
            v-if="showStaticUnavailableHint"
            class="mt-0.5 truncate text-[11px] font-medium text-warm-muted/90"
          >
            Preview audio tidak tersedia
          </p>
        </div>

        <button
          type="button"
          :aria-disabled="isPlayUnavailable ? 'true' : undefined"
          :aria-label="playButtonTitle"
          :title="playButtonTitle"
          :aria-pressed="playing"
          class="relative inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-[background-color,color,border-color,box-shadow] focus:outline-none focus-visible:ring-2 focus-visible:ring-warm-accent focus-visible:ring-offset-2 focus-visible:ring-offset-warm-surface"
          :class="
            loading
              ? 'cursor-wait bg-warm-accent/85 text-warm-card'
              : canPlayAudio
                ? playing
                  ? 'bg-warm-accent-hover text-warm-card ring-2 ring-warm-accent/30'
                  : 'bg-warm-accent text-warm-card hover:bg-warm-accent-hover'
                : 'cursor-not-allowed border border-warm-border bg-warm-border/55 text-warm-muted'
          "
          @click="handleToggleAudio"
        >
          <Icon
            v-if="loading"
            name="solar:refresh-linear"
            class="h-4 w-4 shrink-0 animate-spin"
            aria-hidden="true"
          />
          <Icon
            v-else-if="playing"
            name="solar:pause-bold"
            class="h-4 w-4 shrink-0"
            aria-hidden="true"
          />
          <template v-else-if="isPlayUnavailable">
            <Icon
              name="solar:play-bold"
              class="h-4 w-4 shrink-0 translate-x-[1px] opacity-45"
              aria-hidden="true"
            />
            <span
              class="pointer-events-none absolute h-[2px] w-5 -rotate-45 rounded-full bg-warm-muted/85"
              aria-hidden="true"
            />
          </template>
          <Icon
            v-else
            name="solar:play-bold"
            class="h-4 w-4 shrink-0 translate-x-[1px]"
            aria-hidden="true"
          />
        </button>
      </div>

      <!-- Pesan singkat & jelas apabila preview audio kosong, sedang dimuat, atau gagal diputar -->
      <p
        v-if="activeAudioNotice"
        role="status"
        aria-live="polite"
        class="flex items-start gap-1.5 rounded-lg border border-warm-border/80 bg-warm-surface/75 px-3 py-2 text-xs leading-snug text-warm-accent"
      >
        <Icon
          name="solar:danger-circle-bold-duotone"
          class="mt-0.5 h-3.5 w-3.5 shrink-0"
          aria-hidden="true"
        />
        <span>{{ activeAudioNotice }}</span>
      </p>
    </div>

    <!-- Footer: From (Great Vibes) + Timestamp + Watermark -->
    <footer class="mt-5 flex items-end justify-between gap-3 border-t border-warm-border/70 pt-3.5">
      <div class="min-w-0 flex-1">
        <p
          class="truncate font-script text-xl leading-snug sm:text-2xl"
          :class="isPreview && !trimmedSender ? 'text-warm-muted/80' : 'text-warm-text'"
        >
          From: {{ displaySender }}
        </p>
        <p class="mt-0.5 text-[11px] text-warm-muted">
          {{ timeAgo }}
        </p>
      </div>
      <span class="shrink-0 select-none text-[11px] font-medium tracking-wide text-warm-muted/70">
        UnsentSong
      </span>
    </footer>
  </article>
</template>
