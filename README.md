<div align="center">

# 🎵 UnsentSong

**Tulis pesan yang belum sempat tersampaikan, lengkapi dengan lagu favoritmu, lalu bagikan tautannya.**

🌐 **Live Demo:** [unsentsong.pages.dev](https://unsentsong.pages.dev)

![Nuxt 3](https://img.shields.io/badge/Nuxt_3-00DC82?style=for-the-badge&logo=nuxtdotjs&logoColor=white)
![Cloudflare Pages](https://img.shields.io/badge/Cloudflare_Pages-F38020?style=for-the-badge&logo=cloudflarepages&logoColor=white)
![Cloudflare D1](https://img.shields.io/badge/Cloudflare_D1-F38020?style=for-the-badge&logo=cloudflare&logoColor=white)
![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-38B2AC?style=for-the-badge&logo=tailwindcss&logoColor=white)

</div>

---

## ✨ Tentang UnsentSong

**UnsentSong** adalah aplikasi web sederhana untuk berbagi pesan anonim maupun personal yang disertai dengan sebuah lagu. Cocok untuk mengungkapkan perasaan, kenangan, atau catatan singkat kepada seseorang melalui musik yang mewakili momen tersebut.

> [!NOTE]
> **Catatan & Disclaimer**
>
> Proyek ini dibangun secara independen sebagai **alternatif sekaligus bentuk apresiasi (tribute)** karena layanan **"Send The Song"** sebelumnya telah dinonaktifkan oleh developer aslinya.
>
> UnsentSong tidak berafiliasi dengan pembuat aslinya dan **tidak dibuat untuk menjiplak ataupun mengklaim karya asli** — seluruh kode dan implementasi ditulis ulang secara mandiri agar konsep berbagi pesan lewat lagu tetap dapat dinikmati.

---

## 🚀 Fitur Utama

- **💌 Kirim Pesan & Cari Lagu iTunes** — Tulis pesan untuk seseorang (anonim atau dengan nama) dan cari lagu langsung melalui **iTunes Search API**.
- **🎧 Preview Audio 30 Detik** — Dengarkan cuplikan lagu berdurasi 30 detik secara langsung sebelum mengirim maupun saat membuka pesan.
- **🔗 Halaman Pesan Individual** — Setiap pesan memiliki tautan unik yang dapat dibagikan langsung ke penerima atau media sosial.
- **🛡️ Proteksi Spam Cloudflare Turnstile** — Dilengkapi verifikasi **Cloudflare Turnstile** untuk menjaga layanan tetap aman dari spam dan bot.

---

## 🛠️ Tech Stack

| Kategori | Teknologi |
| :--- | :--- |
| **Framework** | [Nuxt 3](https://nuxt.com/) (Vue 3 & TypeScript) |
| **Styling** | [Tailwind CSS](https://tailwindcss.com/) & Google Fonts |
| **Hosting & Runtime** | [Cloudflare Pages](https://pages.cloudflare.com/) |
| **Database** | [Cloudflare D1](https://developers.cloudflare.com/d1/) |
| **Music API** | [iTunes Search API](https://developer.apple.com/library/archive/documentation/AudioVideo/Conceptual/iTuneSearchAPI/) |
| **Anti-Spam** | [Cloudflare Turnstile](https://developers.cloudflare.com/turnstile/) |

---

## 💻 Menjalankan Secara Lokal

Pastikan **Node.js** (disarankan v18+) dan **npm** sudah terpasang di perangkatmu.

### 1. Clone & Install Dependencies

```bash
git clone https://github.com/<username>/sendthesongvme.git
cd sendthesongvme
npm install
```

### 2. Konfigurasi Environment Variables (`.env`)

Salin file `.env.example` menjadi `.env`:

```bash
cp .env.example .env
```

Lalu sesuaikan isinya di `.env`. Untuk development lokal, kamu dapat menggunakan dummy key resmi dari Cloudflare Turnstile (Always Pass):

```env
NUXT_PUBLIC_TURNSTILE_SITE_KEY="1x00000000000000000000AA"
TURNSTILE_SECRET_KEY="1x0000000000000000000000000000000AA"
```

### 3. Migrasi Database Lokal (Cloudflare D1)

Jalankan migrasi database lokal agar tabel D1 tersedia saat development:

```bash
npm run db:migrate:local
```

### 4. Jalankan Development Server

```bash
npm run dev
```

Aplikasi akan berjalan secara default di `http://localhost:3000`.

---

## 📄 Lisensi & Apresiasi

Dibuat dengan sepenuh hati untuk mereka yang punya pesan tak terucap dan lagu yang mewakilinya. 🎶
