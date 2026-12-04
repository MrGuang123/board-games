import type { GameState, MatchConfig, Player } from '@/game/types'

export function defaultMatchConfig(): MatchConfig {
  return { mode: 'ai', level: 'medium', human: 'black' }
}

export function aiPlayer(config: MatchConfig): Player | null {
  if (config.mode !== 'ai') return null
  return config.human === 'black' ? 'white' : 'black'
}

export function isAiTurn(state: GameState, config: MatchConfig): boolean {
  return config.mode === 'ai' && state.status === 'playing' && state.currentPlayer !== config.human
}

export function winnerIsAi(winner: Player | null, config: MatchConfig): boolean {
  return config.mode === 'ai' && winner !== null && winner !== config.human
}

export function canUndoMatch(state: GameState, config: MatchConfig): boolean {
  if (state.moves.length === 0) return false
  if (config.mode !== 'ai') return true
  return state.moves.some((move) => move.player === config.human)
}
