<script setup lang="ts">
// Tautan donasi Trakteer
const TRAKTEER_URL = 'https://trakteer.id/auldev_/tip'

useSeoMeta({
  title: 'Dukung UnsentSong — Support Dev',
  description:
    'UnsentSong dibuat secara mandiri, gratis, dan tanpa iklan. Kamu bisa ikut dukung pengembangan UnsentSong mulai dari Rp5.000 lewat Trakteer untuk membantu biaya domain, server, dan fitur baru.',
})

interface SupportUsageItem {
  icon: string
  title: string
  description: string
}

const supportUsages: SupportUsageItem[] = [
  {
    icon: 'solar:global-bold-duotone',
    title: 'Beli domain kustom sendiri',
    description:
      'Agar alamat UnsentSong lebih ringkas, mudah diingat, dan makin cantik saat dibagikan (misal unsentsong.com).',
  },
  {
    icon: 'solar:server-square-cloud-bold-duotone',
    title: 'Biaya operasional & skalabilitas server',
    description:
      'Menjaga server dan database tetap cepat, stabil, dan sanggup menampung lonjakan pengunjung saat ramai.',
  },
  {
    icon: 'solar:hand-stars-bold-duotone',
    title: 'Pengembangan fitur baru yang lebih seru',
    description:
      'Mendukung waktu pengembangan untuk menghadirkan tema kartu baru, pengalaman audio yang lebih halus, dan fitur menarik lainnya.',
  },
]
</script>

