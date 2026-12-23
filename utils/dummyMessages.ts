export interface DummySongMessage {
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
  isFromDatabase: false
}

/**
 * Contoh kartu pesan di bagian atas halaman utama (`pages/index.vue`).
 * `preview_audio_url` dan `album_cover_url` akan otomatis diselesaikan secara on-demand
 * via iTunes Search API (.m4a valid & selalu segar) saat user menekan tombol Play.
 */
export const SAMPLE_HERO_MESSAGE: DummySongMessage = {
  id: 'dummy-hero-evaluasi',
  recipient: 'Alya',
  sender: 'Raka',
  message:
    'Semoga lagu ini bikin harimu sedikit lebih ringan. Jangan lupa istirahat ya.',
  songTitle: 'Evaluasi',
  artistName: 'Hindia',
  album_cover_url:
    'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/cc/2f/f9/cc2ff98b-fbcc-4bd5-4958-0736273839b3/810009352181_Cover.jpg/300x300bb.jpg',
  preview_audio_url: null,
  track_id: null,
  timeAgo: '2 jam lalu',
  isFromDatabase: false,
}

/**
 * Data dummy statis untuk section marquee (`MessageMarqueeSection.vue`) ketika data
 * Cloudflare D1 masih kurang dari 8 pesan.
 * Cover album memakai URL statis agar render awal halaman utama tetap instan tanpa
 * request iTunes di awal; URL preview audio iTunes (.m4a) diselesaikan on-demand &
 * di-cache saat kartu dibuka atau diputar sehingga tidak pernah mati/kedaluwarsa.
 */
