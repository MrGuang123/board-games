import type { CheckersState, Side } from '@/checkers/types'

export const CHECKERS_AI_LEVEL_LABELS = {
  beginner: '初级',
  intermediate: '中级',
  advanced: '高级',
} as const

export type CheckersAiLevel = keyof typeof CHECKERS_AI_LEVEL_LABELS

export type CheckersMatchConfig =
  | { mode: 'pvp' }
  | { mode: 'ai', level: CheckersAiLevel, human: Side }

export type CheckersMatchPreferences = {
  mode: CheckersMatchConfig['mode']
  level: CheckersAiLevel
  human: Side
}

export const CHECKERS_LOCAL_MATCH: CheckersMatchConfig = { mode: 'pvp' }

export function isCheckersComputerTurn(game: CheckersState | null, config: CheckersMatchConfig): boolean {
  return config.mode === 'ai' && game?.status === 'playing' && game.turn !== config.human
}
