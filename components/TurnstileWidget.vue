<script setup lang="ts">
const TURNSTILE_SCRIPT_ID = 'cf-turnstile-api-script'
const TURNSTILE_SCRIPT_SRC =
  'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'

const token = defineModel<string>({ default: '' })

const props = defineProps<{
  siteKey: string
  error?: string
}>()

const containerRef = ref<HTMLElement | null>(null)
const widgetId = ref<string | null>(null)
const isLoading = ref(true)
const widgetError = ref<string | null>(null)
const isExpired = ref(false)
let isUnmounted = false
let pollTimer: ReturnType<typeof setTimeout> | null = null

function clearPollTimer() {
  if (pollTimer) {
    clearTimeout(pollTimer)
    pollTimer = null
  }
}

function loadTurnstileScript(): Promise<void> {
  if (!import.meta.client) return Promise.resolve()
  if (window.turnstile) return Promise.resolve()

  return new Promise((resolve, reject) => {
    const existing = document.getElementById(
      TURNSTILE_SCRIPT_ID,
    ) as HTMLScriptElement | null

    const waitForGlobal = () => {
      const startedAt = Date.now()
      const check = () => {
        if (isUnmounted) {
          clearPollTimer()
          return
        }
        if (window.turnstile) {
          clearPollTimer()
          resolve()
          return
        }
        if (Date.now() - startedAt > 8000) {
          clearPollTimer()
          reject(new Error('Turnstile timeout'))
          return
        }
        pollTimer = setTimeout(check, 60)
      }
      check()
    }

    if (existing) {
      if (existing.dataset.loaded === 'true') {
        waitForGlobal()
        return
      }
      existing.addEventListener('load', waitForGlobal, { once: true })
      existing.addEventListener(
        'error',
        () => reject(new Error('Gagal memuat skrip Turnstile')),
        { once: true },
      )
      return
    }

    const script = document.createElement('script')
    script.id = TURNSTILE_SCRIPT_ID
    script.src = TURNSTILE_SCRIPT_SRC
    script.async = true
    script.defer = true
    script.addEventListener(
      'load',
      () => {
        script.dataset.loaded = 'true'
        waitForGlobal()
      },
      { once: true },
    )
    script.addEventListener(
      'error',
      () => {
        script.remove()
        reject(new Error('Gagal memuat skrip Turnstile'))
      },
      { once: true },
    )
    document.head.appendChild(script)
  })
}

const removeWidget = () => {
  if (!import.meta.client || !window.turnstile || !widgetId.value) return
  try {
    window.turnstile.remove(widgetId.value)
  } catch {
    // Abaikan jika node sudah dibersihkan
  } finally {
    widgetId.value = null
  }
}

const renderWidget = async () => {
  if (!import.meta.client) return

  if (!props.siteKey) {
    isLoading.value = false
    widgetError.value =
      'Site key Cloudflare Turnstile belum dikonfigurasi pada environment.'
    return
  }

  isLoading.value = true
  widgetError.value = null
  isExpired.value = false
  token.value = ''

  try {
    await loadTurnstileScript()
    if (isUnmounted || !containerRef.value || !window.turnstile) return

    removeWidget()

    widgetId.value = window.turnstile.render(containerRef.value, {
      sitekey: props.siteKey,
      theme: 'light',
      size: 'flexible',
      language: 'id',
      callback: (verifiedToken: string) => {
        token.value = verifiedToken
        widgetError.value = null
        isExpired.value = false
      },
      'expired-callback': () => {
        token.value = ''
        isExpired.value = true
      },
      'timeout-callback': () => {
        token.value = ''
        isExpired.value = true
      },
      'error-callback': () => {
        token.value = ''
        widgetError.value =
          'Verifikasi keamanan mengalami kendala. Silakan muat ulang widget.'
      },
    })
  } catch {
    if (!isUnmounted) {
      widgetError.value =
        'Gagal memuat verifikasi Cloudflare Turnstile. Periksa koneksimu lalu coba lagi.'
    }
  } finally {
    if (!isUnmounted) {
      isLoading.value = false
    }
  }
}

