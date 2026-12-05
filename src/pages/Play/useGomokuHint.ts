import { useLayoutEffect, useState } from 'react'
import type { GomokuHint } from '@/ai/hint'
import { placeStone } from '@/game/rules'
import { readGameState, useGame, type GameStore } from '@/stores/game'
import { useUi } from '@/stores/ui'
import { requestAiHint } from '@/utils/aiClient'

type HintState = { version: number } & (
  | { level: 0; status: 'loading' | 'error'; result: null }
  | { level: 1 | 2 | 3; status: 'ready'; result: GomokuHint }
)

const IDLE = { level: 0, status: 'idle', result: null } as const

function isPlayerTurn(game: GameStore, version: number) {
  return game.version === version && game.status === 'playing' && game.config.mode === 'ai'
    && game.currentPlayer === game.config.human && !useUi.getState().isClearing
}

export function useGomokuHint(eligible: boolean, version: number) {
  const [state, setState] = useState<HintState | null>(null)
  const hint = eligible && state?.version === version ? state : IDLE

  useLayoutEffect(() => {
    if (!eligible || hint.status !== 'loading') return
    const game = useGame.getState()
    if (!isPlayerTurn(game, version)) return

    let active = true
    const cancel = requestAiHint({ state: readGameState(game), matchId: game.restartCount, version }, (result) => {
      const latest = useGame.getState()
      if (!active || latest.restartCount !== game.restartCount || !isPlayerTurn(latest, version)) return
      const point = result?.point
      if (point && Number.isInteger(point.x) && Number.isInteger(point.y) && placeStone(latest, point).ok) {
        setState({ version, status: 'ready', level: 1, result })
      } else {
        setState({ version, status: 'error', level: 0, result: null })
      }
    })
    return () => {
      active = false
      cancel()
    }
  }, [eligible, hint.status, version])

  function advance() {
    if (!eligible || !isPlayerTurn(useGame.getState(), version) || useUi.getState().activeDialog) return
    setState((previous) => {
      if (previous?.version === version) {
        if (previous.status === 'loading' || previous.level === 3) return previous
        if (previous.status === 'ready') return { ...previous, level: previous.level === 1 ? 2 : 3 }
      }
      return { version, status: 'loading', level: 0, result: null }
    })
  }

  return { ...hint, advance }
}
