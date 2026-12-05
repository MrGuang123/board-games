import type { CheckersHint } from '@/checkers/ai/hint'
import type { CheckersAiLevel } from '@/checkers/match'
import type { CheckersState, Move } from '@/checkers/types'
import type { BoardAiRequest, BoardAiResponse, BoardHintRequest, BoardHintResponse } from '@/utils/boardAiClient'

export type CheckersAiRequest = BoardAiRequest<CheckersState, CheckersAiLevel>
export type CheckersAiResponse = BoardAiResponse<Move>
export type CheckersHintRequest = BoardHintRequest<CheckersState>
export type CheckersHintResponse = BoardHintResponse<CheckersHint>
