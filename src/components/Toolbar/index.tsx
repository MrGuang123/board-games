import { CameraIcon, RestartIcon, TopViewIcon, UndoIcon } from '@/components/Icon'
import { buttonClass } from '@/components/Button/styles'
import { canUndoMatch } from '@/game/match'
import { useGame } from '@/stores/game'
import { requestRestart, requestUndo } from '@/stores/session'
import { useUi } from '@/stores/ui'
import { cn } from '@/utils/format'

export function Toolbar() {
  const moveList = useGame((state) => state.moves)
  const config = useGame((state) => state.config)
  const board = useGame((state) => state.board)
  const current = useGame((state) => state.currentPlayer)
  const status = useGame((state) => state.status)
  const winner = useGame((state) => state.winner)
  const winLines = useGame((state) => state.winLines)
  const clearing = useUi((state) => state.isClearing)
  const cameraMode = useUi((state) => state.cameraMode)
  const finished = status !== 'playing'
  const undoDisabled =
    clearing || !canUndoMatch({ board, moves: moveList, currentPlayer: current, status, winner, winLines }, config)
  const ai = config.mode === 'ai'

  return (
    <div className="hud-tools pointer-events-auto">
      <div className="hud-toolbar flex gap-2">
        <button
          type="button"
          className={cn(buttonClass('secondary'), 'tool-button')}
          disabled={undoDisabled}
          title={ai ? '退回到你上一步之前' : undefined}
          aria-label={ai ? '悔棋，退回到你上一步之前' : '悔棋'}
          onClick={requestUndo}
        >
          <UndoIcon />
          <span className="tool-label">悔棋</span>
        </button>
        <button
          type="button"
          className={cn(buttonClass(finished ? 'primary' : 'secondary'), 'tool-button')}
          disabled={clearing}
          onClick={requestRestart}
        >
          <RestartIcon />
          <span className="tool-label">{finished ? '再来一局' : '重新开始'}</span>
        </button>
        <button
          type="button"
          className={cn(buttonClass('secondary'), 'tool-button play-camera')}
          onClick={() => useUi.getState().requestCamera('default')}
        >
          <CameraIcon />
          <span className="tool-label">重置视角</span>
        </button>
        <button
          type="button"
          className={cn(buttonClass(cameraMode === 'top' ? 'primary' : 'secondary'), 'tool-button play-camera')}
          aria-pressed={cameraMode === 'top'}
          onClick={() => useUi.getState().requestCamera(cameraMode === 'top' ? 'default' : 'top')}
        >
          <TopViewIcon />
          <span className="tool-label">俯视</span>
        </button>
      </div>
    </div>
  )
}
