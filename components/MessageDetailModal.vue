<script setup lang="ts">
import type { MessageModalItem } from '~/types/message'
import {
  getCachedItunesPreview,
  isValidPreviewAudioUrl,
  resolveItunesPreview,
} from '~/utils/itunesPreview'
import { isItunesRateLimitError } from '~/utils/itunesSearchCache'

const props = defineProps<{
  message: MessageModalItem | null
}>()

const emit = defineEmits<{
  close: []
}>()

const { stop: stopAudio } = useAudioPlayer()

const closeButtonRef = ref<HTMLButtonElement | null>(null)
const resolvedPreviewUrl = ref<string | null>(null)
const resolvedCoverUrl = ref<string | null>(null)
const resolvedTrackId = ref<string | null>(null)
const isResolvingPreview = ref(false)
const previewUnavailable = ref(false)
const previewNetworkError = ref(false)
const previewRateLimited = ref(false)

let previousBodyOverflow = ''
let isScrollLocked = false
let isKeydownAttached = false
let resolveAbortController: AbortController | null = null

const effectivePreviewAudioUrl = computed(() => {
  const item = props.message
  if (!item) return null
  if (isValidPreviewAudioUrl(item.previewAudioUrl)) {
    return item.previewAudioUrl!.trim()
  }
  if (isValidPreviewAudioUrl(resolvedPreviewUrl.value)) {
    return resolvedPreviewUrl.value!.trim()
  }
  return null
})

const effectiveCoverUrl = computed(() => {
  const item = props.message
  if (!item) return ''
  return item.albumCoverUrl || resolvedCoverUrl.value || ''
})

const effectiveTrackId = computed(() => {
  const item = props.message
  if (!item) return ''
  return item.trackId || resolvedTrackId.value || item.id
})

const spotifySearchUrl = computed(() => {
  const item = props.message
  if (!item) return 'https://open.spotify.com'
  const query = `${item.songTitle} ${item.artistName}`.trim()
  return `https://open.spotify.com/search/${encodeURIComponent(query)}`
})

const abortPendingResolve = () => {
  if (resolveAbortController) {
    resolveAbortController.abort()
    resolveAbortController = null
  }
}

const resetResolvedMedia = () => {
  abortPendingResolve()
  resolvedPreviewUrl.value = null
  resolvedCoverUrl.value = null
  resolvedTrackId.value = null
  isResolvingPreview.value = false
  previewUnavailable.value = false
  previewNetworkError.value = false
  previewRateLimited.value = false
}

