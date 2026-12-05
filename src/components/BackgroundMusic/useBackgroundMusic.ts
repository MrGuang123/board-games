import { useCallback, useEffect, useRef, useState } from 'react'
import { DEFAULT_MUSIC_TRACK_ID, MUSIC_TRACKS, type MusicTrack, type MusicTrackId } from '@/content/music'

type MusicStatus = 'paused' | 'starting' | 'playing' | 'blocked' | 'error'
type MusicPreference = { track: MusicTrack; enabled: boolean }

const STORAGE_KEY = 'board-games:music'
const DEFAULT_PREFERENCE: MusicPreference = {
  track: MUSIC_TRACKS.find(({ id }) => id === DEFAULT_MUSIC_TRACK_ID) ?? MUSIC_TRACKS[0],
  enabled: true,
}

function readPreference(): MusicPreference {
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? 'null')
    return {
      track: MUSIC_TRACKS.find(({ id }) => id === saved?.trackId) ?? DEFAULT_PREFERENCE.track,
      enabled: saved?.enabled !== false,
    }
  } catch {
    return DEFAULT_PREFERENCE
  }
}

export function useBackgroundMusic() {
  const audio = useRef<HTMLAudioElement>(null)
  const [preference, setPreference] = useState(readPreference)
  const requested = useRef(preference)
  const [status, setStatus] = useState<MusicStatus>(preference.enabled ? 'starting' : 'paused')
  const attempt = useRef(0)
  const waitingForGesture = useRef(false)

  const invalidateAttempt = useCallback(() => {
    waitingForGesture.current = false
    return ++attempt.current
  }, [])

  const start = useCallback((player: HTMLAudioElement) => {
    const src = requested.current.track.src
    const request = invalidateAttempt()
    setStatus('starting')
    if (player.getAttribute('src') !== src || player.error) player.src = src

    void player.play().then(() => {
      if (request === attempt.current) setStatus(player.paused ? 'paused' : 'playing')
    }, (error: unknown) => {
      if (request !== attempt.current) return
      const blocked = error instanceof DOMException && error.name === 'NotAllowedError'
      waitingForGesture.current = blocked
      setStatus(blocked ? 'blocked' : 'error')
    })
  }, [invalidateAttempt])

  useEffect(() => {
    const player = audio.current
    if (!player) return
    player.volume = .3

    const resumeAfterGesture = (event: Event) => {
      if (!event.isTrusted || !waitingForGesture.current) return
      if (event instanceof KeyboardEvent) {
        if (event.repeat || event.key === 'Escape') return
        const activatesControl = (event.key === 'Enter' || event.key === ' ')
          && event.target instanceof Element && event.target.closest('button, a[href], summary, input, [role="button"]')
        if (activatesControl) return
      }
      start(player)
    }
    const updatePause = () => {
      if (player.paused) setStatus((current) => current === 'playing' ? 'paused' : current)
    }
    const handleError = () => {
      if (!requested.current.enabled || !player.error) return
      invalidateAttempt()
      setStatus('error')
    }

    window.addEventListener('click', resumeAfterGesture)
    window.addEventListener('keydown', resumeAfterGesture)
    player.addEventListener('pause', updatePause)
    player.addEventListener('error', handleError)
    if (requested.current.enabled) start(player)

    return () => {
      invalidateAttempt()
      window.removeEventListener('click', resumeAfterGesture)
      window.removeEventListener('keydown', resumeAfterGesture)
      player.removeEventListener('pause', updatePause)
      player.removeEventListener('error', handleError)
      player.pause()
    }
  }, [invalidateAttempt, start])

  function remember(track: MusicTrack, enabled: boolean) {
    const next = { track, enabled }
    requested.current = next
    setPreference(next)
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ trackId: track.id, enabled }))
    } catch {
      // Playback is still available for this session.
    }
  }

  function play() {
    remember(requested.current.track, true)
    if (audio.current) start(audio.current)
  }

  function pause() {
    remember(requested.current.track, false)
    invalidateAttempt()
    audio.current?.pause()
    setStatus('paused')
  }

  function select(id: MusicTrackId) {
    const track = MUSIC_TRACKS.find((item) => item.id === id)
    if (!track) return
    remember(track, true)
    if (audio.current) start(audio.current)
  }

  return { audio, track: preference.track, status, play, pause, select }
}
