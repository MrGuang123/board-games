import { useEffect, useRef, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { ANIM } from '@/content/animation'
import { BoardSurface } from '@/components/BoardSurface'
import { BackIcon } from '@/components/Icon'
import { IconButton } from '@/components/IconButton'
import type { Cell, Move, Player, Point, WinLine } from '@/game/types'
import { useSettings } from '@/stores/settings'
import { useUi } from '@/stores/ui'
import { useReducedMotion } from '@/utils/motion'
import { play, unlockAudio } from '@/utils/sound'
import './style.css'

export function LeaveMatchUi() {
  useEffect(() => {
    const ui = useUi.getState()
    ui.closeDialog()
    ui.setHoverPoint(null)
    ui.setPendingPoint(null)
  }, [])
  return null
}

export function LearnDesk({
  moves,
  winLines,
  hintPoints,
  stonesKey,
  resetKey,
  showLastMove = true,
  board,
  player,
  inputEnabled,
  onPoint,
  onOccupied,
  panel,
}: {
  moves: Move[]
  winLines: WinLine[]
  hintPoints: Point[]
  stonesKey: string
  resetKey: string
  showLastMove?: boolean
  board: Cell[]
  player: Player
  inputEnabled: boolean
  onPoint: (point: Point) => void
  onOccupied: (point: Point) => void
  panel: ReactNode
}) {
  const navigate = useNavigate()
  const boardView = useSettings((state) => state.boardView)
  const setBoardView = useSettings((state) => state.setBoardView)
  return (
    <main className="learn-desk scene-bg">
      <LeaveMatchUi />
      <LearnSounds moves={moves} />
      <section className="learn-desk__board">
        <header className="learn-desk__board-tools">
          <IconButton label="返回学棋" onClick={() => navigate('/learn')}>
            <BackIcon />
          </IconButton>
          <button
            type="button"
            className="learn-desk__view min-h-11 rounded-full border border-panel-line bg-white/5 px-3 text-xs text-title hover:bg-white/10"
            onClick={() => setBoardView(boardView === '3d' ? '2d' : '3d')}
          >{boardView === '3d' ? '切换 2D' : '切换 3D'}</button>
        </header>
        <BoardSurface
          mode="learn"
          moves={moves}
          winLines={winLines}
          hintPoints={hintPoints}
          stonesKey={stonesKey}
          resetKey={resetKey}
          showLastMove={showLastMove}
          input={{ enabled: inputEnabled, board, player, onPoint, onOccupied }}
        />
      </section>
      <div className="learn-desk__panel">
        {panel}
      </div>
    </main>
  )
}

function LearnSounds({ moves }: { moves: Move[] }) {
  const reduced = useReducedMotion()
  const previous = useRef(moves.length)
  useEffect(() => {
    const before = previous.current
    previous.current = moves.length
    if (moves.length !== before + 1) return
    const player = moves[moves.length - 1]?.player ?? 'black'
    const delay = reduced ? ANIM.dropReduced : ANIM.drop
    const timer = window.setTimeout(() => play('place', player), delay)
    return () => window.clearTimeout(timer)
  }, [moves, reduced])
  useEffect(() => {
    const onPointer = () => unlockAudio()
    window.addEventListener('pointerdown', onPointer)
    return () => window.removeEventListener('pointerdown', onPointer)
  }, [])
  return null
}
