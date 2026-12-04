import { clearSchedule } from '@/content/animation'
import { canUndoMatch } from '@/game/match'
import type { MatchConfig } from '@/game/types'
import { prefersReducedMotion } from '@/utils/motion'
import { useGame } from '@/stores/game'
import { useSettings } from '@/stores/settings'
import { useUi } from '@/stores/ui'

export function requestUndo() {
  const ui = useUi.getState()
  const game = useGame.getState()
  if (ui.isClearing || !canUndoMatch(game, game.config)) return
  ui.closeDialog()
  ui.setHoverPoint(null)
  ui.setPendingPoint(null)
  ui.resetWin()
  game.undo()
}

export function requestRestart() {
  if (useUi.getState().isClearing) return
  const { status, moves } = useGame.getState()
  if (status === 'playing' && moves.length > 0) {
    useUi.getState().openDialog('confirmRestart')
    return
  }
  beginClear()
}

export function beginClear() {
  const count = useGame.getState().moves.length
  const ui = useUi.getState()
  ui.closeDialog()
  ui.setHoverPoint(null)
  ui.setPendingPoint(null)
  ui.resetWin()
  ui.requestCamera('default')
  if (count === 0) {
    useGame.getState().restart()
    return
  }
  ui.setClearing(true)
  useGame.getState().restart()
  window.setTimeout(() => {
    useUi.getState().setClearing(false)
  }, clearSchedule(count, prefersReducedMotion()).duration)
}

export function requestNewGame(config: MatchConfig) {
  if (useUi.getState().isClearing) return
  useSettings.getState().setLastMatchConfig(config)
  const count = useGame.getState().moves.length
  const ui = useUi.getState()
  ui.closeDialog()
  ui.setHoverPoint(null)
  ui.setPendingPoint(null)
  ui.resetWin()
  ui.requestCamera('default')
  if (count === 0) {
    useGame.getState().start(config)
    return
  }
  ui.setClearing(true)
  useGame.getState().start(config)
  window.setTimeout(() => {
    useUi.getState().setClearing(false)
  }, clearSchedule(count, prefersReducedMotion()).duration)
}
