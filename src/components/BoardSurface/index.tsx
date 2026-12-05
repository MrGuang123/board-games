import { Component, lazy, Suspense, useEffect, useId, useLayoutEffect, useRef, useState } from 'react'
import type { KeyboardEvent, ReactNode } from 'react'
import { FlatBoard } from '@/components/FlatBoard'
import { BOARD_SIZE } from '@/content/board'
import { DEMO_MOVES } from '@/content/demo'
import { getCell } from '@/game/board'
import { formatPoint } from '@/game/notation'
import type { Cell, Move, Player, Point, WinLine } from '@/game/types'
import { useSettings } from '@/stores/settings'
import { useUi } from '@/stores/ui'
import { createBoardGesture } from '@/utils/boardGesture'
import { needsConfirm } from '@/utils/confirm'
import { supportsWebGL2 } from '@/utils/webgl'
import './style.css'

const GameCanvas = lazy(async () => ({ default: (await import('@/components/GameCanvas')).GameCanvas }))

type BoardSurfaceInput = {
  board: Cell[]
  player: Player
  enabled: boolean
  blockedReason?: string
  onPoint: (point: Point) => void
  onOccupied: (point: Point) => void
  onUndo?: () => void
}

type BoardSurfaceProps = {
  mode?: 'play' | 'showcase' | 'learn'
  moves?: Move[]
  winLines?: WinLine[]
  hintPoints?: Point[]
  hintStones?: readonly Point[]
  recommendedPoint?: Point | null
  stonesKey?: string
  resetKey?: string | number
  showLastMove?: boolean
  showConfirmationButtons?: boolean
  input?: BoardSurfaceInput
  onReady?: () => void
}

const KEY_DIRECTIONS: Record<string, { x: number; y: number }> = {
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
  ArrowDown: { x: 0, y: -1 },
  ArrowUp: { x: 0, y: 1 },
}

function samePoint(first: Point | null, second: Point) {
  return first?.x === second.x && first.y === second.y
}

function clampCoordinate(value: number) {
  return Math.min(BOARD_SIZE - 1, Math.max(0, value))
}

function side(player: Player) {
  return player === 'black' ? '黑棋' : '白棋'
}

