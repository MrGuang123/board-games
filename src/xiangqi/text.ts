import { pieceAt } from '@/xiangqi/board'
import { XIANGQI_AI_LEVEL_LABELS, type XiangqiMatchConfig } from '@/xiangqi/match'
import { opponent } from '@/xiangqi/rules'
import type { Piece, Side, Square, XiangqiState } from '@/xiangqi/types'

export function sideLabel(side: Side): string {
  return side === 'red' ? '红方' : '黑方'
}

export function matchLabel(config: XiangqiMatchConfig): string {
  return config.mode === 'pvp' ? '双人对战' : `人机对战 · ${XIANGQI_AI_LEVEL_LABELS[config.level]}`
}

export function matchSideLabel(side: Side, config: XiangqiMatchConfig): string {
  const color = sideLabel(side)
  if (config.mode === 'pvp') return color
  const role = side === config.human ? '你' : '电脑'
  return `${role}（${color}）`
}

export function matchMoveText(side: Side, notation: string, config: XiangqiMatchConfig): string {
  return config.mode === 'pvp' ? notation : `${matchSideLabel(side, config)} ${notation}`
}

export function pieceLabel(piece: Piece): string {
  const name = {
    red: { general: '帅', advisor: '仕', elephant: '相', horse: '马', chariot: '车', cannon: '炮', soldier: '兵' },
    black: { general: '将', advisor: '士', elephant: '象', horse: '马', chariot: '车', cannon: '炮', soldier: '卒' },
  }[piece.side][piece.kind]
  return `${sideLabel(piece.side)}的${name}`
}

export function resultText(state: XiangqiState): string | null {
  if (state.status === 'playing') return null
  const reason = resultReasonText(state)
  if (!reason) return '这局结束了'
  const winner = state.reason === 'perpetual-check' && state.loser ? opponent(state.loser) : state.winner
  return winner ? `${sideLabel(winner)}胜，${reason}` : `和棋，${reason}`
}

export function resultReasonText(state: XiangqiState, config?: XiangqiMatchConfig): string | null {
  if (state.status === 'playing') return null
  if (state.reason === 'repetition') return '同一局面出现了三次'
  if (state.reason === 'no-capture') return '连续 100 着没有吃子'
  const loser = state.reason === 'perpetual-check' ? state.loser : state.winner && opponent(state.winner)
  if (!loser) return null
  const player = config ? matchSideLabel(loser, config) : sideLabel(loser)
  if (state.reason === 'checkmate') return `${player}被将死`
  if (state.reason === 'stalemate') return `${player}困毙`
  if (state.reason === 'perpetual-check') return `${player}长将`
  return null
}

export function turnText(state: XiangqiState, options?: { mentionCheck?: boolean }): string {
  const ended = resultText(state)
  if (ended) return ended
  const mentionCheck = options?.mentionCheck !== false
  return state.inCheck && mentionCheck ? `轮到${sideLabel(state.turn)}，${sideLabel(state.turn)}被将军` : `轮到${sideLabel(state.turn)}`
}

export function matchTurnText(state: XiangqiState, config: XiangqiMatchConfig): string {
  if (config.mode === 'pvp') return turnText(state)
  if (state.status === 'draw') return '和棋'
  if (state.status === 'won') return state.winner === config.human ? '你赢了' : '电脑赢了'
  const turn = `轮到${matchSideLabel(state.turn, config)}`
  return state.inCheck ? `${turn}应将` : turn
}

export function squareLabel(square: Square, piece: Piece | null, flipped: boolean): string {
  const file = (flipped ? 8 - square.file : square.file) + 1
  const rank = (flipped ? 9 - square.rank : square.rank) + 1
  return `画面从左数第${file}路、从上数第${rank}线，${piece ? pieceLabel(piece) : '空交叉点'}`
}

export function squareLabelAt(state: XiangqiState, square: Square, flipped: boolean): string {
  return squareLabel(square, pieceAt(state.board, square), flipped)
}
