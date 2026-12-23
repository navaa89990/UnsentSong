export interface AudioPlayOptions {
  loop?: boolean
}

let audioInstance: HTMLAudioElement | null = null
let detachAudioListeners: (() => void) | null = null

export function useAudioPlayer() {
  const currentTrackId = useState<string | null>('unsentsong-audio-track-id', () => null)
  const isPlaying = useState<boolean>('unsentsong-audio-is-playing', () => false)
  const isLoading = useState<boolean>('unsentsong-audio-is-loading', () => false)
  const audioError = useState<string | null>('unsentsong-audio-error', () => null)
  const errorTrackId = useState<string | null>('unsentsong-audio-error-track-id', () => null)

  const setTrackError = (trackId: string | null, message: string | null) => {
    audioError.value = message
    errorTrackId.value = message ? trackId : null
  }

  const clearError = () => {
    audioError.value = null
    errorTrackId.value = null
  }

  const cleanupAudio = () => {
    if (!import.meta.client) return

    if (detachAudioListeners) {
      detachAudioListeners()
      detachAudioListeners = null
    }

    if (!audioInstance) return
    audioInstance.pause()
    audioInstance.loop = false
    audioInstance.removeAttribute('src')
    audioInstance.load()
    audioInstance = null
  }

  const stop = () => {
    cleanupAudio()
    currentTrackId.value = null
    isPlaying.value = false
    isLoading.value = false
    clearError()
  }

  const toggle = async (
    trackId: string,
    previewUrl?: string | null,
    options?: AudioPlayOptions,
  ): Promise<boolean> => {
    if (!import.meta.client) return false

    const trimmedUrl = previewUrl?.trim() || ''
    if (!trimmedUrl) {
      setTrackError(trackId, 'Preview audio tidak tersedia untuk lagu ini.')
      return false
    }

    const shouldLoop = Boolean(options?.loop)
    clearError()

    // Toggle play/pause jika lagu yang sama sedang aktif dan tidak dalam kondisi error
    if (currentTrackId.value === trackId && audioInstance && !audioInstance.error) {
      audioInstance.loop = shouldLoop

      if (isPlaying.value) {
        audioInstance.pause()
        isPlaying.value = false
        isLoading.value = false
        return true
      }

      try {
        isLoading.value = true
        await audioInstance.play()
        isPlaying.value = true
        return true
      } catch (err) {
        isPlaying.value = false
        if (err instanceof DOMException && err.name === 'NotAllowedError') {
          setTrackError(
            trackId,
            'Browser memblokir pemutaran otomatis. Ketuk tombol play sekali lagi.',
          )
        } else {
          cleanupAudio()
          currentTrackId.value = null
          setTrackError(
            trackId,
            'Preview audio gagal diputar atau tidak tersedia untuk lagu ini.',
          )
        }
        return false
      } finally {
        isLoading.value = false
      }
    }

    // Hentikan audio lain yang sedang berjalan agar hanya 1 audio aktif
    cleanupAudio()

    // Set preload="none" sebelum mengatur src agar browser tidak mengunduh audio sebelum Play
    const audio = new Audio()
    audio.preload = 'none'
    audio.loop = shouldLoop
    audio.src = trimmedUrl
    audioInstance = audio

    currentTrackId.value = trackId
    isPlaying.value = false
    isLoading.value = true

    const handlePlaying = () => {
      if (audioInstance !== audio) return
      isPlaying.value = true
      isLoading.value = false
      clearError()
    }

    const handlePause = () => {
      if (audioInstance !== audio) return
      isPlaying.value = false
      isLoading.value = false
    }

    const handleEnded = () => {
      if (audioInstance !== audio || audio.loop) return
      isPlaying.value = false
      isLoading.value = false
      currentTrackId.value = null
      audio.currentTime = 0
    }

    const handleError = () => {
      if (audioInstance !== audio) return
      cleanupAudio()
      isPlaying.value = false
      isLoading.value = false
      currentTrackId.value = null
      setTrackError(
        trackId,
        'Preview audio gagal diputar atau tidak tersedia untuk lagu ini.',
      )
    }

    audio.addEventListener('playing', handlePlaying)
    audio.addEventListener('pause', handlePause)
    audio.addEventListener('ended', handleEnded)
    audio.addEventListener('error', handleError)

    detachAudioListeners = () => {
      audio.removeEventListener('playing', handlePlaying)
      audio.removeEventListener('pause', handlePause)
      audio.removeEventListener('ended', handleEnded)
      audio.removeEventListener('error', handleError)
    }

    try {
      await audio.play()
      if (audioInstance === audio) {
        isPlaying.value = true
        isLoading.value = false
      }
      return true
    } catch (err) {
      if (audioInstance !== audio) return false

      isPlaying.value = false
      isLoading.value = false

      if (err instanceof DOMException && err.name === 'NotAllowedError') {
        setTrackError(
          trackId,
          'Browser memblokir pemutaran otomatis. Ketuk tombol play sekali lagi.',
        )
      } else {
        cleanupAudio()
        currentTrackId.value = null
        setTrackError(
          trackId,
          'Preview audio gagal diputar atau tidak tersedia untuk lagu ini.',
        )
      }
      return false
    }
  }

  const isTrackPlaying = (trackId?: string | null) =>
    Boolean(trackId && currentTrackId.value === trackId && isPlaying.value)

  const isTrackLoading = (trackId?: string | null) =>
    Boolean(trackId && currentTrackId.value === trackId && isLoading.value)

  const getTrackError = (trackId?: string | null) =>
    trackId && errorTrackId.value === trackId ? audioError.value : null

  return {
    currentTrackId: readonly(currentTrackId),
    isPlaying: readonly(isPlaying),
    isLoading: readonly(isLoading),
    audioError: readonly(audioError),
    errorTrackId: readonly(errorTrackId),
    toggle,
    stop,
    clearError,
    isTrackPlaying,
    isTrackLoading,
    getTrackError,
  }
}