export function BoardSurface({
  mode = 'play',
  moves,
  winLines,
  hintPoints,
  hintStones,
  recommendedPoint,
  stonesKey,
  resetKey,
  showLastMove = true,
  showConfirmationButtons = true,
  input,
  onReady,
}: BoardSurfaceProps) {
  const view = useSettings((state) => state.boardView)
  const confirm = useSettings((state) => state.confirm)
  const [webgl] = useState(supportsWebGL2)
  const [contextLost, setContextLost] = useState(false)
  const pending = useUi((state) => state.pendingPoint)
  const hover = useUi((state) => state.hoverPoint)
  const skipWin = useUi((state) => mode === 'play' && state.winSkipped)
  const [notice, setNotice] = useState<{ key: BoardSurfaceProps['resetKey']; text: string } | null>(null)
  const [keyboardPoint, setKeyboardPoint] = useState({ x: 7, y: 7 })
  const [keyboardFocused, setKeyboardFocused] = useState(false)
  const surface = useRef<HTMLDivElement>(null)
  const [gesture] = useState(createBoardGesture)
  const hintId = useId()
  const fallback = !webgl || contextLost
  const flat = view === '2d' || fallback
  const active = Boolean(input?.enabled)

  useLayoutEffect(() => {
    return () => {
      gesture.cancel()
      clearPreview()
    }
  }, [flat, gesture, input?.board, resetKey, active])

  useEffect(() => {
    if (flat) onReady?.()
  }, [flat, onReady])

  const focusPoint = keyboardFocused ? keyboardPoint : null
  const pendingPoint = active ? pending : null
  const localConfirmationPoint = showConfirmationButtons ? pendingPoint : null
  const preview = pendingPoint ?? hover
  const availablePreview = active && preview && input && !getCell(input.board, preview) ? preview : null
  const visibleMoves = moves ?? (mode === 'showcase' ? DEMO_MOVES : [])
  const activeNotice = notice?.key === resetKey ? notice?.text : undefined
  const feedback = pendingPoint ? `${formatPoint(pendingPoint)} 待确认` :
    activeNotice ?? (fallback ? '已使用平面棋盘' : '')

  const notify = (text: string) => setNotice({ key: resetKey, text })
  const cancel = () => {
    gesture.cancel()
    clearPreview()
  }

  const choose = (point: Point | null, confirmTouch = false) => {
    if (!input) return
    const ui = useUi.getState()
    if (!input.enabled || ui.activeDialog || ui.isClearing) {
      cancel()
      if (!ui.activeDialog) notify(input.blockedReason ?? '这一步请先看屏幕上的提示。')
      return
    }
    if (!point) {
      cancel()
      notify('请点棋盘线的交叉点。')
      return
    }
    if (getCell(input.board, point)) {
      cancel()
      input.onOccupied(point)
      notify(`${formatPoint(point)} 已有棋子，试试一个空点。`)
      return
    }
    if (confirmTouch && !samePoint(ui.pendingPoint, point)) {
      ui.setPendingPoint(point)
      ui.setHoverPoint(null)
      setNotice(null)
      return
    }
    clearPreview()
    setNotice(null)
    input.onPoint(point)
  }

  const onPointerPoint = (point: Point | null, pointerId: number) => {
    const pointerType = gesture.take(pointerId)
    if (pointerType === null) return
    choose(point, needsConfirm(confirm, pointerType))
  }

  const onHover = (point: Point | null, pointerType: string) => {
    if (pointerType === 'touch' || !active) return
    const ui = useUi.getState()
    const unchanged = point ? samePoint(ui.hoverPoint, point) : ui.hoverPoint === null
    if (!unchanged) ui.setHoverPoint(point)
  }

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.target !== event.currentTarget || !input || useUi.getState().activeDialog) return
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'z' && input.onUndo) {
      event.preventDefault()
      input.onUndo()
      return
    }
    const direction = KEY_DIRECTIONS[event.key]
    if (direction) {
      event.preventDefault()
      setKeyboardFocused(true)
      setKeyboardPoint((point) => ({
        x: clampCoordinate(point.x + direction.x),
        y: clampCoordinate(point.y + direction.y),
      }))
      return
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      if (!event.repeat) choose(keyboardPoint, needsConfirm(useSettings.getState().confirm, 'keyboard'))
    } else if (event.key === 'Escape') {
      cancel()
    }
  }

  const cell = input && focusPoint ? getCell(input.board, focusPoint) : null
  const keyboardNotice = focusPoint && input
    ? `${formatPoint(focusPoint)}，${cell ? `已有${side(cell)}` : '空点'}。${active ? `到${side(input.player)}。` : input.blockedReason ?? ''}`
    : ''

  return (
    <div className="board-surface" data-renderer={flat ? '2d' : '3d'} data-fallback={fallback}>
      <div
        className="board-surface__stage"
        ref={surface}
        role={input ? 'group' : undefined}
        aria-label={input ? '五子棋棋盘' : undefined}
        aria-describedby={input ? hintId : undefined}
        tabIndex={input ? 0 : undefined}
        onKeyDown={onKeyDown}
        onFocus={(event) => setKeyboardFocused(event.currentTarget.matches(':focus-visible'))}
        onBlur={() => setKeyboardFocused(false)}
        onPointerDownCapture={(event) => {
          if (!input) return
          setKeyboardFocused(false)
          if (gesture.down(event.nativeEvent)) clearPreview()
        }}
        onPointerMoveCapture={(event) => {
          if (gesture.move(event.nativeEvent)) clearPreview()
        }}
        onPointerUpCapture={(event) => {
          if (gesture.up(event.nativeEvent)) clearPreview()
        }}
        onPointerCancel={cancel}
        onPointerLeave={(event) => {
          if (event.buttons) cancel()
        }}
        onWheelCapture={mode === 'play' && !flat ? cancel : undefined}
      >
        {flat ? (
          <FlatBoard
            moves={visibleMoves}
            winLines={winLines}
            hintPoints={hintPoints}
            hintStones={hintStones}
            recommendedPoint={recommendedPoint}
            keyboardPoint={focusPoint}
            previewPoint={availablePreview}
            previewPlayer={input?.player}
            pending={Boolean(pendingPoint)}
            skipWin={skipWin}
            showLastMove={showLastMove}
            onPoint={input ? onPointerPoint : undefined}
            onHover={input ? onHover : undefined}
          />
        ) : (
          <CanvasBoundary onFailure={() => setContextLost(true)}>
            <Suspense fallback={<p className="board-surface__loading" role="status">正在准备棋盘…</p>}>
              <GameCanvas
                mode={mode}
                moves={moves}
                winLines={winLines}
                hintPoints={hintPoints}
                hintStones={hintStones}
                recommendedPoint={recommendedPoint}
                stonesKey={stonesKey}
                showLastMove={showLastMove}
                keyboardPoint={focusPoint}
                input={input}
                onPoint={input ? onPointerPoint : undefined}
                onHover={input ? onHover : undefined}
                onReady={onReady}
                onContextLost={() => setContextLost(true)}
              />
            </Suspense>
          </CanvasBoundary>
        )}
      </div>
      {input ? (
        <div className="board-surface__controls">
          <p id={hintId} className="sr-only">用方向键选择交叉点，按回车或空格落子。</p>
          <p className="sr-only" aria-live="polite">{keyboardNotice}</p>
          <div className={localConfirmationPoint ? 'board-surface__confirmation' : undefined}>
            <p className="board-surface__notice" role="status">{feedback}</p>
            {localConfirmationPoint ? (
              <>
                <button type="button" onClick={(event) => {
                  choose(localConfirmationPoint)
                  if (!event.detail) surface.current?.focus()
                }}>落子</button>
                <button type="button" onClick={(event) => {
                  cancel()
                  if (!event.detail) surface.current?.focus()
                }}>取消</button>
              </>
            ) : null}
          </div>
        </div>
      ) : null}
    </div>
  )
}

function clearPreview() {
  const ui = useUi.getState()
  if (ui.hoverPoint) ui.setHoverPoint(null)
  if (ui.pendingPoint) ui.setPendingPoint(null)
}

class CanvasBoundary extends Component<{ onFailure: () => void; children: ReactNode }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch() {
    this.props.onFailure()
  }

  render() {
    return this.state.failed ? null : this.props.children
  }
}
