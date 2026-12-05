import type { CheckersHint } from '@/checkers/ai/hint'
import { applyMove } from '@/checkers/rules'
import type { CheckersState } from '@/checkers/types'
import { useCheckers } from '@/stores/checkers'
import type { RequestBoardHint } from '@/utils/boardAiClient'
import { useBoardHint } from '@/utils/useBoardHint'

function currentPlayerGame(version: number) {
  const { game, config, version: currentVersion } = useCheckers.getState()
  return currentVersion === version && game?.status === 'playing' && config.mode === 'ai' && game.turn === config.human
    ? game : null
}

function validate(game: CheckersState, hint: CheckersHint) {
  return applyMove(game, hint.move).ok
}

export function useCheckersHint(eligible: boolean, version: number, requestHint: RequestBoardHint<CheckersState, CheckersHint>) {
  return useBoardHint({ eligible, version, currentPlayerGame, requestHint, validate })
}
