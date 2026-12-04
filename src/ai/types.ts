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

export type AiRequest = {
  id: number
  state: GameState
  level: AiLevel
  seed: number
}

export type AiStats = ChooseMoveStats

export type AiResponse =
  | { id: number; ok: true; point: Point; stats: AiStats }
  | { id: number; ok: false; error: string }