const preloadDummyPreview = async (item: MessageModalItem) => {
  resetResolvedMedia()

  // Hanya selesaikan preview on-demand untuk kartu dummy yang belum punya URL .m4a
  if (
    !import.meta.client
    || item.isFromDatabase
    || isValidPreviewAudioUrl(item.previewAudioUrl)
    || !item.songTitle.trim()
    || !item.artistName.trim()
  ) {
    return
  }

  const cached = getCachedItunesPreview(item.songTitle, item.artistName)
  if (cached) {
    resolvedPreviewUrl.value = cached.previewAudioUrl
    resolvedTrackId.value = cached.trackId
    if (!item.albumCoverUrl && cached.albumCoverUrl) {
      resolvedCoverUrl.value = cached.albumCoverUrl
    }
    return
  }

  const controller = new AbortController()
  resolveAbortController = controller
  isResolvingPreview.value = true

  try {
    const resolved = await resolveItunesPreview(item.songTitle, item.artistName, {
      signal: controller.signal,
    })

    if (controller.signal.aborted || props.message?.id !== item.id) return

    if (resolved && isValidPreviewAudioUrl(resolved.previewAudioUrl)) {
      resolvedPreviewUrl.value = resolved.previewAudioUrl
      resolvedTrackId.value = resolved.trackId
      if (!item.albumCoverUrl && resolved.albumCoverUrl) {
        resolvedCoverUrl.value = resolved.albumCoverUrl
      }
    } else {
      previewUnavailable.value = true
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') return
    if (props.message?.id === item.id) {
      if (isItunesRateLimitError(err)) {
        previewRateLimited.value = true
      } else {
        previewNetworkError.value = true
      }
    }
  } finally {
    if (resolveAbortController === controller) {
      resolveAbortController = null
    }
    isResolvingPreview.value = false
  }
}

const lockBodyScroll = () => {
  if (!import.meta.client || isScrollLocked) return
  previousBodyOverflow = document.body.style.overflow
  document.body.style.overflow = 'hidden'
  isScrollLocked = true
}

const unlockBodyScroll = () => {
  if (!import.meta.client || !isScrollLocked) return
  document.body.style.overflow = previousBodyOverflow
  isScrollLocked = false
}

const handleKeydown = (event: KeyboardEvent) => {
  if (event.key === 'Escape' && props.message) {
    event.preventDefault()
    handleClose()
  }
}

const attachKeydownListener = () => {
  if (!import.meta.client || isKeydownAttached) return
  window.addEventListener('keydown', handleKeydown)
  isKeydownAttached = true
}

const detachKeydownListener = () => {
  if (!import.meta.client || !isKeydownAttached) return
  window.removeEventListener('keydown', handleKeydown)
  isKeydownAttached = false
}

const activateModal = (item: MessageModalItem) => {
  stopAudio()
  lockBodyScroll()
  attachKeydownListener()
  preloadDummyPreview(item)
  nextTick(() => {
    closeButtonRef.value?.focus()
  })
}

const deactivateModal = () => {
  resetResolvedMedia()
  stopAudio()
  detachKeydownListener()
  unlockBodyScroll()
}

const handleClose = () => {
  deactivateModal()
  emit('close')
}

watch(
  () => props.message,
  (newMessage, oldMessage) => {
    if (newMessage) {
      activateModal(newMessage)
    } else if (oldMessage) {
      deactivateModal()
    }
  },
)

onMounted(() => {
  if (props.message) {
    activateModal(props.message)
  }
})

onUnmounted(() => {
  resetResolvedMedia()
  detachKeydownListener()
  if (props.message || isScrollLocked) {
    stopAudio()
    unlockBodyScroll()
  }
})
</script>

<template>
  <Teleport to="body">
    <Transition
      appear
      enter-active-class="transition-opacity duration-300 ease-out"
      enter-from-class="opacity-0"
      enter-to-class="opacity-100"
      leave-active-class="transition-opacity duration-200 ease-in"
      leave-from-class="opacity-100"
      leave-to-class="opacity-0"
    >
      <div
        v-if="message"
        class="fixed inset-0 z-50 bg-black/40 backdrop-blur-sm"
        aria-hidden="true"
      />
    </Transition>

    <Transition
      appear
      enter-active-class="transition-[opacity,transform] duration-300 ease-out"
      enter-from-class="opacity-0 scale-90 translate-y-4"
      enter-to-class="opacity-100 scale-100 translate-y-0"
      leave-active-class="transition-[opacity,transform] duration-200 ease-in"
      leave-from-class="opacity-100 scale-100 translate-y-0"
      leave-to-class="opacity-0 scale-95 translate-y-2"
    >
      <div
        v-if="message"
        role="dialog"
        aria-modal="true"
        :aria-label="`Pesan dan lagu untuk ${message.recipient}`"
        class="fixed inset-0 z-50 flex items-center justify-center overflow-x-hidden py-4"
        @click.self="handleClose"
      >
        <div
          class="relative mx-4 max-h-[90vh] w-full max-w-lg overflow-y-auto overscroll-contain rounded-3xl border border-warm-border/90 bg-warm-bg/95 shadow-2xl"
        >
          <!-- Bar Atas Modal (Sticky): Badge Status Audio & Tombol Tutup di Pojok Kanan Atas -->
          <div class="sticky top-0 z-20 flex items-center justify-between gap-3 bg-warm-bg/95 px-3 pb-2.5 pt-3 backdrop-blur-sm sm:px-4 sm:pt-4">
            <span
              v-if="isResolvingPreview"
              class="inline-flex items-center gap-1.5 rounded-full border border-warm-border/80 bg-warm-surface/90 px-3 py-1 text-[11px] font-medium text-warm-muted"
            >
              <Icon
                name="solar:refresh-linear"
                class="h-3.5 w-3.5 shrink-0 animate-spin text-warm-accent"
                aria-hidden="true"
              />
              <span>Memuat preview lagu...</span>
            </span>
            <span
              v-else-if="effectivePreviewAudioUrl"
              class="inline-flex items-center gap-1.5 rounded-full border border-warm-border/80 bg-warm-surface/90 px-3 py-1 text-[11px] font-medium text-warm-muted"
            >
              <Icon
                name="solar:repeat-linear"
                class="h-3.5 w-3.5 shrink-0 text-warm-accent"
                aria-hidden="true"
              />
              <span>Preview 30 dtk berulang</span>
            </span>
            <span
              v-else-if="previewRateLimited"
              class="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50/90 px-3 py-1 text-[11px] font-medium text-amber-800"
            >
              <Icon
                name="solar:danger-circle-bold-duotone"
                class="h-3.5 w-3.5 shrink-0 text-amber-600"
                aria-hidden="true"
              />
              <span>Pencarian sedang sibuk, coba lagi sebentar</span>
            </span>
            <span
              v-else-if="previewNetworkError"
              class="inline-flex items-center gap-1.5 rounded-full border border-warm-border/80 bg-warm-surface/90 px-3 py-1 text-[11px] font-medium text-warm-accent"
            >
              <Icon
                name="solar:refresh-linear"
                class="h-3.5 w-3.5 shrink-0"
                aria-hidden="true"
              />
              <span>Ketuk play untuk memuat preview</span>
            </span>
            <span
              v-else
              class="inline-flex items-center gap-1.5 rounded-full border border-warm-border/80 bg-warm-surface/75 px-3 py-1 text-[11px] font-medium text-warm-muted"
            >
              <Icon
                name="solar:danger-circle-bold-duotone"
                class="h-3.5 w-3.5 shrink-0 text-warm-muted"
                aria-hidden="true"
              />
              <span>Preview audio tidak tersedia</span>
            </span>

            <button
              ref="closeButtonRef"
              type="button"
              aria-label="Tutup jendela pesan"
              class="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-warm-border bg-warm-card text-warm-muted shadow-warm-soft transition-colors hover:border-warm-accent/50 hover:bg-warm-surface hover:text-warm-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-warm-accent"
              @click="handleClose"
            >
              <Icon
                name="solar:close-circle-linear"
                class="h-6 w-6 shrink-0"
                aria-hidden="true"
              />
            </button>
          </div>

          <div class="px-3 pb-3 sm:px-4 sm:pb-4">
            <!-- Kartu Pesan Lengkap -->
            <MessageCard
              :recipient="message.recipient"
              :sender="message.sender"
              :message="message.message"
              :song-title="message.songTitle"
              :artist-name="message.artistName"
              :album-cover-url="effectiveCoverUrl"
              :preview-audio-url="effectivePreviewAudioUrl"
              :track-id="effectiveTrackId"
              :time-ago="message.timeAgo"
              :is-audio-loading="isResolvingPreview"
              :auto-resolve-preview="!message.isFromDatabase && !previewUnavailable"
              loop-audio
              eager-image
            />

            <!-- Tombol Aksi Opsional di Bawah Kartu -->
            <div class="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
              <NuxtLink
                v-if="message.isFromDatabase"
                :to="`/pesan/${encodeURIComponent(message.id)}`"
                class="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-full bg-warm-accent px-4 py-2 text-xs font-semibold text-warm-card shadow-warm-soft transition-colors hover:bg-warm-accent-hover sm:text-sm"
                @click="handleClose"
              >
                <Icon name="solar:letter-bold-duotone" class="h-4 w-4 shrink-0" aria-hidden="true" />
                <span class="truncate">Buka Halaman Pesan</span>
              </NuxtLink>

              <a
                :href="spotifySearchUrl"
                target="_blank"
                rel="noopener noreferrer"
                class="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-full border border-warm-border bg-warm-card px-4 py-2 text-xs font-semibold text-warm-text shadow-warm-soft transition-colors hover:border-warm-accent/50 hover:bg-warm-surface hover:text-warm-accent sm:text-sm"
              >
                <Icon name="solar:headphones-round-sound-bold-duotone" class="h-4 w-4 shrink-0 text-warm-accent" aria-hidden="true" />
                <span class="truncate">Dengar Full di Spotify</span>
                <Icon name="solar:arrow-right-up-linear" class="h-3.5 w-3.5 shrink-0 opacity-75" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>
