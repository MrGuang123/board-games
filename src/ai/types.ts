import type { GomokuHint } from '@/ai/hint'
import type { AiLevel, GameState, Point } from '@/game/types'

export type { AiLevel } from '@/game/types'

export type ChooseMoveInput = {
  state: GameState
  level: AiLevel
  seed: number
  budgetMs?: number
  now?: () => number
}

export type ChooseMoveStats = {
  ms: number
  depth: number
  nodes: number
}

export type ChooseMoveResult = {
  point: Point
  stats: ChooseMoveStats
}

export type HintPosition = { matchId: number; version: number }

export type AiRequest = { id: number; state: GameState } & (
  | { purpose: 'move'; level: AiLevel; seed: number }
  | ({ purpose: 'hint' } & HintPosition)
)

export type AiStats = ChooseMoveStats

export type AiResponse =
  | { id: number; ok: true; purpose: 'move'; point: Point; stats: AiStats }
  | ({ id: number; ok: true; purpose: 'hint'; hint: GomokuHint | null } & HintPosition)
  | { id: number; ok: false; error: string }
