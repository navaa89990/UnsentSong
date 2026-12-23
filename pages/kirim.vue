<script setup lang="ts">
import type { SelectedSong } from '~/types/song'

useSeoMeta({
  title: 'Kirim Pesan & Lagu — UnsentSong',
  description:
    'Tulis pesan singkat disertai potongan lagu favoritmu untuk seseorang, lalu lihat pratinjau kartunya secara langsung.',
})

const config = useRuntimeConfig()
const { stop: stopAudio } = useAudioPlayer()

const MAX_NAME_LENGTH = 40
const MAX_MESSAGE_LENGTH = 1500

const form = reactive({
  recipient: '',
  sender: '',
  message: '',
})

const selectedSong = ref<SelectedSong | null>(null)
const turnstileToken = ref('')
const turnstileRef = ref<{ reset: () => void } | null>(null)

const errors = reactive({
  recipient: '',
  sender: '',
  message: '',
  song: '',
  turnstile: '',
})

const isSubmitting = ref(false)
const submitNotice = ref<{
  title: string
  description: string
} | null>(null)

const recipientCount = computed(() => form.recipient.length)
const senderCount = computed(() => form.sender.length)
const messageCount = computed(() => form.message.length)
const isMessageNearLimit = computed(() => messageCount.value >= 1350)
const turnstileSiteKey = computed(() => String(config.public.turnstileSiteKey || ''))

watch(
  () => form.recipient,
  () => {
    if (errors.recipient) errors.recipient = ''
    if (submitNotice.value) submitNotice.value = null
  },
)

watch(
  () => form.sender,
  () => {
    if (errors.sender) errors.sender = ''
    if (submitNotice.value) submitNotice.value = null
  },
)

watch(
  () => form.message,
  () => {
    if (errors.message) errors.message = ''
    if (submitNotice.value) submitNotice.value = null
  },
)

watch(selectedSong, () => {
  if (errors.song) errors.song = ''
  if (submitNotice.value) submitNotice.value = null
})

watch(turnstileToken, (value) => {
  if (value && errors.turnstile) errors.turnstile = ''
  if (value && submitNotice.value) submitNotice.value = null
})

const validateForm = (): boolean => {
  let valid = true

  const recipientTrimmed = form.recipient.trim()
  const senderTrimmed = form.sender.trim()
  const messageTrimmed = form.message.trim()

  if (!recipientTrimmed) {
    errors.recipient = 'Nama penerima wajib diisi.'
    valid = false
  } else if (recipientTrimmed.length < 2) {
    errors.recipient = 'Nama penerima minimal 2 karakter.'
    valid = false
  } else if (recipientTrimmed.length > MAX_NAME_LENGTH) {
    errors.recipient = `Nama penerima maksimal ${MAX_NAME_LENGTH} karakter.`
    valid = false
  } else {
    errors.recipient = ''
  }

  if (senderTrimmed.length > MAX_NAME_LENGTH) {
    errors.sender = `Nama pengirim maksimal ${MAX_NAME_LENGTH} karakter.`
    valid = false
  } else {
    errors.sender = ''
  }

  if (!messageTrimmed) {
    errors.message = 'Isi pesan wajib ditulis.'
    valid = false
  } else if (messageTrimmed.length < 5) {
    errors.message = 'Pesan terlalu singkat, tulis minimal 5 karakter.'
    valid = false
  } else if (messageTrimmed.length > MAX_MESSAGE_LENGTH) {
    errors.message = `Pesan maksimal ${MAX_MESSAGE_LENGTH} karakter.`
    valid = false
  } else {
    errors.message = ''
  }

  if (!selectedSong.value) {
    errors.song = 'Pilih satu lagu terlebih dahulu untuk melengkapi pesanmu.'
    valid = false
  } else {
    errors.song = ''
  }

  if (!turnstileToken.value) {
    errors.turnstile = 'Selesaikan verifikasi keamanan terlebih dahulu.'
    valid = false
  } else {
    errors.turnstile = ''
  }

  return valid
}

interface FetchErrorShape {
  data?: {
    message?: string
    statusMessage?: string
  }
  statusMessage?: string
  message?: string
}

