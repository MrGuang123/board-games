import { useRef, useState, type KeyboardEvent } from 'react'
import { BOARD_HEIGHT, BOARD_WIDTH, moveFocus, pieceAt, pointOf, sameSquare } from '@/xiangqi/board'
import type { Board, Move, Piece, Square } from '@/xiangqi/types'
import { createBoardGesture } from '@/utils/boardGesture'
import './board.css'

export type XiangqiMark = 'legal-move' | 'legal-capture' | 'selected' | 'preview' | 'keyboard-focus' | 'last-origin' | 'last-destination' | 'in-check' | 'teaching-obstacle'

type Props = {
  board: Board
  flipped: boolean
  marks: Array<{ square: Square, mark: XiangqiMark }>
  hintSquares?: readonly Square[]
  hintMove?: Move | null
  focus: Square
  ghost?: { square: Square, piece: Piece } | null
  labelFor: (square: Square) => string
  onFocus: (square: Square) => void
  onActivate: (square: Square, pointerType: string) => void
  onCancel: () => void
  onUndo?: () => void
  operable?: boolean
}

function asset(path: string) {
  const base = import.meta.env.BASE_URL || '/'
  return `${base.endsWith('/') ? base : `${base}/`}game-assets/xiangqi/${path}`
}

const SQUARES: Square[] = Array.from({ length: 90 }, (_, index) => ({ file: index % 9, rank: Math.floor(index / 9) }))

export function XiangqiBoard({
  board, flipped, marks, hintSquares, hintMove, focus, ghost = null, labelFor, onFocus, onActivate, onCancel, onUndo, operable = true,
}: Props) {
  const [gesture] = useState(createBoardGesture)
  const [keyboardFocused, setKeyboardFocused] = useState(false)
  const downSquare = useRef<Square | null>(null)
  const visibleMarks = marks.filter((mark) => mark.mark !== 'keyboard-focus')
  if (keyboardFocused) visibleMarks.push({ square: focus, mark: 'keyboard-focus' })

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
      onActivate(focus, 'keyboard')
      return
    }
    if (!event.key.startsWith('Arrow')) return
    event.preventDefault()
    const next = moveFocus(focus, event.key, flipped)
    if (next) onFocus(next)
  }

  const ghostPoint = ghost ? pointOf(ghost.square, flipped) : null
  const hintTarget = hintMove ? pointOf(hintMove.to, flipped) : null

  return (
    <div
      className="xiangqi-board"
      tabIndex={operable ? 0 : -1}
      role="application"
      aria-label={`中国象棋棋盘。${labelFor(focus)}`}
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
      <svg viewBox={`0 0 ${BOARD_WIDTH} ${BOARD_HEIGHT}`}>
        <image href={asset('board.svg')} width={BOARD_WIDTH} height={BOARD_HEIGHT} />
        {SQUARES.map((square) => {
          const point = pointOf(square, flipped)
          const piece = pieceAt(board, square)
          const itemMarks = visibleMarks.filter((mark) => sameSquare(mark.square, square))
          const hinted = piece && (
            hintSquares?.some((related) => sameSquare(related, square)) || (hintMove && sameSquare(hintMove.from, square))
          )
          return (
            <g
              key={`${square.file}-${square.rank}`}
              transform={`translate(${point.x} ${point.y})`}
              data-square={`${square.file}-${square.rank}`}
              onPointerDown={() => { downSquare.current = square }}
              onPointerUp={(event) => {
                const pointerType = gesture.take(event.pointerId)
                if (pointerType === null || !downSquare.current || !sameSquare(downSquare.current, square)) return
                onFocus(square)
                onActivate(square, pointerType)
              }}
            >
              {piece ? <PieceImage piece={piece} /> : null}
              {itemMarks.map((mark) => (
                <image key={mark.mark} href={asset(`markers/${mark.mark}.svg`)} x="-28" y="-28" width="56" height="56" />
              ))}
              {hinted ? (
                <circle r="21.5" className="xiangqi-board__hint-stone" data-hint-square={`${square.file}-${square.rank}`} aria-hidden="true" />
              ) : null}
              <circle r="24" className="xiangqi-hit" />
            </g>
          )
        })}
        {ghost && ghostPoint ? (
          <image
            href={asset(`pieces/${ghost.piece.side}-${ghost.piece.kind}.svg`)}
            x={ghostPoint.x - 26}
            y={ghostPoint.y - 26}
            width="52"
            height="52"
            className="xiangqi-ghost"
          />
        ) : null}
        {hintMove && hintTarget ? (
          <path
            d="M0 -27 27 0 0 27 -27 0Z"
            transform={`translate(${hintTarget.x} ${hintTarget.y})`}
            className="xiangqi-board__hint-destination"
            data-hint-square={`${hintMove.to.file}-${hintMove.to.rank}`}
            aria-hidden="true"
          />
        ) : null}
      </svg>
    </div>
  )
}

function PieceImage({ piece }: { piece: Piece }) {
  return <image href={asset(`pieces/${piece.side}-${piece.kind}.svg`)} x="-26" y="-26" width="52" height="52" />
}
