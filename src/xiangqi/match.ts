import type { Side, XiangqiState } from '@/xiangqi/types'

export const XIANGQI_AI_LEVEL_LABELS = {
  beginner: '初级',
  intermediate: '中级',
  advanced: '高级',
} as const

export type XiangqiAiLevel = keyof typeof XIANGQI_AI_LEVEL_LABELS

export type XiangqiMatchConfig =
  | { mode: 'pvp' }
  | { mode: 'ai', level: XiangqiAiLevel, human: Side }

export type XiangqiMatchPreferences = {
  mode: XiangqiMatchConfig['mode']
  level: XiangqiAiLevel
  human: Side
}

export const XIANGQI_LOCAL_MATCH: XiangqiMatchConfig = { mode: 'pvp' }

export function isXiangqiComputerTurn(game: XiangqiState | null, config: XiangqiMatchConfig): boolean {
  return config.mode === 'ai' && game?.status === 'playing' && game.turn !== config.human
}