const handleSubmit = async () => {
  submitNotice.value = null

  if (!validateForm() || !selectedSong.value) {
    submitNotice.value = {
      title: 'Periksa kembali formulirmu',
      description:
        'Pastikan nama penerima, isi pesan, lagu, dan verifikasi keamanan sudah dilengkapi dengan benar.',
    }
    return
  }

  isSubmitting.value = true

  try {
    const response = await $fetch<{ id: string }>('/api/messages', {
      method: 'POST',
      body: {
        recipient_name: form.recipient.trim(),
        sender_name: form.sender.trim() || 'Anonim',
        message: form.message.trim(),
        song_title: selectedSong.value.songTitle,
        artist_name: selectedSong.value.artistName,
        album_cover_url: selectedSong.value.albumCoverUrl,
        preview_audio_url: selectedSong.value.previewAudioUrl,
        track_id: selectedSong.value.trackId,
        turnstile_token: turnstileToken.value,
      },
    })

    if (!response?.id) {
      throw new Error('Respons server tidak menyertakan ID pesan.')
    }

    stopAudio()
    await navigateTo(`/pesan/${response.id}`)
  } catch (err) {
    const fetchErr = err as FetchErrorShape
    const serverMessage =
      fetchErr?.data?.message
      || fetchErr?.data?.statusMessage
      || fetchErr?.statusMessage
      || 'Terjadi kesalahan saat mengirim pesan. Silakan coba lagi.'

    // Reset token Turnstile (token bersifat sekali pakai)
    turnstileRef.value?.reset()

    submitNotice.value = {
      title: 'Gagal mengirim pesan',
      description: serverMessage,
    }
  } finally {
    isSubmitting.value = false
  }
}

onUnmounted(() => {
  stopAudio()
})
</script>

