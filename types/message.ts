export interface SongMessage {
  id: string
  recipient_name: string
  sender_name: string
  message: string
  song_title: string
  artist_name: string
  album_cover_url: string
  preview_audio_url: string | null
  track_id: string | null
  created_at: string
}

export interface MessagesListResponse {
  data: SongMessage[]
  pagination: {
    page: number
    limit: number
    hasMore: boolean
  }
}

export interface MessageModalItem {
  id: string
  recipient: string
  sender: string
  message: string
  songTitle: string
  artistName: string
  albumCoverUrl: string
  previewAudioUrl: string | null
  trackId: string | null
  timeAgo: string
  isFromDatabase: boolean
}
