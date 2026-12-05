import { useXiangqi } from '@/stores/xiangqi'
import type { RequestBoardHint } from '@/utils/boardAiClient'
import { useBoardHint } from '@/utils/useBoardHint'
import type { XiangqiHint } from '@/xiangqi/ai/hint'
import { applyMove } from '@/xiangqi/rules'
import type { XiangqiState } from '@/xiangqi/types'

function currentPlayerGame(version: number) {
  const { game, config, version: currentVersion } = useXiangqi.getState()
  return currentVersion === version && game?.status === 'playing' && config.mode === 'ai' && game.turn === config.human
    ? game : null
}

function validate(game: XiangqiState, hint: XiangqiHint) {
  return applyMove(game, hint.move).ok
}

export function useXiangqiHint(eligible: boolean, version: number, requestHint: RequestBoardHint<XiangqiState, XiangqiHint>) {
  return useBoardHint({ eligible, version, currentPlayerGame, requestHint, validate })
}