const reset = () => {
  token.value = ''
  isExpired.value = false
  widgetError.value = null

  if (!import.meta.client) return

  if (window.turnstile && widgetId.value) {
    try {
      window.turnstile.reset(widgetId.value)
      return
    } catch {
      // Lanjut render ulang jika reset gagal
    }
  }

  renderWidget()
}

defineExpose({ reset })

onMounted(() => {
  renderWidget()
})

onUnmounted(() => {
  isUnmounted = true
  clearPollTimer()
  removeWidget()
})
</script>

<template>
  <div class="w-full min-w-0">
    <div class="mb-3 flex items-center justify-between gap-2">
      <div class="flex items-center gap-2">
        <Icon
          name="solar:shield-check-bold-duotone"
          class="h-4 w-4 shrink-0 text-warm-accent"
          aria-hidden="true"
        />
        <span class="text-xs font-semibold text-warm-text">
          Verifikasi Keamanan
        </span>
      </div>

      <span
        v-if="token"
        class="inline-flex items-center gap-1 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-emerald-700"
      >
        <Icon
          name="solar:check-circle-bold-duotone"
          class="h-3.5 w-3.5 shrink-0"
          aria-hidden="true"
        />
        <span>Terverifikasi</span>
      </span>
    </div>

    <!-- Loading skeleton saat skrip Turnstile sedang dimuat -->
    <div
      v-if="isLoading"
      class="flex min-h-[65px] w-full items-center gap-2.5 rounded-xl border border-warm-border/80 bg-warm-card/80 px-3.5 py-3 text-xs text-warm-muted"
      aria-live="polite"
    >
      <Icon
        name="solar:refresh-linear"
        class="h-4 w-4 shrink-0 animate-spin text-warm-accent"
        aria-hidden="true"
      />
      <span>Memuat verifikasi Cloudflare Turnstile...</span>
    </div>

    <!-- Container resmi widget Turnstile -->
    <div
      ref="containerRef"
      class="w-full max-w-full overflow-hidden"
      :class="isLoading ? 'hidden' : 'block'"
    />

    <!-- Pesan kedaluwarsa -->
    <div
      v-if="isExpired"
      class="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-warm-accent"
      role="status"
    >
      <span>Sesi verifikasi kedaluwarsa. Silakan verifikasi ulang.</span>
      <button
        type="button"
        class="inline-flex min-h-[44px] items-center gap-1 rounded-lg border border-warm-border bg-warm-card px-3 font-semibold text-warm-text transition-colors hover:border-warm-accent/50 hover:text-warm-accent"
        @click="reset"
      >
        <Icon name="solar:refresh-linear" class="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Muat Ulang</span>
      </button>
    </div>

    <!-- Error widget -->
    <div
      v-if="widgetError"
      class="mt-2.5 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-red-200 bg-red-50/80 px-3 py-2 text-xs text-red-700"
      role="alert"
    >
      <span class="min-w-0 flex-1">{{ widgetError }}</span>
      <button
        v-if="siteKey"
        type="button"
        class="inline-flex min-h-[44px] shrink-0 items-center gap-1 rounded-lg border border-red-200 bg-white px-3 font-semibold text-red-700 transition-colors hover:bg-red-50"
        @click="renderWidget"
      >
        <Icon name="solar:refresh-linear" class="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>Coba Lagi</span>
      </button>
    </div>

    <!-- Error validasi form -->
    <p
      v-if="error && !widgetError"
      role="alert"
      class="mt-2 flex items-center gap-1.5 text-xs font-medium text-red-600"
    >
      <Icon
        name="solar:danger-circle-bold-duotone"
        class="h-3.5 w-3.5 shrink-0"
        aria-hidden="true"
      />
      <span>{{ error }}</span>
    </p>
  </div>
</template>
