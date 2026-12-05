import { useId, useState, type PointerEvent } from 'react'
import { BOARD_SIZE, STAR_POINTS } from '@/content/board'
import { isInside } from '@/game/board'
import type { Move, Player, Point, WinLine } from '@/game/types'
import { useSettings } from '@/stores/settings'
import { useReducedMotion } from '@/utils/motion'
import './style.css'

const SIZE = 500
const INSET = 40
const END = SIZE - INSET
const GAP = (END - INSET) / (BOARD_SIZE - 1)
const GRID = Array.from({ length: BOARD_SIZE }, (_, index) => INSET + index * GAP)

function xOf(point: Point) {
  return INSET + point.x * GAP
}

function yOf(point: Point) {
  return END - point.y * GAP
}

function pointAt(event: PointerEvent<SVGSVGElement>) {
  const rect = event.currentTarget.getBoundingClientRect()
  const visibleSize = Math.min(rect.width, rect.height)
  if (!visibleSize) return null
  const x = (event.clientX - rect.left - (rect.width - visibleSize) / 2) * SIZE / visibleSize
  const y = (event.clientY - rect.top - (rect.height - visibleSize) / 2) * SIZE / visibleSize
  const point = { x: Math.round((x - INSET) / GAP), y: Math.round((END - y) / GAP) }
  return isInside(point) ? point : null
}

type FlatBoardProps = {
  moves: Move[]
  winLines?: WinLine[]
  hintPoints?: Point[]
  hintStones?: readonly Point[]
  recommendedPoint?: Point | null
  keyboardPoint?: Point | null
  previewPoint?: Point | null
  previewPlayer?: Player
  pending?: boolean
  skipWin?: boolean
  showLastMove?: boolean
  onPoint?: (point: Point | null, pointerId: number) => void
  onHover?: (point: Point | null, pointerType: string) => void
}