<template>
  <div class="w-full overflow-x-clip">
    <div class="mx-auto w-full max-w-5xl px-4 pb-16 pt-6 sm:px-6 sm:pb-20 sm:pt-8">
      <!-- Tombol Kembali ke Beranda -->
      <div class="mb-6">
        <NuxtLink
          to="/"
          class="inline-flex min-h-[44px] items-center gap-2 rounded-full border border-warm-border bg-warm-card px-4 text-sm font-medium text-warm-text shadow-warm-soft transition-colors hover:border-warm-accent/50 hover:bg-warm-surface hover:text-warm-accent"
        >
          <Icon name="solar:arrow-left-linear" class="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Kembali ke Beranda</span>
        </NuxtLink>
      </div>

      <!-- Heading Halaman -->
      <header class="mb-7 max-w-2xl sm:mb-9">
        <h1 class="text-2xl font-bold leading-tight tracking-tight text-warm-text sm:text-3xl">
          Tulis Pesan &amp; Pilih
          <span class="px-0.5 font-script text-3xl font-normal leading-none text-warm-accent sm:text-4xl">
            Lagumu
          </span>
        </h1>
        <p class="mt-2 text-sm leading-relaxed text-warm-muted sm:text-base">
          Sampaikan hal yang belum sempat terucap lewat catatan singkat dan potongan lagu yang paling mewakilinya.
        </p>
      </header>

      <!-- Main 2-Column Layout (Mobile: 1 kolom, Desktop lg+: 12-col grid) -->
      <div class="grid grid-cols-1 items-start gap-8 lg:grid-cols-12 lg:gap-10">
        <!-- Kolom Kiri: Form Pengisian Pesan -->
        <section aria-labelledby="compose-form-title" class="min-w-0 lg:col-span-7">
          <form
            novalidate
            class="space-y-6 rounded-2xl border border-warm-border bg-warm-card p-4 shadow-warm-card sm:p-6"
            @submit.prevent="handleSubmit"
          >
            <div class="flex items-center gap-2 border-b border-warm-border/70 pb-3.5">
              <Icon
                name="solar:letter-bold-duotone"
                class="h-5 w-5 shrink-0 text-warm-accent"
                aria-hidden="true"
              />
              <h2 id="compose-form-title" class="text-base font-semibold text-warm-text">
                Detail Pesan
              </h2>
            </div>

            <!-- Input: Untuk (To) & Dari (From) -->
            <div class="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <!-- Untuk (To) -->
              <div class="min-w-0">
                <div class="mb-2 flex items-center justify-between gap-2">
                  <label for="input-recipient" class="text-sm font-semibold text-warm-text">
                    Untuk (To) <span class="text-warm-accent">*</span>
                  </label>
                  <span class="text-xs tabular-nums text-warm-muted">
                    {{ recipientCount }}/{{ MAX_NAME_LENGTH }}
                  </span>
                </div>
                <input
                  id="input-recipient"
                  v-model="form.recipient"
                  type="text"
                  required
                  :maxlength="MAX_NAME_LENGTH"
                  autocomplete="off"
                  placeholder="Misal: Alya"
                  :aria-invalid="Boolean(errors.recipient)"
                  :aria-describedby="errors.recipient ? 'error-recipient' : undefined"
                  class="min-h-[44px] w-full rounded-xl border bg-warm-bg/60 px-3.5 py-2.5 text-base text-warm-text placeholder:text-warm-muted/75 transition-colors focus:border-warm-accent focus:bg-warm-card focus:outline-none sm:text-sm"
                  :class="errors.recipient ? 'border-red-400/80' : 'border-warm-border'"
                >
                <p
                  v-if="errors.recipient"
                  id="error-recipient"
                  role="alert"
                  class="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600"
                >
                  <Icon name="solar:danger-circle-bold-duotone" class="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{{ errors.recipient }}</span>
                </p>
              </div>

              <!-- Dari (From) -->
              <div class="min-w-0">
                <div class="mb-2 flex items-center justify-between gap-2">
                  <label for="input-sender" class="text-sm font-semibold text-warm-text">
                    Dari (From)
                    <span class="font-normal text-warm-muted">(opsional)</span>
                  </label>
                  <span class="text-xs tabular-nums text-warm-muted">
                    {{ senderCount }}/{{ MAX_NAME_LENGTH }}
                  </span>
                </div>
                <input
                  id="input-sender"
                  v-model="form.sender"
                  type="text"
                  :maxlength="MAX_NAME_LENGTH"
                  autocomplete="off"
                  placeholder="Anonim / Seseorang"
                  :aria-invalid="Boolean(errors.sender)"
                  :aria-describedby="errors.sender ? 'error-sender' : undefined"
                  class="min-h-[44px] w-full rounded-xl border bg-warm-bg/60 px-3.5 py-2.5 text-base text-warm-text placeholder:text-warm-muted/75 transition-colors focus:border-warm-accent focus:bg-warm-card focus:outline-none sm:text-sm"
                  :class="errors.sender ? 'border-red-400/80' : 'border-warm-border'"
                >
                <p
                  v-if="errors.sender"
                  id="error-sender"
                  role="alert"
                  class="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600"
                >
                  <Icon name="solar:danger-circle-bold-duotone" class="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{{ errors.sender }}</span>
                </p>
              </div>
            </div>

            <!-- Textarea: Pesan -->
            <div class="min-w-0">
              <div class="mb-2 flex items-center justify-between gap-2">
                <label for="input-message" class="text-sm font-semibold text-warm-text">
                  Pesan <span class="text-warm-accent">*</span>
                </label>
                <span
                  class="text-xs tabular-nums transition-colors"
                  :class="isMessageNearLimit ? 'font-semibold text-warm-accent' : 'text-warm-muted'"
                >
                  {{ messageCount }}/{{ MAX_MESSAGE_LENGTH }}
                </span>
              </div>
              <textarea
                id="input-message"
                v-model="form.message"
                rows="4"
                required
                :maxlength="MAX_MESSAGE_LENGTH"
                placeholder="Tulis catatan hangat yang ingin kamu titipkan bersama lagu ini..."
                :aria-invalid="Boolean(errors.message)"
                :aria-describedby="errors.message ? 'error-message' : undefined"
                class="min-h-[132px] w-full resize-y rounded-xl border bg-warm-bg/60 px-3.5 py-3 text-base leading-relaxed text-warm-text placeholder:text-warm-muted/75 transition-colors focus:border-warm-accent focus:bg-warm-card focus:outline-none sm:text-sm"
                :class="errors.message ? 'border-red-400/80' : 'border-warm-border'"
              />
              <p
                v-if="errors.message"
                id="error-message"
                role="alert"
                class="mt-1.5 flex items-center gap-1.5 text-xs font-medium text-red-600"
              >
                <Icon name="solar:danger-circle-bold-duotone" class="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{{ errors.message }}</span>
              </p>
            </div>

            <!-- Pembatas halus -->
            <div class="border-t border-warm-border/70" aria-hidden="true" />

            <!-- Pencarian & Pemilih Lagu (iTunes Search API) -->
            <SongPicker v-model="selectedSong" :error="errors.song" />

            <!-- Pembatas halus -->
            <div class="border-t border-warm-border/70" aria-hidden="true" />

            <!-- Widget Cloudflare Turnstile (Lazy-loaded) -->
            <div
              id="turnstile-widget-slot"
              data-turnstile-slot="true"
              class="rounded-xl border border-warm-border bg-warm-surface/65 p-4"
            >
              <LazyTurnstileWidget
                ref="turnstileRef"
                v-model="turnstileToken"
                :site-key="turnstileSiteKey"
                :error="errors.turnstile"
              />
            </div>

            <!-- Notifikasi Error Submit -->
            <div
              v-if="submitNotice"
              role="alert"
              aria-live="polite"
              class="rounded-xl border border-red-200 bg-red-50/80 p-4 text-sm text-red-900"
            >
              <div class="flex items-start gap-2.5">
                <Icon
                  name="solar:danger-circle-bold-duotone"
                  class="mt-0.5 h-5 w-5 shrink-0 text-red-600"
                  aria-hidden="true"
                />
                <div class="min-w-0 flex-1">
                  <p class="font-semibold">
                    {{ submitNotice.title }}
                  </p>
                  <p class="mt-0.5 text-xs leading-relaxed opacity-90">
                    {{ submitNotice.description }}
                  </p>
                </div>
              </div>
            </div>

            <!-- Tombol Submit -->
            <button
              type="submit"
              :disabled="isSubmitting"
              class="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-full bg-warm-accent px-6 py-3 text-sm font-semibold text-warm-card shadow-warm-soft transition-colors hover:bg-warm-accent-hover disabled:cursor-not-allowed disabled:opacity-70"
            >
              <Icon
                v-if="isSubmitting"
                name="solar:refresh-linear"
                class="h-4 w-4 shrink-0 animate-spin"
                aria-hidden="true"
              />
              <Icon
                v-else
                name="solar:plain-bold-duotone"
                class="h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <span>{{ isSubmitting ? 'Mengirim Pesan...' : 'Kirim Pesan & Lagu' }}</span>
            </button>
          </form>
        </section>

        <!-- Kolom Kanan: Live Preview Kartu (Sticky di Desktop) -->
        <aside aria-labelledby="live-preview-title" class="min-w-0 lg:sticky lg:top-24 lg:col-span-5">
          <div class="mb-3 flex items-center justify-between gap-2">
            <div class="flex items-center gap-2">
              <Icon
                name="solar:eye-bold-duotone"
                class="h-4 w-4 shrink-0 text-warm-accent"
                aria-hidden="true"
              />
              <h2
                id="live-preview-title"
                class="text-xs font-semibold uppercase tracking-wider text-warm-muted"
              >
                Live Preview Kartu
              </h2>
            </div>
            <span class="rounded-full border border-warm-border bg-warm-surface px-2.5 py-0.5 text-[11px] font-medium text-warm-muted">
              Real-time
            </span>
          </div>

          <div class="mx-auto max-w-md lg:max-w-none">
            <MessageCard
              :recipient="form.recipient"
              :sender="form.sender"
              :message="form.message"
              :song-title="selectedSong?.songTitle"
              :artist-name="selectedSong?.artistName"
              :album-cover-url="selectedSong?.albumCoverUrl"
              :preview-audio-url="selectedSong?.previewAudioUrl"
              :track-id="selectedSong?.trackId"
              time-ago="Baru saja"
              is-preview
            />
          </div>

          <p class="mt-3 text-center text-xs leading-relaxed text-warm-muted lg:text-left">
            Proporsi kartu sudah disesuaikan agar nyaman di-screenshot untuk IG Story, TikTok, atau Status WA.
          </p>
        </aside>
      </div>
    </div>
  </div>
</template>
