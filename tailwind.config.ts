import type { Config } from 'tailwindcss'

export default <Partial<Config>>{
  content: [
    './components/**/*.{vue,js,ts}',
    './layouts/**/*.vue',
    './pages/**/*.vue',
    './composables/**/*.{js,ts}',
    './plugins/**/*.{js,ts}',
    './app.vue',
    './error.vue',
  ],
  theme: {
    extend: {
      colors: {
        warm: {
          bg: '#FAF6F0', // Warm Cream / Parchment
          card: '#FFFDF9', // Soft Ivory
          surface: '#F5EFE6', // Warm Paper (Music Box)
          text: '#2C2520', // Deep Espresso
          muted: '#7A6F66', // Warm Taupe
          border: '#E8DFD1', // Sand / Linen
          accent: '#B86B4B', // Warm Terracotta
          'accent-hover': '#9E583B', // Deep Terracotta Hover
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        message: ['"Lavishly Yours"', 'cursive'],
        script: ['"Great Vibes"', 'cursive'],
      },
      boxShadow: {
        'warm-card':
          '0 12px 32px -12px rgba(44, 37, 32, 0.10), 0 4px 12px -4px rgba(184, 107, 75, 0.08)',
        'warm-soft': '0 4px 16px -4px rgba(44, 37, 32, 0.06)',
      },
    },
  },
  plugins: [],
}
