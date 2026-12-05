import { useEffect, useId, useRef } from 'react'
import { buttonClass } from '@/components/Button/styles'
import { MUSIC_TRACKS } from '@/content/music'
import { useBackgroundMusic } from './useBackgroundMusic'
import './style.css'

export function BackgroundMusic() {
  const playlist = useRef<HTMLDetailsElement>(null)
  const summary = useRef<HTMLElement>(null)
  const trackTitle = useId()
  const { audio, track, status, play, pause, select } = useBackgroundMusic()
  const playing = status === 'playing' || status === 'starting'
  const action = playing ? '暂停背景音乐' : status === 'error' ? '重试播放背景音乐' : '播放背景音乐'

  useEffect(() => {
    const closeOutside = (event: PointerEvent) => {
      const details = playlist.current
      if (details?.open && event.target instanceof Node && !details.contains(event.target)) details.open = false
    }

    document.addEventListener('pointerdown', closeOutside)
    return () => document.removeEventListener('pointerdown', closeOutside)
  }, [])

  const closePlaylist = () => {
    if (!playlist.current?.open) return
    playlist.current.open = false
    summary.current?.focus()
  }

  return (
    <footer className="background-music" aria-label="背景音乐">
      <audio ref={audio} preload="none" loop />
      <button
        type="button"
        className={buttonClass('ghost', 'background-music__transport')}
        aria-label={action}
        title={action}
        onClick={playing ? pause : play}
      >
        <svg viewBox="0 0 20 20" width="18" height="18" fill="currentColor" aria-hidden="true">
          {playing ? <path d="M5 4h3v12H5zm7 0h3v12h-3z" /> : <path d="m6 4 10 6-10 6z" />}
        </svg>
      </button>
      <details
        className="background-music__playlist"
        ref={playlist}
        onKeyDown={(event) => {
          if (event.key !== 'Escape' || !playlist.current?.open) return
          event.preventDefault()
          event.stopPropagation()
          closePlaylist()
        }}
        onBlur={(event) => {
          if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false
        }}
      >
        <summary className="background-music__summary" ref={summary} aria-label="音乐" aria-describedby={trackTitle}>
          <span>音乐</span>
          <span id={trackTitle} className="background-music__title">{track.title}</span>
          <span className="background-music__arrow" aria-hidden="true">▴</span>
        </summary>
        <ul className="background-music__tracks" aria-label="曲目">
          {MUSIC_TRACKS.map((song) => (
            <li key={song.id}>
              <button
                type="button"
                className="background-music__track"
                aria-pressed={song.id === track.id}
                onClick={() => {
                  select(song.id)
                  closePlaylist()
                }}
              >
                <span>{song.title}</span>
                <span className="background-music__artist">{song.artist}</span>
              </button>
            </li>
          ))}
        </ul>
      </details>
      <span className="background-music__status" role="status">
        {status === 'blocked' ? '点按播放' : status === 'error' ? '加载失败' : null}
      </span>
    </footer>
  )
}
