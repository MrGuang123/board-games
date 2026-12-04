import { pieceAt } from '@/xiangqi/board'
import { opponent } from '@/xiangqi/rules'
import type { Piece, Side, Square, XiangqiState } from '@/xiangqi/types'

export function sideLabel(side: Side): string {
  return side === 'red' ? '红方' : '黑方'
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
  if (state.reason === 'checkmate' && state.winner) return `${sideLabel(state.winner)}胜，${sideLabel(opponent(state.winner))}被将死`
  if (state.reason === 'stalemate' && state.winner) return `${sideLabel(state.winner)}胜，${sideLabel(opponent(state.winner))}困毙`
  if (state.reason === 'perpetual-check' && state.loser) return `${sideLabel(opponent(state.loser))}胜，${sideLabel(state.loser)}长将`
  if (state.reason === 'repetition') return '和棋，同一局面出现了三次'
  if (state.reason === 'no-capture') return '和棋，连续 100 着没有吃子'
  return '这局结束了'
}

export function turnText(state: XiangqiState, options?: { mentionCheck?: boolean }): string {
  const ended = resultText(state)
  if (ended) return ended
  const mentionCheck = options?.mentionCheck !== false
  return state.inCheck && mentionCheck ? `轮到${sideLabel(state.turn)}，${sideLabel(state.turn)}被将军` : `轮到${sideLabel(state.turn)}`
}

export function squareLabel(square: Square, piece: Piece | null, flipped: boolean): string {
  const file = (flipped ? 8 - square.file : square.file) + 1
  const rank = (flipped ? 9 - square.rank : square.rank) + 1
  return `画面从左数第${file}路、从上数第${rank}线，${piece ? pieceLabel(piece) : '空交叉点'}`
}

export function squareLabelAt(state: XiangqiState, square: Square, flipped: boolean): string {
  return squareLabel(square, pieceAt(state.board, square), flipped)
}
