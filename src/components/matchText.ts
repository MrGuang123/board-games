import type { GameStatus, MatchConfig, Player } from '@/game/types'

export const GOMOKU_AI_LEVEL_LABELS = { easy: '初级', medium: '中级', hard: '高级' } as const

export function matchLabel(config: MatchConfig): string {
  return config.mode === 'ai' ? `人机对战 · ${GOMOKU_AI_LEVEL_LABELS[config.level]}` : '双人对战'
}

export function sideName(player: Player, config: MatchConfig): string {
  const color = player === 'black' ? '黑方' : '白方'
  if (config.mode !== 'ai') return color
  return `${player === config.human ? '你' : '电脑'}（${color}）`
}

export function matchStatus(
  status: GameStatus,
  winner: Player | null,
  current: Player,
  config: MatchConfig,
): string {
  if (config.mode === 'ai') {
    if (status === 'won') return winner === config.human ? '你赢了' : '电脑赢了'
    if (status === 'draw') return '和棋'
    return current === config.human ? `轮到${sideName(current, config)}` : '电脑正在思考'
  }
  if (status === 'won') return winner === 'white' ? '白方获胜' : '黑方获胜'
  if (status === 'draw') return '和棋'
  return `轮到${sideName(current, config)}`
}

export function resultTitle(status: GameStatus, winner: Player | null, config: MatchConfig): string {
  if (status === 'draw') return '和棋'
  if (config.mode === 'ai') return winner === config.human ? '你赢了！' : '电脑赢了'
  return winner === 'white' ? '白方获胜' : '黑方获胜'
}
