import type { CheckersHint } from '@/checkers/ai/hint'
import type { CheckersAiLevel } from '@/checkers/match'
import { iterateDistinctMoves } from '@/checkers/rules'
import type { CheckersState } from '@/checkers/types'
import { createBoardAiClient } from '@/utils/boardAiClient'

export function createCheckersAiClient() {
  return createBoardAiClient<CheckersState, CheckersAiLevel, CheckersHint>(
    () => new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' }),
    iterateDistinctMoves,
  )
}
