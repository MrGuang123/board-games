import { useSettings } from '@/stores/settings'
import type { Player } from '@/game/types'
import { useReducedMotion } from '@/utils/motion'
import './coach.css'

const characters = {
  black: { name: '团团', image: 'tuan-tuan.webp' },
  white: { name: '栗栗', image: 'li-li.webp' },
}

export type CoachEvent = 'welcome' | 'guide' | 'correct' | 'retry' | 'celebrate' | 'encourage'

export function Coach({
  event,
  speaker = 'black',
  text,
  compact = false,
}: {
  event: CoachEvent
  speaker?: Player
  text?: string
  compact?: boolean
}) {
  const presentation = useSettings((state) => state.presentation)
  const reduced = useReducedMotion()
  const character = characters[speaker]

  if (presentation === 'simple') return text ? <p className="text-body">{text}</p> : null

  const expressive = presentation === 'playful' || event === 'welcome' || event === 'correct' || event === 'celebrate'
  return (
    <div
      className="coach"
      data-compact={compact}
      data-event={event}
      data-animate={expressive && !reduced}
    >
      <span className="coach-portrait" aria-hidden="true">
        <span className="coach-halo" />
        <img
          key={event}
          className="coach-character"
          src={import.meta.env.BASE_URL + 'characters/' + character.image}
          width={176}
          height={176}
          decoding="async"
          draggable={false}
          alt=""
        />
        {presentation === 'playful' && !reduced && event === 'celebrate' ? (
          <span className="coach-stars">
            <i />
            <i />
            <i />
            <i />
            <i />
          </span>
        ) : null}
      </span>
      {text ? (
        <div className="min-w-0 text-left">
          <span className="text-xs font-semibold text-accent">{character.name}</span>
          <p className="mt-0.5 text-sm leading-snug text-body">{text}</p>
        </div>
      ) : null}
    </div>
  )
}
