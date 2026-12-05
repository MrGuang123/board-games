import { useRef, useState, type KeyboardEvent } from 'react'
import { arrowTarget, campOutline, hole, HOLES, verticalNeighbor } from '@/checkers/board'
import { targetRegion } from '@/checkers/rules'
import type { Occupants, Side } from '@/checkers/types'
import { createBoardGesture } from '@/utils/boardGesture'
import './board.css'

export type BoardMark = 'move' | 'jump' | 'selected' | 'focus' | 'preview' | 'last-origin' | 'last-end' | 'hint'

type Props = {
  occupants: Occupants
  turn: Side | null
  marks: Array<{ id: string, mark: BoardMark }>
  route?: string[]
  hintHoles?: readonly string[]
  hintRoute?: readonly string[]
  ghost?: { id: string, side: Side } | null
  focusId: string
  onFocus: (id: string) => void
  onActivate: (id: string, pointerType: string) => void
  onCancel: () => void
  onUndo?: () => void
  labelFor: (id: string) => string
  reducedMotion?: boolean
  operable?: boolean
}

function asset(file: string) {
  const base = import.meta.env.BASE_URL || '/'
  return `${base.endsWith('/') ? base : `${base}/`}game-assets/chinese-checkers/${file}`
}

const MARKERS = asset('markers.svg')

export function CheckersBoard({
  occupants, turn, marks, route = [], hintHoles, hintRoute, ghost = null, focusId, onFocus, onActivate, onCancel, onUndo, labelFor, reducedMotion = false, operable = true,
}: Props) {
  const [gesture] = useState(createBoardGesture)
  const [keyboardFocused, setKeyboardFocused] = useState(false)
  const downId = useRef<string | null>(null)
  const preferRight = useRef(false)
  const outline = turn ? campOutline(targetRegion(turn)) : null
  const points = route.map((id) => hole(id)).map((item) => `${item.x},${item.y}`).join(' ')
  const suggestion = hintRoute?.map(hole) ?? []
  const visibleMarks = marks.filter((mark) => mark.mark !== 'focus')
  if (keyboardFocused) visibleMarks.push({ id: focusId, mark: 'focus' })

  const onKeyDown = (event: KeyboardEvent) => {
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z') {
      if (!onUndo) return
      event.preventDefault()
      onUndo()
      return
    }
    if (event.key === 'Escape') {
      event.preventDefault()
      onCancel()
      return
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      onActivate(focusId, 'keyboard')
      return
    }
    if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
      event.preventDefault()
      const next = verticalNeighbor(focusId, event.key, preferRight.current)
      preferRight.current = !preferRight.current
      if (next) onFocus(next)
      return
    }
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    const next = arrowTarget(focusId, event.key)
    if (next) onFocus(next)
  }

  return (
    <div
      className={reducedMotion ? 'checkers-board is-still' : 'checkers-board'}
      tabIndex={operable ? 0 : -1}
      role="application"
      aria-label={`跳棋棋盘。${labelFor(focusId)}`}
      onKeyDown={onKeyDown}
      onFocus={(event) => setKeyboardFocused(event.currentTarget.matches(':focus-visible'))}
      onBlur={() => setKeyboardFocused(false)}
      onPointerDownCapture={(event) => {
        setKeyboardFocused(false)
        if (gesture.down(event.nativeEvent)) onCancel()
      }}
      onPointerMoveCapture={(event) => {
        if (gesture.move(event.nativeEvent)) onCancel()
      }}
      onPointerUpCapture={(event) => {
        if (gesture.up(event.nativeEvent)) onCancel()
      }}
      onPointerCancel={() => {
        gesture.cancel()
        onCancel()
      }}
    >
      <svg viewBox="0 0 640 640">
        <image href={asset('board.svg')} width="640" height="640" />
        {outline ? <polygon points={outline} className="target-camp" /> : null}
        {suggestion.length > 1 ? (
          <polyline
            className="checkers-board__hint-route"
            points={suggestion.map(({ x, y }) => `${x},${y}`).join(' ')}
            aria-hidden="true"
          />
        ) : null}
        {points ? <polyline points={points} className="jump-route" /> : null}
        {HOLES.map((item) => {
          const owner = occupants[item.id]
          const itemMarks = visibleMarks.filter((mark) => mark.id === item.id)
          return (
            <g
              key={item.id}
              transform={`translate(${item.x} ${item.y})`}
              data-hole={item.id}
              onPointerDown={() => { downId.current = item.id }}
              onPointerUp={(event) => {
                const pointerType = gesture.take(event.pointerId)
                if (pointerType === null || downId.current !== item.id) return
                onFocus(item.id)
                onActivate(item.id, pointerType)
              }}
            >
              {owner ? (
                <image
                  href={asset(owner === 'coral' ? 'piece-coral.svg' : 'piece-jade.svg')}
                  x="-16.5"
                  y="-16.5"
                  width="33"
                  height="33"
                />
              ) : null}
              {itemMarks.map((mark) => (
                <use key={mark.mark} href={`${MARKERS}#${mark.mark}`} x="-20" y="-20" width="40" height="40" />
              ))}
              {owner && (hintHoles?.includes(item.id) || suggestion[0]?.id === item.id) ? (
                <circle r="13.5" className="checkers-board__hint-stone" data-hint-hole={item.id} aria-hidden="true" />
              ) : null}
              <circle r="18" className="hole-hit" />
            </g>
          )
        })}
        {ghost ? (
          <image
            href={asset(ghost.side === 'coral' ? 'piece-coral.svg' : 'piece-jade.svg')}
            x={hole(ghost.id).x - 16.5}
            y={hole(ghost.id).y - 16.5}
            width="33"
            height="33"
            className="ghost-piece"
          />
        ) : null}
        {route.slice(1).map((id, index) => (
          <text key={`${id}-${index}`} x={hole(id).x} y={hole(id).y - 22} className="jump-index">{index + 1}</text>
        ))}
        {suggestion.slice(1).map(({ id, x, y }, index) => (
          <g key={id} transform={`translate(${x} ${y})`} className="checkers-board__hint-step" aria-hidden="true">
            <path
              d={index === suggestion.length - 2 ? 'M0 -13 13 0 0 13 -13 0Z' : 'M0 -7 7 0 0 7 -7 0Z'}
              className="checkers-board__hint-landing"
              data-hint-hole={id}
            />
            {suggestion.length > 2 ? <text y="23" className="checkers-board__hint-index">{index + 1}</text> : null}
          </g>
        ))}
      </svg>
    </div>
  )
}
