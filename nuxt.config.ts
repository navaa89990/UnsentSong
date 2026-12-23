// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
  compatibilityDate: '2024-11-01',
  devtools: { enabled: true },

  modules: [
    '@nuxtjs/tailwindcss',
    '@nuxtjs/google-fonts',
    '@nuxt/icon',
    'nitro-cloudflare-dev',
  ],

  icon: {
    mode: 'svg',
    serverBundle: {
      collections: ['solar'],
    },
    clientBundle: {
      scan: true,
    },
  },

  css: ['~/assets/css/main.css'],

  tailwindcss: {
    cssPath: '~/assets/css/main.css',
    configPath: 'tailwind.config.ts',
  },

  googleFonts: {
    families: {
      'Lavishly Yours': [400],
      'Great Vibes': [400],
      'Plus Jakarta Sans': [400, 500, 600, 700],
    },
    display: 'swap',
    download: false,
    preconnect: true,
  },

  runtimeConfig: {
    turnstileSecretKey: process.env.TURNSTILE_SECRET_KEY || '',
    public: {
      turnstileSiteKey: process.env.NUXT_PUBLIC_TURNSTILE_SITE_KEY || '',
      siteName: 'UnsentSong',
    },
  },

  app: {
    head: {
      htmlAttrs: {
        lang: 'id',
      },
      title: 'UnsentSong — Kirim Pesan Lewat Lagu',
      meta: [
        { charset: 'utf-8' },
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        {
          name: 'description',
          content:
            'Tulis catatan singkat disertai potongan lagu favoritmu untuk seseorang, lalu bagikan tautannya.',
        },
        { name: 'theme-color', content: '#FAF6F0' },
      ],
    },
  },

  nitro: {
    preset: 'cloudflare-pages',
  },
})