export function FlatBoard({
  moves,
  winLines = [],
  hintPoints = [],
  hintStones,
  recommendedPoint,
  keyboardPoint,
  previewPoint,
  previewPlayer,
  pending,
  skipWin = false,
  showLastMove = true,
  onPoint,
  onHover,
}: FlatBoardProps) {
  const id = useId()
  const showCoordinates = useSettings((state) => state.showCoordinates)
  const presentation = useSettings((state) => state.presentation)
  const reduced = useReducedMotion()
  const animated = !reduced && presentation !== 'simple' && Boolean(onPoint)
  const lastMove = showLastMove ? moves.at(-1) : undefined
  const [previous, setPrevious] = useState(moves)
  const [recent, setRecent] = useState<Move | undefined>()
  if (previous !== moves) {
    setPrevious(moves)
    const appended = moves.length === previous.length + 1 && moves.at(-2) === previous.at(-1)
    setRecent(appended && animated ? lastMove : undefined)
  }
  const grid = GRID.map((coordinate) => `M${INSET} ${coordinate}H${END} M${coordinate} ${INSET}V${END}`).join(' ')

  return (
    <svg
      className="flat-board"
      viewBox={`0 0 ${SIZE} ${SIZE}`}
      role="img"
      aria-label={onPoint ? undefined : `俯视五子棋棋盘，${moves.length}手`}
      aria-hidden={Boolean(onPoint)}
      onPointerUp={onPoint ? (event) => onPoint(pointAt(event), event.pointerId) : undefined}
      onPointerMove={onHover ? (event) => onHover(pointAt(event), event.pointerType) : undefined}
      onPointerLeave={onHover ? (event) => onHover(null, event.pointerType) : undefined}
      data-interactive={Boolean(onPoint)}
    >
      <defs>
        <linearGradient id={`${id}-wood`} x2="1" y2="1">
          <stop stopColor="#f0ca87" />
          <stop offset="1" stopColor="#bd8146" />
        </linearGradient>
        <radialGradient id={`${id}-black`} cx=".37" cy=".27" r=".66">
          <stop stopColor="#565560" />
          <stop offset=".55" stopColor="#292830" />
          <stop offset="1" stopColor="#17161a" />
        </radialGradient>
        <radialGradient id={`${id}-white`} cx=".36" cy=".26" r=".69">
          <stop stopColor="#fffdf6" />
          <stop offset=".67" stopColor="#faf1dc" />
          <stop offset="1" stopColor="#d4bc96" />
        </radialGradient>
      </defs>
      <rect x="13" y="19" width="474" height="474" rx="18" fill="#6f412a" />
      <rect x="13" y="9" width="474" height="474" rx="17" fill={`url(#${id}-wood)`} stroke="#f6dba4" strokeWidth="2" />
      <rect x="22" y="18" width="456" height="456" rx="12" fill="none" stroke="#693b25" strokeOpacity=".24" />
      <path d={grid} fill="none" stroke="#643f2a" strokeWidth="1.2" />
      <rect x={INSET} y={INSET} width={END - INSET} height={END - INSET} fill="none" stroke="#543522" strokeWidth="2.2" />
      {STAR_POINTS.map((point) => <circle key={`${point.x},${point.y}`} cx={xOf(point)} cy={yOf(point)} r="3.4" fill="#543522" />)}
      {showCoordinates ? (
        <g fill="#563620" fontSize="11" textAnchor="middle" dominantBaseline="central">
          {GRID.map((coordinate, index) => (
            <g key={index}>
              <text x={coordinate} y="27">{String.fromCharCode(65 + index)}</text>
              <text x="27" y={SIZE - coordinate}>{index + 1}</text>
            </g>
          ))}
        </g>
      ) : null}
      {moves.map(({ point, player }) => (
        <g key={`${point.x},${point.y}`}>
          <circle cx={xOf(point)} cy={yOf(point) + 1.7} r="12.5" fill="#613b22" opacity=".36" />
          <circle
            cx={xOf(point)} cy={yOf(point)} r="12"
            fill={`url(#${id}-${player})`}
            stroke={player === 'black' ? '#131317' : '#b79b76'}
            strokeWidth=".8"
          />
        </g>
      ))}
      {recent && animated ? (
        <circle
          key={`pulse-${moves.length}-${xOf(recent.point)}-${yOf(recent.point)}`}
          className="flat-board__pulse"
          cx={xOf(recent.point)}
          cy={yOf(recent.point)}
          r="13"
        />
      ) : null}
      {winLines.map((line, index) => {
        const from = line[0]
        const to = line.at(-1)
        if (!from || !to) return null
        return (
          <path
            key={index}
            className="flat-board__win"
            data-trace={Boolean(recent && animated && !skipWin)}
            pathLength="100"
            d={`M${xOf(from)} ${yOf(from)} L${xOf(to)} ${yOf(to)}`}
          />
        )
      })}
      {lastMove ? <circle cx={xOf(lastMove.point)} cy={yOf(lastMove.point)} r="3" fill="#f5a05c" stroke="#522b26" /> : null}
      {hintPoints.map((point) => (
        <circle key={`hint-${point.x},${point.y}`} cx={xOf(point)} cy={yOf(point)} r="10" fill="none" stroke="#694525" strokeWidth="2.5" strokeDasharray="3 2" />
      ))}
      {previewPoint && previewPlayer ? (
        <circle
          cx={xOf(previewPoint)} cy={yOf(previewPoint)} r="12"
          fill={`url(#${id}-${previewPlayer})`} fillOpacity=".55"
          stroke={pending ? '#fbefba' : 'none'} strokeWidth="2.5"
        />
      ) : null}
      {hintStones?.map((point) => (
        <circle key={`related-${point.x},${point.y}`} className="flat-board__match-hint" cx={xOf(point)} cy={yOf(point)} r="10" />
      ))}
      {recommendedPoint ? (
        <path
          className="flat-board__match-recommendation"
          transform={`translate(${xOf(recommendedPoint)} ${yOf(recommendedPoint)})`}
          d="M0 -13 13 0 0 13 -13 0Z"
        />
      ) : null}
      {keyboardPoint ? (
        <rect x={xOf(keyboardPoint) - 12} y={yOf(keyboardPoint) - 12} width="24" height="24" rx="4" fill="none" stroke="#592b66" strokeWidth="2.5" />
      ) : null}
    </svg>
  )
}
