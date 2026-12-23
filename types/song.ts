export interface SelectedSong {
  trackId: string
  songTitle: string
  artistName: string
  albumCoverUrl: string
  previewAudioUrl: string
}

export interface ITunesTrackResult {
  trackId?: number
  trackName?: string
  artistName?: string
  collectionName?: string
  artworkUrl100?: string
  artworkUrl60?: string
  previewUrl?: string
}

export interface ITunesSearchResponse {
  resultCount: number
  results: ITunesTrackResult[]
}
