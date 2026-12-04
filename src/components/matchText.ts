import type { GameStatus, MatchConfig, Player } from '@/game/types'

const LEVEL_LABEL = { easy: '简单', medium: '中等', hard: '高级' } as const

export function sideName(player: Player, config: MatchConfig): string {
  if (config.mode !== 'ai') return player === 'black' ? '黑方' : '白方'
  if (player === config.human) return '你'
  return `AI · ${LEVEL_LABEL[config.level]}`
}

export function matchStatus(
  status: GameStatus,
  winner: Player | null,
  current: Player,
  config: MatchConfig,
): string {
  if (config.mode === 'ai') {
    if (status === 'won') return winner === config.human ? '你赢了' : 'AI 获胜'
    if (status === 'draw') return '平局'
    return current === config.human ? `轮到你下${current === 'white' ? '白棋' : '黑棋'}` : '电脑思考中…'
  }
  if (status === 'won') return winner === 'white' ? '白方获胜' : '黑方获胜'
  if (status === 'draw') return '平局'
  return current === 'white' ? '轮到白方' : '轮到黑方'
}

export function resultTitle(status: GameStatus, winner: Player | null, config: MatchConfig): string {
  if (status === 'draw') return '平局'
  if (config.mode === 'ai') return winner === config.human ? '你赢了！' : 'AI 获胜'
  return winner === 'white' ? '白方获胜' : '黑方获胜'
}