export const STATIC_DUMMY_MESSAGES: DummySongMessage[] = [
  {
    id: 'dummy-1',
    recipient: 'Nadia',
    sender: 'Dimas',
    message:
      'Kalau hari ini terasa terlalu ramai, semoga lagu ini bisa jadi tempatmu bernapas sebentar.\n\nKamu tidak harus selalu terlihat kuat di depan semua orang. Pelan-pelan saja, yang penting kamu tetap pulang dengan hati yang tenang.',
    songTitle: 'Secukupnya',
    artistName: 'Hindia',
    album_cover_url:
      'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/cc/2f/f9/cc2ff98b-fbcc-4bd5-4958-0736273839b3/810009352181_Cover.jpg/300x300bb.jpg',
    preview_audio_url: null,
    track_id: null,
    timeAgo: '12 menit lalu',
    isFromDatabase: false,
  },
  {
    id: 'dummy-2',
    recipient: 'Hana',
    sender: 'Reza',
    message:
      'Kadang yang paling sulit bukan melupakan, tapi menerima bahwa kita pernah sedekat itu lalu kini hanya bisa saling mendoakan dari kejauhan.\n\nSemoga di tempatmu sekarang, semuanya terasa jauh lebih hangat dan ramah untukmu.',
    songTitle: 'Lantas',
    artistName: 'Juicy Luicy',
    album_cover_url:
      'https://is1-ssl.mzstatic.com/image/thumb/Music114/v4/50/d8/9c/50d89c7d-3083-cbfa-6b4b-f783c9556d7d/192641578595_Cover.jpg/300x300bb.jpg',
    preview_audio_url: null,
    track_id: null,
    timeAgo: '18 menit lalu',
    isFromDatabase: false,
  },
  {
    id: 'dummy-3',
    recipient: 'Raka',
    sender: 'Salsa',
    message:
      'Lucu ya, setiap lagu ini diputar di kafe atau lewat di beranda, ingatanku selalu balik ke sore itu waktu hujan turun dan kita malah sibuk ketawa soal hal-hal kecil.',
    songTitle: 'About You',
    artistName: 'The 1975',
    album_cover_url:
      'https://is1-ssl.mzstatic.com/image/thumb/Music112/v4/ec/35/84/ec35841a-f7d1-71dd-fcb8-38e8f6c62d83/196922101519_Cover.jpg/300x300bb.jpg',
    preview_audio_url: null,
    track_id: null,
    timeAgo: '45 menit lalu',
    isFromDatabase: false,
  },
  {
    id: 'dummy-4',
    recipient: 'Dito',
    sender: 'Mila',
    message:
      'Jangan terlalu keras sama diri sendiri ya, kamu sudah berusaha sejauh ini. Kalau capek, berhenti sebentar bukan berarti kamu kalah—itu cuma tanda kamu butuh istirahat.',
    songTitle: 'seasons',
    artistName: 'wave to earth',
    album_cover_url:
      'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/fa/c5/61/fac561dc-8db4-b2e9-d3db-6e246da72bfa/5054197890017.jpg/300x300bb.webp',
    preview_audio_url: null,
    track_id: null,
    timeAgo: '2 jam lalu',
    isFromDatabase: false,
  },
  {
    id: 'dummy-5',
    recipient: 'Kezia',
    sender: 'Fajar',
    message:
      'Ke mana pun langkahmu pergi nanti, semoga hal-hal baik selalu menemani dan semua doa kecil yang kamu simpan diam-diam pelan-pelan menemukan jalannya.',
    songTitle: 'Monokrom',
    artistName: 'Tulus',
    album_cover_url:
      'https://is1-ssl.mzstatic.com/image/thumb/Music116/v4/6f/18/10/6f1810e0-2d6a-a456-1362-de607c70408a/cover.jpg/375x375bb.webp',
    preview_audio_url: null,
    track_id: null,
    timeAgo: '3 jam lalu',
    isFromDatabase: false,
  },
  {
    id: 'dummy-6',
    recipient: 'Vina',
    sender: 'Bagas',
    message:
      'Semoga pundakmu selalu cukup kuat, dan kalau lelah, kamu tahu harus pulang ke mana.\n\nTerima kasih sudah jadi rumah yang paling teduh bahkan di hari-hari ketika aku sendiri bingung harus mulai bercerita dari mana.',
    songTitle: 'Bertaut',
    artistName: 'Nadin Amizah',
    album_cover_url:
      'https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/d5/3c/16/d53c1625-bdbc-b463-c309-5b0de8fde1f6/cover.jpg/300x300bb.webp',
    preview_audio_url: null,
    track_id: null,
    timeAgo: '4 jam lalu',
    isFromDatabase: false,
  },
  {
    id: 'dummy-7',
    recipient: 'Gibran',
    sender: 'Laras',
    message:
      'Entah sejak kapan, tapi setiap dengar melodi ini aku selalu kepikiran senyummu dan cara kamu selalu berusaha bikin orang di sekitarmu merasa nyaman.',
    songTitle: 'blue',
    artistName: 'yung kai',
    album_cover_url:
      'https://is1-ssl.mzstatic.com/image/thumb/Music211/v4/01/ad/41/01ad4133-d04a-1408-63b0-b970ff7c38f2/4099964202458.jpg/300x300bb.jpg',
    preview_audio_url: null,
    track_id: null,
    timeAgo: '6 jam lalu',
    isFromDatabase: false,
  },
  {
    id: 'dummy-8',
    recipient: 'Tiara',
    sender: 'Kevin',
    message:
      'Kopi sore tadi enak banget, tapi obrolan sama kamu jauh lebih susah dilupain. Lain kali kita jalan lagi tanpa buru-buru lihat jam ya.',
    songTitle: 'Sialan',
    artistName: 'Adrian Khalif & Juicy Luicy',
    album_cover_url:
      'https://is1-ssl.mzstatic.com/image/thumb/Music126/v4/87/f7/c8/87f7c820-0f88-f838-0d2c-6774809f83cc/196922725104_Cover.jpg/300x300bb.webp',
    preview_audio_url: null,
    track_id: null,
    timeAgo: '8 jam lalu',
    isFromDatabase: false,
  },
]