<template>
  <div class="w-full overflow-x-clip">
    <div class="mx-auto w-full max-w-2xl px-4 pb-16 pt-6 sm:pb-20 sm:pt-8">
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

      <!-- Header Hangat -->
      <header class="mb-8 text-center sm:mb-10">
        <div
          class="mx-auto mb-4 inline-flex h-12 w-12 items-center justify-center rounded-2xl border border-warm-border bg-warm-card text-warm-accent shadow-warm-soft"
          aria-hidden="true"
        >
          <Icon name="solar:cup-hot-bold-duotone" class="h-6 w-6 shrink-0" />
        </div>

        <h1 class="text-2xl font-bold leading-tight tracking-tight text-warm-text sm:text-3xl">
          Dukung
          <span class="px-0.5 font-script text-3xl font-normal leading-none text-warm-accent sm:text-4xl">
            UnsentSong
          </span>
        </h1>

        <p class="mx-auto mt-3 max-w-xl text-sm leading-relaxed text-warm-muted sm:text-base">
          Hai! UnsentSong dibangun dan dirawat secara mandiri di waktu luang agar siapa pun bisa menitipkan perasaan lewat lagu dengan nyaman. Web ini dibuat 100% gratis untuk semua orang dan sengaja dijaga tanpa iklan yang mengganggu. Kalau kamu suka dengan karya kecil ini, traktiran kopimu akan sangat berarti.
        </p>
      </header>

      <div class="space-y-6">
        <!-- Kartu: Dipakai Untuk Apa? -->
        <section
          aria-labelledby="support-usage-title"
          class="rounded-2xl border border-warm-border bg-warm-card p-5 shadow-warm-card sm:p-6"
        >
          <div class="flex items-center gap-2.5 border-b border-warm-border/70 pb-3.5">
            <Icon
              name="solar:heart-shine-bold-duotone"
              class="h-5 w-5 shrink-0 text-warm-accent"
              aria-hidden="true"
            />
            <h2 id="support-usage-title" class="text-base font-semibold text-warm-text">
              Dipakai Untuk Apa?
            </h2>
          </div>

          <ul class="mt-4 space-y-4">
            <li
              v-for="(item, index) in supportUsages"
              :key="item.title"
              class="flex items-start gap-3.5 rounded-xl border border-warm-border/70 bg-warm-surface/60 p-3.5 sm:p-4"
            >
              <span
                class="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-warm-border bg-warm-card text-warm-accent shadow-warm-soft"
                aria-hidden="true"
              >
                <Icon :name="item.icon" class="h-5 w-5 shrink-0" />
              </span>

              <div class="min-w-0 flex-1">
                <p class="text-sm font-semibold leading-snug text-warm-text">
                  <span class="mr-1 text-warm-accent">{{ index + 1 }}.</span>
                  {{ item.title }}
                </p>
                <p class="mt-1 break-words text-xs leading-relaxed text-warm-muted sm:text-sm">
                  {{ item.description }}
                </p>
              </div>
            </li>
          </ul>
        </section>

        <!-- Area Tombol Donasi -->
        <section
          aria-labelledby="donation-actions-title"
          class="rounded-2xl border border-warm-border bg-warm-card p-5 shadow-warm-card sm:p-6"
        >
          <div class="text-center">
            <h2 id="donation-actions-title" class="text-base font-semibold text-warm-text">
              Kirim Dukungan
            </h2>
            <p class="mt-1 text-xs leading-relaxed text-warm-muted sm:text-sm">
              Kamu bisa ikut dukung pengembangan UnsentSong mulai dari Rp5.000 lewat Trakteer.
            </p>
          </div>

          <div class="mt-5 flex flex-col">
            <!-- Tombol Utama: Trakteer -->
            <a
              :href="TRAKTEER_URL"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex min-h-[52px] w-full items-center justify-center gap-2.5 rounded-full bg-warm-accent px-5 py-3 text-center text-sm font-semibold text-warm-card shadow-warm-soft transition-colors hover:bg-warm-accent-hover focus:outline-none focus-visible:ring-2 focus-visible:ring-warm-accent focus-visible:ring-offset-2 focus-visible:ring-offset-warm-card sm:px-6"
            >
              <Icon
                name="solar:cup-hot-bold-duotone"
                class="h-5 w-5 shrink-0"
                aria-hidden="true"
              />
              <span class="min-w-0 break-words leading-snug">
                Dukung via Trakteer (QRIS / E-Wallet)
              </span>
              <Icon
                name="solar:arrow-right-up-linear"
                class="h-4 w-4 shrink-0 opacity-90"
                aria-hidden="true"
              />
            </a>
          </div>
        </section>

        <!-- Kotak Dukungan Gratis -->
        <section
          aria-labelledby="free-support-title"
          class="rounded-2xl border border-warm-border bg-warm-surface/85 p-5 text-center sm:p-6"
        >
          <div
            class="mx-auto mb-3 inline-flex h-10 w-10 items-center justify-center rounded-full border border-warm-border bg-warm-card text-warm-accent"
            aria-hidden="true"
          >
            <Icon name="solar:hand-heart-bold-duotone" class="h-5 w-5 shrink-0" />
          </div>

          <h2 id="free-support-title" class="text-base font-semibold text-warm-text">
            Belum bisa donasi? Tidak apa-apa sama sekali!
          </h2>

          <p class="mx-auto mt-2 max-w-lg text-xs leading-relaxed text-warm-muted sm:text-sm">
            Membagikan kartu <span class="font-semibold text-warm-text">UnsentSong</span> ke TikTok, IG Story, atau sekadar mengirim pesan hangat ke orang tersayang sudah sangat membantu tempat kecil ini terus tumbuh dan dikenal lebih banyak orang.
          </p>

          <div class="mt-5 flex justify-center">
            <NuxtLink
              to="/kirim"
              class="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full border border-warm-accent/35 bg-warm-card px-5 py-2.5 text-sm font-semibold text-warm-accent shadow-warm-soft transition-colors hover:border-warm-accent hover:bg-warm-accent hover:text-warm-card sm:w-auto"
            >
              <Icon
                name="solar:plain-bold-duotone"
                class="h-4 w-4 shrink-0"
                aria-hidden="true"
              />
              <span>Kirim Pesan Sekarang</span>
            </NuxtLink>
          </div>
        </section>
      </div>
    </div>
  </div>
</template>
