CREATE TABLE IF NOT EXISTS messages (
  id TEXT PRIMARY KEY,
  recipient_name TEXT NOT NULL,
  sender_name TEXT NOT NULL DEFAULT 'Anonymous',
  message TEXT NOT NULL,
  song_title TEXT NOT NULL,
  artist_name TEXT NOT NULL,
  album_cover_url TEXT NOT NULL,
  preview_audio_url TEXT,
  track_id TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP NOT NULL
);

-- Index untuk mempercepat pencarian nama penerima & urutan terbaru
CREATE INDEX IF NOT EXISTS idx_messages_recipient ON messages (recipient_name COLLATE NOCASE);
CREATE INDEX IF NOT EXISTS idx_messages_created_at ON messages (created_at DESC);
